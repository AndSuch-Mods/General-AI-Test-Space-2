// The browser owns playback. The host sends only game state to the other seat.
import {actor,funds} from './engine.js'
import {cards} from './cards.js'
const themes=['harbor','one','two','three']
const endings=['victory','farewell']
const weights={tap:.14,flip:.39,deal:.28,start:.34,stone:.42,coins:.36,collect:.35,shield:.38,raid:.31,wonder:.55,science:.35,divine:.44,senate:.4,plot:.4}

export function themeFor(s,seat){
 if(!s)return themes[0]
 if(!s.win)return themes[s.age]
 return s.win.i!=null&&(s.mode==='local'||s.win.i===seat)?'victory':'farewell'
}
// Compare committed revisions. Opening a city or receiving a duplicate snapshot is silent.
export function changes(a,b){
 const events=[]
 const add=(name,delay=0)=>events.push([name,delay])
 if(!b)return events
 if(a?.id!==b.id){if(b.rev===0)add('start');return events}
 if(b.rev!==a.rev+1)return events
 const i=actor(a),p=a.players[i],q=b.players[i],built=q.built.length>p.built.length
 const card=q.city.length>p.city.length?cards[q.city.at(-1)]:null
 const spent=b.paid>0
 const reveal=b.age===a.age&&b.board.some(t=>a.board[t.id]?.hidden&&!t.hidden&&!t.gone)
 const invoked=q.gods.length>p.gods.length||a.slots.some((slot,n)=>slot&&!b.slots[n])
 const plot=q.plots.some((x,n)=>x.ready&&!p.plots[n]?.ready||x.used&&!p.plots[n]?.used)
 const military=a.military!==b.military

 const base=spent ? .16 : 0
 if(spent)add('coins')
 else if(funds(q)>funds(p))add('collect',built ? .38 : 0)
 if(built)add('wonder',base)
 else if(invoked||q.myth.length>p.myth.length||q.offer.length>p.offer.length)add('divine',base)
 else if(plot||q.plots.length>p.plots.length)add('plot',base)
 else if(card?.type==='white'||card?.type==='black'||p.cubes.some((x,j)=>q.cubes[j]!==x))add('senate',base)
 else if(q.tokens.length>p.tokens.length||card?.science!=null||q.snake&&p.snake!==q.snake)add('science',base)
 else if(card&&!military)add('stone',base)
 else if(b.taken>a.taken&&b.taken!==4&&b.taken!==8)add('flip')
 if(military&&!built)add('shield',base)
 if(b.raids.length>a.raids.length)add('raid',.36)
 if(a.age!==b.age||a.phase==='draft'&&b.phase==='play'||a.taken!==4&&b.taken===4)add('deal',.18)
 else if(reveal)add('flip',.04)
 return events
}
export class GameAudio{
 constructor(settings,report){
  this.prefs=settings
  this.report=report
  this.current='harbor'
  this.serial=0
  this.cache=new Map()
  this.effects=new Set()
  this.music=new Set()
  this.context=null
 }
 unlock(){
  if(document.hidden||(!this.prefs.music&&!this.prefs.effects))return
  try{
   if(!this.context){
    const Context=window.AudioContext||window.webkitAudioContext
    if(!Context)return
    const ctx=this.context=new Context()
    // Unlock on the first touch, including iOS browsers.
    const silent=ctx.createBufferSource()
    silent.buffer=ctx.createBuffer(1,1,ctx.sampleRate)
    silent.connect(ctx.destination)
    silent.start()
   }
   if(this.context.state!=='running')this.context.resume().catch(()=>{})
   if(this.prefs.music&&!this.started)this.score()
  }catch{this.warn()}
 }
 warn(){
  if(!this.warned)this.report('Audio unavailable. Check your connection and tap to retry.')
  this.warned=true
 }
 load(name){
  if(!this.cache.has(name)){
   const promise=fetch('./assets/audio/'+name+'.mp3').then(r=>{
    if(!r.ok)throw Error('Missing audio')
    return r.arrayBuffer()
   }).then(bytes=>this.context.decodeAudioData(bytes)).catch(()=>{
    this.cache.delete(name);this.warn()
    return null
   })
   this.cache.set(name,promise)
  }
  return this.cache.get(name)
 }
 start(buffer,volume,music,delay,loop=false){
  const ctx=this.context,source=ctx.createBufferSource(),amp=ctx.createGain()
  const group=music?this.music:this.effects
  const voice={source,amp}
  const t=ctx.currentTime+delay
  source.buffer=buffer;source.loop=loop
  if(!music)source.playbackRate.value=.965+Math.random()*.07
  source.connect(amp);amp.connect(ctx.destination)
  amp.gain.setValueAtTime(loop?0:volume,t)
  if(loop)amp.gain.linearRampToValueAtTime(volume,t+.85)
  source.onended=()=>{group.delete(voice);source.disconnect();amp.disconnect()}
  group.add(voice);source.start(t)
 }
 stop(group,duration){
  if(!this.context)return
  const t=this.context.currentTime
  for(const v of group){
   const g=v.amp.gain
   if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t)
   else{const val=g.value;g.cancelScheduledValues(t);g.setValueAtTime(val,t)}
   g.linearRampToValueAtTime(0,t+duration)
   v.source.stop(t+duration+.01)
  }
  group.clear()
 }
 async score(bridge=false){
  const key=this.current,token=++this.serial
  this.started=false
  this.stop(this.music,this.prefs.music ? .45 : .06)
  if(!this.context||!this.prefs.music)return
  this.started=true
  for(const n of themes)if(n!==key)this.cache.delete(n)
  const next=this.load(key)
  let when=this.context.currentTime
  if(bridge){
   const cue=await this.load('age')
   if(token!==this.serial)return
   if(cue){this.start(cue,.35,true,.34);when=this.context.currentTime+3.48}
  }
  const buffer=await next
  if(token!==this.serial)return
  if(!buffer){this.started=false;return}
  const ending=endings.includes(key)
  this.start(buffer,ending ? .44 : key==='one' ? .26 : .21,true,ending ? .42 : Math.max(0,when-this.context.currentTime),!ending)
 }
 async effect(name,delay=0){
  if(!this.prefs.effects||!this.context||document.hidden)return
  const at=this.context.currentTime+delay,token=this.fxSerial
  const buffer=await this.load(name)
  if(!buffer||!this.prefs.effects||document.hidden||token!==this.fxSerial||this.context.currentTime>at+.8)return
  this.start(buffer,weights[name]??.35,false,Math.max(0,at-this.context.currentTime))
 }
 set(key,value){
  this.prefs[key]=value
  if(key==='music'){if(value)this.unlock();else this.score()}
  if(key==='effects'){
   this.fxSerial=(this.fxSerial||0)+1
   if(value){this.unlock();this.effect('flip')}else this.stop(this.effects,.035)
  }
 }
 scene(previous,next,seat){
  const current=themeFor(next,seat)
  if(this.current!==current){
   this.current=current
   this.score(!!next&&!next.win&&previous?.id===next.id&&previous.age!==next.age)
  }
  for(const [name,delay] of changes(previous,next))this.effect(name,delay)
 }
 visibility(){
  if(!this.context)return
  if(document.hidden)this.context.suspend().catch(()=>{})
  else this.unlock()
 }
}
