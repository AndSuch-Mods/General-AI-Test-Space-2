import assert from 'node:assert/strict'
import {create,perspective,score,step} from '../engine.js'
import {record,result,resultView} from '../result.js'
import {sendPicture} from '../picture.js'

const names=['Player One','Player Two']
const last=(card,age=3,expansions={})=>{
 const s=create({first:0,names,...expansions})
 s.age=age;s.phase='play';s.taken=8
 s.board.forEach((t,i)=>{t.gone=i!==0})
 Object.assign(s.board[0],{hidden:false,name:card})
 return s
}
const finish=s=>step(s,['build',0])
const view=s=>resultView(result(record(s)),'')
for(let age=1;age<=3;age++){
 const s=last('Guard Tower',age)
 s.military=8
 const g=finish(s)
 assert.equal(g.win.why,'Military')
 const r=result(record(g))
 assert.equal(r.kind,'Military · Age '+'I'.repeat(age))
 assert.equal(r.title,'Military victory')
 assert.equal(r.summary,'Player One wins')
 assert.equal(r.opponent,'Against Player Two')
 assert.equal(record(g).points,undefined)
 assert.doesNotMatch(view(g),/Total|Blue cards|Final score/)
 assert.deepEqual(record(g,1),record(perspective(g,1),1))
}
const sci=last('University')
sci.players[0].city=['Workshop','Apothecary','Scriptorium','Pharmacist','Academy','School']
const science=finish(sci)
assert.match(view(science),/Science victory/)
assert.doesNotMatch(view(science),/Total|Age |Blue cards/)
const joint={...science,win:{i:null,why:'Simultaneous science'}}
assert.match(view(joint),/Science draw/)
assert.doesNotMatch(view(joint),/undefined|Age |wins/)
const political={...science,win:{i:1,why:'Political control'}}
assert.match(view(political),/Political victory/)
assert.doesNotMatch(view(political),/Total|Age |Blue cards/)
for(const agora of [false,true])for(const pantheon of [false,true]){
 const s=last('Theater',3,{agora,pantheon})
 s.players[0].cash=13
 s.players[1].cash=2
 s.players[0].built=['Colossus']
 s.players[1].tokens=['Philosophy']
 s.military=4
 const g=finish(s),h=record(g),r=result(h)
 assert.equal(h.why,'Points')
 assert.equal(r.rows.length,8+Number(agora)+Number(pantheon))
 assert.equal(r.rows.some(row=>row.name==='Senate'),agora)
 assert.equal(r.rows.some(row=>row.name==='Guilds'),!pantheon)
 assert.equal(r.rows.some(row=>row.name==='Grand temples'),pantheon)
 assert.deepEqual(r.rows[6-(+pantheon)].notes,['13 coins left','2 coins left'])
 assert.deepEqual(r.rows[7-(+pantheon)].notes,['3–5 spaces',''])
 for(const i of [0,1]){
  assert.equal(r.totals[i],score(g,i).Total)
  assert.equal(r.rows.reduce((v,row)=>v+row.values[i],0),r.totals[i])
 }
 assert.deepEqual(record(g,1),record(perspective(g,1),1))
 assert(!h.log&&!h.players&&!h.decks&&!h.board)
 assert.doesNotMatch(view(g),/Age |undefined|NaN/)
 assert.match(view(g),/Final score/)
}
const t=last('Theater')
t.players[1].cash+=9
assert.equal(result(record(finish(t))).summary,'Player One wins on blue card points.')
t.players[1].cash-=9
t.players[1].city.push('Altar')
assert.equal(result(record(finish(t))).summary,'Shared victory')
const legacy={names,i:1,points:[30,31],why:'Points'}
assert.equal(result(legacy).summary,'Player Two wins by 1 point.')
assert.equal(result(legacy).rows.length,0)
const oldMilitary=result({...legacy,why:'Military'})
assert.equal(oldMilitary.kind,'Military')
assert.doesNotMatch(resultView(oldMilitary,''),/Age |31<|Total/)
const special={...legacy,names:['<b>','Lee & Jo']}
assert.match(resultView(result(special),''),/Lee &amp; Jo wins/)
const file=new File(['example'],'Duel.png',{type:'image/png'})
let sent
navigator.share=async data=>{sent=data}
navigator.canShare=()=>false
assert.equal(await sendPicture({file}),false)
assert.equal(sent,undefined)
navigator.canShare=()=>true
const response=sendPicture({file})
assert.deepEqual(sent,{files:[file]}) // synchronous call, within the original gesture
assert.equal(await response,true)
navigator.share=async()=>{throw new DOMException('Cancelled','AbortError')}
assert.equal(await sendPicture({file}),true)
navigator.share=async()=>{throw Error('Files unsupported')}
assert.equal(await sendPicture({file}),false)
console.log('Points, military ages, science, Senate, tiebreaks, guest results, legacy saves and file sharing passed')
