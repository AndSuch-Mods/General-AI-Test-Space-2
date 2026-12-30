import assert from 'node:assert/strict'
import {changes,themeFor,GameAudio} from '../sound.js'
import {create,legal,step,perspective} from '../engine.js'
import {readFileSync,readdirSync} from 'node:fs'

const media=readdirSync('assets/audio')
const worker=readFileSync('sw.js','utf8')
assert.equal(media.length,21)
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
 createBuffer(){return null}
 createBufferSource(){return {connect(){},disconnect(){},playbackRate:{},start(t){if(this.buffer)played.push([this.buffer,t,this.loop])},stop(){}}}
 createGain(){return {gain:{setValueAtTime(){},cancelScheduledValues(){},linearRampToValueAtTime(){}},connect(){},disconnect(){}}}
 suspend(){this.state='suspended';return Promise.resolve()}
 resume(){this.state='running';return Promise.resolve()}
 async decodeAudioData(name){return name}
}
global.window={AudioContext:Context}
global.fetch=async url=>({ok:media.includes(url.split('/').at(-1)),arrayBuffer:async()=>url.split('/').at(-1).slice(0,-4)})
const audio=new GameAudio({music:true,effects:true},msg=>assert.fail(msg))
audio.unlock();audio.unlock();await flush()
assert.deepEqual(played,[['harbor',0,true]])
audio.scene(null,s,0);await flush()
assert.equal(played.at(-1)[0],'one')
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
assert(played.find(([n,t])=>n==='two'&&t>=3))
audio.scene(b,{...b,age:3},0);audio.set('music',false);await flush()
assert(!played.find(([n])=>n==='three'))
document.hidden=true;audio.visibility()
assert.equal(audio.context.state,'suspended')
document.hidden=false;audio.visibility()
assert.equal(audio.context.state,'running')
console.log('Music, effects, transition timing, duplicate events, independent switches and suspension passed')
