// Optional experimental fallback for networks where WebRTC cannot connect.
// Only encrypted frames are published. The invitation stays in the URL fragment.
const utf=new TextEncoder(),text=new TextDecoder()
const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('')
let library
function load(){
 if(window.mqtt)return window.mqtt
 return library??=new Promise((ok,fail)=>{
  const lib=document.createElement('script')
  lib.src='https://cdn.jsdelivr.net/npm/mqtt@5.10.4/dist/mqtt.min.js'
  lib.onload=()=>ok(window.mqtt)
  lib.onerror=()=>{library=null;fail(Error('Could not load the relay library.'))}
  document.head.append(lib)
 })
}
export async function relay(room,seq){
 const live=()=>room.alive&&room.seq===seq
 const secret=room.code
 const material=await crypto.subtle.importKey('raw',utf.encode(secret),'HKDF',false,['deriveKey'])
 const topicHash=new Uint8Array(await crypto.subtle.digest('SHA-256',utf.encode('duel-room-'+secret)))
 const topic='jarvisduel/'+Array.from(topicHash.slice(0,16),x=>x.toString(16).padStart(2,'0')).join('')
 const key=await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:topicHash,info:utf.encode('duel-v3')},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 const mqtt=await load()
 if(!live())return
 const from=id(),channels=new Map()
 // The two "public" values are the documented identifiers of shiftr's public test service.
 const client=mqtt.connect('wss://public.cloud.shiftr.io',{username:'public',password:'public',clientId:'duel-'+from.slice(0,15),protocolVersion:4,clean:true,keepalive:30,reconnectPeriod:0,connectTimeout:12000})
 let index=0,sendQueue=Promise.resolve(),readQueue=Promise.resolve(),retry
 const fail=()=>{if(live())room.fail('The test relay is unavailable. Try reconnecting or use a direct room.')}
 room.peer={destroy(){clearInterval(retry);client.end(true)}}
 function post(to,data){
  const frame=utf.encode(JSON.stringify({from,to,n:++index,data}))
  sendQueue=sendQueue.then(async()=>{
   const iv=crypto.getRandomValues(new Uint8Array(12))
   const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,frame)
   const packet=new Uint8Array(12+encrypted.byteLength)
   packet.set(iv);packet.set(new Uint8Array(encrypted),12)
   if(live())client.publish(topic,packet,{retain:false,qos:1})
  }).catch(fail)
 }
 function attach(to){
  const handlers={}
  const link={open:true,last:0,on(k,f){handlers[k]=f},send(data){if(this.open)post(to,data)},
   close(){if(!this.open)return;this.open=false;channels.delete(to);handlers.close?.()},
   receive(data){handlers.data?.(data)}}
  channels.set(to,link)
  room.attach(link,seq)
  handlers.open?.()
  return link
 }
 async function receive(payload){
  if(payload.length<30||payload.length>64000)return
  let msg
  try{
   const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:payload.subarray(0,12)},key,payload.subarray(12))
   msg=JSON.parse(text.decode(bytes))
  }catch{return}
  if(!live()||msg.from===from)return
  if(room.host&&msg.to==='host'&&msg.data?.type==='hello'){post(msg.from,{type:'ready'});return}
  if(msg.to!==from)return
  let ch=channels.get(msg.from)
  if(!ch){
   if(room.host&&msg.data.type==='join')ch=attach(msg.from)
   else if(!room.host&&msg.data.type==='ready'&&!channels.size){clearInterval(retry);ch=attach(msg.from)}
   else return
  }
  if(ch.last>=msg.n)return
  ch.last=msg.n
  if(msg.data.type!=='ready')ch.receive(msg.data)
 }
 client.on('error',fail)
 client.on('close',fail)
 client.on('message',(t,bytes)=>{if(live()&&t===topic)readQueue=readQueue.then(()=>receive(bytes)).catch(fail)})
 client.on('connect',()=>{
  if(!live())return
  client.subscribe(topic,{qos:1},(err,grants)=>{
   if(!live())return
   if(err||!grants?.length||grants[0].qos>2)return fail()
   if(room.host){clearTimeout(room.timer);room.change('Waiting for guest')}
   else{
    room.change('Contacting host')
    const knock=()=>post('host',{type:'hello'})
    retry=setInterval(knock,3000);knock()
   }
  })
 })
}
