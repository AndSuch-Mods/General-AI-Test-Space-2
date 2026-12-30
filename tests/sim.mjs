import {changes} from '../sound.js'
import assert from 'node:assert/strict'
import {create,step,legal,computer,actor,perspective,score,open,price,remaining,layout} from '../engine.js'
import {decks} from '../cards.js'
assert.deepEqual(decks.map(x=>x.length),[0,23,23,20])
let seed=83453
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const games=Number(process.argv[2]||64),wins={},seen=new Set()
let moves=0
for(let j=0;j<games;j++){
 let s=create({pantheon:!!(j&1),agora:!!(j&2),level:j%3})
 while(!s.win){
  const i=actor(s),a=legal(s),snap=perspective(s,i)
  if(s.queue[0])seen.add(s.queue[0].k)
  assert.deepEqual(legal(snap),a)
  assert(snap.board.every(t=>!t.hidden||!t.name))
  assert(!snap.reserve&&!snap.decks&&!snap.conspiracies)
  assert(s.players.every(p=>p.cash>=0&&p.safe>=0&&p.cubes.every(n=>n>=0)&&p.cubes.reduce((x,y)=>x+y,0)<=12))
  assert(s.players[0].built.length+s.players[1].built.length<=7)
  assert(s.rev<280)
  assert(Number.isFinite(score(s,i).Total))
  if(!a.length){console.error(s);throw Error('deadlock')}
  const choice=j%8<4?computer(s):a[Math.floor(Math.random()*a.length)]
  const next=step(s,choice)
  assert.deepEqual(changes(s,next),changes(perspective(s,1),perspective(next,1)))
  s=next
  moves++
 }
 wins[s.win.why]=(wins[s.win.why]||0)+1
}
console.log({games,moves,wins,choices:seen.size})

