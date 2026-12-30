// PeerJS handles the handshake. A guest sends proposed moves, never a replacement game.
import {actor,step,perspective} from './engine.js'
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const randomCode=(n=6)=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>alphabet[v%32]).join('')
export const cleanName=(n,fallback)=>String(n??'').replace(/[^\p{L}\p{N} .'-]/gu,'').trim().slice(0,14)||fallback
export const codeFrom=raw=>String(raw).toUpperCase().replace(/[^A-Z2-9]/g,'').slice(0,26)
let loader
async function loadPeer(){
 if(window.Peer)return window.Peer
 if(!loader)loader=new Promise((ok,fail)=>{
  const lib=document.createElement('script')
  lib.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js'
  lib.onload=()=>ok(window.Peer)
  lib.onerror=()=>{loader=null;fail(Error('Could not load the connection library. Check your internet connection.'))}
  document.head.append(lib)
 })
 return loader
}
const failures={'unavailable-id':'That code is in use. Create a fresh room.','peer-unavailable':'No host found for this code. Ask the host to open the room.','browser-incompatible':'This browser does not support live play. Open the game in Safari or Chrome.','network':'The connection service is unreachable. Check your network.','webrtc':'The phones could not connect. Try a different network.'}
const prefix='aegean-duel-3-'
export class Room {
 constructor(config,onChange){
  this.settings=config
  this.host=!!config.host
  this.onChange=onChange
  this.status='Connecting'
  this.alive=true
  this.code=config.code
  this.game=config.game
  this.seq=0
 }
 change(status){if(!this.alive)return;this.status=status;this.onChange(this)}
 async open(){
  const seq=++this.seq
  this.disposePeer()
  this.change('Connecting')
  const active=()=>this.alive&&seq===this.seq
  this.timer=setTimeout(()=>{if(active()&&!this.connected)this.fail(this.code.length===26?'Relay timed out. Check that both devices opened the latest invite.':this.status==='Connecting'?'The connection service timed out. Try again.':'The direct connection timed out. Keep both games open or try another network.')},20000)
  try{
   if(this.code.length===26){
    const {relay}=await import('./relay.js')
    if(active())await relay(this,seq)
    return
   }
   const Peer=await loadPeer()
   if(!active())return
   const peer=this.peer=new Peer(this.host?prefix+this.code:prefix+'guest-'+randomCode(16),{secure:true,debug:0})
   peer.on('open',()=>{
    if(!active()||this.connected)return
    if(this.host){clearTimeout(this.timer);this.change('Waiting for guest')}
    else {this.change('Contacting host');this.attach(peer.connect(prefix+this.code,{reliable:true,serialization:'json'}),seq)}
   })
   peer.on('connection',conn=>{if(!active()||!this.host)conn.close();else this.attach(conn,seq)})
   peer.on('error',e=>{if(active()&&!this.connected)this.fail(failures[e.type]||'The room could not connect. Try again.')})
   peer.on('disconnected',()=>{if(active()&&!peer.destroyed&&!peer.open){try{peer.reconnect()}catch{if(!this.connected)this.fail('The room lost its signal. Reconnect to continue.')}}})
  }catch(e){if(active())this.fail(e.message)}
 }
 attach(c,seq){
  const active=()=>this.alive&&this.seq===seq
  let rejected=false
  if(!this.host)c.on('iceStateChanged',state=>{
   if(active()&&!this.connected&&!this.link&&state==='checking')this.change('Linking devices')
  })
  const reject=reason=>{rejected=true;c.send({type:'refused',reason});setTimeout(()=>c.close(),350)}
  c.on('open',()=>{
   if(!active()){c.close();return}
   if(!this.host){
    clearTimeout(this.timer)
    this.timer=setTimeout(()=>{if(active()&&!this.connected)this.fail('No response from the host. Please rejoin.')},120000)
    this.link=c;c.send({type:'join',token:this.settings.token,name:this.settings.name})
    this.change('Waiting for approval')
   }
  })
  c.on('data',m=>{
   if(!active()||rejected||!m||typeof m!=='object')return
   if(this.host&&m.type==='join'){
    if(this.link===c||this.request?.c===c)return
    if(typeof m.token!=='string'||!/^[A-Z2-9]{24}$/.test(m.token)||typeof m.name!=='string')return reject('Invalid player')
    if(this.request||this.link?.open&&this.settings.guest!==m.token)return reject('Both seats are taken.')
    if(this.link&&this.settings.guest===m.token){
     const old=this.link;this.link=null;old.close()
    }
    if(this.settings.guest&&this.settings.guest!==m.token)return reject('This match is reserved for its original guest.')
    this.request={c,token:m.token,name:cleanName(m.name,'Guest')}
    if(this.settings.guest)this.approve(true)
    else this.change('Approve guest')
    return
   }
   if(c!==this.link)return
   if(!this.host&&m.type==='refused'){this.fail(String(m.reason).slice(0,120));return}
   if(m.type==='ping'){c.send({type:'pong'});return}
   if(m.type==='pong'){this.pong=Date.now();return}
   if(this.host&&m.type==='move'){
    if(m.id===this.game.id&&m.rev===this.game.rev&&actor(this.game)===1){
     try{this.game=step(this.game,m.action,1,m.protect===true)}catch{this.sync();return}
     this.onChange(this)
    }
    this.sync()
   }else if(!this.host&&m.type==='state'&&m.game?.mode==='online'&&Array.isArray(m.game.players)){
    if(this.game?.id===m.game.id&&this.game.rev>m.game.rev)return
    this.game=m.game;this.busy=false;clearTimeout(this.wait)
    if(!this.connected)this.startPulse()
    this.change('Connected')
   }
  })
  const drop=()=>{
   if(!active()||rejected)return
   if(c===this.link)this.fail('Your opponent disconnected. Reconnect to resume.')
   else if(this.request?.c===c){this.request=null;this.change('Waiting for guest')}
  }
  c.on('error',drop);c.on('close',drop)
 }
 approve(accept){
  if(!this.request)return
  const {c,token,name}=this.request;this.request=null
  if(!accept){c.send({type:'refused',reason:'The host declined the request.'});setTimeout(()=>c.close(),350);this.change('Waiting for guest');return}
  if(!c.open){this.change('Waiting for guest');return}
  if(!this.settings.guest)this.game.players[1].name=name
  this.settings.guest=token;this.link=c;this.startPulse();this.change('Connected');this.sync()
 }
 startPulse(){
  this.connected=true;clearTimeout(this.timer);clearInterval(this.pulse);this.pong=Date.now()
  this.pulse=setInterval(()=>{
   if(Date.now()-this.pong>45000){this.fail('The other phone stopped responding. Reconnect to resume.');return}
   if(this.link?.open)this.link.send({type:'ping'})
  },9000)
 }
 sync(){if(this.link?.open&&this.host)this.link.send({type:'state',game:perspective(this.game,1)})}
 play(action,protect){
  if(!this.connected||!this.link?.open||this.busy)return
  if(this.host){this.game=step(this.game,action,0,protect);this.onChange(this);this.sync()}
  else{
   this.busy=true
   this.link.send({type:'move',action,id:this.game.id,rev:this.game.rev,protect})
   this.wait=setTimeout(()=>this.fail('The host did not confirm that move. Reconnect to check it.'),12000)
  }
 }
 fail(reason){this.seq++;this.disposePeer();this.reason=reason;this.change('Disconnected')}
 disposePeer(){
  clearTimeout(this.wait);clearTimeout(this.timer);clearInterval(this.pulse)
  this.connected=false;this.busy=false;this.link=null;this.request=null
  this.peer?.destroy();this.peer=null
 }
 close(){this.alive=false;this.seq++;this.disposePeer()}
}
