// The user's companion scorecard artwork and type, rendered locally.
import {laurel, medal} from './result-art.js'

async function vector(tag){
  const image=new Image();
  const svg=tag.includes('xmlns=')?tag:tag.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ');
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  await image.decode();
  return image;
}
export async function makePNG(r){
  const {rows,names,winner,summary,totals}=r
  const instant=!rows
  const temple=new Image()
  temple.src='./assets/temple.webp'
  const [leaves,glyphs]=await Promise.all([
    vector(laurel),Promise.all((instant?[medal(r.type)]:rows.map(row=>row.glyph)).map(vector)),
    temple.decode(),...['400 72px Lora','400 30px DM','700 54px DM'].map(f=>document.fonts.load(f).catch(()=>[]))
  ])
  const c=document.createElement('canvas')
  const tableEnd=instant?0:324+rows.reduce((sum,row)=>sum+(row.notes?94:73),0)
  c.width=1600
  c.height=instant?1600:2*(tableEnd+217)
  const ctx=c.getContext('2d')
  ctx.scale(2,2)
  const gold='#f4ca83', ink='#f3f5f6', dim='#b4c4ce';
  function fill(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
  function label(str,x,y,size,weight=400,color=ink,center=false,max=700,font='DM'){
    ctx.fillStyle=color;ctx.font=weight+' '+size+'px '+font;
    ctx.textAlign=center?'center':'left';ctx.textBaseline='middle';
    ctx.fillText(str,x,y,max);
  }
  const x=[446,651];
  function withLaurels(str,y,size){
    ctx.save();
    ctx.font='400 '+size+'px Lora';
    size=Math.min(size,size*610/ctx.measureText(str).width);
    label(str,400,y,size,400,gold,true,610,'Lora');
    const edge=400-Math.min(ctx.measureText(str).width/2,305)-60;
    ctx.drawImage(leaves,edge,y-26,45,48);
    ctx.translate(800,0);
    ctx.scale(-1,1);
    ctx.drawImage(leaves,edge,y-26,45,48);
    ctx.restore();
  }
  function png(){
    return new Promise((resolve,reject)=>c.toBlob(b=>{
      c.width=c.height=0
      if(b)resolve(b)
      else reject(Error('PNG failed'))
    },'image/png'))
  }
  fill(0,0,800,c.height/2,'#07151d');
  ctx.drawImage(temple,0,0,800,267);
  const fade=ctx.createLinearGradient(0,183,0,268);
  fade.addColorStop(0,'rgba(7,21,29,0)');fade.addColorStop(1,'#07151d');
  fill(0,183,800,85,fade);
  if('letterSpacing' in ctx)ctx.letterSpacing='3px';
  label('7 WONDERS DUEL',53,64,22,700,gold);
  if('letterSpacing' in ctx)ctx.letterSpacing='0px';
  label(instant?'Final result':'Final score',50,126,69,400,'#fff9ef',false,355,'Lora');
  fill(53,199,41,2,gold);
  label(r.kind,109,201,24,400,'#ebdfc9');
  if(instant){
    ctx.drawImage(glyphs[0],290,249,220,209);
    label(r.title,400,503,49,400,'#fff8ea',true,700,'Lora');
    label(r.reason,400,559,27,400,dim,true);
    fill(46,611,708,1.5,'#967640');
    withLaurels(summary,690,51);
    label(r.opponent,400,749,27,400,dim,true,690);
    return png();
  }
  label('Points',54,291,24,400,dim);
  x.forEach((cx,i)=>label(names[i],cx,291,27,700,ink,true,194));
  fill(46,323,708,1.4,'#42505a');
  let top=324;
  rows.forEach(({name,values,notes},i)=>{
    const height=notes?94:73;
    const mid=top+height/2, y=mid-(notes?12:0);
    ctx.drawImage(glyphs[i],54,mid-16.5,33,33);
    label(name,105,mid+1,28,400,'#e4ecef',false,228);
    x.forEach((cx,i)=>{
      label(values[i],cx,y+1,30,400,ink,true);
      if(notes)label(notes[i],cx,y+31,21,400,dim,true);
    });
    top+=height;
    fill(46,top-1,708,1.3,i<rows.length-1?'#293b45':'#aa8b57');
  });
  label('Total',54,top+56,33,700);
  x.forEach((cx,i)=>label(totals[i],cx,top+56,54,700,i===winner?'#ffcf7c':ink,true,195));
  fill(0,top+112,800,105,'#191f21');fill(0,top+112,800,1,'#504631');
  withLaurels(summary,top+165,30);
  return png();
}

// Prepare before the tap so native sharing can use the original user gesture.
export function preparePicture(r,id){
 const image={id,result:r,name:'Duel-'+r.type+'.png'}
 image.ready=makePNG(r).then(blob=>{
  image.blob=blob
  try{image.file=new File([blob],image.name,{type:'image/png'})}
  catch{/* A Blob is enough for the download fallback. */}
  return true
 }).catch(()=>false)
 return image
}

export function canSend(image){
 try{
  return !!(image.file&&navigator.share&&(!navigator.canShare||navigator.canShare({files:[image.file]})))
 }catch{return false}
}
export async function sendPicture(image){
 try{
  if(!canSend(image))return false
  await navigator.share({files:[image.file]})
  return true
 }catch(err){
  return err.name==='AbortError'
 }
}
