const base=new URL('./',self.location.href)
const prefix='jarvis-duel-v3-'+base.pathname+'-'
const release=10
const cache=prefix+release
const paths=['./','index.html','app.js','result.js','result-art.js','picture.js','result.css','assets/temple.webp','assets/DMSans_400Regular.ttf','assets/DMSans_700Bold.ttf','assets/Lora_400Regular.ttf','portrait.js','update.js','sound.js','assets/backs.webp','assets/shield.webp','engine.js','cards.js','draw.js','room.js','relay.js','style.css','manifest.webmanifest','assets/emblem.png','assets/emblem192.png','assets/wonders.webp','assets/coast.webp','assets/scenes.webp','assets/cities.webp']
const audio=['age', 'cove', 'terrace', 'grove', 'forum', 'citadel', 'coins', 'collect', 'deal', 'divine', 'farewell', 'flip', 'harbor', 'one', 'plot', 'raid', 'science', 'senate', 'shield', 'start', 'stone', 'tap', 'three', 'two', 'victory', 'wonder']
paths.push(...audio.map(name=>'assets/audio/'+name+'.mp3'))
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const c=await caches.open(cache)
 await c.addAll(paths.map(p=>new Request(new URL(p+'?v='+release,base),{cache:'reload'})))
 // Wait for an explicit tap or for all previous tabs to close.
})()))
self.addEventListener('message',e=>{
 if(e.data==='activate')e.waitUntil(self.skipWaiting())
 if(e.data==='release')e.ports[0]?.postMessage(release)
})
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==cache)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(e.request.method!=='GET'||u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return
 e.respondWith((async()=>{
  const hit=await (await caches.open(cache)).match(e.request,{ignoreSearch:true})
  return hit||fetch(e.request)
 })())
})
