import {record,label,result,resultView} from './result.js'
import {preparePicture,canSend,sendPicture} from './picture.js'
import {stayUpright,verticalTouch} from './portrait.js'
import {GameAudio,tracks} from './sound.js'
import {checkUpdate,register,release,applyUpdate} from './update.js'
import {cards as C,resource,classes,progress,power,plots,decrees,scienceNames} from './cards.js'
import {actor,create,alignMiddle,step,legal,computer,product,price,score,open,funds,remaining,sale,unique,symbols,senateOwner,vp,godCosts} from './engine.js'
import {Room,randomCode,cleanName,codeFrom} from './room.js'
import {esc,icon,coin,gold,resources,resourceIcon,sci,art,symbol,printed,detail,heading,age} from './draw.js'
const $=id=>document.getElementById(id),main=$('main'),layer=$('layer')
const shell=$('shell')
stayUpright(shell)
let handlers=[],stack=[],mode='home',s=null,room=null,seen=null,aiTimeout,toasting,protect=false,guestCode='',working=false
let opts={level:1,pantheon:false,agora:false,first:-1},chosen='solo',page=0
const read=(k,d=null)=>{try{return JSON.parse(localStorage.getItem('duel3-'+k))??d}catch{return d}}
const write=(k,v)=>{try{localStorage.setItem('duel3-'+k,JSON.stringify(v))}catch{notice('Storage unavailable. Keep this tab open.')}}
let pref=read('prefs',{motion:true,name:'',other:''})
function notice(t){$('toast').textContent=t;$('toast').classList.add('shown');clearTimeout(toasting);toasting=setTimeout(()=>$('toast').classList.remove('shown'),3200)}
const audioPrefs={music:true,effects:true,...read('audio',{})}
const soundtrack=new GameAudio(audioPrefs,notice,(name,positions)=>{
 write('playlist',positions)
 const picker=layer.querySelector('#trackPicker')
 if(picker)picker.value=name
},read('playlist',{}))
let shownGame=null,archive=null,archivePage=0,picture=null,previewURL=null
function audioSwitches(){
 const toggle=(key,label)=>'<label class="audioSwitch">'+label+'<input type="checkbox" role="switch" data-audio="'+key+'" '+(audioPrefs[key]?'checked':'')+'></label>'
 const options=Object.entries(tracks).map(([id,name])=>'<option value="'+id+'" '+(id===soundtrack.track?'selected':'')+'>'+name+'</option>').join('')
 const controls='<div class="player" '+(audioPrefs.music?'':'hidden')+'><label>Now playing<select aria-label="Choose music" id="trackPicker"><option disabled '+(soundtrack.track?'':'selected')+'>Loading…</option>'+options+'</select></label>'+ic('skip',()=>soundtrack.skip(),'Next track')+'</div>'
 return '<div class="audioSwitches">'+toggle('effects','Sound effects')+toggle('music','Music')+'</div>'+controls
}
document.addEventListener('change',e=>{
 if(e.target.id==='trackPicker'){soundtrack.skip(e.target.value);return}
 const k=e.target.dataset.audio
 if(k!=='music'&&k!=='effects')return
 if(k==='music'){
  const player=layer.querySelector('.player')
  if(player)player.hidden=!e.target.checked
 }
 soundtrack.set(k,e.target.checked)
 write('audio',audioPrefs)
})
// On iPhone, focus can leave before the app switcher hides the page.
window.addEventListener('blur',()=>soundtrack.pause())
window.addEventListener('pagehide',()=>soundtrack.pause())
window.addEventListener('focus',()=>soundtrack.restore())
window.addEventListener('pageshow',()=>soundtrack.restore())
document.addEventListener('visibilitychange',()=>document.hidden?soundtrack.pause():soundtrack.restore())
document.addEventListener('pointerup',()=>soundtrack.unlock(),{passive:true})
document.addEventListener('keydown',()=>soundtrack.unlock())
document.addEventListener('click',()=>soundtrack.unlock(),true)
function syncTable(){
 const game=mode==='game'?s:null,old=shownGame
 shownGame=game
 if(game===old)return
 const me=game?self():0
 soundtrack.scene(old,game,me)
 if(!game||old?.id!==game.id||game.rev!==old.rev+1||game.win)return
 if(game.age===old.age)for(const t of game.board){
  if(!t.hidden&&!t.gone&&old.board[t.id]?.hidden)main.querySelector('[data-tile="'+t.id+'"]')?.classList.add('turned')
 }
 if(old.military!==game.military){
  const token=main.querySelector('.track b')
  if(token){
   token.style.setProperty('--from',9-old.military*(me?-1:1))
   token.classList.add('marching')
  }
 }
}
function bind(fn){handlers.push(fn);return ' data-btn="'+(handlers.length-1)+'"'}
function button(text,fn,cl='',label=''){return '<button class="'+cl+'" '+(label?'aria-label="'+esc(label)+'" ':'')+(fn?bind(fn):'disabled')+'>'+text+'</button>'}
const ic=(k,fn,l)=>button(icon(k),fn,'circle',l)
const row=(label,val,fn)=>button('<span>'+label+'</span><strong>'+val+'</strong>'+icon('next',16),fn,'row')
const nav=(k,label,fn)=>button(icon(k,21)+'<small>'+label+'</small>',fn,'nav')
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-btn]')
 if(!el||el.disabled||working)return
 const fn=handlers[+el.dataset.btn]
 if(fn!==home&&fn!==gameMenu&&el.matches?.('.nav,.circle,.update,.city,.landingBottom button,.segments button,.pack,.track,.row,.ticker'))soundtrack.effect('tap')
 else if(el.matches?.('.tile,.mini,.wonderFace'))soundtrack.effect('flip')
 try{if(fn)fn()}catch(err){notice(err.message);console.error(err)}
})
function show(title,content,side='',p=0){stack.push({title,content,side,p});paintSheet()}
function close(){releasePreview();stack.pop();paintSheet()}
function releasePreview(){
 if(previewURL){URL.revokeObjectURL(previewURL);previewURL=null}
}
function clear(){releasePreview();stack=[];layer.replaceChildren();main.inert=false}
function paintSheet(){
 if(!stack.length){clear();return}
 const top=stack.at(-1)
 main.inert=true
 layer.innerHTML='<div class="veil" '+bind(e=>{})+'></div><section class="sheet '+top.side+'" role="dialog" aria-modal="true"><header>'+(stack.length>1?ic('back',close,'Back'):'<span></span>')+'<h2>'+esc(top.title)+'</h2>'+ic('close',clear,'Close')+'</header><div class="content">'+(typeof top.content==='function'?top.content(top.p):top.content)+'</div></section>'
 layer.firstChild.onclick=clear
 layer.querySelector('header button:last-child')?.focus({preventScroll:true})
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&stack.length)close()})
function pages(items,size,draw,p=0,cl='lines',turn=n=>{stack.at(-1).p=n;paintSheet()}){
 const len=Math.max(1,Math.ceil(items.length/size));p=Math.min(p,len-1)
 return '<div class="'+cl+'">'+(items.slice(p*size,p*size+size).map((x,i)=>draw(x,p*size+i)).join('')||'<p class="quiet">Nothing here yet.</p>')+'</div>'+(len>1?'<div class="pager">'+ic('back',p?()=>turn(p-1):null,'Previous page')+'<small>'+(p+1)+' / '+len+'</small>'+ic('next',p<len-1?()=>turn(p+1):null,'Next page')+'</div>':'')
}
const small=()=>(shell.clientHeight||window.innerHeight)<695
const self=()=>s.mode==='local'?actor(s):s.mode==='online'&&!room?.host?1:0
const canMove=()=>s&&!s.win&&actor(s)===self()&&(!room||room.connected&&!room.busy)
const packs=g=>[g.pantheon?'Pantheon':'',g.agora?'Agora':''].filter(Boolean).join(' + ')||'Base game'
const titleMode=k=>({solo:'Play Jarvis',tutorial:'Guided game',local:'Pass & play',host:'Create room',join:'Join room',online:'Online duel'})[k]
const saveModes={solo:'Solo duel',local:'Pass & play',tutorial:'Guided game',host:'Online duel'}
const saveKey=g=>g.mode==='online'?'host':g.tutorial?'tutorial':g.mode
const panel=(title,content)=>'<section class="panel"><header>'+ic('back',home,'Main menu')+'<h2>'+title+'</h2><span></span></header>'+content+'</section>'
function home(){
 clearTimeout(aiTimeout);room?.close();room=null;s=null;archive=null;mode='home';seen=null;clear();render();lookForUpdate()
}
let registration=register(),availableUpdate=null,checking=false
async function lookForUpdate(){
 if(checking||document.hidden||!navigator.serviceWorker)return
 checking=true
 try{
  const reg=await registration
  if(!reg){registration=register();return}
  const next=await checkUpdate(registration,navigator.onLine!==false)
  availableUpdate=next
  const control=main.querySelector('.update')
  if(control)control.hidden=!next
 }catch{
  // Going offline or failing to fetch a new build leaves the playable copy intact.
 }finally{checking=false}
}
async function updateGame(){
 const control=main.querySelector('.update')
 if(!control||control.disabled||!availableUpdate)return
 control.disabled=true
 const label=control.querySelector('span')
 label.textContent='Updating…'
 try{
  const version=await applyUpdate(availableUpdate)
  if(!control.isConnected||mode!=='home'||stack.length)return
  try{sessionStorage.setItem('duel3-update',String(version))}catch{}
  location.reload()
 }catch{
  if(control.isConnected)notice('Couldn’t apply the update. Checking again.')
  lookForUpdate()
 }finally{
  label.textContent='Update'
  control.disabled=false
 }
}
function homePage(){
 const last=read('last'),saved=last&&read(last)
 return '<div class="landing"><header>'+ic('trophy',historyPage,'Match history')+'<button class="update" '+(availableUpdate?'':'hidden')+bind(updateGame)+'>'+icon('refresh',16)+'<span>Update</span></button>'+ic('menu',preferences,'Settings')+'</header><div class="brand"><div class="laurel">✦</div><h1>DUEL</h1><div class="subtitle">JARVIS EDITION</div></div><div class="landingBottom">'+
 (saved&&!saved.win?saveRow(last,saved,true):'')+
 button(icon('swords',24)+'Play Jarvis',()=>setup('solo'),'primary large')+
 '<div class="pair">'+button(icon('globe')+'Online duel',online,'large')+button(icon('people')+'Pass & play',()=>setup('local'),'large')+'</div>'+
 '<div class="footlinks">'+button(icon('book',17)+' Learn to play',learn,'plain')+button(icon('scroll',17)+' Saved games',saves,'plain')+'</div></div></div>'
}
function preferences(){
 show('Settings',()=>'<label>Your name<input id="prefName" maxlength="14" placeholder="Player 1" value="'+esc(pref.name)+'"></label><label class="toggle"><input id="motion" type="checkbox" '+(pref.motion?'checked':'')+'>Animate turns and panels</label>'+audioSwitches()+button('Save settings',()=>{pref.motion=$('motion').checked;pref.name=cleanName($('prefName').value,'');write('prefs',pref);clear();render()},'primary')+
 '<p class="quiet">Jarvis Edition · Version '+release+' · Unofficial family game adapted from the supplied script. Original tabletop design by Antoine Bauza and Bruno Cathala, published by Repos Production.</p>')
}
function confirmDelete(title,description,detail,confirm,action){
 show(title,()=>'<p class="deleteTarget">'+esc(description)+'</p><p>'+esc(detail)+'</p><div class="pair">'+
  button('Cancel',close)+button(icon('trash',18)+confirm,()=>{
   try{action()}catch{notice('Couldn’t change the saved games. Check device storage.')}
  },'danger')+'</div>')
}
function refreshAfterDelete(){
 stack.pop()
 if(!stack.length)clear()
 render()
}
function removeSlot(key,g){
 localStorage.removeItem('duel3-'+key)
 if(read('last')===key)localStorage.removeItem('duel3-last')
 if(key==='host'&&read('seat')?.id===g.id)localStorage.removeItem('duel3-seat')
}
function deleteSave(key,g){
 const target=saveModes[key]+' · Age '+age(g.age)+' · '+g.players.map(p=>p.name).join(' vs ')
 const warning=key==='host'?'Both players will lose access to this room. ':''
 confirmDelete('Delete saved game?',target,warning+'This permanently removes the game from this device. It won’t count as a loss.','Delete',()=>{
  // Another tab may have replaced or advanced this game since it was listed.
  const stored=read(key)
  if(!stored||stored.id!==g.id||stored.rev!==g.rev||stored.win){
   if(mode==='game')home()
   else refreshAfterDelete()
   notice('This save changed. Check Saved games.');return
  }
  removeSlot(key,stored)
  if(mode==='game')home()
  else refreshAfterDelete()
  notice('Saved game deleted.')
 })
}
function saveRow(k,g,recent=false){
 const name=saveModes[k],stage='Age '+age(g.age)
 const play=recent?button(icon('undo')+' Resume '+name.toLowerCase()+'<small>'+stage+'</small>',()=>resume(k),'resume'):row(name,stage,()=>resume(k))
 return '<div class="saveRow">'+play+button(icon('trash'),()=>deleteSave(k,g),'trash','Delete '+name.toLowerCase()+' save')+'</div>'
}
function historyPage(firstPage=0){
 show('Match history',p=>{
  const list=read('history',[]),w=list.filter(g=>g.mode==='solo'&&g.i===0).length
  return '<div class="summary">'+list.length+' completed · '+w+' solo wins</div>'+pages(list,small()?4:6,h=>{
   const players=h.names.join(' · '),kind=label(h),points=kind==='Points'?h.points.join(' / '):'',date=new Date(h.time).toLocaleDateString()
   const result=(h.i==null?'Draw':h.names[h.i]+' won')+' · '+(h.why==='Civilian tiebreak'?h.why:kind)+' · '+date
   const description=players+' · '+(points||kind)+' · '+date+' · '+new Date(h.time).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})
   const remove=()=>confirmDelete('Delete result?',description,'This removes the result from your match history and updates your totals on this device.','Delete',()=>{
    const latest=read('history',[]),index=latest.findIndex(x=>x.id===h.id)
    if(index<0){refreshAfterDelete();notice('This result was already removed.');return}
    latest.splice(index,1)
    localStorage.setItem('duel3-history',JSON.stringify(latest))
    // Remove the final board only if a newer save hasn't taken its place.
    for(const key of Object.keys(saveModes)){
     const g=read(key)
     if(g?.win&&g.id===h.id)removeSlot(key,g)
    }
    refreshAfterDelete();notice('Result deleted.')
   })
   const view=()=>{
    // A remaining final board can supply details that older history omitted.
    const g=Object.keys(saveModes).map(key=>read(key)).find(g=>g?.win&&g.id===h.id)
    archive=g?record(g,h.time):h
    archivePage=p;clear();mode='archive';render()
   }
   const link=button('<b>'+esc(players)+'</b><span>'+esc(points)+'</span><small>'+esc(result)+'</small>'+icon('next',16),view,'recordLink','View result for '+description)
   return '<div class="record">'+link+button(icon('trash'),remove,'trash','Delete result for '+description)+'</div>'
  },p)
 },'',firstPage)
}
function saves(){
 show('Saved games',()=>Object.keys(saveModes).map(k=>{
  const g=read(k)
  return g&&!g.win?saveRow(k,g):''
 }).join('')||'<p>No unfinished games. Online games are saved on the host’s device.</p>')
}
function resume(k){
 const g=read(k);if(!g)return
 alignMiddle(g)
 clear();seen=null;page=0
 if(k==='host')return host(g,true)
 s=g;mode='game';render()
}
const guide=[
 ['Wonders','Draft four wonders each. The starting player picks one, the other picks two, then the starter takes the last. Reverse the order for the second group. Choose a wonder to see its full cost and effects.'],
 ['Your turn','Tap a gold-edged card. Build it, sell it for 2 coins plus 1 per yellow card, or use it beneath an unbuilt wonder. Face-down cards turn over as soon as nothing covers them. Only seven wonders can be built across both cities.'],
 ['Trade and chains','Production renews every turn. For each missing resource, pay the bank 2 coins plus the amount your rival produces on brown and gray cards. Discounts and flexible production apply automatically. A chain link can make a later building free.'],
 ['Military','Your advance runs up the left edge toward the opposing capital. Each shield moves one space. The first time a raid zone is reached, the defending city loses 2 or 5 coins. Capture its capital to win immediately. Tap the track to inspect it.'],
 ['Science','Collect six different science symbols to win immediately. A matching pair lets you choose a progress token. Law adds a seventh possible symbol. Tap either city to see the symbols it has collected.'],
 ['End of an Age','When the last card leaves, the player behind in military chooses who starts next. On a tie the last player decides. After Age III, compare total points, then points from blue buildings. If both tie, share the victory.'],
 ['Pantheon','Uncover mythology tokens to choose hidden divinities and place them in slots. From Age II, spend coins and offerings to invoke one instead of taking a card. In Age III, grand temples replace guilds. A matching mythology token makes a temple free.'],
 ['Agora','Recruit senators to influence six chambers. Blue cards grant more political actions. A strict majority earns the decree and points. Control all six chambers to win. Prepare a plot using an open card and trigger it before a later move. Raids change influence.'],
 ['Online play','The host phone deals cards and validates every move. Both players need to stay online. Reopen the same browser if disconnected. The host can resume a saved match and invite the original guest. Direct rooms use PeerJS for introductions. If a direct connection fails, the host can share a relay link. No account is required.']
]
function learn(){
 show('How to play',p=>pages(guide,1,([h,t])=>'<div class="guide">'+art([40,15,8,5,13,31,28,26,10][p])+'<h3>'+h+'</h3><p>'+t+'</p></div>',p)+(!s?button('Start guided game',()=>setup('tutorial'),'primary'):''))
}
function online(){
 show('Online duel',()=>'<p>Your phone can host the match. Send the room code to one other player and keep both games open.</p>'+button(icon('plus')+'Create room',()=>setup('host'),'primary')+button('Join with a code',()=>setup('join'))+(read('host')&&!read('host').win?button('Reopen saved room',()=>resume('host')):'')+'<small>PeerJS helps the phones connect. Your host device saves the game.</small>')
}
function setup(k){
 clear();chosen=k;mode='setup';opts={level:k==='tutorial'?0:1,pantheon:false,agora:false,first:k==='tutorial'?0:-1};render()
}
function setupPage(){
 const join=chosen==='join',local=chosen==='local',g=read(chosen)
 const field=(id,label,placeholder,value)=>'<label>'+label+'<input id="'+id+'" maxlength="14" autocomplete="off" placeholder="'+placeholder+'" value="'+esc(value)+'"></label>'
 return panel(titleMode(chosen),'<div class="setupBody">'+field('p1',local?'First player':'Your name',local?'Player 1':chosen==='host'?'Host':join?'Guest':'You',pref.name)+
 (join?'<label>Room code<input class="code" id="code" placeholder="ABC123" maxlength="26" value="'+esc(guestCode)+'" autocapitalize="characters" autocomplete="off"></label><small>Six characters for direct play. Longer invites use the encrypted shiftr.io test relay.</small>':
 (local?field('p2','Second player','Player 2',pref.other):'')+
 (chosen==='solo'?'<label>Difficulty</label><div class="segments">'+['Easy','Normal','Hard'].map((t,j)=>button(t,()=>choose('level',j),opts.level===j?'selected':'')).join('')+'</div>':'')+
 '<label>Starting player</label><div class="segments">'+['Random',local?'First':'You',local?'Second':chosen==='host'?'Guest':'Jarvis'].map((t,j)=>button(t,()=>choose('first',j-1),opts.first===j-1?'selected':'')).join('')+'</div>'+
 '<label>Expansions</label>'+['pantheon','agora'].map((k,j)=>button(art(j?26:28)+'<span><b>'+(j?'Agora':'Pantheon')+'</b><small>'+(j?'Senate and conspiracies':'Divinities and grand temples')+'</small></span><i>'+(opts[k]?icon('check',17):'')+'</i>',()=>choose(k,!opts[k]),'pack '+(opts[k]?'selected':''))).join(''))+
 (g&&!g.win?'<small>Starting replaces the saved '+titleMode(chosen==='host'?'online':chosen).toLowerCase()+' match.</small>':'')+
 button(join?'Join room':chosen==='host'?'Create room':'Begin duel',begin,'primary large')+'</div>')
}
function choose(k,v){const a=$('p1').value,b=$('p2')?.value;opts[k]=v;render();$('p1').value=a;if($('p2'))$('p2').value=b}
function begin(){
 const name=cleanName($('p1').value,''),local=chosen==='local'
 pref.name=name;if(local)pref.other=cleanName($('p2').value,'')
 write('prefs',pref)
 if(chosen==='join'){
  guestCode=codeFrom($('code').value)
  if(![6,26].includes(guestCode.length))return notice('Enter a six-character code or open the full invite link.')
  return joinRoom(guestCode,name||'Guest')
 }
 const start=()=>{
  clear();seen=null;page=0;protect=false
  const game=create({...opts,mode:chosen==='host'?'online':local?'local':'solo',tutorial:chosen==='tutorial',first:opts.first<0?undefined:opts.first,names:[name||(local?'Player 1':chosen==='host'?'Host':'You'),local?pref.other||'Player 2':chosen==='host'?'Guest':'Jarvis']})
  if(chosen==='host')return host(game,false)
  mode='game';s=game;save();render()
 }
 const before=read(chosen)
 if(before&&!before.win)show('Replace saved match?',()=>'<p>Your current game in this mode will be replaced.</p>'+button('Start new match',start,'primary')+button('Keep playing',()=>resume(chosen)))
 else start()
}
function save(){
 if(!s)return
 const key=saveKey(s)
 if(key!=='host'||room?.host){
  write(key,s);write('last',key)
  if(key==='host')write('seat',{id:s.id,guest:room.settings.guest,code:room.code})
 }
 if(s.win){
  const past=read('history',[])
  if(!past.some(x=>x.id===s.id))write('history',[record(s),...past].slice(0,100))
 }
}
function network(config){
 room?.close();clear();mode='lobby';s=null
 room=new Room(config,r=>{
  if(r!==room)return
  clear()
  if(r.connected){mode='game';s=r.game;page=0;protect=false;save()}
  else if(s?.win){mode='game'}
  else mode='lobby'
  render()
 })
 room.open()
}
function host(game,resuming){
 const last=read('seat',{}),old=resuming&&game.id===last.id
 network({host:true,game,code:old&&last.code||randomCode(),guest:old?last.guest:null})
}
function joinRoom(code,name){
 let token=read('identity')
 if(!token){token=randomCode(24);write('identity',token)}
 network({host:false,code,name,token})
}
async function share(){
 const url=location.href.split('#')[0]+'#join='+room.code
 try{if(navigator.share)await navigator.share({title:'Duel',text:'Join my Duel room',url})
 else {await navigator.clipboard.writeText(url);notice('Invitation link copied')}}catch(e){if(e.name!=='AbortError')notice('Send the room code shown above.')}
}
function switchTransport(r){
 if(r.code.length===26){r.code=randomCode();r.open();return}
 show('Try the relay?',()=>'<p>Use this if direct play fails. Your phone still hosts the match. Both devices will send encrypted messages through the public shiftr.io test service.</p><p>Send the new link only to your opponent. Anyone with it can read the relayed game. Use nicknames.</p>'+button('Create relay invite',()=>{clear();r.code=randomCode(26);r.open()},'primary')+button('Cancel',clear))
}
function lobby(){
 const r=room,bad=r.status==='Disconnected',relayed=r.code.length===26
 return panel('Online duel','<div class="center">'+art(10,'round')+'<h2>'+esc(r.status)+'</h2><div class="code big '+(relayed?'longcode':'')+'">'+esc(r.code)+'</div>'+
 (bad?'<p>'+esc(r.reason)+'</p>'+button('Reconnect',()=>r.open(),'primary')+(r.host?button('Get a fresh room code',()=>{r.code=randomCode(r.code.length);r.open()}):button('Enter another code',()=>{r.close();room=null;setup('join')})):
 r.request?'<p>Allow <b>'+esc(r.request.name)+'</b> to join this match?</p>'+button('Accept and play',()=>r.approve(true),'primary')+button('Decline',()=>r.approve(false)):
 r.host&&r.status==='Waiting for guest'?(relayed?'<p>Share this relay link with your opponent. Both devices need to keep the game open.</p>':'<p>Share this code with your opponent. Keep this page open until they join.</p>')+button(icon('share')+'Share invite',share,'primary'):'<p>Keep the game open on both devices.</p>')+
 (r.host&&(bad||r.status==='Waiting for guest')?button(relayed?'Use a direct room':'Try the relay instead',()=>switchTransport(r)):'')+
 button('Back to menu',home,'plain')+'</div>')
}
function play(a){
 if(!canMove())return
 if(room){room.play(a,protect);if(room.busy){clear();render()}return}
 commit(step(s,a,actor(s),protect))
}
function commit(g){clear();s=g;page=0;protect=false;save();render()}
function cityBar(i,top){
 const p=s.players[i],prod=product(p),active=actor(s)===i&&!s.win
 return button('<span class="badge">'+icon(top?'shield':'temple',22)+'</span><span class="cityNames"><b>'+esc(p.name)+'</b><small>'+(top?'Rival city':'Your city')+icon(top?'down':'up',13)+'</small></span><span class="inventory"><span>'+coin(p.cash)+(p.safe?' +'+p.safe:'')+gold(score(s,i).Total)+'<i>'+icon('science',16)+unique(p)+'/6</i><i>'+icon('wonders',16)+p.built.length+'</i></span><span>'+Object.keys(resource).map(r=>'<i>'+resourceIcon(r)+prod[r]+'</i>').join('')+'</span></span>',()=>city(i),'city '+(top?'rival':'mine')+(active?' active':''),'View '+p.name+' city')
}
function track(){
 const direction=self()?-1:1
 const cells=Array.from({length:19},(_,j)=>{
  const pos=(9-j)*direction,dist=Math.abs(pos),raid=[3,6].includes(dist)&&!s.raids.includes(pos)
  const marker=s.barrier===pos?'<i class="barrier">◆</i>':dist===9?icon('temple',17):raid?'<i class="toll">'+(s.agora?'⬡':dist===3?'2':'5')+'</i>':pos===0?'✦':'<i class="stud"></i>'
  return '<span class="'+(j<9?'north':'south')+(pos===0?' middle':'')+(raid?' raid':'')+(dist===9?' cap':'')+'">'+marker+'</span>'
 }).join('')
 return button(cells+'<b style="--at:'+(9-s.military*direction)+'"><img src="assets/shield.webp" alt=""></b>',military,'track','Military track. Tap for details.')
}
function military(){
 const m=s.military,me=self(),leader=s.players[m>0?0:1].name
 show('Military track',()=>'<div class="militaryBanner"><img alt="" src="assets/shield.webp"><h3>'+(m?esc(leader)+(leader==='You'?' lead by ':' leads by ')+Math.abs(m):'Both cities are even')+'</h3></div><p>Your city is at the bottom. Advance up the track with red buildings and wonders. Reach the rival capital for an instant victory.</p>'+[3,6,-3,-6].map(n=>'<div class="data"><span>'+(n>0?'Rival':'Your')+' zone '+Math.abs(n)+'</span><b>'+(s.raids.includes(n*(me?-1:1))?'Spent':s.agora?Math.abs(n)===6?'Remove + place':'Place influence':'Lose '+(Math.abs(n)===3?2:5)+' coins')+'</b></div>').join('')+'<p>At the end, a lead of 1–2 spaces scores 2 VP, 3–5 scores 5 VP and 6–8 scores 10 VP.</p>')
}
function board(){
 const width=1+Math.max(...s.board.map(t=>t.x)),rows=s.board.at(-1).row+1
 const cards=s.board.map(t=>{
  if(t.gone)return ''
  const free=open(s,t),c=C[t.name],k=t.hidden?null:price(s,self(),t.name)
  const mark=t.mark?'<i class="marker">'+(typeof t.mark==='number'?'−'+t.mark:t.mark.slice(0,3))+'</i>':''
  const front=t.hidden?'<span class="seal">'+age(s.age)+'</span>'+(t.senator?'<span class="senatorMark">'+icon('temple',12)+'</span>':'')+mark:
  '<span class="capline">'+symbol(t.name)+'</span>'+art(t.name)+'<span class="tileName">'+esc(t.name)+'</span><i class="ask">'+(free?(k.why==='Chain'?icon('chain',12):k.total?coin(k.total):'Free'):'')+'</i>'
  return '<button data-tile="'+t.id+'" style="--col:'+t.x+';--row:'+t.row+'" class="tile '+(t.hidden?'covered '+(t.senator?'senator':''):c.type+(free?' ready':' locked'))+'" aria-label="'+esc(t.hidden?'Hidden '+(t.senator?'senator':'card')+(t.mark?' '+t.mark:'')+' · Age '+age(s.age):t.name+(free?' available':' blocked'))+'" '+(t.hidden&&!t.mark?'disabled':bind(()=>t.hidden?show('Token','<p>Reveal this card to collect '+esc(typeof t.mark==='number'?'an offering worth '+t.mark+' coins':t.mark+' mythology')+'.</p>'):inspect(t.id)))+'>'+front+'</button>'
 }).join('')
 return '<div class="field">'+track()+'<div class="boardBox"><div class="board" style="--back:'+(s.age-1)*50+'%;--cols:'+width+';--rows:'+rows+'">'+cards+'</div></div></div>'
}
function draft(){
 return '<div class="draft"><div class="draftLabel"><h2>Choose a wonder</h2><small>Set '+(s.taken<4?'1':'2')+' / 2</small></div><div class="grid4">'+s.draft.map(n=>button(art(n)+'<div class="name">'+esc(n)+'</div><span class="perks">'+(C[n].extra?icon('undo',15):'')+(C[n].shield?icon('shield',14)+C[n].shield:'')+(C[n].gain?coin('+'+C[n].gain):'')+(C[n].vp?gold(C[n].vp):'')+'</span>',()=>card(n,canMove()?['draft',n]:null),'wonderFace')).join('')+'</div><small class="draftHint">Tap a wonder to inspect it · '+s.taken+' of 8 chosen</small></div>'
}
function pending(){
 const t=s.queue[0]
 if(t.i!==self())return '<div class="center">'+art(31,'round')+'<h2>Waiting for '+esc(s.players[t.i].name)+'</h2><p>Your opponent is choosing an effect.</p></div>'
 let extra=t.k==='slot'?t.info.god+' · Your price / rival price':t.k==='senator'?t.info.left+' available':t.k==='god'?t.info.myth:t.k==='invokeFree'&&t.info.preview.length?'Enki · '+t.info.preview.join(' / '):''
 if(['place','remove','black','move','senator'].includes(t.k))extra=range6().map(j=>(j+1)+' ['+s.players[self()].cubes[j]+'·'+s.players[1-self()].cubes[j]+']').join(' ')
 return '<div class="pending"><h2>'+heading[t.k]+'</h2><small>'+esc(extra)+'</small>'+pages(t.items,small()?3:5,x=>{
  let n=x,text=detail(n,s)
  if(['drop','again','free','zeus'].includes(t.k)&&x!=='Skip'){
   const tile=s.board[x]
   n=tile.hidden?'Hidden · row '+(tile.row+1)+', card '+(tile.col+1):tile.name
   text=tile.hidden?String(tile.mark||''):detail(n,s)
  }
  if(t.k==='slot')n='Slot '+(x+1)+' · '+(self()?8-x:3+x)+' / '+(self()?3+x:8-x)+' coins'
  if(t.k==='block'||t.k.endsWith('Raid'))n=x===0?'Center':(x*(self()?-1:1)>0?'Rival side ':'Your side ')+Math.abs(x)
  if(t.k==='dest')n='Chamber '+(1+x)
  if(t.k==='dismantle')text=(s.players[self()].built.includes(x)?'Your wonder':'Rival wonder')+' · '+text
  return button((C[n]?art(n):'')+'<span><b>'+esc(n)+'</b>'+(text?'<small>'+esc(text)+'</small>':'')+'</span>'+icon('next',15),()=>play(['resolve',x]),'choice')
 },page,'options',n=>{page=n;render()})+'</div>'
}
function gamePage(){
 const me=self(),i=actor(s),p=s.players[i],queue=!!s.queue.length,drafting=!queue&&s.phase==='draft',choose=!queue&&s.phase==='choose'
 if(s.mode==='local'&&seen!==i&&!s.win)return panel('Pass & play','<div class="center">'+art(31,'round')+'<small>PASS THE PHONE TO</small><h2>'+esc(p.name)+'</h2>'+button('I’m ready',()=>{seen=i;render()},'primary')+'</div>')
 if(s.win)return finished(record(s))
 const prompt=room?.busy?'Confirming move…':me===i?(choose?'Choose starter':queue?'Your choice':'Your turn'):esc(p.name)+(s.mode==='solo'?' is thinking…':'’s turn')
 const hint=s.tutorial&&me===i?(drafting?'A curved arrow grants another turn when built.':queue?'Choose an effect to finish your move.':choose?'Choose who takes the first card of this Age.':['','Tap a gold edge. Brown and gray cards cut future costs.','Pair science symbols or follow free chains.','Watch the military track and compare points.'][s.age]):''
 return '<div class="table"><header class="top">'+ic('menu',gameMenu,'Game menu')+'<strong>'+(drafting?'WONDER DRAFT':'AGE '+age(s.age))+'</strong><small class="'+(me===i?'turn':'')+'">'+prompt+'</small>'+ic('scroll',logView,'Match log')+'</header>'+
 cityBar(1-me,true)+(queue?pending():drafting?draft():board())+
 (choose?'<div class="pair start">'+s.players.map((p,j)=>button(esc(p.name)+' starts',canMove()?()=>play(['start',j]):null,'primary')).join('')+'</div>':
 button(hint||esc(s.log[0]||'Select a wonder to see its details.'),logView,'ticker'))+
 cityBar(me,false)+'<footer>'+nav('cards','My cards',()=>city(me))+nav('wonders','Wonders',()=>city(me,1))+nav('science','Progress',tokensView)+(s.pantheon?nav('bolt','Pantheon',pantheon):'')+(s.agora?nav('temple','Senate',senate):'')+nav('trophy','Score',points)+'</footer></div>'
}
function gameMenu(){
 show('Game menu',()=>'<p>'+esc(titleMode(s.mode))+' · '+packs(s)+(room?' · '+(room.code.length===26?'Relay':room.code):'')+'</p>'+button('Return to table',clear,'primary')+audioSwitches()+button('How to play',learn)+button('Discard pile',discard)+button('Match log',logView)+(room&&room.host?button('Share room',share):'')+
  '<div class="saveRow">'+button(room?'Leave room':'Save and exit',home)+
  (!room||room.host?button(icon('trash'),()=>deleteSave(saveKey(s),s),'trash','Delete current game'):'')+'</div>')
}
function logView(){show('Match log',p=>pages(s.log,small()?6:9,(line,j)=>'<div class="data"><small>'+(s.log.length-j)+'</small>'+esc(line)+'</div>',p)+button('View discard pile',discard))}
function discard(){show('Discard pile',p=>collection(s.discard.slice().reverse(),p))}
function collection(list,p,owner){
 return pages(list,small()?4:6,n=>button(art(n)+'<b>'+esc(n)+'</b><span>'+symbol(n)+'</span>'+(owner?.built.includes(n)?'<em>Built</em>':s.boxed.includes(n)?'<em>Retired</em>':''),()=>card(n),'mini '+C[n].type),p,'collection')
}
function city(i,tab=0){
 const p=s.players[i],sy=symbols(p)
 function content(pg){
  const info='<div class="segments">'+['Cards '+p.city.length,'Wonders','Bonuses'].map((x,j)=>button(x,()=>{tab=j;stack.at(-1).p=0;paintSheet()},tab===j?'selected':'')).join('')+'</div>'
  const list=p.city.slice().sort((a,b)=>C[a].type.localeCompare(C[b].type))
  const bonuses=[...p.tokens,...p.gods,...p.myth.map(x=>x+' mythology'),...p.offer.map(x=>'Offering −'+x),...p.plots.filter(x=>x.used).map(x=>x.name)]
  return '<div class="summary">'+coin(p.cash)+(p.safe?' + '+p.safe+' safe':'')+gold(score(s,i).Total)+icon('science',17)+unique(p)+'/6 '+[...new Set(sy)].map(x=>sci(x)+(sy.filter(y=>y===x).length>1?'×2':'')).join(' ')+'</div>'+info+
  (tab===0?collection(list,pg):tab===1?collection(p.wonders,pg,p):pages(bonuses,small()?4:6,n=>row(esc(n),'',()=>infoBox(n)),pg))
 }
 show(p.name+' · City',content,i!==self()?'pull':'')
}
function infoBox(n){show(n,'<p>'+esc(detail(n,s)||n)+'</p>')}
function tokensView(){
 show('Progress',p=>'<p>Collect a matching pair of science symbols to claim one of these tokens.</p>'+pages(s.progress,5,n=>row(n,icon('science',18),()=>infoBox(n)),p))
}
function card(n,action=null){
 const c=C[n]
 show(n,()=>'<div class="portrait '+c.type+'">'+art(n)+'<span>'+classes[c.type]+'</span></div><div class="summary">Printed cost '+printed(n)+'</div><p>'+esc(detail(n,s))+'</p>'+
 (action?button('Draft this wonder',()=>play(action),'primary'):''))
}
function trade(n){
 const k=price(s,self(),n)
 return '<div class="summary">Cost '+printed(n)+'<b>Pay '+coin(k.total)+'</b></div><small class="quote">'+(k.why||k.buy.map(([r,v])=>resource[r]+' × '+v).join(' + ')||(k.total?'No trade required':'Covered by your city'))+'</small>'
}
function safeToggle(){return s.players[self()].safe?button((protect?'✓ ':'')+'Spend protected coins first',()=>{protect=!protect;paintSheet()},'compact '+(protect?'selected':'')):''}
function inspect(id){
 const t=s.board[id],n=t.name,c=C[n],i=self(),p=s.players[i],k=price(s,i,n),available=open(s,t)
 const acts=available&&canMove()&&s.phase==='play'&&!s.queue.length
 show(n,()=>'<div class="portrait '+c.type+'">'+art(n)+'<span>'+classes[c.type]+'</span></div><p>'+esc(detail(n,s))+'</p>'+trade(n)+
 (acts?safeToggle()+'<div class="pair">'+button((['white','black'].includes(c.type)?'Recruit':'Build')+' '+coin(k.total),k.total<=funds(p)?()=>play(['build',id]):null,'primary')+
 button('Sell '+coin('+'+sale(s,i)),()=>play(['sell',id]))+'</div>'+button('Build a wonder',remaining(s,i).length?()=>wonderChoice(id):null)+
 (p.plots.some(x=>!x.ready&&!x.used)?button('Prepare conspiracy',()=>show('Prepare a conspiracy',pg=>pages(p.plots.filter(x=>!x.ready&&!x.used),5,o=>row(o.name,'Prepare',()=>play(['prepare',id,o.name])),pg))):''):
 '<p class="quiet">'+(!available?'This card is still covered.':s.phase==='choose'?'Choose the starting player first.':'Wait for your turn.')+'</p>'))
}
function wonderChoice(id){
 const i=self()
 show('Choose a wonder',p=>'<small>Use '+esc(s.board[id].name)+' as its foundation.</small>'+pages(remaining(s,i),4,n=>row(esc(n),coin(price(s,i,n).total),()=>show(n,()=>art(n,'feature')+'<p>'+esc(detail(n,s))+'</p>'+trade(n)+safeToggle()+button('Build wonder',price(s,i,n).total<=funds(s.players[i])?()=>play(['wonder',id,n]):null,'primary'))),p))
}
const range6=()=>[0,1,2,3,4,5]
function senate(){
 const i=self(),p=s.players[i]
 show('Senate',()=>'<small>Your cubes on the left · rival cubes on the right</small><div class="chambers">'+range6().map(j=>{
  const ch=s.senate[j],owner=senateOwner(s,j)
  return button('<small>Ch. '+(j+1)+' · '+vp[j]+' VP</small><b>'+p.cubes[j]+' / '+s.players[1-i].cubes[j]+'</b><small>'+esc(ch.visible?ch.laws[0]||'Empty':'Hidden')+'</small>',()=>show('Chamber '+(j+1),pg=>ch.visible?pages(ch.laws,4,n=>'<b>'+esc(n)+'</b><p>'+esc(decrees[n])+'</p>',pg):'<p>Place a cube to reveal the decree.</p>'),'chamber '+(owner===i?'owned':owner>=0?'enemy':''))
 }).join('')+'</div>'+button('My conspiracies · '+p.plots.length,()=>show('Conspiracies',pg=>pages(p.plots,5,x=>row(x.name,x.used?'Played':x.ready?'Ready':'Unprepared',()=>show(x.name,()=>'<p>'+esc(plots[x.name])+'</p>'+(x.ready&&!x.used?button('Trigger now',canMove()&&s.phase==='play'&&!s.triggered&&!s.queue.length?()=>play(['plot',x.name]):null,'primary'):'<small>'+(x.used?'Already played.':'Prepare with a card before using this plot.')+'</small>'))),pg)))+'<small>Control all six chambers to win. Each chamber requires a strict majority.</small>')
}
function pantheon(){
 const i=self(),p=s.players[i]
 show('Pantheon',pg=>'<small>Mythology · '+(p.myth.join(', ')||'None')+'<br>Offerings · '+(p.offer.join(', ')||'None')+'</small>'+pages(s.slots,6,(g,j)=>{
  const name=g&&(s.age>1||g.owner===i?g.name:'Hidden '+g.myth)
  return row(name||'Empty',s.age>1&&g?coin(godCosts(s,i,j)[0].cost):'Slot '+(j+1),g&&name===g.name?()=>show(name,pn=>'<p>'+esc(power[name])+'</p>'+(name==='Enki'?'<small>'+s.enki.join(' / ')+'</small>':'')+(s.age===1?'<p>Available in Age II.</p>':safeToggle()+pages(godCosts(s,i,j),4,o=>button('Invoke '+coin(o.cost)+(o.used.length?' · Offer '+o.used.join('+'):''),canMove()&&s.phase==='play'&&!s.queue.length&&o.cost<=funds(p)?()=>play(['invoke',j,o.mask]):null),pn))):null)
 },pg))
}
function scores(){
 const [a,b]=[0,1].map(i=>score(s,i))
 return '<div class="scores"><div><b>Points</b>'+s.players.map(p=>'<strong>'+esc(p.name)+'</strong>').join('')+'</div>'+Object.keys(a).map(k=>'<div><span>'+k+'</span><b>'+a[k]+'</b><b>'+b[k]+'</b></div>').join('')+'</div>'
}
function points(){show('Score so far',()=>scores()+'<small>Guilds and treasury values update during play.</small>')}
function newMatch(){
 const key=saveKey(s),settings={level:s.level,agora:s.agora,pantheon:s.pantheon,first:s.tutorial?0:-1}
 room?.close();room=null;s=null;seen=null;clear()
 if(key==='host'){mode='home';render();online();return}
 chosen=key;opts=settings;mode='setup';render()
}
async function shareResult(){
 const card=picture
 if(!card||card.busy)return
 card.busy=true
 try{
  if(!card.blob&&!(await card.ready)){
   if(card===picture){picture=preparePicture(card.result,card.id);notice('Couldn’t prepare the scorecard. Tap Share to retry.')}
   return
  }
  if(card!==picture||stack.length||await sendPicture(card))return
  if(card!==picture||stack.length)return
  releasePreview()
  previewURL=URL.createObjectURL(card.blob)
  show('Share scorecard',()=>'<img class="sharePreview" src="'+previewURL+'" alt="'+esc(card.result.summary)+'">'+
   '<a class="savePicture" download="'+card.name+'" href="'+previewURL+'">Save PNG</a>'+
   (canSend(card)?button(icon('share')+'Share',async()=>{
    if(await sendPicture(card))close()
    else notice('Use Save PNG, then share the image from Files.')
   },'primary'):''))
 }catch{notice('Couldn’t open the image. Try Share again.')}
 finally{card.busy=false}
}
function finished(h){
 const r=result(h)
 if(!picture||picture.id!==h.id)picture=preparePicture(r,h.id)
 const actions=archive?
  button(icon('back',17)+'History',()=>{home();historyPage(archivePage)}):
  button(icon('plus',17)+'New game',newMatch)+button(icon('scroll',17)+'Match log',logView)
 const back=button(icon('home',19),home,'resultHome','Main menu')
 return resultView(r,actions+button(icon('share',18)+'Share',shareResult,'primary')+back)
}
function render(){
 clearTimeout(aiTimeout);handlers=[];main.inert=false
 document.body.classList.toggle('reduce',!pref.motion)
 if(!archive&&!s?.win)picture=null
 main.className=mode
 main.innerHTML=mode==='home'?homePage():mode==='setup'?setupPage():mode==='lobby'?lobby():mode==='archive'?finished(archive):gamePage()
 syncTable()
 if(stack.length)paintSheet()
 if(mode==='game'&&s.mode==='solo'&&!s.win&&actor(s)===1){
  const takeTurn=()=>{
   if(stack.length){aiTimeout=setTimeout(takeTurn,500);return}
   commit(step(s,computer(s)))
  }
  aiTimeout=setTimeout(takeTurn,640)
 }
}
let touch
const touchY=point=>verticalTouch(Number(shell.dataset?.turn),point)
main.addEventListener('touchstart',e=>{touch=e.target.closest('.city')?touchY(e.touches[0]):null},{passive:true})
main.addEventListener('touchend',e=>{
 if(touch==null||!s||stack.length)return
 const dy=touchY(e.changedTouches[0])-touch;touch=null
 if(Math.abs(dy)>38)city(dy>0?1-self():self())
},{passive:true})
window.addEventListener('error',e=>notice(e.message||'Something went wrong. Reopen the game.'))
window.addEventListener('unhandledrejection',e=>notice(e.reason?.message||'Could not complete that action.'))
function invitation(){
 if(location.hash.startsWith('#join=')){
  guestCode=codeFrom(location.hash.slice(6))
  history.replaceState(null,'',location.pathname)
  room?.close();room=null;s=null;archive=null;setup('join')
 }else render()
}
window.addEventListener('hashchange',invitation)
window.addEventListener('online',lookForUpdate)
window.addEventListener('pageshow',e=>{if(e.persisted)lookForUpdate()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)lookForUpdate()})
navigator.serviceWorker?.addEventListener?.('controllerchange',lookForUpdate)
invitation()
lookForUpdate()
if(navigator.serviceWorker)window.setInterval(()=>{if(mode==='home')lookForUpdate()},5*60*1000)
try{
 const expected=sessionStorage.getItem('duel3-update')
 if(expected){
  sessionStorage.removeItem('duel3-update')
  notice(release>=Number(expected)?'Updated to version '+release:'Update pending. Reopen the game.')
 }
}catch{}
