import assert from 'node:assert/strict'
import {changes,themeFor,GameAudio,tracks,rotations} from '../sound.js'
import {create,legal,step,perspective} from '../engine.js'
import {readFileSync,readdirSync} from 'node:fs'

const media=readdirSync('assets/audio')
const worker=readFileSync('sw.js','utf8')
assert.equal(media.length,26)
for(const name of media)assert(worker.includes("'"+name.slice(0,-4)+"'"))
const game=create({first:0})
assert.equal(themeFor(null,0),'harbor')
assert.equal(themeFor(game,0),'one')
assert.deepEqual(changes(null,game),[['start',0]])
let s=game
while(s.phase==='draft')s=step(s,legal(s)[0])
s.board[14].name='Logging Camp'
const log=step(s,['build',14])
assert.deepEqual(changes(s,log).map(x=>x[0]),['coins','stone'])
assert.deepEqual(changes(log,log),[])
const sold=step(log,['sell',15])
assert.deepEqual(changes(log,sold).map(x=>x[0]),['collect','flip'])
assert.deepEqual(changes(perspective(log,1),perspective(sold,1)),changes(log,sold))
s.players[0].wonders=['Sphinx']
s.players[0].cash=40
const built=step(s,['wonder',14,'Sphinx'])
assert.deepEqual(changes(s,built).map(x=>x[0]),['coins','wonder'])
s.military=2;s.board[14].name='Guard Tower'
const attack=step(s,['build',14])
assert.deepEqual(changes(s,attack).map(x=>x[0]),['shield','raid'])
s.military=8
const won=step(s,['build',14])
assert.equal(themeFor(won,0),'victory')
assert.equal(themeFor(won,1),'farewell')

const played=[]
const flush=()=>new Promise(done=>setImmediate(done))
global.document={hidden:false}
class Context{
 state='running'
 currentTime=0
 sampleRate=44100
 createBufferSource(){return {connect(){},disconnect(){},playbackRate:{},start(t){if(this.buffer)played.push([this.buffer.name,t,this.loop])},stop(t){this.stopped=t}}}
 createGain(){return {gain:{value:1,events:[],setValueAtTime(v,t){this.events.push(['set',v,t])},cancelScheduledValues(t){this.events.push(['cancel',t])},linearRampToValueAtTime(v,t){this.events.push(['ramp',v,t])}},connect(){},disconnect(){}}}
 suspend(){this.state='suspended';return Promise.resolve()}
 resume(){this.state='running';return Promise.resolve()}
 async decodeAudioData(name){return {name,duration:60}}
}
global.window={AudioContext:Context}
global.fetch=async url=>({ok:media.includes(url.split('/').at(-1)),arrayBuffer:async()=>url.split('/').at(-1).slice(0,-4)})
const audio=new GameAudio({music:true,effects:true},msg=>assert.fail(msg))
audio.unlock();audio.unlock();await flush()
assert.deepEqual(played,[['cove',0,false]])
const oldMenu=[...audio.music][0]
const prefs={music:true,effects:false}
const radio=new GameAudio(prefs,msg=>assert.fail(msg))
radio.unlock();await flush()
const finish=async()=>{const voice=[...radio.music][0];voice.source.onended();await flush()}
for(const name of rotations.harbor){
 assert.equal(radio.track,name)
 assert.equal(radio.music.size,1)
 assert.equal([...radio.cache.keys()].filter(k=>tracks[k]).length,1)
 await finish()
}
assert.equal(radio.track,'cove')
const resumeMusic=new GameAudio(prefs,msg=>assert.fail(msg),()=>{},radio.positions)
resumeMusic.unlock();await flush()
assert.equal(resumeMusic.track,'terrace')
radio.skip();await flush();assert.equal(radio.track,'terrace')
radio.skip('citadel');await flush();assert.equal(radio.track,'citadel')
const fading=[...radio.music][0]
radio.set('music',false);fading.source.onended();await flush()
assert.equal(radio.music.size,0)
assert.equal(radio.track,null)
for(const list of Object.values(rotations)){
 assert.equal(new Set(list).size,5)
 assert(list.every(n=>tracks[n]&&media.includes(n+'.mp3')))
}
audio.scene(null,s,0);await flush()
oldMenu.source.onended();await flush()
assert.equal(played.at(-1)[0],'grove')
audio.set('effects',false)
await audio.effect('tap')
assert.equal(audio.effects.size,0)
assert.equal(audio.music.size,1)
audio.set('music',false)
audio.set('effects',true)
await flush()
assert.equal(audio.effects.size,1)
assert.equal(audio.music.size,0)
audio.set('music',true);await flush()
s.board.forEach(t=>t.gone=t.id!==14)
const b=step(s,['sell',14])
audio.scene(s,b,0);await flush()
assert(played.find(([n])=>n==='age'))
assert(played.find(([n,t])=>n==='forum'&&t>=3))
audio.scene(b,{...b,age:3},0);audio.set('music',false);await flush()
assert.equal(audio.music.size,0)
console.log('Music, effects, transition timing, duplicate events and independent switches passed')
const disabled=new GameAudio({music:false,effects:false},assert.fail)
disabled.unlock()
assert.equal(disabled.context,null)
const start=new GameAudio({music:true,effects:true},assert.fail)
start.restore();start.pause();start.restore();await flush()
assert.equal(start.context,null)
start.unlock();start.unlock();await flush()
assert.equal(start.music.size,1)
start.scene(null,game,0);await flush()
assert.ok(start.effects.size)
const inFlight=start.effect('coins')
start.scene(game,null,0)
await inFlight;await flush()
assert.equal(start.effects.size,0)
assert.equal(played.at(-1)[0],'terrace')
assert.ok(played.at(-1)[1]>=.5)
class Restricted extends Context {
 state='suspended'
 resume(){return this.touched?super.resume():Promise.reject(Error('Gesture required'))}
}
window.AudioContext=Restricted
const waitForInput=new GameAudio({music:true,effects:true},assert.fail)
waitForInput.unlock();await flush()
assert.equal(waitForInput.music.size,0)
waitForInput.context.touched=true
waitForInput.unlock();await flush()
assert.equal(waitForInput.music.size,1)
console.log('Silent launch, saved mute, gesture retry and quiet menu exit passed')

