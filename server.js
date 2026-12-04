'use strict';
// 阿什伯恩庄园 · 联机晚宴 服务器（无需安装任何依赖，只要有 Node.js）
const http=require('http'),crypto=require('crypto'),os=require('os');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const PORT=parseInt(process.env.PORT||process.argv[2]||'8123',10);
const SPEED=Math.max(1,parseInt(process.env.MANOR_SPEED||'1',10)||1); // 仅测试用
const {createGame,MAXP,TICK_MS,SNAPSHOT_TICKS}=require('./game.cjs');
const {createDirectory,verificationRequest,directoryMessage,ROOM_PATH,ROOM_PROTOCOL,DIRECTORY_PROTOCOL}=require('./rooms.cjs');
const roomData=new Map(),games=new Map();
let cleanupTimer;
const directory=createDirectory({
  get:key=>roomData.get(key),put:(key,value)=>roomData.set(key,value),
  setAlarm(time){
    clearTimeout(cleanupTimer);
    cleanupTimer=setTimeout(()=>directory.clearExpired().catch(console.error),Math.max(0,time-Date.now()));
    cleanupTimer.unref();
  },
  deleteAlarm(){clearTimeout(cleanupTimer);},
});

async function receive(c,message){
  if(c.code==='directory'){
    if(c.authorizing)return;
    c.authorizing=true;
    c.send(JSON.stringify(await directoryMessage(directory,message)));c.sock.end();return;
  }
  if(!c.game){
    if(message.t!=='join'||c.authorizing)return;
    c.authorizing=true;
    if(c.code!=='main'){
      const result=await directory.handle(verificationRequest(c.code,message.password,message.invite));
      const info=await result.json();
      if(!c.alive)return;
      if(!result.ok){c.send(JSON.stringify({t:'denied',...info}));c.sock.end();return;}
      c.send(JSON.stringify({t:'room',room:info}));
    }
    if(!games.has(c.code))games.set(c.code,createGame());
    c.game=games.get(c.code);
  }
  const size=c.game.size;
  c.game.receive(c,message);
  if(!size&&c.player&&c.code!=='main')await directory.setEmpty(c.code,false);
  if(message.t==='join'&&!c.player)c.sock.end();
}

