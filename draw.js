import {cards as C,resource,scienceNames,classes,progress,power,plots,decrees} from './cards.js'
import {count,product,price,guildScore,symbols,unique,score,funds} from './engine.js'
export const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const shape={
 home:'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',
 trash:'M3 6h18M9 6V3h6v3M5 6l1 14q0 1 1 1h10q1 0 1-1l1-14M10 10v7M14 10v7',
 skip:'M5 5l11 7-11 7ZM19 5v14',
 refresh:'M20 10a8.3 8.3 0 0 0-14.1-4L3 9m0-6v6h6M4 14a8.3 8.3 0 0 0 14.1 4l2.9-3m0 6v-6h-6',
 temple:'M2 9L12 3 22 9ZM5 12V18M10 12V18M14 12V18M19 12V18M3 21H21',
 columns:'M3 20h18M5 17V8h4v9M11 17V4h4v13M17 17v-6h3v6',
 swords:'M4 3l4 1 12 15-1 1L5 7ZM14 18l4-4M5 20l5-6M14 9l4-5 3-1-1 4-4 5M6 14l4 4',
 shield:'M4 4L12 2 20 4V11Q20 18 12 22Q4 18 4 11ZM12 6v11',
 person:'M8 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21q0-7 8-7t8 7',
 people:'M2 20q0-6 6-6t6 6M5 7a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M16 4a3.5 3.5 0 0 1 0 7M17 14q5 0 5 6',
 globe:'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M2 12h20M12 2Q3 12 12 22Q21 12 12 2Z',
 scroll:'M5 20V6a3 3 0 0 0-3-3h14q3 0 3 3v11M5 20q0 2 3 2h11q3 0 3-5H10q0 5-3 5M9 8h6M9 12h5',
 book:'M12 6Q7 2 2 4v15q5-2 10 2 5-4 10-2V4q-5-2-10 2v15',
 back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',down:'M5 9l7 7 7-7',up:'M5 15l7-7 7 7',
 menu:'M3 6h18M3 12h18M3 18h18',close:'M5 5l14 14M19 5L5 19',
 star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
 gem:'M12 2l9 10-9 10-9-10ZM12 7v10M8 12h8',
 science:'M9 3h6M10 3v7l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8',
 cards:'M8 5h12v16H8ZM5 18L2 3l12-2M11 11l3-3 3 3-3 3Z',
 wonders:'M2 19L11 4l10 15ZM11 4l3 15M16 10l2-3 5 10',
 trophy:'M6 3h12v5q0 7-6 7T6 8ZM6 5H2q0 7 6 7M18 5h4q0 7-6 7M12 15v5M7 21h10',
 bolt:'M14 2L4 14h7l-1 8 10-13h-7Z',undo:'M5 9a8 8 0 1 1-1 6M4 3v7h7',
 plus:'M12 4v16M4 12h16',check:'M3 12l6 6L21 6',share:'M12 15V2M7 7l5-5 5 5M5 10H3v12h18V10h-2',
 w:'M3 17L15 5q4-2 6 4L9 21M3 17q4-3 6 4-6 3-6-4M9 13l7-7',
 s:'M3 7l12-4 6 4v10l-12 4-6-5ZM3 7l6 5 12-5M9 12v9',
 c:'M3 11L15 5l6 4v6l-12 5-6-4ZM3 11l6 4 12-6M9 15v5',
 g:'M9 3h6M10 3v5a7 7 0 1 0 4 0V3M8 15q1 3 4 3',
 p:'M4 5q0-2 2-2h14v4H7M6 3v13q-4 0-4 2t3 3h13q3 0 2-5H6M17 7v9',
 chain:'M10 14q-3-3 2-8l2-2a4 4 0 0 1 6 6l-3 3M14 10q3 3-2 8l-2 2a4 4 0 0 1-6-6l3-3'
}
export const icon=(k,size=20)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+(shape[k]||shape.gem)+'"/></svg>'
export const coin=n=>'<span class="coin" aria-label="'+n+' coins">'+n+'</span>'
export const gold=n=>'<span class="gold">'+icon('star',14)+' '+n+'</span>'
export const resourceIcon=r=>'<i class="res r'+r+'" title="'+resource[r]+'" aria-label="'+resource[r]+'">'+icon(r,16)+'</i>'
export const resources=str=>[...str].map(resourceIcon).join('')
export const printed=n=>{const c=C[n];return (c.coins?coin(c.coins):'')+resources(c.cost)||(['white','black'].includes(c.type)?'Per senator':'Free')}
export const sci=k=>'<span class="sig" title="'+scienceNames[k]+'">'+['△','☸','✒','⚗','☀','◎','⚖'][k]+'</span>'
export const art=(n,extra='')=>{
 const a=typeof n==='number'?n:C[n]?.art??31
 return '<span class="art a'+Math.floor(a/16)+' '+extra+'" style="--x:'+(a%4)*100/3+'%;--y:'+(Math.floor(a/4)%4)*100/3+'%"></span>'
}
export function symbol(n){
 const c=C[n]
 if(c.produce)return resources(c.produce)
 if(c.discount)return '1'+resources(c.discount)
 if(c.flex)return resources(c.flex)
 if(c.shield)return icon('shield',15)+c.shield
 if(c.science!=null)return sci(c.science)+(c.vp?' '+c.vp:'')
 if(c.gain)return coin('+'+c.gain)
 if(c.per)return coin('×'+c.n)+gold(3)
 if(c.vp)return gold(c.vp)
 if(c.type==='white')return icon('temple',14)+'LMR'[c.section]
 return icon(c.type==='black'?'person':c.myth?'bolt':'gem',15)
}
const typeName=t=>({raw:'brown and gray',wonder:'built wonder',yellow:'yellow',gray:'gray',red:'red',blue:'blue',green:'green',brown:'brown'}[t]||t)
export function detail(n,s){
 if(!C[n])return progress[n]||power[n]||plots[n]||decrees[n]||''
 const c=C[n],v=[]
 if(c.extra)v.push('Take another turn')
 if(c.shield)v.push('Advance '+c.shield+' military '+(c.shield===1?'space':'spaces'))
 if(c.vp)v.push(c.vp+' VP')
 if(c.gain)v.push('Gain '+c.gain+' coins')
 if(c.loss)v.push('Rival loses '+c.loss+' coins')
 if(c.produce)v.push('Produce '+c.produce.length+' '+resource[c.produce[0]].toLowerCase()+' each turn')
 if(c.discount)v.push('Pay 1 per '+[...c.discount].map(r=>resource[r]).join(' or '))
 if(c.flex)v.push('Produce 1 '+[...c.flex].map(r=>resource[r]).join(' / ')+' each turn')
 if(c.science!=null)v.push(scienceNames[c.science]+' symbol')
 if(c.per)v.push('Gain '+c.n+' coins per '+typeName(c.per)+(c.per==='wonder'?'':' card')+' in your city')
 if(c.chain)v.push('Free with '+c.chain)
 const next=Object.values(C).find(a=>a.chain===n)
 if(next)v.push('Unlocks '+next.name)
 if(c.library)v.push('Choose one of three reserve progress tokens')
 if(c.destroy)v.push('Discard a rival '+c.destroy+' building')
 if(c.revive)v.push('Build a discarded card for free')
 if(c.guild){
  const g=c.guild
  v.push(g==='wonder'?'2 VP per wonder in the city with more built':g==='money'?'1 VP per 3 coins in the richer city':'Use the city with more '+typeName(g)+' cards. Gain 1 coin per card now and 1 VP per card at the end')
  if(s)v.push('Currently '+guildScore(s,g)+' VP')
 }
 if(c.myth)v.push('Free with '+c.myth+' mythology. Temples score 5, 12 or 21 VP together')
 if(c.sanctuary)v.push('Invocations cost 2 less')
 if(c.theater)v.push('Choose a mythology and invoke a god free')
 if(c.curia)v.push('Draw a plot when drafted. Trigger an unprepared plot on build')
 if(c.knossos)v.push('Place a cube on draft. On build, place one and optionally move one')
 if(c.type==='white')v.push('Place cubes in the '+['left','middle','right'][c.section]+' section or move between chambers. Blue buildings add actions')
 if(c.type==='black')v.push('Place a cube anywhere or draw conspiracies')
 return v.join(' · ')
}
export const age=n=>['','I','II','III'][n]
export const heading={
 reserve:'Take a reserve token',progress:'Choose a progress token',destroy:'Discard a rival building',steal:'Take a rival building',exile:'Build a set-aside card',revive:'Build from the discard',god:'Choose a divinity',slot:'Choose a hidden slot',theater:'Choose a mythology',invokeFree:'Invoke a divinity',reorder:'Choose the next top card',copy:'Copy a science symbol',takeWonder:'Take an unbuilt wonder',dismantle:'Dismantle a wonder',sabotage:'Remove a rival wonder',isis:'Build a wonder for free',foundation:'Choose its foundation',block:'Place Minerva',removeRaid:'Remove a military token',useRaid:'Apply a military token',zeus:'Discard any card',free:'Build a bottom card',drop:'Discard an open card',again:'Discard a second card?',moveNext:'Optional influence move',removeNext:'Remove rival influence',place:'Place influence',remove:'Remove a rival cube',move:'Move influence',black:'Place or conspire',senator:'Senate action',choosePlot:'Choose a conspiracy',returnPlot:'Return the other plot',curia:'Trigger an unprepared plot?',swap:'Take a rival building',give:'Give a building in exchange',decree:'Move a decree',dest:'Destination chamber',obscure:'Remove a progress token'
}
