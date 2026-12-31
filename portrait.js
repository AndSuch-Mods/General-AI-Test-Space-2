// The operating system can decline an orientation lock. On touch phones keep
// the same portrait table by counter-rotating the shell, including the dialogs.
export function rotation(width,height,touch,type,angle){
 if(!touch||width<=height||height>600||type?.startsWith('portrait'))return 0
 if(angle===270||angle===-90)return 90
 if(angle===90)return -90
 if(type?.startsWith('landscape')||angle==null)return type==='landscape-secondary'?90:-90
 return 0
}

export function stayUpright(shell){
 const screen=window.screen
 if(!screen||!window.matchMedia)return
 const coarse=window.matchMedia('(pointer: coarse)')
 const phone=()=>coarse.matches&&Math.min(screen.width,screen.height)<=600
 const orient=screen.orientation
 const refresh=()=>{
  const turn=rotation(window.innerWidth,window.innerHeight,phone(),orient?.type,orient?.angle??window.orientation)
  shell.dataset.turn=String(turn)
 }
 const lock=async()=>{
  if(!phone()||document.hidden||!orient?.lock)return
  try{await orient.lock('portrait-primary')}catch{/* System policy can limit locking to fullscreen. */}
  refresh()
 }
 refresh()
 lock()
 window.addEventListener('resize',refresh)
 window.addEventListener('orientationchange',refresh)
 orient?.addEventListener?.('change',refresh)
 document.addEventListener('fullscreenchange',lock)
 document.addEventListener('pointerdown',lock,{once:true,passive:true})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){refresh();lock()}})
}

export function verticalTouch(turn,point){
 return turn===-90?point.clientX:turn===90?-point.clientX:point.clientY
}
