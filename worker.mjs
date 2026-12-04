import { DurableObject } from 'cloudflare:workers';
import gameModule from './game.cjs';
import roomsModule from './rooms.cjs';
import page from './index.html';

const { createGame, MAXP, TICK_MS, SNAPSHOT_TICKS } = gameModule;
const { createDirectory, verificationRequest, directoryMessage, presenceRequest, ROOM_PATH, ROOM_PROTOCOL, DIRECTORY_PROTOCOL } = roomsModule;

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    const directoryRequest=url.pathname==='/api/rooms';
    const protocol=request.headers.get('Sec-WebSocket-Protocol');
    const roomMatch=url.pathname.match(ROOM_PATH)||protocol?.match(ROOM_PROTOCOL);
    const home=url.pathname==='/'||url.pathname==='/index.html';
    const origin=request.headers.get('Origin');
    if(directoryRequest){
      if(origin&&origin!==url.origin)return new Response('Forbidden',{status:403});
      return env.DINNER.getByName('directory-v2').fetch(request);
    }
    if (request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      if (origin && origin !== url.origin) return new Response('Forbidden', { status: 403 });
      if(!home&&!roomMatch)return new Response('404',{status:404});
      if(protocol===DIRECTORY_PROTOCOL)return env.DINNER.getByName('directory-v2').fetch(request);
      return env.DINNER.getByName(roomMatch?'room:'+roomMatch[1]:'main').fetch(request);
    }
    if(!home)return new Response('404',{status:404});
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    }
    return new Response(request.method === 'HEAD' ? null : page, {
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' },
    });
  },
};

export class DinnerRoom extends DurableObject {
  game = createGame();
  directory=createDirectory(this.ctx?.storage);
  connections = new Set();
  interval;
  lastTick;
  frames=0;
  presenceUpdate=Promise.resolve();

  alarm(){return this.directory.clearExpired();}

  updatePresence(code,empty){
    const directory=this.env.DINNER.getByName('directory-v2');
    this.presenceUpdate=this.presenceUpdate.then(async()=>{
      const result=await directory.fetch(presenceRequest(code,empty));
      if(!result.ok)throw new Error('Unable to update room presence: '+result.status);
    }).catch(console.error);
    this.ctx.waitUntil(this.presenceUpdate);
  }

  fetch(request) {
    const path=new URL(request.url).pathname;
    if(path==='/api/rooms'||path.startsWith('/verify/')||path.startsWith('/presence/'))return this.directory.handle(request);
    const protocol=request.headers.get('Sec-WebSocket-Protocol');
    const roomCode=(path.match(ROOM_PATH)||protocol?.match(ROOM_PROTOCOL))?.[1];
    const { 0: client, 1: socket } = new WebSocketPair();
    socket.accept();
    const headers=protocol===DIRECTORY_PROTOCOL||ROOM_PROTOCOL.test(protocol||'')?{'Sec-WebSocket-Protocol':protocol}:undefined;
    const upgraded=()=>new Response(null,{status:101,webSocket:client,headers});
    if(protocol===DIRECTORY_PROTOCOL){
      const timeout=setTimeout(()=>socket.close(1000,'Directory timeout'),5000);
      socket.addEventListener('message',async event=>{
        clearTimeout(timeout);
        try{
          if(typeof event.data!=='string'||event.data.length>1024)throw new Error();
          const result=await directoryMessage(this.directory,JSON.parse(event.data));
          socket.send(JSON.stringify(result));
        }catch{socket.send(JSON.stringify({error:'暂时无法读取房间。'}));}
        socket.close(1000,'Directory response');
      },{once:true});
      socket.addEventListener('close',()=>clearTimeout(timeout));
      return upgraded();
    }

    if (this.connections.size >= MAXP+5) {
      socket.send(JSON.stringify({ t: 'full' }));
      socket.close(1000, 'Room full');
      return upgraded();
    }

    const conn = {
      player: null,
      authorizing:false,
      send: data => {
        if (socket.readyState === WebSocket.OPEN) socket.send(data);
      },
    };
    this.connections.add(conn);

    const disconnect = () => {
      clearTimeout(joinTimeout);
      if (!this.connections.delete(conn)) return;
      const joined=!!conn.player;
      this.game.disconnect(conn);
      if(joined&&roomCode&&!this.game.size)this.updatePresence(roomCode,true);
      if (this.connections.size === 0) {
        clearInterval(this.interval);
        this.interval = undefined;
      } else {
        this.game.broadcast();
      }
    };
    const joinTimeout = setTimeout(() => {
      socket.close(1000, 'Join timeout');
      disconnect();
    }, 5000);

    socket.addEventListener('message', async event => {
      if (typeof event.data !== 'string' || event.data.length > 4096) return;
      let message;
      try {
        message = JSON.parse(event.data);
      } catch {
        return;
      }
      if (!message || typeof message !== 'object') return;
      if(!conn.player&&roomCode){
        if(message.t!=='join'||conn.authorizing)return;
        conn.authorizing=true;
        try{
          const result=await this.env.DINNER.getByName('directory-v2').fetch(verificationRequest(roomCode,message.password,message.invite));
          const info=await result.json();
          if(!this.connections.has(conn))return;
          if(!result.ok){
            conn.send(JSON.stringify({t:'denied',...info}));
            socket.close(1000,'Join denied');disconnect();return;
          }
          conn.send(JSON.stringify({t:'room',room:info}));
        }catch{
          conn.send(JSON.stringify({t:'denied',error:'房间暂时无法加入，请重试。'}));
          socket.close(1000,'Join failed');disconnect();return;
        }
      }
      const size=this.game.size;
      this.game.receive(conn, message);
      if(!size&&conn.player&&roomCode)this.updatePresence(roomCode,false);
      if(message.t==='join'&&!conn.player){socket.close(1000,'Room full');disconnect();return;}
      if (!conn.player) return;
      clearTimeout(joinTimeout);
      if (this.interval === undefined) {
        this.lastTick = Date.now();
        this.interval = setInterval(() => {
          const now = Date.now();
          this.game.update(Math.min(0.1, (now - this.lastTick) / 1000));
          this.lastTick = now;
          if(++this.frames%SNAPSHOT_TICKS===0)this.game.broadcast();
          else this.game.broadcastMotion();
        }, TICK_MS);
      }
    });
    socket.addEventListener('close', () => {
      disconnect();
      socket.close(1000, 'Disconnected');
    });
    socket.addEventListener('error', disconnect);
    return upgraded();
  }
}
