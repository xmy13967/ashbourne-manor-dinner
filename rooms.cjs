'use strict';

const ROOM_PATH=/^\/room\/([A-F0-9]{8})$/;
const ROOM_PROTOCOL=/^manor-room-([A-F0-9]{8})$/;
const DIRECTORY_PROTOCOL='manor-directory';
const MAX_ROOMS=80;
const LIST_LIMIT=30;
const ROOM_TTL=24*60*60*1000;
const NEW_ROOM_TTL=60_000;
const EMPTY_ROOM_TTL=15_000;

function publicRoom(room){
  return {code:room.code,name:room.name,locked:!!room.digest};
}

function hex(bytes){return Array.from(bytes,byte=>byte.toString(16).padStart(2,'0')).join('');}
function inviteCode(){return hex(crypto.getRandomValues(new Uint8Array(16)));}
async function digest(code,password){
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code+'\0'+password))));
}

function createDirectory(store){
  let writing=Promise.resolve();
  const expiresAt=room=>room.expiresAt??room.createdAt+ROOM_TTL;
  function write(operation){
    const task=writing.then(operation);
    writing=task.catch(()=>{});
    return task;
  }
  async function activeRooms(){
    const now=Date.now();
    return (await store.get('rooms')||[]).filter(room=>now<expiresAt(room));
  }
  async function save(rooms){
    await store.put('rooms',rooms);
    if(rooms.length)await store.setAlarm?.(Math.min(...rooms.map(expiresAt)));
    else await store.deleteAlarm?.();
  }
  function setEmpty(code,empty){
    return write(async()=>{
      const rooms=await activeRooms();
      const room=rooms.find(r=>r.code===code);
      if(!room)return;
      room.empty=empty;
      room.expiresAt=Date.now()+(empty?EMPTY_ROOM_TTL:ROOM_TTL);
      await save(rooms);
    });
  }
  function clearExpired(){
    return write(async()=>{await save(await activeRooms());});
  }
  async function handle(request){
    const path=new URL(request.url).pathname;
    if(path==='/api/rooms'&&request.method==='GET'){
      const rooms=(await activeRooms()).filter(room=>!room.digest&&!room.empty).slice(-LIST_LIMIT).reverse().map(publicRoom);
      return Response.json({rooms},{headers:{'Cache-Control':'no-store'}});
    }
    if(path==='/api/rooms'&&request.method==='POST'){
      const raw=await request.text();
      if(raw.length>1024)return Response.json({error:'房间信息太长。'},{status:413});
      let data;
      try{data=JSON.parse(raw);}catch{return Response.json({error:'房间信息格式错误。'},{status:400});}
      if(typeof data?.name!=='string'||typeof data?.password!=='string'||data.name.length>20||data.password.length>64){
        return Response.json({error:'请检查房间名和密码的长度。'},{status:400});
      }
      return write(async()=>{
        const rooms=await activeRooms();
        if(rooms.length>=MAX_ROOMS)return Response.json({error:'当前房间太多，请稍后再试。'},{status:429});
        let code;
        do{code=hex(crypto.getRandomValues(new Uint8Array(4))).toUpperCase();}while(rooms.some(room=>room.code===code));
        const createdAt=Date.now();
        const room={code,name:data.name.trim()||'庄园晚宴',digest:data.password?await digest(code,data.password):null,createdAt,expiresAt:createdAt+NEW_ROOM_TTL};
        if(room.digest)room.invite=inviteCode();
        await save([...rooms,room]);
        return Response.json(publicRoom(room),{status:201});
      });
    }
    const match=path.match(/^\/verify\/([A-F0-9]{8})$/);
    if(match&&request.method==='POST'){
      let room=(await activeRooms()).find(room=>room.code===match[1]);
      if(!room)return Response.json({error:'这个房间不存在或已过期。'},{status:404});
      const {password,invite}=await request.json();
      const invited=room.invite&&invite===room.invite;
      if(room.digest&&!invited&&(password.length>64||await digest(room.code,password)!==room.digest)){
        return Response.json({error:'房间需要正确的密码。',locked:true},{status:403});
      }
      if(room.digest&&!room.invite){
        room=await write(async()=>{
          const rooms=await activeRooms(),active=rooms.find(r=>r.code===match[1]);
          if(active&&!active.invite){active.invite=inviteCode();await save(rooms);}
          return active;
        });
        if(!room)return Response.json({error:'这个房间不存在或已过期。'},{status:404});
      }
      return Response.json({...publicRoom(room),invite:room.invite});
    }
    const presence=path.match(/^\/presence\/([A-F0-9]{8})$/);
    if(presence&&request.method==='PUT'){
      await setEmpty(presence[1],(await request.text())==='empty');
      return new Response(null,{status:204});
    }
    return new Response('404',{status:404});
  }
  return {handle,setEmpty,clearExpired};
}

function verificationRequest(code,password,invite){
  return new Request('https://room-directory.internal/verify/'+code,{method:'POST',body:JSON.stringify({
    password:typeof password==='string'?password:'',invite:typeof invite==='string'?invite:'',
  })});
}
function presenceRequest(code,empty){
  return new Request('https://room-directory.internal/presence/'+code,{method:'PUT',body:empty?'empty':'occupied'});
}

async function directoryMessage(directory,message){
  const method=message?.t==='create'?'POST':message?.t==='list'?'GET':null;
  if(!method)return {error:'无法识别房间操作。'};
  const response=await directory.handle(new Request('https://room-directory.internal/api/rooms',{
    method,body:method==='POST'?JSON.stringify({name:message.name,password:message.password}):undefined,
  }));
  return response.json();
}

module.exports={createDirectory,verificationRequest,directoryMessage,presenceRequest,ROOM_PATH,ROOM_PROTOCOL,DIRECTORY_PROTOCOL};
