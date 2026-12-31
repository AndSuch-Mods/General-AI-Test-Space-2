// Ask the OS first. While a browser is rotating, viewport and angle events
// can arrive in either order. CSS sizes the shell in the first layout pass.
export function rotation(width,height,touch,type,angle){
 if(!touch||width<520||width<=height||height>600)return 0
 if(angle===270||angle===-90)return 90
 if(angle===90)return -90
 return type==='landscape-secondary'?90:-90
}

export function stayUpright(shell){
 const screen=window.screen
 if(!screen||!window.matchMedia)return
 const coarse=window.matchMedia('(pointer: coarse)')
 const phone=()=>coarse.matches&&Math.min(screen.width,screen.height)<=600
 const orient=screen.orientation
 let pending=false
 const refresh=e=>{
  const touch=phone()
  const legacy=window.orientation
  const reported=orient?.angle
  const early=e?.type==='orientationchange'&&Math.abs(legacy)===90
  const angle=early?legacy:reported||legacy||reported
  shell.dataset.phone=String(touch)
  // A keyboard may shorten an upright viewport without rotating the phone.
  // Remember which edge is up before the first landscape frame.
  if(angle===270||angle===-90||(!angle&&orient?.type==='landscape-secondary'))shell.dataset.side='90'
  else if(angle===90||!shell.dataset.side)shell.dataset.side='-90'
  shell.dataset.turn=String(rotation(window.innerWidth,window.innerHeight,touch,orient?.type,angle))
 }
 const lock=async()=>{
  if(pending||!phone()||document.hidden||!orient?.lock)return
  pending=true
  try{await orient.lock('portrait-primary')}
  catch(err){
   if(err.name==='NotSupportedError'||err.name==='TypeError'){
    try{await orient.lock('portrait')}catch{/* Keep the CSS fallback. */}
   }
  }finally{pending=false;refresh()}
 }
 const restore=()=>{if(!document.hidden){refresh();lock()}}
 restore()
 window.addEventListener('resize',refresh)
 window.addEventListener('orientationchange',refresh)
 window.addEventListener('pageshow',restore)
 orient?.addEventListener?.('change',refresh)
 document.addEventListener('fullscreenchange',restore)
 document.addEventListener('pointerdown',lock,{once:true,passive:true})
 document.addEventListener('visibilitychange',restore)
}

export function verticalTouch(turn,point){
 return turn===-90?point.clientX:turn===90?-point.clientX:point.clientY
}
