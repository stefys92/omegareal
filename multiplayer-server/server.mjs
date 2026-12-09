import { WebSocketServer } from 'ws';
import { randomBytes, randomUUID } from 'node:crypto';
const rooms=new Map();
const wss=new WebSocketServer({port:Number(process.env.PORT||8080),maxPayload:4096});
const send=(s,m)=>{if(s.readyState===1)s.send(JSON.stringify(m));};
const broadcast=(r,m)=>{for(const p of r.players.values())send(p.socket,m);};
const roster=r=>broadcast(r,{type:'roster',code:r.code,host:r.host,started:r.started,players:[...r.players.values()].map(({id,name,character})=>({id,name,character}))});
function leave(s){const r=s.room;if(!r)return;s.room=null;r.players.delete(s.id);if(!r.players.size){rooms.delete(r.code);return;}if(r.host===s.id)r.host=r.players.keys().next().value;roster(r);}
wss.on('connection',s=>{s.id=randomUUID();s.alive=true;s.on('pong',()=>s.alive=true);s.on('error',()=>leave(s));s.on('close',()=>leave(s));s.on('message',raw=>{let m;try{m=JSON.parse(raw);}catch{return;}if(!m||typeof m!=='object')return;
const error=message=>send(s,{type:'error',message});
if(m.type==='create'||m.type==='join'){
const name=typeof m.name==='string'?m.name.trim().slice(0,24):'';if(!name||!['male','female'].includes(m.character))return error('Profilo non valido');
let r;if(m.type==='create'){let code;do{code=randomBytes(4).toString('hex').toUpperCase();}while(rooms.has(code));r={code,host:s.id,started:false,players:new Map()};rooms.set(code,r);}else{r=rooms.get(String(m.code||'').toUpperCase());if(!r||r.started||r.players.size>=4)return error('Stanza inesistente, piena o già avviata');}
leave(s);s.room=r;r.players.set(s.id,{id:s.id,name,character:m.character,socket:s,lastPose:0});send(s,{type:'welcome',id:s.id});roster(r);return;}
const r=s.room;if(!r)return;if(m.type==='leave'){leave(s);return;}if(m.type==='start'&&r.host===s.id&&!r.started){if(r.players.size<2)return error('Servono almeno due giocatori');r.started=true;broadcast(r,{type:'start'});roster(r);return;}
if(m.type==='pose'&&r.started){const p=r.players.get(s.id),now=Date.now();if(now-p.lastPose<45)return;const v=m.p;if(!Array.isArray(v)||v.length!==3||!v.every(n=>Number.isFinite(n)&&Math.abs(n)<500)||!Number.isFinite(m.yaw))return;p.lastPose=now;for(const peer of r.players.values())if(peer.id!==s.id)send(peer.socket,{type:'pose',id:s.id,p:v,yaw:m.yaw});}
});});
const timer=setInterval(()=>{for(const s of wss.clients){if(!s.alive){s.terminate();continue;}s.alive=false;s.ping();}},30000);wss.on('close',()=>clearInterval(timer));
console.log('Villa multiplayer listening');
