import {cards as C,resource,progress,decks,wonders,guilds,temples,senators,decrees,plots,gods,myths} from './cards.js'
const R=Object.keys(resource), tokens=Object.keys(progress)
const sum=a=>a.reduce((n,x)=>n+x,0), remove=(a,x)=>{let j=a.indexOf(x);if(j>=0)a.splice(j,1)}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const range=n=>Array.from({length:n},(_,i)=>i)
export const actor=s=>s.queue[0]?.i??s.turn
export const count=(p,type)=>type==='wonder'?p.built.length:p.city.filter(n=>C[n].type===type).length
export const funds=p=>p.cash+p.safe
export const senateOwner=(s,j)=>Math.sign(s.players[0].cubes[j]-s.players[1].cubes[j])===1?0:s.players[1].cubes[j]>s.players[0].cubes[j]?1:-1
export const rules=(s,i,d)=>!!d&&s.agora&&s.senate.some((ch,j)=>senateOwner(s,j)===i&&ch.laws.includes(d))
export const symbols=p=>[...p.city.map(x=>C[x].science),p.tokens.includes('Law')?6:null,p.gods.includes('Ishtar')?6:null,C[p.snake]?.science].filter(x=>x!=null)
export const unique=p=>new Set(symbols(p)).size
export const product=p=>Object.fromEntries(R.map(r=>[r,sum(p.city.map(n=>(C[n].produce||'').split(r).length-1))]))
export const sale=(s,i)=>2+count(s.players[i],'yellow')+(rules(s,i,'Discard bonus')?2:0)
export const remaining=(s,i)=>s.players[i].wonders.filter(n=>!s.players[i].built.includes(n)&&!s.boxed.includes(n))
export const guildScore=(s,g)=>Math.max(...s.players.map(p=>g==='money'?Math.floor(p.cash/3):g==='raw'?count(p,'brown')+count(p,'gray'):g==='wonder'?2*p.built.length:count(p,g)))
export const open=(s,t)=>!t.gone&&!s.board.some(b=>!b.gone&&b.row===t.row+1&&Math.abs(b.x-t.x)<.75)
export const vp=[1,2,3,3,2,1]
export function score(s,i){
 const p=s.players[i],m=s.military*(i?-1:1),has=t=>p.tokens.includes(t)
 const result={Civilian:0,Science:0,Commerce:0,Guilds:0,Wonders:sum(p.built.map(n=>C[n].vp)),Progress:(has('Agriculture')?4:0)+(has('Philosophy')?7:0)+(has('Mathematics')?3*p.tokens.length:0),Treasury:Math.floor(p.cash/3),Military:m>=6?10:m>=3?5:m>0?2:0}
 for(const n of p.city){
  const c=C[n],k={blue:'Civilian',green:'Science',yellow:'Commerce'}[c.type]
  if(k)result[k]+=c.vp
  if(c.guild)result.Guilds+=guildScore(s,c.guild)
 }
 if(s.agora)result.Senate=sum(vp.map((v,j)=>senateOwner(s,j)===i?v:0))
 if(s.pantheon){
  result.Temples=[0,5,12,21][count(p,'temple')]
  result.Divinities=p.safe+(p.gods.includes('Aphrodite')?9:0)
  if(has('Mysticism'))result.Progress+=2*(p.myth.length+p.offer.length)
 }
 result.Total=sum(Object.values(result))
 return result
}
// Search all assignments of flexible resources and rebates, so each can be used only once.
export function price(s,i,n){
 const c=C[n],p=s.players[i],q=s.players[1-i],has=t=>p.tokens.includes(t)
 const simple=(total,why)=>({total,why,trade:0,buy:[]})
 if((c.chain&&(p.city.includes(c.chain)||(rules(s,i,'Shared chains')&&q.city.includes(c.chain))))||(c.myth&&p.myth.includes(c.myth)))return simple(0,'Chain')
 if(['white','black'].includes(c.type))return simple(has('Corruption')?0:count(p,'white')+count(p,'black'),'Senators')
 const own=product(p),opp=product(q),discount=p.city.map(x=>C[x].discount||'').join('')
 const flex=p.city.concat(p.built).map(x=>C[x].flex).filter(Boolean)
 if((c.type==='wonder'&&has('Architecture'))||(c.type==='blue'&&has('Masonry')))flex.push('wcsgp','wcsgp')
 if(c.type==='wonder'&&rules(s,i,'Wonder discount'))flex.push('wcsgp')
 const color=rules(s,i,{red:'Military discount',green:'Study discount',yellow:'Commerce discount'}[c.type])
 const needs=[...c.cost].filter(r=>own[r]--<=0)
 const rate=r=>discount.includes(r)?1:Math.max(1,2+opp[r]-Number(rules(s,i,'wcs'.includes(r)?'Raw trade':'Goods trade')))
 let best={total:Infinity}
 function fit(list,k,coins){
  if(k===flex.length||!list.length){
   const buy=list.map(r=>[r,rate(r)]),trade=sum(buy.map(x=>x[1]))
   if(coins+trade<best.total)best={total:coins+trade,buy,trade,coins}
   return
  }
  fit(list,k+1,coins)
  for(const r of new Set(list))if(flex[k].includes(r)){
   const rest=list.slice();remove(rest,r);fit(rest,k+1,coins)
  }
 }
 if(color){if(c.coins)fit(needs,0,0);flex.push('wcsgp')}
 fit(needs,0,c.coins)
 return (c.chain||c.myth)&&has('Engineering')&&best.total>1?simple(1,'Engineering'):best
}
function pay(p,amount,protectedFirst=false){
 if(amount>funds(p))throw Error('Insufficient coins')
 const safe=protectedFirst?Math.min(p.safe,amount):Math.max(0,amount-p.cash)
 p.cash-=amount-safe;p.safe-=safe
}
function purchase(s,i,n,protectedFirst){
 const k=price(s,i,n),p=s.players[i],q=s.players[1-i]
 pay(p,k.total,protectedFirst);s.paid=k.total
 if(q.tokens.includes('Economy'))q.cash+=k.trade
 if(k.why==='Chain'&&p.tokens.includes('Urbanism'))p.cash+=4
}
// Each of the two middle cards straddles a pair in the row of four.
// Existing matches also store x coordinates, so use this on resume as well.
export function alignMiddle(s){
 if(s.age!==3||s.agora)return
 for(const t of s.board)if(t.row===3)t.x=.5+2*t.col
}
export function layout(s){
 const a=s.age,core=shuffle(decks[a]),pile=core.splice(0,core.length-3)
 s.excluded.push(...core)
 if(a===3)pile.push(...shuffle(s.pantheon?temples:guilds).slice(0,3))
 if(s.agora)pile.push(...s.senators.splice(0,a===3?3:5))
 const shuffled=shuffle(pile)
 const rows=(s.agora?[[3,4,5,6,7],[7,6,5,4,3],[2,3,4,5,4,3,2]]:[[2,3,4,5,6],[6,5,4,3,2],[2,3,4,2,4,3,2]])[a-1]
 const width=Math.max(...rows)
 let id=0
 s.board=rows.flatMap((w,row)=>range(w).map(col=>{
  const name=shuffled[id],x=(width-w)/2+col
  return {id:id++,row,col,x,name,hidden:row%2===1,senator:['white','black'].includes(C[name].type)}
 }))
 alignMiddle(s)
 if(s.pantheon&&a<3){
  const marks=a===1?shuffle([...myths,...myths]):shuffle([2,3,4])
  const places=a===1?(s.agora?[[1,1],[1,3],[3,0],[3,2],[3,5]]:[[1,0],[1,2],[3,0],[3,2],[3,4]]):(s.agora?[[1,0],[1,2],[1,5]]:[[1,0],[1,2],[1,4]])
  places.forEach(([r,c],j)=>s.board.find(t=>t.row===r&&t.col===c).mark=marks[j])
 }
}
function player(name){return {name,cash:7,safe:0,city:[],built:[],wonders:[],tokens:[],cubes:range(6).fill(0),plots:[],gods:[],myth:[],offer:[]}}
export function create({mode='solo',level=1,first=Math.random()<.5?0:1,names=['You','Jarvis'],pantheon=false,agora=false,tutorial=false}={}){
 const coin=shuffle([...tokens.slice(0,10),...(pantheon?tokens.slice(10,13):[]),...(agora?tokens.slice(13):[])])
 const pool=shuffle(wonders.filter(n=>!C[n].pack||({pantheon,agora})[C[n].pack]))
 const laws=shuffle(Object.keys(decrees))
 const s={id:Date.now().toString(36)+Math.random().toString(36).slice(2,8),rev:0,mode,level,first,turn:first,pantheon,agora,tutorial,age:1,phase:'draft',players:names.map(player),draft:pool.slice(0,4),second:pool.slice(4,8),taken:0,queue:[],military:0,raids:[],log:[],board:[],discard:[],progress:coin.slice(0,5),reserve:coin.slice(5),senators:shuffle(senators),excluded:[],boxed:[],materials:{},conspiracies:shuffle(Object.keys(plots)),senate:range(6).map(j=>({laws:[laws[j]],visible:j%2===0})),decks:Object.fromEntries(myths.map(m=>[m,shuffle(gods[m])])),slots:Array(6).fill(null),enki:[],barrier:null}
 layout(s)
 return s
}
function log(s,t){s.log.unshift(t);s.log.length=Math.min(120,s.log.length)}
function finish(s,i,why){
 if(s.win)return
 s.win={i,why};s.phase='over';s.queue=[]
 log(s,i==null?'Draw':s.players[i].name+' wins by '+why.toLowerCase())
}
function enqueue(s,i,k,items,info={}){
 if(!s.win&&items.length)s.queue.push({i,k,items,info})
}
function science(s,i,sym){
 const p=s.players[i]
 if(unique(p)>=6)finish(s,i,'Science')
 else if(sym!=null&&symbols(p).filter(n=>n===sym).length===2)enqueue(s,i,'progress',s.progress.slice())
}
function claim(s,i,n){
 const p=s.players[i]
 p.tokens.push(n);remove(s.progress,n);remove(s.reserve,n)
 if(['Agriculture','Urbanism'].includes(n))p.cash+=6
 if(n==='Law')science(s,i,6)
 log(s,p.name+' claimed '+n)
}
function chamber(s,i,kind,section=null,left=1){
 const p=s.players[i],q=s.players[1-i],items=[]
 if(['senator','place','black'].includes(kind)&&sum(p.cubes)<12)
  for(const n of range(6))if(section==null||Math.floor(n/2)===section)items.push('Place in '+(n+1))
 if(kind==='move'||kind==='senator')for(const n of range(6))if(p.cubes[n])for(const j of [n-1,n+1])if(j>=0&&j<6)items.push('Move '+(n+1)+' → '+(j+1))
 if(kind==='remove')for(const n of range(6))if(q.cubes[n])items.push('Remove from '+(n+1))
 if(kind==='black'&&s.conspiracies.length)items.push('Conspire')
 if(items.length&&kind!=='black')items.push('Skip')
 enqueue(s,i,kind,items,{section,left})
}
function raid(s,i,n){
 if(s.raids.includes(n))return
 s.raids.push(n)
 if(s.agora){if(Math.abs(n)===6)chamber(s,i,'remove');chamber(s,i,'place')}
 else{
  const q=s.players[1-i],loss=Math.min(q.cash,Math.abs(n)===3?2:5)
  q.cash-=loss;log(s,q.name+' lost '+loss+' coins to a raid')
 }
}
function march(s,i,steps){
 const d=i?-1:1,q=s.players[1-i]
 for(let j=0;j<steps&&!s.win;j++){
  if(s.barrier===s.military+d){s.barrier=null;log(s,'Minerva stopped the advance');break}
  s.military+=d
  if(s.players[i].tokens.includes('Poliorcetics'))q.cash=Math.max(0,q.cash-1)
  if([3,6].includes(s.military*d))raid(s,i,s.military)
  if(s.military*d===9)finish(s,i,'Military')
 }
}
function shield(s){return [0,1].find(i=>rules(s,i,'Military shield'))}
function changed(s,old){
 const now=shield(s)
 if(now!==old){if(old!=null)march(s,1-old,1);if(now!=null)march(s,now,1)}
 for(const i of [0,1])if(range(6).every(n=>senateOwner(s,n)===i))finish(s,i,'Political control')
}
function recruit(s,i){
 const items=s.conspiracies.splice(0,2),p=s.players[i]
 if(p.tokens.includes('Organized Crime')||items.length===1)p.plots.push(...items.map(name=>({name})))
 else enqueue(s,i,'choosePlot',items)
}
function influence(s,i,op){
 if(op==='Conspire')return recruit(s,i)
 if(op==='Skip')return
 const old=shield(s),[from,to]=op.match(/\d/g).map(Number).map(x=>x-1),p=s.players[i]
 if(op.startsWith('Remove'))s.players[1-i].cubes[from]--
 else{
  if(to!=null)p.cubes[from]--
  p.cubes[to??from]++;s.senate[to??from].visible=true
 }
 changed(s,old)
}
function takeMark(s,t,i){
 const m=t.mark,p=s.players[i]
 if(!m)return
 delete t.mark
 if(typeof m==='number'){p.offer.push(m);log(s,p.name+' found a '+m+' coin offering')}
 else {p.myth.push(m);enqueue(s,i,'god',s.decks[m].slice(0,2),{myth:m});log(s,p.name+' uncovered '+m+' mythology')}
}
function reveal(s,i){
 for(const t of s.board)if(t.hidden&&open(s,t)){takeMark(s,t,i);t.hidden=false}
}
function build(s,i,n,foundation){
 const p=s.players[i],q=s.players[1-i],c=C[n],wonder=c.type==='wonder'
 log(s,p.name+' built '+n)
 if(wonder){
  p.built.push(n);s.materials[n]=foundation
  if(sum(s.players.map(z=>z.built.length))===7)s.boxed.push(...remaining(s,0),...remaining(s,1))
 }else p.city.push(n)
 p.cash+=c.gain||0
 q.cash=Math.max(0,q.cash-(c.loss||0))
 if(c.shield)march(s,i,c.shield+Number(!wonder&&p.tokens.includes('Strategy')))
 if(c.science!=null)science(s,i,c.science)
 if(s.win)return
 if(c.per)p.cash+=c.n*count(p,c.per)
 if(c.guild&&!['wonder','money'].includes(c.guild))p.cash+=guildScore(s,c.guild)
 if(s.agora){
  const d=({red:'Military',blue:'Civilian',green:'Science',yellow:'Commerce',wonder:'Wonder'})[c.type]
  for(let j=0;j<2;j++)if(rules(s,j,d+' revenue'))s.players[j].cash+=s.age
  if(c.type==='white')chamber(s,i,'senator',c.section,Math.min(3,1+Math.floor(count(p,'blue')/2)+Number(rules(s,i,'Senate actions'))))
  if(c.type==='black'){chamber(s,i,'black');if(rules(s,i,'Conspirator replay'))s.extra=true}
 }
 if(!wonder)return
 if(c.extra||p.tokens.includes('Theology'))s.extra=true
 if(c.destroy)enqueue(s,i,'destroy',q.city.filter(n=>C[n].type===c.destroy))
 if(c.library)enqueue(s,i,'reserve',shuffle(s.reserve).slice(0,3))
 if(c.revive)enqueue(s,i,'revive',s.discard.slice())
 if(c.theater)enqueue(s,i,'theater',myths.filter(m=>s.decks[m].length))
 if(c.curia)enqueue(s,i,'curia',[...p.plots.filter(x=>!x.ready&&!x.used).map(x=>x.name),'Skip'])
 if(c.knossos){chamber(s,i,'place');enqueue(s,i,'moveNext',['Continue'])}
}
function lose(s,i,n,steal=false){
 remove(s.players[i].city,n)
 if(steal)s.players[1-i].city.push(n);else s.discard.push(n)
 if(s.players[1-i].snake===n)delete s.players[1-i].snake
}
function raze(s,i,n,forever){
 const p=s.players[i]
 remove(p.built,n)
 if(forever){remove(p.wonders,n);s.boxed.push(n)}
 else if(s.materials[n])s.discard.push(s.materials[n])
 delete s.materials[n]
 log(s,n+' was dismantled')
}
export function godCosts(s,i,slot){
 const p=s.players[i],g=s.slots[slot]?.name
 if(!g||s.age===1)return []
 const fee=Math.max(0,(i?8-slot:3+slot)*(g==='Gate'?2:1)-(p.built.includes('Sanctuary')?2:0))
 return range(1<<p.offer.length).map(mask=>{
  const used=p.offer.filter((_,j)=>mask>>j&1)
  return {mask,used,cost:Math.max(0,fee-sum(used))}
 })
}
function deities(s,i,items){
 const preview=items.includes('Enki')?shuffle(s.reserve).slice(0,2):[]
 enqueue(s,i,'invokeFree',items,{preview})
}
function divine(s,i,g,preview){
 const p=s.players[i],q=s.players[1-i],ask=(k,items)=>enqueue(s,i,k,items)
 log(s,p.name+' invoked '+g)
 if(g!=='Gate')p.gods.push(g)
 switch(g){
  case 'Gate':deities(s,i,myths.map(m=>s.decks[m][0]).filter(Boolean));break
  case 'Mars':march(s,i,2);break
  case 'Tanit':p.cash+=12;break
  case 'Ishtar':science(s,i,6);break
  case 'Astarte':p.safe+=7;break
  case 'Nisaba':ask('copy',q.city.filter(n=>C[n].science!=null));break
  case 'Hades':ask('revive',s.discard.slice());break
  case 'Enki':if(!preview){preview=s.enki;s.reserve.push(...s.enki);s.enki=[]}ask('reserve',preview);break
  case 'Zeus':ask('zeus',s.board.filter(t=>!t.gone).map(t=>t.id));break
  case 'Baal':ask('steal',q.city.filter(n=>C[n].produce));break
  case 'Ra':ask('takeWonder',remaining(s,1-i));break
  case 'Anubis':ask('dismantle',s.players.flatMap(p=>p.built));break
  case 'Isis':if(s.discard.length)ask('isis',remaining(s,i));break
  case 'Minerva':ask('block',range(19).map(n=>n-9).filter(n=>n!==s.military));break
  case 'Neptune':ask('removeRaid',[-6,-3,3,6].filter(n=>!s.raids.includes(n)));break
 }
}
function plot(s,i,n){
 const p=s.players[i],q=s.players[1-i],ask=(k,items)=>enqueue(s,i,k,items)
 p.plots.find(x=>x.name===n).used=true
 log(s,p.name+' triggered '+n)
 switch(n){
  case 'Blackmail':{const v=Math.ceil(q.cash/2);p.cash+=v;q.cash-=v;break}
  case 'Coup':march(s,i,2);break
  case 'Coercion':{
   const opts=q.city.filter(x=>['blue','green'].includes(C[x].type)&&count(p,C[x].type))
   if(opts.length)ask('swap',opts);else {chamber(s,i,'place');return}break
  }
  case 'Embezzlement':p.cash+=sum(p.cubes);q.cash=Math.max(0,q.cash-sum(q.cubes));break
  case 'Espionage':ask('reserve',s.reserve.slice());break
  case 'Expropriation':case 'Swindle':ask('destroy',q.city.filter(x=>C[x].type===(n==='Swindle'?'yellow':'blue')));break
  case 'Extortion':ask('takeWonder',remaining(s,1-i));break
  case 'Foreclosure':ask('steal',q.city.filter(x=>C[x].produce));break
  case 'Inside Influence':ask('decree',s.senate.flatMap((c,j)=>c.laws.map((x,k)=>(j+1)+' • '+(c.visible?x:'Hidden '+(k+1)))));break
  case 'Obscurantism':ask('obscure',[...s.progress,...q.tokens,...s.reserve]);break
  case 'Political Maneuver':chamber(s,i,'place');enqueue(s,i,'removeNext',['Continue']);break
  case 'Treason':ask('exile',s.excluded.slice());break
  case 'Sabotage':ask('sabotage',q.built.slice());break
  case 'Property Fraud':ask('free',s.board.filter(t=>!t.gone&&t.row===s.board.at(-1).row&&!t.senator).map(t=>t.id));break
  case 'Turn of Events':ask('drop',s.board.filter(t=>open(s,t)).map(t=>t.id));break
 }
 if(['Blackmail','Coercion','Expropriation','Extortion','Inside Influence','Political Maneuver','Swindle','Turn of Events'].includes(n))ask('moveNext',['Continue'])
}
function resolve(s,x){
 const {i,k,items,info:d}=s.queue.shift(),later=s.queue.splice(0),p=s.players[i],q=s.players[1-i]
 const ask=(k,it,info)=>enqueue(s,i,k,it,info)
 switch(k){
  case 'reserve':case 'progress':claim(s,i,x);break
  case 'destroy':case 'steal':lose(s,1-i,x,k==='steal');break
  case 'exile':case 'revive':remove(k==='exile'?s.excluded:s.discard,x);build(s,i,x);break
  case 'god':ask('slot',range(6).filter(j=>!s.slots[j]),{god:x,myth:d.myth});break
  case 'slot':s.slots[x]={name:d.god,owner:i,myth:d.myth};remove(s.decks[d.myth],d.god);break
  case 'theater':deities(s,i,s.decks[x].slice());if(s.queue.length)s.queue[0].info.myth=x;break
  case 'invokeFree':{
   const m=myths.find(m=>s.decks[m].includes(x))
   remove(s.decks[m],x);divine(s,i,x,d.preview)
   if(d.myth&&s.decks[m].length>1)ask('reorder',s.decks[m].slice(),{myth:m})
   break
  }
  case 'reorder':remove(s.decks[d.myth],x);s.decks[d.myth].unshift(x);break
  case 'copy':p.snake=x;science(s,i,C[x].science);break
  case 'takeWonder':remove(q.wonders,x);p.wonders.push(x);break
  case 'dismantle':case 'sabotage':raze(s,p.built.includes(x)?i:1-i,x,k==='sabotage');break
  case 'isis':ask('foundation',s.discard.slice(),{name:x});break
  case 'foundation':remove(s.discard,x);build(s,i,d.name,x);break
  case 'block':s.barrier=x;break
  case 'removeRaid':s.raids.push(x);ask('useRaid',[-6,-3,3,6].filter(n=>!s.raids.includes(n)));break
  case 'useRaid':raid(s,i,x);break
  case 'zeus':case 'free':case 'drop':case 'again':{
   if(x==='Skip')break
   const t=s.board[x];takeMark(s,t,i);t.gone=true
   if(k==='free')build(s,i,t.name);else s.discard.push(t.name)
   reveal(s,i)
   if(k==='drop'){const opts=s.board.filter(t=>open(s,t)).map(t=>t.id);if(opts.length)ask('again',opts.concat('Skip'))}
   break
  }
  case 'moveNext':chamber(s,i,'move');break
  case 'removeNext':chamber(s,i,'remove');break
  case 'place':case 'remove':case 'move':case 'black':case 'senator':
   influence(s,i,x)
   if(k==='senator'&&x!=='Skip'&&d.left>1)chamber(s,i,k,d.section,d.left-1)
   break
  case 'choosePlot':p.plots.push({name:x});ask('returnPlot',['Top','Bottom'],{other:items.find(y=>y!==x)});break
  case 'returnPlot':s.conspiracies[x==='Top'?'unshift':'push'](d.other);break
  case 'curia':if(x!=='Skip')plot(s,i,x);break
  case 'swap':ask('give',p.city.filter(n=>C[n].type===C[x].type),{take:x});break
  case 'give':{
   p.city[p.city.indexOf(x)]=d.take;q.city[q.city.indexOf(d.take)]=x
   if(p.snake===d.take)delete p.snake
   if(q.snake===x)delete q.snake
   if(unique(p)>=6&&unique(q)>=6)finish(s,null,'Simultaneous science')
   else {science(s,i,C[d.take].science);science(s,1-i,C[x].science)}
   break
  }
  case 'decree':{
   const from=+x[0]-1,ch=s.senate[from],n=x.split(' • ')[1]
   ask('dest',range(6).filter(x=>x!==from),{from,law:ch.visible?n:ch.laws[+n.split(' ')[1]-1]});break
  }
  case 'dest':{
   const ch=s.senate[d.from],old=shield(s)
   remove(ch.laws,d.law);s.senate[x].laws.push(d.law)
   if(ch.visible)s.senate[x].visible=true
   changed(s,old);break
  }
  case 'obscure':for(const a of [s.reserve,s.progress,q.tokens])remove(a,x);break
  default:throw Error('Unrecognized choice')
 }
 if(!s.win)s.queue.push(...later)
}
function advance(s){
 if(s.win)return
 while(s.queue.length){
  const t=s.queue[0]
  if(t.k==='god')t.items=s.decks[t.info.myth].slice(0,2)
  if(t.k==='progress')t.items=s.progress.slice()
  if(t.items.length)return
  s.queue.shift()
 }
 if(s.phase!=='play'||(!s.endTurn&&!s.board.every(t=>t.gone)))return
 reveal(s,s.turn)
 if(s.queue.length||s.win)return
 s.endTurn=false
 if(s.board.every(t=>t.gone)){
  if(s.age===3){
   const [a,b]=[0,1].map(i=>score(s,i)),diff=a.Total-b.Total||a.Civilian-b.Civilian
   finish(s,diff===0?null:diff>0?0:1,a.Total===b.Total&&diff?'Civilian tiebreak':'Points');return
  }
  s.age++;layout(s)
  if(s.pantheon&&s.age===2){
   const hole=s.slots.indexOf(null)
   if(hole>=0)s.slots[hole]={name:'Gate'}
   if(s.slots.some(x=>x?.name==='Enki')){s.enki=shuffle(s.reserve).slice(0,2);s.enki.forEach(t=>remove(s.reserve,t))}
  }
  s.turn=s.military>0?1:s.military<0?0:s.turn
  s.phase='choose'
  log(s,s.players[s.turn].name+' chooses the starting city')
 }else if(!s.extra)s.turn=1-s.turn
 else log(s,s.players[s.turn].name+' earned another turn')
 s.extra=false;s.triggered=false
}
export function legal(s){
 if(s.win)return []
 if(s.queue.length)return s.queue[0].items.map(x=>['resolve',x])
 if(s.phase==='draft')return s.draft.map(n=>['draft',n])
 if(s.phase==='choose')return [['start',0],['start',1]]
 const i=s.turn,p=s.players[i],ok=n=>price(s,i,n).total<=funds(p),ws=remaining(s,i).filter(ok),out=[]
 for(const t of s.board)if(!t.hidden&&open(s,t)){
  out.push(['sell',t.id])
  if(ok(t.name))out.push(['build',t.id])
  for(const n of ws)out.push(['wonder',t.id,n])
  for(const x of p.plots)if(!x.ready&&!x.used)out.push(['prepare',t.id,x.name])
 }
 if(s.pantheon&&s.age>1)s.slots.forEach((g,j)=>{
  if(g)for(const o of godCosts(s,i,j))if(o.cost<=funds(p))out.push(['invoke',j,o.mask])
 })
 if(!s.triggered)for(const x of p.plots)if(x.ready&&!x.used)out.push(['plot',x.name])
 return out
}
// All moves, including remote requests, go through this boundary on the host.
export function step(old,action,seat=actor(old),protect=false){
 if(seat!==actor(old)||!Array.isArray(action)||!legal(old).some(a=>a.length===action.length&&a.every((v,j)=>v===action[j])))throw Error('This move is no longer available.')
 const s=JSON.parse(JSON.stringify(old)),i=seat,p=s.players[i],[kind,x,n]=action
 s.rev++;s.paid=0
 if(kind==='resolve')resolve(s,x)
 else if(kind==='draft'){
  p.wonders.push(x);remove(s.draft,x);s.taken++
  log(s,p.name+' chose '+x)
  if(s.taken===4){s.draft=s.second;s.second=[]}
  if(s.taken===8)s.phase='play'
  s.turn=[0,1,1,0,1,0,0,1,0][s.taken]^s.first
  if(C[x].curia)recruit(s,i)
  if(C[x].knossos)chamber(s,i,'place')
 }else if(kind==='start'){
  s.turn=x;s.phase='play';log(s,s.players[x].name+' begins Age '+['','I','II','III'][s.age])
 }else if(kind==='plot'){
  s.triggered=true;plot(s,i,x);s.endTurn=s.board.every(t=>t.gone)
 }else{
  s.endTurn=true
  if(kind==='invoke'){
   const opt=godCosts(s,i,x).find(o=>o.mask===n),g=s.slots[x].name
   pay(p,opt.cost,protect);s.paid=opt.cost;p.offer=p.offer.filter((_,j)=>!(n>>j&1));s.slots[x]=null;divine(s,i,g)
  }else{
   const t=s.board[x];t.gone=true
   if(kind==='build'){purchase(s,i,t.name,protect);build(s,i,t.name)}
   if(kind==='sell'){const v=sale(s,i);p.cash+=v;s.discard.push(t.name);log(s,p.name+' sold '+t.name+' for '+v+' coins')}
   if(kind==='wonder'){purchase(s,i,n,protect);build(s,i,n,t.name)}
   if(kind==='prepare'){p.plots.find(a=>a.name===n).ready=true;log(s,p.name+' prepared a conspiracy')}
  }
 }
 advance(s)
 return s
}
// Strip private decks and identities before a guest receives a snapshot.
export function perspective(s,i){
 const r=JSON.parse(JSON.stringify(s))
 for(const key of ['second','reserve','excluded','decks','senators','conspiracies','materials'])delete r[key]
 r.players[1-i].plots=r.players[1-i].plots.map(x=>x.used?x:{ready:!!x.ready})
 for(const t of r.board)if(t.hidden||t.gone)delete t.name
 for(const c of r.senate)if(!c.visible)c.laws=[]
 if(r.age===1)r.slots=r.slots.map(g=>g&&g.owner!==i?{myth:g.myth}:g)
 r.queue=r.queue.slice(0,1).map(q=>q.i===i?q:{i:q.i,k:'private',items:[],info:{}})
 return r
}
function rank(s,i,n){
 const p=s.players[i],c=C[n],sc=symbols(p),edge=s.military*(i?-1:1)
 if(!c)return 0
 let value=c.vp+(c.gain||0)*.55+(c.loss||0)*.6+(c.flex?4:0)+(c.extra?5:0)+(c.library||c.revive||c.theater?6:0)+(c.destroy?2:0)
 if(c.shield)value+=edge+c.shield>=9?1100:c.shield*(3+Math.abs(edge)*.6)
 if(c.science!=null)value+=!sc.includes(c.science)&&unique(p)===5?1200:sc.includes(c.science)?5:3+unique(p)*1.5
 if(c.produce)value+=c.produce.length*[0,5.7,3.5,.1][s.age]
 if(c.discount)value+=5-s.age*1.5
 if(c.guild)value+=guildScore(s,c.guild)
 if(c.per)value+=c.n*count(p,c.per)*.5
 if(c.myth)value+=[5,7,9][count(p,'temple')]||0
 if(c.type==='white'||c.type==='black')value+=c.type==='white'?7:5
 return value
}
export function computer(s){
 const i=actor(s),p=s.players[i],h=s.level,task=s.queue[0]
 function rate([k,x,n]){
  if(k==='draft')return rank(s,i,x)
  if(k==='start')return x===i?10:0
  if(k==='plot')return 4000
  if(k==='resolve'){
   if(x==='Skip')return -3
   if(task.k==='give')return -rank(s,i,x)
   if(task.k==='slot')return i?x:5-x
   if(task.k==='block')return x===s.military+(i?1:-1)?9:0
   if(task.k==='dismantle'&&p.built.includes(x))return -5
   if(typeof x==='string'&&/^(Place|Remove|Move)/.test(x)){
    const j=Number(x.slice(-1))-1,delta=p.cubes[j]-s.players[1-i].cubes[j]
    return (delta===0?10:delta===-1?6:1)+vp[j]
   }
   return rank(s,i,x)||({Law:9,Strategy:8,Theology:7,Philosophy:7,Agriculture:6,Architecture:6,Engineering:6,Mars:8,Ishtar:8,Aphrodite:9,Tanit:7}[x]||2)
  }
  if(k==='invoke'){
   const g=s.slots[x].name,m=godCosts(s,i,x).find(o=>o.mask===n)
   return (g==='Mars'&&s.military*(i?-1:1)>=7?1500:g==='Ishtar'&&unique(p)===5&&!symbols(p).includes(6)?1500:7)-m.cost*.75-m.used.length*.3
  }
  const card=s.board[x].name,denial=rank(s,1-i,card)*(h===2?.34:.12)
  if(k==='sell')return denial+sale(s,i)*(p.cash<4?1.4:.35)
  if(k==='prepare')return denial+4
  const target=n||card
  return denial+rank(s,i,target)-price(s,i,target).total*(funds(p)<6?.8:.42)
 }
 const options=legal(s)
 if(!options.length)throw Error('No available moves')
 return options.map(a=>[a,rate(a)+Math.random()*[7,2,.25][h]]).sort((a,b)=>b[1]-a[1])[0][0]
}
