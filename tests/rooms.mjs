import {Room,randomCode} from '../room.js'
import {create,actor,legal} from '../engine.js'
import {EventEmitter} from 'node:events'
import assert from 'node:assert/strict'
const peers=new Map()
class Link extends EventEmitter {
 open=true
 send(m){queueMicrotask(()=>this.other.emit('data',structuredClone(m)))}
 close(){if(this.open){this.open=false;this.emit('close');this.other.close()}}
}
class Peer extends EventEmitter {
 constructor(name){super();this.id=name||randomCode();peers.set(this.id,this);queueMicrotask(()=>this.emit('open',this.id))}
 connect(id){
  const a=this.link=new Link(),b=peers.get(id).link=new Link()
  a.other=b;b.other=a
  queueMicrotask(()=>{peers.get(id).emit('connection',b);b.emit('open');a.emit('open')})
  return a
 }
 destroy(){peers.delete(this.id);this.link?.close()}
}
global.window={Peer}
const flush=()=>new Promise(done=>setImmediate(done))
const host=new Room({host:true,game:create({mode:'online',first:1,agora:true,pantheon:true}),code:randomCode()},()=>{})
const guest=new Room({host:false,code:host.code,token:randomCode(24),name:'Visitor'},()=>{})
await host.open();await guest.open();await flush()
assert.equal(host.status,'Approve guest');host.approve(true);await flush()
assert(guest.connected&&host.connected)
guest.link.send({type:'move',id:host.game.id,rev:0,action:['sell',1]})
await flush();assert.equal(host.game.rev,0)
while(!host.game.win){
 const r=actor(host.game)===1?guest:host
 const options=legal(r.game)
 r.play(options.find(a=>a[0]==='sell')||options[0],false)
 await flush()
 assert.equal(host.game.rev,guest.game.rev)
 assert(host.game.rev<200)
 if(host.game.rev===10){
  guest.link.close();await flush()
  assert(!host.connected&&!guest.connected)
  await host.open();await guest.open();await flush()
  assert(guest.connected&&host.connected);assert.equal(guest.game.rev,10)
 }
}
assert.deepEqual(guest.game.win,host.game.win)
host.close();guest.close()
console.log('Two simulated peers finished a match including a reconnect and invalid move rejection')