// Blur can arrive before visibilitychange. No swoosh, coin or fanfare
// should survive a Home gesture, even when decode completes on return.
const sleep=ms=>new Promise(done=>setTimeout(done,ms))
window.AudioContext=Context
const app=new GameAudio({music:true,effects:true},assert.fail)
app.unlock();await flush()
const song=[...app.music][0]
await app.effect('tap')
await app.effect('flip',.3)
const [tap,flip]=[...app.effects]
const pending=app.effect('coins')
const count=played.length
app.pause()
document.hidden=true
app.pause()
app.restore()
assert.equal(app.paused,true)
assert.equal(app.effects.size,0)
assert.equal(tap.source.stopped,.035+.01)
assert.equal(flip.source.stopped,0)
assert.deepEqual(app.output.gain.events.at(-1),['ramp',0,.025])
assert.equal(app.context.state,'running')
await sleep(110)
assert.equal(app.context.state,'suspended')
document.hidden=false
app.restore();app.restore()
await pending;await flush()
assert.equal(app.context.state,'running')
assert.deepEqual(app.output.gain.events.slice(-3),[['set',0,0],['set',0,.1],['ramp',1,.4]])
assert.equal(played.length,count)
assert.equal([...app.music][0],song)

// Reopen before the suspend timer fires, then while suspend is in flight.
app.pause();app.restore()
await sleep(110)
assert.equal(app.context.state,'running')
let suspend
app.context.suspend=()=>new Promise(done=>{suspend=()=>{app.context.state='suspended';done()}})
app.pause();await sleep(110)
app.restore();suspend();await flush()
assert.equal(app.context.state,'running')
assert.equal(played.length,count)

app.scene(s,b,0);await flush()
const [ageCue]=app.cues
assert.ok(ageCue)
app.pause();app.restore();await flush()
assert.equal(ageCue.source.stopped,0)
assert.equal(app.cues.size,0)
app.scene(b,won,0)
app.pause();app.restore();await flush()
assert.equal(app.cues.size,0)
assert.ok(!played.some(([n])=>n==='victory'))
app.pause()
app.scene(won,{...won,mode:'solo',win:{...won.win,i:1}},0)
app.restore();await flush()
assert.ok(!played.some(([n])=>n==='farewell'))
console.log('Background fade, pending effects, short cues and rapid returns passed')
