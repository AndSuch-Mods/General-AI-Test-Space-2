import {score} from './engine.js'
import {esc,age} from './draw.js'
import {icons,laurel,medal} from './result-art.js'

const categories=[
 ['Civilian','Blue cards'],['Science','Green cards'],['Commerce','Yellow cards'],
 ['Guilds','Guilds'],['Wonders','Wonders'],['Progress','Progress tokens'],
 ['Treasury','Coin points'],['Military','Military points'],['Senate','Senate'],
 ['Temples','Grand temples'],['Divinities','Divinities']
]

// The scorecard never needs the deck, private choices, log or network details.
export function record(s,time=Date.now()){
 const h={id:s.id,time,mode:s.mode,names:s.players.map(p=>p.name),...s.win}
 if(h.why==='Military')h.age=s.age
 if(h.why==='Points'||h.why==='Civilian tiebreak'){
  h.scores=[score(s,0),score(s,1)]
  h.points=h.scores.map(v=>v.Total)
  h.coins=s.players.map(p=>p.cash)
  h.pantheon=s.pantheon
 }
 return h
}

export function label(h){
 if(h.why==='Military')return 'Military'+(age(h.age)?' · Age '+age(h.age):'')
 if(h.why==='Science'||h.why==='Simultaneous science')return 'Science'
 if(h.why==='Political control')return 'Political control'
 return 'Points'
}

// One description drives both the live screen and the PNG. Older history
// records may only have totals, or no military age. Never infer missing data.
export function result(h){
 const names=h.names,winner=h.i,kind=label(h)
 const win=winner==null?'Draw':names[winner]+' wins'
 const base={names,winner,kind,opponent:winner==null?names.join(' · '):'Against '+names[1-winner],summary:win}
 if(kind!=='Points'){
  const [type,title,reason]=h.why==='Military'?
   ['military','Military victory','Reached the opposing capital']:
   h.why==='Political control'?['senate','Political victory','Controlled all six Senate chambers']:
   winner==null?['science','Science draw','Both cities collected six science symbols']:
   ['science','Science victory','Collected six different science symbols']
  return {...base,type,title,reason}
 }
 const totals=h.points,margin=Math.abs(totals[0]-totals[1])
 const summary=winner==null?'Shared victory':!margin?win+' on blue card points.':win+' by '+margin+(margin===1?' point.':' points.')
 const rows=[]
 if(h.scores)categories.forEach(([key,name],j)=>{
  if(!(key in h.scores[0])||key==='Guilds'&&h.pantheon)return
  const values=h.scores.map(v=>v[key])
  let notes=null
  if(key==='Treasury')notes=h.coins.map(n=>n+(n===1?' coin left':' coins left'))
  if(key==='Military')notes=values.map(v=>({2:'1–2 spaces',5:'3–5 spaces',10:'6–8 spaces'})[v]||'')
  rows.push({name,values,notes,glyph:icons[j]})
 })
 return {...base,type:'points',totals,summary,rows}
}

export function resultView(r,actions){
 const {names,winner,kind,summary,rows,totals}=r
 const heading=rows?'Final score':'Final result'
 const laurels='<div class="champion">'+laurel+'<span>'+esc(summary)+'</span>'+laurel+'</div>'
 const hero='<div class="resultHero"><img alt="" src="./assets/temple.webp"><div>7 WONDERS DUEL</div><h1>'+heading+'</h1><span>'+esc(kind)+'</span></div>'
 const body=rows?
  '<div class="breakdown'+(rows.length>8?' expanded':'')+(rows.length?'':' archived')+'" role="table" aria-label="Final points">'+
  '<div class="scoreHeading" role="row"><span role="columnheader">Points</span>'+names.map(n=>'<b role="columnheader" class="'+(n.length>9?'longName':'')+'">'+esc(n)+'</b>').join('')+'</div>'+
  rows.map(({name,glyph,values,notes})=>'<div role="row" class="'+(notes?'details':'')+'"><span role="rowheader">'+glyph+name+'</span>'+
   values.map((v,i)=>'<span role="cell">'+v+(notes?'<small>'+notes[i]+'</small>':'')+'</span>').join('')+'</div>').join('')+
  '<div role="row" class="scoreTotal"><b role="rowheader">Total</b>'+totals.map((v,i)=>'<b role="cell" class="'+(winner===i?'best':'')+'">'+v+'</b>').join('')+'</div></div>'+
  (rows.length?'':'<div class="oldResult">Only totals were saved for this match.</div>')+laurels:
  '<div class="honor"><div class="insignia">'+medal(r.type)+'</div><h2>'+r.title+'</h2><div>'+r.reason+'</div></div><div class="victor">'+laurels+'<div>'+esc(r.opponent)+'</div></div>'
 return '<section class="results '+(rows?'tally':'instant')+'">'+hero+body+'<nav class="resultActions">'+actions+'</nav></section>'
}
