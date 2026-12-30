import {Room,randomCode} from '../room.js'
import {create,actor,legal} from '../engine.js'
import {EventEmitter} from 'node:events'
import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'
const clients=new Set(),packets=[]
class Client extends EventEmitter{
 constructor(){super();clients.add(this);queueMicrotask(()=>this.emit('connect'))}
 subscribe(t,o,cb){this.topic=t;cb(null,[o])}
 publish(t,b,o){
  assert(!o.retain)
  packets.push(Buffer.from(b))
  for(const c of clients)if(c.topic===t)queueMicrotask(()=>{c.emit('message',t,b);c.emit('message',t,b)})
 }
 end(){clients.delete(this);this.emit('close')}
}
global.window={mqtt:{connect:()=>new Client()}}
async function wait(test){for(let i=0;i<500;i++){if(test())return;await delay(4)}assert.fail('Timed out')}
const code=randomCode(26), host=new Room({host:true,code,game:create({mode:'online',first:1,agora:true,pantheon:true})},()=>{})
const guest=new Room({code,token:randomCode(24),name:'Test visitor'},()=>{})
await host.open();await guest.open();await wait(()=>host.request)
host.approve(true);await wait(()=>guest.connected)
while(!host.game.win){
 const r=actor(host.game)===1?guest:host
 const options=legal(r.game)
 const rev=host.game.rev
 r.play(options.find(a=>a[0]==='sell')||options[0],false)
 await wait(()=>host.game.rev===rev+1&&guest.game.rev===rev+1&&!guest.busy)
 assert(host.game.rev<200)
 if(host.game.rev===10){
  await guest.open();await wait(()=>guest.connected)
  assert.equal(guest.game.rev,10)
 }
}
assert.deepEqual(guest.game.win,host.game.win)
assert(packets.every(b=>!b.includes('Test visitor')&&!b.includes(guest.settings.token)))
host.close();guest.close();assert.equal(clients.size,0)
console.log('Encrypted messages, duplicate delivery, rejoining and full relay game passed with simulated broker')
