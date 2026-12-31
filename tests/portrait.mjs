import assert from 'node:assert/strict'
import {rotation,verticalTouch,stayUpright} from '../portrait.js'
import {readFileSync} from 'node:fs'
assert.equal(JSON.parse(readFileSync('manifest.webmanifest')).orientation,'portrait-primary')
assert.equal(rotation(402,874,true,'portrait-primary',0),0)
assert.equal(rotation(874,402,true,'landscape-primary',90),-90)
assert.equal(rotation(874,402,true,'landscape-secondary',270),90)
assert.equal(rotation(874,402,true,null,-90),90)
assert.equal(rotation(874,402,false,'landscape-primary',0),0)
assert.equal(rotation(402,300,true,'portrait-primary',0),0) // keyboard
assert.equal(rotation(1024,768,true,'landscape-primary',0),0)
const from={clientX:12,clientY:8},to={clientX:80,clientY:57}
for(const [angle,delta] of [[0,49],[90,-68],[-90,68]])assert.equal(verticalTouch(angle,to)-verticalTouch(angle,from),delta)
const shell={dataset:{}}
const orientation=new EventTarget()
let requested
Object.assign(orientation,{type:'portrait-primary',angle:0,lock:async id=>{requested=id;throw Error('Unsupported')}})
global.document=new EventTarget()
global.window=Object.assign(new EventTarget(),{screen:{orientation,width:402,height:874},innerWidth:402,innerHeight:874,matchMedia:()=>({matches:true})})
stayUpright(shell)
assert.equal(requested,'portrait-primary')
assert.equal(shell.dataset.turn,'0')
// iOS may report an angle before changing the viewport.
window.orientation=-90
window.dispatchEvent(new Event('orientationchange'))
assert.equal(shell.dataset.side,'90')
assert.equal(shell.dataset.turn,'0')
window.orientation=0
window.innerWidth=874;window.innerHeight=402
window.dispatchEvent(new Event('resize'))
assert.notEqual(shell.dataset.turn,'0') // viewport can also change first
orientation.angle=90;orientation.type='landscape-primary'
orientation.dispatchEvent(new Event('change'))
assert.equal(shell.dataset.turn,'-90')
orientation.angle=270;orientation.type='landscape-secondary'
window.dispatchEvent(new Event('resize'))
assert.equal(shell.dataset.turn,'90')
console.log('Portrait fallback, both phone rotations and city swipes passed')
