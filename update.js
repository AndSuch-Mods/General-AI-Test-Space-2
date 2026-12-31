// Keep this number in sync with the cache version in sw.js.
export const release=10

function limit(promise,ms){
 let timer
 const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Update timed out')),ms)})
 return Promise.race([promise,timeout]).finally(()=>clearTimeout(timer))
}

function waitFor(worker,states){
 let inspect
 const ready=new Promise((resolve,reject)=>{
  inspect=()=>{
   if(states.includes(worker.state))resolve()
   else if(worker.state==='redundant')reject(Error('Install failed'))
  }
  worker.addEventListener('statechange',inspect)
  inspect()
 })
 return limit(ready,90000).finally(()=>worker.removeEventListener('statechange',inspect))
}

function installedRelease(worker){
 const channel=new MessageChannel()
 const answer=new Promise(resolve=>{channel.port1.onmessage=e=>resolve(e.data)})
 worker.postMessage('release',[channel.port2])
 return limit(answer,4000).finally(()=>channel.port1.close())
}

export function register(){
 if(!navigator.serviceWorker)return Promise.resolve(null)
 return navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>null)
}

// Only advertise a release after its complete offline bundle has been cached.
export async function checkUpdate(registration,online=true){
 const reg=await limit(registration,15000)
 if(!reg)throw Error('No service worker')
 if(online&&!reg.installing&&!reg.waiting)await limit(reg.update(),15000)
 const worker=reg.installing||reg.waiting||reg.active
 if(!worker)return null
 await waitFor(worker,['installed','activating','activated'])
 const version=await installedRelease(worker)
 if(!Number.isInteger(version)||version<=release)return null
 return {version,worker}
}

export async function applyUpdate({worker,version}){
 if(version<=release)throw Error('Old version')
 if(worker.state==='installed')worker.postMessage('activate')
 await waitFor(worker,['activated'])
 return version
}
