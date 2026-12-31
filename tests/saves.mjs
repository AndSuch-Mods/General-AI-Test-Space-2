import assert from 'node:assert/strict'
import {create} from '../engine.js'

// Exercise the actual menu callbacks with disposable device storage.
const data=new Map(),els={},events={}
const put=(key,value)=>data.set('duel3-'+key,JSON.stringify(value))
const get=key=>JSON.parse(data.get('duel3-'+key)??'null')
const node=()=>({
 classList:{add(){},remove(){},toggle(){}},addEventListener(){},querySelector(){},
 replaceChildren(){this.innerHTML=''},innerHTML:'',firstChild:{},value:''
})
globalThis.document={getElementById:id=>els[id]??=node(),body:node(),addEventListener:(e,fn)=>events[e]=fn}
globalThis.location={hash:''}
globalThis.window={innerHeight:790,addEventListener(){}}
globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}
const game=create({first:0})
const history=Array.from({length:7},(_,i)=>({
 id:'past'+i,names:['Player'+i,'Jarvis'],points:[53,40],why:'Points',mode:'solo',i:0,time:Date.now()-i*60000
}))
put('history',history)
put('solo',game)
put('tutorial',create({tutorial:true,first:0}))
put('host',create({mode:'online'}))
put('seat',{id:get('host').id,code:'ABCDEF'})
put('last','solo')
put('prefs',{name:'Player',motion:true})
put('identity','guest-token')
put('local',{...create({mode:'local'}),id:'past6',win:{i:0,why:'Points'}})
const original=[...data]
await import('../app.js')

function tap(label){
 const root=els.layer.innerHTML?els.layer:els.main
 const b=Array.from(root.innerHTML.matchAll(/<button[^>]+data-btn="(\d+)"[^>]*>.*?<\/button>/gs)).find(t=>t[0].includes(label))
 assert.ok(b,'Missing '+label)
 events.click({target:{closest:()=>({dataset:{btn:b[1]}})}})
}
const confirm=()=>tap('class="danger"')
tap('Delete solo duel save')
assert.match(els.layer.innerHTML,/Delete saved game/)
tap('Cancel')
assert.deepEqual([...data],original)
tap('Match history')
tap('Next page')
tap('Delete result for Player6')
tap('Cancel')
assert.match(els.layer.innerHTML,/Player6/)
assert.deepEqual([...data],original)
tap('Delete result for Player6')
confirm()
assert.deepEqual(get('history'),history.slice(0,6))
assert.match(els.layer.innerHTML,/6 completed · 6 solo wins/)
assert.doesNotMatch(els.layer.innerHTML,/Player6|Next page/)
assert.equal(get('local'),null)
assert.deepEqual(get('solo'),game)
assert.equal(get('last'),'solo')
tap('Close')
tap('Saved games')
tap('Delete online duel save')
assert.match(els.layer.innerHTML,/Both players/)
confirm()
assert.equal(get('host'),null)
assert.equal(get('seat'),null)
assert.equal(get('identity'),'guest-token')
assert.ok(get('tutorial'))
assert.deepEqual(get('solo'),game)
tap('Close')
tap('Delete solo duel save')
confirm()
assert.doesNotMatch(els.main.innerHTML,/Resume/)
assert.equal(get('solo'),null)
assert.equal(get('last'),null)
assert.ok(get('tutorial'))
tap('Saved games')
tap('Delete guided game save')
const replacement=create({tutorial:true,first:0})
put('tutorial',replacement)
confirm()
assert.deepEqual(get('tutorial'),replacement)
assert.match(els.toast.textContent,/changed/)
tap('Guided game')
tap('Game menu')
tap('Delete current game')
tap('Cancel')
assert.match(els.layer.innerHTML,/Return to table/)
tap('Delete current game')
confirm()
assert.equal(els.main.className,'home')
assert.equal(get('tutorial'),null)
assert.deepEqual(get('history'),history.slice(0,6))
assert.equal(get('prefs').name,'Player')
tap('Saved games')
assert.match(els.layer.innerHTML,/No unfinished games/)
tap('Close')
tap('Match history')
for(let i=0;i<6;i++){tap('Delete result for Player'+i);confirm()}
assert.deepEqual(get('history'),[])
assert.match(els.layer.innerHTML,/0 completed · 0 solo wins/)
assert.match(els.layer.innerHTML,/Nothing here yet/)
console.log('Single result removal, pagination, cancellation, save isolation, stale confirmations and in-game deletion passed')

// Finish a real move under each main victory condition through the UI.
tap('Close')
for(const [why,card,expect] of [['Points','Theater','Final score'],['Military','Guard Tower','Military · Age II'],['Science','University','Science victory']]){
 const g=create({first:0,names:['Michael','Jarvis']})
 g.age=why==='Military'?2:3;g.phase='play';g.taken=8
 g.board.forEach(t=>t.gone=!!t.id)
 g.board[0].name=card
 if(why==='Military')g.military=8
 if(why==='Science')g.players[0].city=['Workshop','Apothecary','Scriptorium','Pharmacist','Academy','School']
 put('last','solo');put('solo',g)
 tap('Saved games');tap('Solo duel');tap(' available');tap('Build ')
 const screen=els.main.innerHTML
 assert.ok(screen.includes(expect),expect)
 assert.equal(screen.includes('Blue cards'),why==='Points')
 assert.equal(screen.includes('Age '),why==='Military')
 assert.match(screen,/New game.*Match log.*Share/s)
 assert.doesNotMatch(screen,/Edit/)
 assert.equal(get('history')[0].why,why)
 tap('Match log');assert.match(els.layer.innerHTML,/Michael/);tap('Close')
 tap('New game')
 assert.equal(els.main.className,'setup')
 tap('Main menu');tap('Match history')
 tap('View result for Michael')
 assert.ok(els.main.innerHTML.includes(expect))
 assert.match(els.main.innerHTML,/Share/)
 tap('History');tap('Close')
}
assert.equal(get('history').length,3)
console.log('End-of-match controls, new game, reopening history and three distinct results passed')
