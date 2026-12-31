import assert from 'node:assert/strict'
import {readFile,access} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
import {checkUpdate,register,release,applyUpdate} from '../update.js'

// Run the actual service worker handlers with a local cache and no network.
const url=new URL('https://example.test/game/')
const prefix='jarvis-duel-v3-/game/-'
const keys=new Set([prefix+'5','jarvis-duel-v3-/other/-5'])
const events={},files=[]
let activated=false,claimed=false,offline=false
const sw={location:new URL('sw.js',url),addEventListener:(key,fn)=>events[key]=fn,
 skipWaiting:async()=>{activated=true},clients:{claim:async()=>{claimed=true}}}
const caches={
 open:async key=>{
  keys.add(key)
  return {
   addAll:async requests=>{
    if(offline)throw Error('offline')
    for(const request of requests){
     const href=new URL(request.url)
     assert.equal(href.searchParams.get('v'),String(release))
     assert.equal(request.cache,'reload')
     const path=href.pathname.slice(url.pathname.length)
     await access(new URL('../'+(path||'index.html'),import.meta.url))
     files.push(href.pathname)
    }
   },
   match:async(request,options)=>options.ignoreSearch&&files.includes(new URL(request.url).pathname)?'local':null
  }
 },
 keys:async()=>[...keys],delete:async name=>keys.delete(name)
}
runInNewContext(await readFile(new URL('../sw.js',import.meta.url),'utf8'),{self:sw,URL,Request,caches})
const dispatch=event=>new Promise((resolve,reject)=>{events[event]({waitUntil:p=>p.then(resolve,reject)})})
offline=true
await assert.rejects(dispatch('install'),/offline/)
assert.ok(!activated&&keys.has(prefix+'5'))
offline=false
await dispatch('install')
assert.equal(activated,false)
for(const path of ['result.js','result.css','picture.js','result-art.js','assets/temple.webp','assets/Lora_400Regular.ttf','assets/DMSans_400Regular.ttf','assets/DMSans_700Bold.ttf'])assert.ok(files.includes('/game/'+path))
assert.ok(files.includes('/game/update.js')&&files.includes('/game/portrait.js'))
await new Promise(resolve=>events.message({data:'activate',waitUntil:resolve}))
assert.ok(activated)
await dispatch('activate')
assert.ok(claimed&&!keys.has(prefix+'5')&&keys.has(prefix+release)&&keys.has('jarvis-duel-v3-/other/-5'))
const hit=await new Promise(resolve=>events.fetch({request:new Request(new URL('app.js',url)),respondWith:resolve}))
assert.equal(hit,'local')

function worker(version,state='activated'){
 const w=new EventTarget()
 w.state=state
 w.postMessage=(data,ports)=>{
  if(data==='activate'){w.change('activated');return}
  if(!version)events.message({data,ports})
  else ports[0].postMessage(version)
 }
 w.change=state=>{w.state=state;w.dispatchEvent(new Event('statechange'))}
 return w
}
const current=worker()
let checks=0
const reg={active:current,update:async()=>{checks++}}
const check=()=>checkUpdate(Promise.resolve(reg))
assert.equal(await check(),null)
assert.equal(checks,1)
const future=worker(release+1,'installing')
reg.update=async()=>{
 reg.installing=future
 setTimeout(()=>{
  reg.installing=null;reg.waiting=future;future.change('installed')
 },5)
}
const ready=await check()
assert.equal(ready.version,release+1)
assert.equal(future.state,'installed')
assert.equal((await checkUpdate(Promise.resolve(reg),false)).version,release+1)
assert.equal(await applyUpdate(ready),release+1)
assert.equal(future.state,'activated')
reg.waiting=null;reg.active=future
reg.update=async()=>{}
assert.equal((await check()).version,release+1)
reg.installing=worker(release+2,'installing')
setTimeout(()=>reg.installing.change('redundant'),5)
await assert.rejects(check(),/Install failed/)
reg.installing=null
reg.update=async()=>{throw Error('offline')}
await assert.rejects(check(),/offline/)
await assert.rejects(checkUpdate(register()),/No service worker/)
console.log('Background checks, waiting for a tap, activation, offline cache and failed installs passed')
