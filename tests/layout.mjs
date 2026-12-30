import assert from 'node:assert/strict'
import {create,layout,legal,open,step,alignMiddle,perspective} from '../engine.js'

// Each number is a horizontal position in card widths. Base rules p. 20,
// Agora p. 8. The middle row of the base game has a full card's gap.
const base=[[1,2],[.5,1.5,2.5],[0,1,2,3],[.5,2.5],[0,1,2,3],[.5,1.5,2.5],[1,2]]
const senate=[[1.5,2.5],[1,2,3],[.5,1.5,2.5,3.5],[0,1,2,3,4],[.5,1.5,2.5,3.5],[1,2,3],[1.5,2.5]]
const sells=s=>legal(s).filter(([kind])=>kind==='sell').map(([,id])=>id)
for(const agora of [false,true])for(const pantheon of [false,true]){
 const s=create({agora,pantheon,first:0})
 s.phase='play'
 for(const age of [1,2,3]){
  if(age>1){s.age=age;layout(s)}
  const original=structuredClone(s)
  alignMiddle(s)
  assert.deepEqual(s,original)
  if(age!==3)continue
  const rows=agora?senate:base
  assert.deepEqual(s.board.map(t=>[t.row,t.x,t.hidden]),rows.flatMap((line,row)=>line.map(x=>[row,x,row%2===1])))
  for(const view of [s,perspective(s,1)])assert.deepEqual(sells(view),agora?[21,22]:[18,19])
  if(agora)continue
  for(const id of [6,8])assert.throws(()=>step(s,['sell',id]),/no longer available/)
  for(const [first,edge,outer,other,inner,mid,pair] of [
   [18,15,11,19,12,9,[5,6]],[19,17,14,18,13,10,[7,8]]
  ]){
   let match=s
   for(const id of [first,edge,outer,other,16])match=step(match,['sell',id])
   assert.ok(match.board[mid].hidden)
   assert.ok(!open(match,match.board[mid]))
   match=step(match,['sell',inner])
   assert.ok(!match.board[mid].hidden)
   assert.ok(sells(match).includes(mid))
   match=step(match,['sell',mid])
   assert.deepEqual(sells(match).filter(x=>x>=5&&x<=8),pair)
   // Resuming a partially played old match must not redeal or undo moves.
   const old=structuredClone(match)
   old.board[9].x=0;old.board[10].x=2
   alignMiddle(old)
   assert.deepEqual(old,match)
  }
 }
}
console.log('Age III layouts, both reveal paths, guest moves and legacy positions passed')
