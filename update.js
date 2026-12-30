// Keep in sync with the offline cache in sw.js. A tab can still be running
// this build after a newer service worker has taken over its requests.
export const release=6

function limit(promise,ms){
 let timer
 const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Update timed out')),ms)})
 return Promise.race([promise,timeout]).finally(()=>clearTimeout(timer))
}

function activated(worker){
 return new Promise((resolve,reject)=>{
  function inspect(){
   if(!['activated','redundant'].includes(worker.state))return
   worker.removeEventListener('statechange',inspect)
   if(worker.state==='activated')resolve()
   else reject(Error('Install failed'))
  }
  worker.addEventListener('statechange',inspect)
  inspect()
 })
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

export async function checkUpdate(registration,onInstall){
 const reg=await limit(registration,15000)
 if(!reg)throw Error('No service worker')
 // Registration on launch may already have started or completed the download.
 if(!reg.installing&&!reg.waiting)await limit(reg.update(),15000)
 const next=reg.installing||reg.waiting||reg.active
 if(!next)throw Error('No installed version')
 if(next.state!=='activated'){
  onInstall()
  await limit(activated(next),60000)
 }
 const version=await installedRelease(next)
 if(!Number.isInteger(version)||version<release)throw Error('Version mismatch')
 return version
}
