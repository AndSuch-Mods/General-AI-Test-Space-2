import assert from 'node:assert/strict'
import {create,legal,step,actor,perspective,price,layout,score,remaining,unique,open} from '../engine.js'
import {cards} from '../cards.js'
const match=(opts={})=>{let s=create({first:0,...opts});while(s.phase==='draft'||s.queue.length)s=step(s,legal(s)[0]);return s}
let s=match()
assert.deepEqual(s.players.map(p=>p.wonders.length),[4,4])
assert.throws(()=>step(s,['sell',16],1))
assert.throws(()=>step(s,['sell',0]))
assert.equal(s.board.filter(t=>open(s,t)).length,6)
s=step(s,['sell',14]);assert(s.board[9].hidden)
s=step(s,['sell',15]);assert(!s.board[9].hidden)
s.players[1].city=['Shelf Quarry'];assert.equal(price(s,0,'Aqueduct').total,12)
s.players[0].city=['Caravansery','Forum'];assert.equal(price(s,0,'Great Library').total,6)
s.players[0].city=['Stone Reserve'];assert.equal(price(s,0,'Aqueduct').total,3)
s.players[0].city=['Baths'];assert.equal(price(s,0,'Aqueduct').total,0)
s.players[0].city=['Stone Pit'];s.players[0].tokens=['Masonry'];assert.equal(price(s,0,'Aqueduct').total,0)
s=match();s.players[0].city=['Apothecary'];s.board[14].name='School';s.players[0].cash=20
s=step(s,['build',14]);assert.equal(s.queue[0].k,'progress')
s=step(s,legal(s)[0]);assert.equal(s.players[0].tokens.length,1);assert.equal(actor(s),1)
s=match();s.players[0].city=['Workshop','Apothecary','Pharmacist','University','Academy'];s.board[14].name='Scriptorium'
s=step(s,['build',14]);assert.equal(s.win.why,'Science')
s=match();s.military=8;s.board[14].name='Guard Tower';s=step(s,['build',14]);assert.equal(s.win.i,0)
s=match();s.military=2;s.board[14].name='Guard Tower';s=step(s,['build',14]);assert.equal(s.players[1].cash,5)
s=match();s.players[0].cash=80;s.players[0].wonders[0]='Sphinx';s=step(s,['wonder',14,'Sphinx']);assert.equal(actor(s),0)
s=match();for(const p of s.players){p.built=p.wonders.slice(0,3);p.cash=40}
s=step(s,legal(s).find(a=>a[0]==='wonder'));assert.equal(remaining(s,1).length,0)
s=match({agora:true});s.board.forEach(t=>t.gone=t.id!==24);s.players[0].plots=[{name:'Turn of Events',ready:true}]
s=step(s,['plot','Turn of Events']);while(s.queue.length)s=step(s,legal(s)[0]);assert.equal(s.age,2);assert.equal(s.phase,'choose')
s=match({agora:true,pantheon:true});s.players[0].plots=[{name:'Coup',ready:true}]
const v=perspective(s,1)
assert(!v.players[0].plots[0].name&&!v.second&&!v.reserve)
s.age=3;layout(s);assert.equal(s.board.length,23)
assert.equal(s.board.filter(x=>cards[x.name].type==='temple').length,3)
s=match();s.age=3;layout(s);s.players[1].cash=9;s.board.forEach(t=>t.gone=t.id!==19);s=step(s,['sell',19]);assert.equal(s.win.i,null)
console.log('Rule and privacy checks passed')
