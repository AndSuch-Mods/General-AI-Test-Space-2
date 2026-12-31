// The browser owns playback. The host sends only game state to the other seat.
import {actor,funds} from './engine.js'
import {cards} from './cards.js'
const themes=['harbor','one','two','three']
export const tracks={
 cove:'Morning cove',terrace:'Marble terrace',harbor:'Harbor lights',
 grove:'Olive grove',forum:'The forum',citadel:'The citadel',
 one:'First settlement',two:'Trade winds',three:'Last light'
}
// Each setting keeps its own place when returning from a game or menu.
export const rotations={
 harbor:['cove','terrace','harbor','grove','one'],
 one:['grove','one','cove','terrace','harbor'],
 two:['forum','two','grove','harbor','cove'],
 three:['citadel','three','forum','terrace','two']
}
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
 constructor(settings,report,onTrack=()=>{},positions={}){
  this.onTrack=onTrack
  this.positions={...positions}
  this.track=null
  this.recent=[]
  this.prefs=settings
  this.report=report
  this.current='harbor'
  this.serial=0
  this.cache=new Map()
  this.effects=new Set()
  this.music=new Set()
  this.cues=new Set()
  this.context=null
  this.paused=false
 }
 // Only taps and keyboard input can create the first audio session.
 unlock(){
  if(document.hidden||(!this.prefs.music&&!this.prefs.effects))return
  try{
   if(!this.context){
    const Context=window.AudioContext||window.webkitAudioContext
    if(!Context)return
    this.context=new Context()
    this.output=this.context.createGain()
    this.output.connect(this.context.destination)
   }
   if(this.paused)this.restore()
   else this.play()
  }catch{this.warn()}
 }
 play(){
  const ctx=this.context
  if(this.paused||document.hidden||(!this.prefs.music&&!this.prefs.effects))return
  const ready=()=>{
   if(ctx.state==='running'&&!this.paused&&!document.hidden&&this.prefs.music&&!this.started)this.score()
  }
  if(ctx.state==='running')ready()
  else ctx.resume().then(ready).catch(()=>{}) // Retry on the next gesture if interrupted.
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
 start(buffer,volume,music,delay,finished=null){
  const ctx=this.context,source=ctx.createBufferSource(),amp=ctx.createGain()
  const group=finished?this.music:music?this.cues:this.effects
  const t=ctx.currentTime+delay
  const voice={source,amp,t}
  source.buffer=buffer;source.loop=false
  if(!music)source.playbackRate.value=.965+Math.random()*.07
  source.connect(amp);amp.connect(this.output)
  amp.gain.setValueAtTime(finished?0:volume,t)
  if(finished){
   amp.gain.linearRampToValueAtTime(volume,t+(this.current==='harbor'?2.2:.85))
   amp.gain.setValueAtTime(volume,t+buffer.duration-1.6)
   amp.gain.linearRampToValueAtTime(0,t+buffer.duration)
  }
  source.onended=()=>{group.delete(voice);source.disconnect();amp.disconnect();finished?.()}
  group.add(voice);source.start(t)
 }
 stop(group,duration){
  if(!this.context)return
  const t=this.context.currentTime
  for(const v of group){
   if(v.t>t){v.source.stop(t);continue}
   const g=v.amp.gain
   if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t)
   else{const val=g.value;g.cancelScheduledValues(t);g.setValueAtTime(val,t)}
   g.linearRampToValueAtTime(0,t+duration)
   v.source.stop(t+duration+.01)
  }
  group.clear()
 }
 pick(){
  const list=rotations[this.current]
  const start=this.positions[this.current]
  const offset=Number.isInteger(start)&&start>=0&&start<list.length?start:0
  for(let i=0;i<list.length;i++){
   const j=(offset+i)%list.length
   if(this.recent.includes(list[j]))continue
   return list[j]
  }
  return list[offset]
 }
 skip(name){
  if(!this.prefs.music||!rotations[this.current]||!this.context)return
  if(name&&!Object.hasOwn(tracks,name))return
  if(name===this.track)return
  this.score(false,name)
 }
 async score(bridge=false,selected=null){
  const key=this.current,token=++this.serial
  this.started=false
  this.stop(this.music,this.prefs.music ? .45 : .06)
  this.stop(this.cues,.035)
  this.track=null
  const ending=endings.includes(key)
  if(this.paused||document.hidden){this.started=ending;return}
  if(!this.context||!this.prefs.music||this.context.state!=='running')return
  this.started=true
  const name=ending?key:selected||this.pick()
  // Drop old decoded music to keep iPhone memory bounded. Effects stay hot.
  for(const n of Object.keys(tracks))if(n!==name)this.cache.delete(n)
  const next=this.load(name)
  let when=this.context.currentTime+(key==='harbor'&&this.returning ? .55 : 0)
  this.returning=false
  if(bridge){
   const cue=await this.load('age')
   if(token!==this.serial)return
   if(cue){this.start(cue,.35,true,.34);when=this.context.currentTime+3.48}
  }
  const buffer=await next
  if(token!==this.serial)return
  if(!buffer){this.started=false;return}
  if(ending){this.start(buffer,.44,true,.42);return}
  const index=rotations[key].indexOf(name)
  if(index>=0)this.positions[key]=(index+1)%rotations[key].length
  this.track=name
  this.recent=[name,...this.recent].slice(0,3)
  const level=(key==='harbor' ? .155 : .20)*(name==='one'?1.17:1)
  this.start(buffer,level,true,Math.max(0,when-this.context.currentTime),()=>{
   if(token!==this.serial||!this.prefs.music)return
   if(this.paused||document.hidden){this.started=false;return}
   this.score()
  })
  this.onTrack(name,this.positions)
 }
 async effect(name,delay=0){
  if(!this.prefs.effects||!this.context||this.paused||document.hidden)return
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
 silenceEffects(){
  this.fxSerial=(this.fxSerial||0)+1
  this.stop(this.effects,.035)
 }
 scene(previous,next,seat){
  if(previous&&!next){
   this.silenceEffects()
   this.returning=true
  }
  const current=themeFor(next,seat)
  if(this.current!==current){
   this.current=current
   this.score(!!next&&!next.win&&previous?.id===next.id&&previous.age!==next.age)
  }
  for(const [name,delay] of changes(previous,next))this.effect(name,delay)
 }
 pause(){
  const ctx=this.context
  if(!ctx||this.paused)return
  this.paused=true
  this.silenceEffects()
  this.stop(this.cues,.035)
  // Discard pending jingles and decodes. An existing song keeps its position.
  if(!this.track){
   this.serial++
   this.started=endings.includes(this.current)
  }
  const g=this.output.gain,t=ctx.currentTime
  const level=g.value
  g.cancelScheduledValues(t)
  g.setValueAtTime(level,t)
  g.linearRampToValueAtTime(0,t+.025)
  // Suspending freezes the audio clock, including any unfinished fade.
  this.suspendTimer=setTimeout(async()=>{
   if(!this.paused)return
   await ctx.suspend().catch(()=>{})
   if(!this.paused&&ctx.state==='suspended')this.play()
  },80)
 }
 restore(){
  if(!this.paused||document.hidden)return
  this.paused=false
  clearTimeout(this.suspendTimer)
  // iOS may have interrupted audio before the fade finished. Start silent
  // while previously scheduled stops drain, then bring the song back.
  const g=this.output.gain,t=this.context.currentTime
  g.cancelScheduledValues(t)
  g.setValueAtTime(0,t)
  g.setValueAtTime(0,t+.1)
  g.linearRampToValueAtTime(1,t+.4)
  this.play()
 }
}