function wsSend(c,data,op){
  if(!c.alive)return;
  if(c.sock.writableLength>1048576){drop(c);return;}
  const pl=Buffer.isBuffer(data)?data:Buffer.from(data,'utf8');const n=pl.length;let h;
  if(n<126){h=Buffer.from([0x80|(op||1),n]);}
  else if(n<65536){h=Buffer.alloc(4);h[0]=0x80|(op||1);h[1]=126;h.writeUInt16BE(n,2);}
  else{h=Buffer.alloc(10);h[0]=0x80|(op||1);h[1]=127;h.writeUInt32BE(0,2);h.writeUInt32BE(n,6);}
  try{c.sock.write(Buffer.concat([h,pl]));}catch(e){drop(c);}
}
function drop(c){
  if(!c.alive)return;c.alive=false;
  try{c.sock.destroy();}catch(e){}
  const joined=!!c.player;
  c.game?.disconnect(c);
  if(c.game&&!c.game.size){
    games.delete(c.code);
    if(joined&&c.code!=='main')directory.setEmpty(c.code,true).catch(console.error);
  }
}
function parse(c){
  while(c.alive){
    const b=c.buf;if(b.length<2)return;
    const op=b[0]&15,masked=b[1]&128;let len=b[1]&127,off=2;
    if(len===126){if(b.length<4)return;len=b.readUInt16BE(2);off=4;}
    else if(len===127){drop(c);return;}
    if(!masked||len>4096){drop(c);return;}
    if(b.length<off+4+len)return;
    const mask=b.subarray(off,off+4);const pl=Buffer.from(b.subarray(off+4,off+4+len));
    for(let i=0;i<len;i++)pl[i]^=mask[i&3];
    c.buf=b.subarray(off+4+len);
    if(op===8){drop(c);return;}
    if(op===9){wsSend(c,pl,10);continue;}
    if(op===1){
      let m=null;try{m=JSON.parse(pl.toString('utf8'));}catch(e){}
      if(m&&typeof m==='object')receive(c,m).catch(e=>{console.error(e);drop(c);});
    }
  }
}
const server=http.createServer(async(req,res)=>{
  const u=(req.url||'/').split('?')[0];
  if(u==='/api/rooms'){
    try{
      const chunks=[];let bytes=0;
      for await(const chunk of req){
        bytes+=chunk.length;
        if(bytes>4096){res.writeHead(413).end();return;}
        chunks.push(chunk);
      }
      const response=await directory.handle(new Request('http://localhost/api/rooms',{
        method:req.method,body:req.method==='POST'?Buffer.concat(chunks):undefined,
      }));
      res.writeHead(response.status,Object.fromEntries(response.headers));res.end(await response.text());
    }catch(e){console.error(e);res.writeHead(500).end();}
  }else if(u==='/'||u==='/index.html'){
    try{
      const page=readFileSync(join(__dirname,'index.html'),'utf8');
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(page);
    }catch(error){
      console.error(error);res.writeHead(500,{'Content-Type':'text/plain; charset=utf-8'});
      res.end('找不到游戏文件，请解压完整联机版后重新启动。');
    }
  }else{res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});res.end('404');}
});
server.on('upgrade',(req,sock)=>{
  const u=(req.url||'/').split('?')[0],protocol=req.headers['sec-websocket-protocol']||'';
  const roomMatch=u.match(ROOM_PATH)||protocol.match(ROOM_PROTOCOL);
  const code=protocol===DIRECTORY_PROTOCOL?'directory':roomMatch?.[1]||(u==='/'?'main':null);
  if(!code){sock.destroy();return;}
  const key=req.headers['sec-websocket-key'];
  if(!key){sock.destroy();return;}
  const acc=crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  const selectedProtocol=protocol&&(protocol===DIRECTORY_PROTOCOL||ROOM_PROTOCOL.test(protocol))?'Sec-WebSocket-Protocol: '+protocol+'\r\n':'';
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+acc+'\r\n'+selectedProtocol+'\r\n');
  sock.setNoDelay(true);
  const c={sock:sock,code,game:null,authorizing:false,buf:Buffer.alloc(0),player:null,alive:true,send:data=>wsSend(c,data)};
  sock.on('data',d=>{c.buf=Buffer.concat([c.buf,d]);if(c.buf.length>65536){drop(c);return;}parse(c);});
  sock.on('close',()=>drop(c));
  sock.on('error',()=>drop(c));
});
server.on('error',e=>{
  if(e.code==='EADDRINUSE')console.error('端口 '+PORT+' 已被占用。可能服务器已经在运行，或者换一个端口：node server.js 8124');
  else console.error(e);
  process.exit(1);
});
process.on('uncaughtException',e=>{console.error(e);});
let last=Date.now(),frames=0;
setInterval(()=>{
  const now=Date.now();const dt=Math.min(0.1,(now-last)/1000);last=now;
  const full=++frames%SNAPSHOT_TICKS===0;
  for(const game of games.values()){
    try{for(let i=0;i<SPEED;i++)game.update(dt);}catch(e){console.error(e);}
    if(full)game.broadcast();else game.broadcastMotion();
  }
},TICK_MS);
server.listen(PORT,'0.0.0.0',()=>{
  console.log('');
  console.log('  阿什伯恩庄园 · 联机晚宴  服务器已启动（最多 '+MAXP+' 人）');
  console.log('');
  console.log('  你自己在这台电脑上打开：   http://localhost:'+PORT);
  const ifs=os.networkInterfaces();
  for(const k of Object.keys(ifs))for(const a of ifs[k]||[]){
    if(a.family==='IPv4'&&!a.internal)console.log('  同一 WiFi/局域网的朋友打开： http://'+a.address+':'+PORT);
  }
  console.log('');
  console.log('  关闭这个窗口就会停止服务器。');
  console.log('');
});
