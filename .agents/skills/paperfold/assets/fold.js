const $=s=>document.querySelector(s),stage=$('main'),shade=$('#shadow'),bridge=undefined
const post=msg=>bridge?.postMessage(msg)
document.body.classList.toggle('native',!!bridge)
const sheets=Array.from({length:16},(_,i)=>{
 const el=document.createElement('article')
 el.dataset.page=i;el.innerHTML=panel(i);stage.append(el);return el
})
const frontRow=[1,2,3,4,5,6,7,8],backRow=[15,9,10,11,12,13,14,0]
const chapters=[[0],[1,2],[3,4],[5,6],[7,8],[9,10],[11,12],[13,14],[15]]
const chapter=i=>i===15?8:Math.ceil(i/2)
const faceOf=i=>i>=1&&i<=8?frontRow:backRow
const seams=frontRow.slice(1).map((_,i)=>{
 const s=document.createElement('div');s.className='seam';s.dataset.join=i
 document.body.append(s);return s
})
// The paper, shadow and creases share one compositor translation while panning.
const plane=document.createElement('div')
plane.id='paperPlane';document.body.append(plane);plane.append(shade,stage,...seams)
let row=[0],overview=false,chapterID=0,layout,hold,anim=false,frame,prevTap,practiceTimer
let xShift=0,yShift=0,dragFrame=0,pendingMove=null,lastClip='',stack=[],readingSize=0
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const side=n=>Math.floor(Math.min(n===1?540:486,innerHeight*.74,innerWidth*(bridge?.95:.93)/n))
const physical=()=>Math.min(devicePixelRatio,1.6)
function box(n,unit){
 const w=unit*n,h=unit
 const x=Math.round(clamp((innerWidth-w)/2+xShift,0,innerWidth-w)),y=Math.round(clamp((innerHeight-h)/2+yShift,0,innerHeight-h))
 return {x,y,w,h}
}
function pixelBox(r){
 const px=v=>Math.round(v*devicePixelRatio)
 return [px(r.x),px(r.y),px(r.x+r.w)-px(r.x),px(r.y+r.h)-px(r.y)].join(',')
}
function clip(r,offsetRatio){
 if(!bridge)return
 const bounds=pixelBox(r)+(offsetRatio==null?'':'@'+offsetRatio.toFixed(5))
 if(lastClip!==bounds){post('shape:'+bounds);lastClip=bounds}
}
// Keep the spread in page coordinates. Only the viewport is clipped to the
// monitor, so the fold geometry still refers to all the leaves at high zoom.
let tipTimer=0,tipVisible=false,mousePoint=null
const zoomLimit=()=>Math.max(side(8),Math.min(1080,innerHeight*.94))
const defaultView=()=>{const a=box(8,side(8));return {h:a.h,dx:a.x+(a.w-innerWidth)/2,dy:a.y+(a.h-innerHeight)/2}}
function range(c,length,screen){
 const grip=Math.min(length*.5,screen*.35,Math.max(60,side(8)*.8))
 return clamp(c,grip-length/2,screen-grip+length/2)
}
function limitView(v,n=row.length){
 const h=clamp(v.h,side(8),zoomLimit())
 return {h,dx:range(innerWidth/2+v.dx,h*n,innerWidth)-innerWidth/2,
  dy:range(innerHeight/2+v.dy,h,innerHeight)-innerHeight/2}
}
function stripBox(n,unit,offset=camera.view){
 if(!overview||!offset)return box(n,unit)
 const w=unit*n
 return {x:range(innerWidth/2+offset.dx,w,innerWidth)-w/2,
  y:range(innerHeight/2+offset.dy,unit,innerHeight)-unit/2,w,h:unit}
}
function visible(r){
 const x=Math.max(0,r.x),y=Math.max(0,r.y)
 return {x,y,w:Math.max(1,Math.min(innerWidth,r.x+r.w)-x),h:Math.max(1,Math.min(innerHeight,r.y+r.h)-y)}
}
// Preserve the pointer anchor and edge flip of the archived specimen note.
// Cache the transparent lettering and moving parts separately for both hosts.
const tip=document.createElement('div')
const hintLife=5400,hintWidth=132,hintHeight=44
tip.className='gesture-note'
tip.setAttribute('role','tooltip')
tip.setAttribute('aria-label',ui('Scroll to zoom, middle-drag to pan, click a crease to fold','滚轮缩放，按住中键拖动，点击中缝折叠'))
tip.style.cssText='position:fixed;pointer-events:none;z-index:60;opacity:0;width:min(132px,calc(100vw - 10px));aspect-ratio:132/44;background:transparent'
const inkLayers=['zoom','pan','crease','wheel','press'].map((name,i)=>{
 const canvas=document.createElement('canvas')
 canvas.className=name;canvas.width=hintWidth*3;canvas.height=hintHeight*3
 canvas.style.setProperty('--delay',((i%3)*1.8)+'s')
 tip.append(canvas);return canvas
})
document.body.append(tip)
function paintHint(){
 const contexts=inkLayers.map(c=>{
  const g=c.getContext('2d');g.scale(3,3)
  g.lineCap=g.lineJoin='round';return g
 })
 const [,,crease,wheel,press]=contexts
 contexts.forEach((g,i)=>g.translate([18,-99,-235][i%3],0))
 function mark(g,path,stroke=0){
  g.strokeStyle='rgba(255,255,255,.87)';g.lineWidth=stroke+2.25;g.stroke(path)
  g.fillStyle=g.strokeStyle='#090909'
  if(stroke){g.lineWidth=stroke;g.stroke(path)}else g.fill(path)
 }
 function capsule(g,x,y,w,h,r,line){
  const path=new Path2D();path.roundRect(x,y,w,h,r);mark(g,path,line)
 }
 const left=[6,108,241]
 for(let i=0;i<2;i++)capsule(contexts[i],left[i],9,17.5,26,8.75,1.65)
 capsule(wheel,13.3,14,3,6,1.5)
 capsule(press,114.2,12,5.1,10,2.55)
 mark(crease,new Path2D('M249 15L241 12V30L249 33L257 30L264 33V15L257 12Z M249 15V33 M257 12V30'),1.6)
 for(let i=0;i<3;i++){
  const g=contexts[i]
  const label=ui(['Scroll to zoom','Middle-drag','Click to fold'],['滚轮缩放','中键拖动','点击中缝'])[i]
  const x=left[i]+(i===2?31:25)
  g.font='600 12px system-ui,sans-serif'
  g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=2.5;g.strokeText(label,x,26,76)
  g.fillStyle='#090909';g.fillText(label,x,26,76)
 }
}
paintHint()
let hintImages
const grabStyle=document.createElement('style')
grabStyle.textContent=[
 'body.pan-active,body.pan-active *{cursor:grabbing!important}',
 '#paperPlane.printed>.seam{opacity:0}',
 '#paperPlane{position:absolute;top:0;left:0} .pan-active #paperPlane{pointer-events:none} @media print{#paperPlane{display:contents!important}}',
 '#paperPlane>.seam:before{width:2px;transform:translateX(-50%)}#paperPlane>.seam:after{width:3px;transform:translateX(-50%)}',
 '.gesture-note canvas{position:absolute;inset:0;width:100%;height:100%}',
 '@media print{.gesture-note{display:none}}',
 '@media (prefers-reduced-motion:no-preference){',
 '.gesture-note.live canvas{animation:breathe 1.8s ease-in-out var(--delay) both}',
 '.gesture-note.live .wheel{animation-name:breathe,rollHint}',
 '.gesture-note.live .press{animation-name:breathe,pressHint}',
 '@keyframes breathe{0%,100%{opacity:0} 17%,82%{opacity:1} 50%{opacity:.74}}',
 '@keyframes rollHint{0%,13%,77%,100%{transform:translateY(0)} 45%{transform:translateY(3px)}}',
 '@keyframes pressHint{0%,20%,83%,100%{transform:translateY(0)} 40%,63%{transform:translateY(3px)}}}',
 '@media (prefers-reduced-motion:reduce){.gesture-note.live canvas{animation:stepHint 1.8s steps(1,end) var(--delay) both}}',
 '@keyframes stepHint{from{visibility:visible}to{visibility:hidden}}',
 '@media (prefers-reduced-motion:reduce){.gesture-note.live canvas{visibility:hidden;animation-fill-mode:none}}'
].join('')
document.head.append(grabStyle)
const rememberMouse=e=>{mousePoint=e.pointerType==='touch'?null:{x:e.clientX,y:e.clientY}}
document.addEventListener('pointermove',rememberMouse,true)
document.addEventListener('pointerdown',rememberMouse,true)
function hideTip(){
 if(!tipVisible)return
 clearTimeout(tipTimer);tipVisible=false;tip.style.opacity='0';tip.classList.remove('live')
 if(bridge)post('hint:hide')
}
function showTip(){
 hideTip()
 if(!bridge&&!mousePoint&&matchMedia('(pointer:coarse)').matches)return
 tipVisible=true
 if(bridge){
  if(!hintImages){
   hintImages=inkLayers.map(el=>el.toDataURL().split(',')[1]).join('|')
   post('hint:art:'+hintImages)
  }
  post(reduced.matches?'hint:quiet':'hint:show')
 }else{
  const m=mousePoint||{x:innerWidth/2,y:innerHeight/2}
  const w=tip.offsetWidth,h=tip.offsetHeight
  const x=m.x-w/2,above=m.y-13-h,below=m.y+13
  const y=above>=5||below+h>innerHeight-5?above:below
  tip.style.left=clamp(x,5,innerWidth-w-5)+'px'
  tip.style.top=clamp(y,5,innerHeight-h-5)+'px'
  tip.style.opacity='1';tip.classList.add('live')
 }
 tipTimer=setTimeout(hideTip,hintLife)
}

window.addEventListener('beforeprint',()=>{hideTip();printSurface.hide()})
window.addEventListener('afterprint',()=>{if(overview&&!anim)positionPaper()})
const printSurface=new PaperRenderer(plane,stage)
// The alpha channel of the rendered sheet defines its silhouette, even
// between two desktop presents. Only change the native hit map at gesture
// boundaries, never while drawing successive frames of the same motion.
let sweeping=false,settleFrame=0
function reserveInput(dest){
 if(!bridge)return
 cancelAnimationFrame(settleFrame)
 sweeping=true
 lastClip=''
 post('sweep:'+(dest?pixelBox(visible(stripBox(row.length,dest.h,dest))):'grab'))
}
function settleInput(){
 if(!sweeping)return
 cancelAnimationFrame(settleFrame)
 function commit(){
  sweeping=false
  if(overview&&!anim&&game.hidden&&foldSurface.hidden){
   lastClip=pixelBox(visible(layout))
   post('rest:'+lastClip)
  }
 }
 if(document.hidden)commit()
 else settleFrame=requestAnimationFrame(()=>{settleFrame=requestAnimationFrame(commit)})
}
const camera=new PaperCamera({
 begin:reserveInput,end:settleInput,
 paint:positionPaper,home:defaultView,
 constrain:v=>limitView(v),minimum:()=>side(8),maximum:zoomLimit,
 instant:()=>reduced.matches
})
const pointerInView=e=>({x:e.clientX-innerWidth/2,y:e.clientY-innerHeight/2})
function wheel(e){
 if(!overview||!camera.view)return
 e.preventDefault()
 if(hold||anim)return
 hideTip()
 const factor=e.deltaMode===1?18:e.deltaMode===2?innerHeight:1
 if(e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)){
  camera.scroll((e.deltaX||e.deltaY)*factor)
 }else if(e.deltaY){
  camera.wheel(pointerInView(e),clamp(e.deltaY*factor,-360,360))
 }
}
document.addEventListener('wheel',wheel,{passive:false})
for(const type of ['mousedown','auxclick'])document.addEventListener(type,e=>{
 if(overview&&e.button===1)e.preventDefault()
},true)
// Mount all printed geometry once at 900 units per page. Content, shadows,
// crease marks and hit targets stay in this coordinate system during input.
function mountPaper(){
 plane.style.transformOrigin='0 0'
 stage.style.transform='none'
 stage.style.clipPath=''
 if(!bridge)shade.style.cssText='left:0;top:0;width:'+row.length*900+'px;height:900px;box-shadow:0 4px 15px #0001,0 32px 90px -40px #0002'
 seams.forEach((el,j)=>{
  el.hidden=j>=row.length-1
  if(el.hidden)return
  el.classList.toggle('ridge',ridgeAt(row,j))
  el.style.cssText='left:'+((j+1)*900-32)+'px;top:0;width:64px;height:900px;--bottom:846px'
 })
}
function positionPaper(){
 const n=row.length,unit=overview?camera.view.h:readingSize?side(2):side(n)
 layout=stripBox(n,unit)
 plane.style.transform=PaperCamera.matrix(layout.x,layout.y,unit)
 if(overview)printSurface.draw(layout,row,sprites)
 else printSurface.hide()
 if(!overview||!sweeping)clip(visible(layout))
}

let lastOverview=false
function flat(){
 releaseLeaf()
 if(lastOverview!==overview){lastOverview=overview;lastClip='';post(overview?'view:spread':'view:read')}
 camera.mount(overview?camera.view||defaultView():null)
 mountPaper();stage.className=overview?'multi':''
 plane.style.willChange=overview?'transform':'auto'
 for(let i=0;i<sheets.length;i++){
  const j=row.indexOf(i),el=sheets[i]
  el.style.zIndex='';el.hidden=j<0
  if(j>=0)el.style.transform='translateX('+(j*900)+'px)'
 }
 foldSurface.hidden=true;game.hidden=true;positionPaper()
}

const game=document.createElement('canvas')
game.id='paperGame';document.body.append(game)
const ctx=game.getContext('2d',{alpha:false})
const sprites=[],serial=new XMLSerializer()
let misses=0
// Rasterize each page once at rest. Never reflow live text during a fold.
const printStyle=document.querySelector('style').textContent+' article{display:block!important;position:relative}article:before{display:none}.hint{animation:none!important}'
// The back strip is viewed after turning the sheet around its vertical axis.
const opposite=[],pendingPrint=[]
frontRow.forEach((i,j)=>{
 const k=backRow[backRow.length-1-j]
 opposite[i]=k
 opposite[k]=i
})
function reverseInk(page,back){
 const layer=document.createElement('canvas')
 layer.width=layer.height=450
 layer.className='verso'
 layer.dataset.reverse=opposite[page]
 layer.setAttribute('aria-hidden','true')
 layer.style.opacity=page===0 ? .031 : .043
 const g=layer.getContext('2d',{alpha:false})
 g.fillStyle='#fff'
 g.fillRect(0,0,450,450)
 g.translate(450,0)
 g.scale(-1,1)
 g.filter='grayscale(1) blur(0.68px)'
 g.drawImage(back,0,0,450,450)
 return layer
}
function cachePage(i){
 if(sprites[i])return
 if(pendingPrint[i])return pendingPrint[i]
 const k=opposite[i]
 // Capture both clean faces before adding ink on either. A fold or a zoom
 // must use the same print as the live page, even during the first load.
 const job=Promise.all([cleanPage(i),cleanPage(k)]).then(([a,b])=>{
  const layers=[reverseInk(i,b),reverseInk(k,a)]
  for(const [page,image,layer] of [[i,a,layers[0]],[k,b,layers[1]]]){
   const g=image.getContext('2d')
   g.save()
   g.globalAlpha=Number(layer.style.opacity)
   g.globalCompositeOperation='multiply'
   g.drawImage(layer,0,0,900,900)
   g.restore()
   sheets[page].prepend(layer)
   sprites[page]=image
  }
 }).finally(()=>{pendingPrint[i]=pendingPrint[k]=null})
 pendingPrint[i]=pendingPrint[k]=job
 return job
}
async function cleanPage(i){
 const el=sheets[i].cloneNode(true)
 el.hidden=false;el.removeAttribute('style')
 el.querySelectorAll('animateTransform').forEach(n=>n.remove())
 const html='<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900"><foreignObject width="900" height="900"><div xmlns="http://www.w3.org/1999/xhtml" style="font-family:Arial,Microsoft YaHei UI,sans-serif"><style>'+printStyle.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</style>'+serial.serializeToString(el)+'</div></foreignObject></svg>'
 const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(html)
 await img.decode()
 const a=document.createElement('canvas');a.width=900;a.height=900
 const c=a.getContext('2d',{alpha:false});c.fillStyle='#fff';c.fillRect(0,0,900,900);c.drawImage(img,0,0)
 return a
}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function warmup(){
 for(const i of [0,2,3,4,8,7,6,5]){
  await cachePage(i)
  if(i%2===0)await delay(9)
 }
}
let gameWidth=0,gameHeight=0
function scene(r){
 printSurface.hide()
 foldSurface.hidden=true
 const crop=visible(r),d=physical(),width=Math.round(crop.w*d),height=Math.round(crop.h*d)
 if(game.hidden){
  plane.style.transform='none'
  gameWidth=Math.ceil(innerWidth*d)+4
  gameHeight=Math.ceil(Math.max(side(1)*1.18,overview?zoomLimit()*1.15:0)*d)+4
  if(game.width!==gameWidth||game.height!==gameHeight){game.width=gameWidth;game.height=gameHeight}
  game.style.width=gameWidth/d+'px';game.style.height=gameHeight/d+'px'
  game.hidden=false;stage.classList.add('rendering')
  seams.forEach(s=>s.hidden=true)
 }
 game.style.transform='translate3d('+crop.x+'px,'+crop.y+'px,0)'
 game.style.clipPath='inset(0 '+(gameWidth-width)/d+'px '+(gameHeight-height)/d+'px 0)'
 if(!bridge)shade.style.cssText='left:'+r.x+'px;top:'+r.y+'px;width:'+r.w+'px;height:'+r.h+'px'
 ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#f9f9f9';ctx.fillRect(0,0,width,height)
 ctx.translate((r.x-crop.x)*d,(r.y-crop.y)*d)
 ctx.scale(r.h*d/900,r.h*d/900)
 clip(crop,r.offsetRatio)
 return crop
}
function paper(i,x,w=900,shade=0){
 if(w<.05)return
 if(sprites[i])ctx.drawImage(sprites[i],x,0,w+.35,900)
 else{misses++;ctx.fillStyle='#faf9f2';ctx.fillRect(x,0,w,900);cachePage(i)}
 if(shade){ctx.fillStyle='rgba(73,51,29,'+shade+')';ctx.fillRect(x,0,w,900)}
}
function gradient(x,w,colors){
 if(Math.abs(w)<.01)return
 const g=ctx.createLinearGradient(x,0,x+w,0)
 colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
 ctx.fillStyle=g;ctx.fillRect(x,-250,w,1400)
}
function tween(duration,draw,done,launch=0){
 if(anim)return
 camera.stop();hideTip();anim=true;clearDemo()
 let begin
 function tick(now){
  if(begin===undefined)begin=now
  const t=reduced.matches||duration<=0?1:clamp((now-begin)/duration)
  const p=t*(launch+(3-2*launch)*t+(launch-2)*t*t)
  if(t<1){draw(p);frame=requestAnimationFrame(tick)}
  else{anim=false;done();flat()}
 }
 frame=requestAnimationFrame(tick)
}
// Fold the cached sheet on a single surface. A spine closer to the reader
// is taller at BOTH ends. Limit the pitch by the narrower adjoining leaf.
const foldSurface=document.createElement('div')
foldSurface.hidden=true
foldSurface.id='foldSurface'
foldSurface.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:4;overflow:hidden;background:var(--paper,#fff)'
document.body.append(foldSurface)
// Continue the stock beneath the antialiased rim without stretching the print.
grabStyle.append('#foldSurface>div::before{content:"";position:absolute;inset:-7% 0;z-index:-1;background:var(--paper,#fff)}')
const folds=Array.from({length:9},()=>{
 const el=document.createElement('div'),light=document.createElement('div'),tint=document.createElement('div')
 el.style.cssText='position:absolute;left:0;top:0;width:900px;height:900px;transform-origin:0 0;will-change:transform'
 light.style.cssText='position:absolute;inset:-7% 0;will-change:opacity;background:linear-gradient(90deg,#15151542,transparent 11%,transparent 89%,#16161631)'
 tint.style.cssText="position:absolute;inset:-7% 0;background:#191919;will-change:opacity"
 el.append(light,tint);foldSurface.append(el)
 return {el,light,tint}
})
function foldVertices(points,r,origin){
 const scale=r.h/900
 return points.map(([x,depth],j)=>{
  const a=j?x-points[j-1][0]:Infinity
  const b=j+1<points.length?points[j+1][0]-x:Infinity
  const span=Math.min(a,b)
  const z=(depth-origin)*.54
  // Saturation is continuous even as a leaf goes edge-on.
  const limit=span*.104
  const rise=limit>0?limit*z/Math.hypot(limit,z)*scale:0
  return [r.x+x*scale,r.y+origin*scale-rise,r.y+origin*scale+r.h+.88*rise]
 })
}
function foldOutline(vertices){
 const top=[],bottom=[]
 function add(x,a,b){top.push([x,a]);bottom.push([x,b])}
 for(let j=0;j<vertices.length;j++){
  const p=vertices[j],l=vertices[j-1],r=vertices[j+1]
  if(!l||!r){add(...p);continue}
  const left=p[0]-l[0],right=r[0]-p[0],radius=Math.min(5,left*.22,right*.22)
  if(radius<.5){add(...p);continue}
  // A short quadratic across the paper thickness softens only the tip.
  for(let k=0;k<=4;k++){
   const u=k/4,a=(1-u)**2*radius/left,b=u*u*radius/right
   const at=i=>p[i]+a*(l[i]-p[i])+b*(r[i]-p[i])
   add(at(0),at(1),at(2))
  }
 }
 return top.concat(bottom.reverse())
}
function drawCreases(items,points,r,wave,cover=0,offsetRatio,origin=0){
 releaseLeaf()
 if(foldSurface.hidden){
  printSurface.hide()
  game.hidden=true;plane.style.transform='none'
  stage.classList.add('rendering');seams.forEach(s=>s.hidden=true)
  shade.style.visibility='hidden';foldSurface.hidden=false
 }
 const vertices=foldVertices(points,r,origin)
 function panel(j,id,a,b,shade){
  const {el,light,tint}=folds[j],w=b[0]-a[0]
  el.hidden=w<.05
  if(el.hidden)return
  const image=sprites[id]
  if(!image){if(el.firstChild!==light)el.firstChild.remove();return}
  if(el.firstChild!==image){
   if(el.firstChild!==light)el.firstChild.remove()
   el.prepend(image)
  }
  // Map the cached square to the four projected corners, with subpixel
  // overdraw along the vertical join. The outline alone cuts the rim.
  const bleed=Math.min(1.1/devicePixelRatio,w*.06)*wave
  const left=a[0]-bleed,right=b[0]+bleed
  const h=a[2]-a[1],q=h/(b[2]-b[1])
  const m=[(right*q-left)/900,(b[1]*q-a[1])/900,0,(q-1)/900,0,h/900,0,0,0,0,1,0,left,a[1],0,1]
  el.style.transform='matrix3d('+m.join(',')+')'
  light.style.opacity=wave
  tint.style.opacity=shade
 }
 items.forEach((id,j)=>{
  const a=vertices[j],b=vertices[j+1]
  const delta=b[1]-a[1],slope=Math.abs(delta)/Math.max(.1,b[0]-a[0])
  panel(j,id,a,b,Math.min(wave,slope*12)*(delta<0?.135:.018))
 })
 for(let j=items.length;j<9;j++)folds[j].el.hidden=true
 if(cover>.00001){
  const a=vertices[1],b=vertices[2]
  panel(8,0,a,a.map((v,i)=>v+(b[i]-v)*cover),0)
 }
 const outline=foldOutline(vertices)
 if(bridge){
  // The OS clips the native window. Do not clip a second, asynchronously
  // painted polygon inside it. Both hosts consume the same perimeter.
  const d=devicePixelRatio
  const px=v=>Math.round(v*d),xs=outline.map(p=>p[0]),ys=outline.map(p=>p[1])
  const l=px(Math.min(...xs)),t=px(Math.min(...ys))
  const bounds=[l,t,px(Math.max(...xs))-l,px(Math.max(...ys))-t]
  const shape=bounds.join(',')+'|'+outline.flat().map(px).join(',')+(offsetRatio==null?'':'@'+offsetRatio.toFixed(5))
  if(lastClip!==shape){post('shape:'+shape);lastClip=shape}
 }else foldSurface.style.clipPath='polygon('+outline.map(([x,y])=>x.toFixed(3)+'px '+y.toFixed(3)+'px').join(',')+')'
}

// The moving leaf tucks under its neighbour. Their outer edges remain
// level with the strip and only their shared edge rises or recedes.
function creasePlan(items,j,t,unit){
 const ridge=ridgeAt(items,j),wave=Math.sin(Math.PI*t),bend=.135*wave*wave
 const fraction=1-t,sliding=fraction+bend,standing=1-bend
 const rise=wave*118*(ridge?1:-1),baseline=Math.max(0,-rise)
 const points=[[0,baseline]]
 for(let k=0;k<items.length;k++){
  const span=k===j?(ridge?sliding:standing):k===j+1?(ridge?standing:sliding):1
  points.push([points[k][0]+900*span,baseline+(k===j?rise:0)])
 }
 const r=stripBox(items.length-t,unit)
 r.lift=Math.abs(rise)*unit/900
 r.y-=baseline*unit/900
 return {points,r,wave}
}
function hinge(items,j,t,unit){
 const {points,r,wave}=creasePlan(items,j,t,unit)
 drawCreases(items,points,r,wave,0,undefined,points[0][1])
}

function folded(items,j){return items.filter((_,k)=>k!==(ridgeAt(items,j)?j:j+1))}
function fold(j=Math.floor((row.length-2)/2),initial=0,finish=true){
 if(j<0||j>=row.length-1)return
 const before=row.slice(),unit=layout.h
 tween(355*Math.sqrt(Math.abs(+finish-initial)),u=>hinge(before,j,initial+(+finish-initial)*u,unit),()=>{
  if(!finish)return
  stack.push({before,j});row=folded(before,j)
  if(!overview)readingSize=1
 },initial?1.45:0)
}
// Ridge and valley belong to the physical crease, even after a neighbour folds.
function ridgeAt(items,j){
 const face=faceOf(items[0]),index=face.indexOf(items[j])
 return (index+(face===backRow?1:0))%2===1
}
// A single uninterrupted motion. Each hidden leaf has its own projected
// width. Scale the open pages by the mean progress so the outer edges
// cannot recoil, including when starting with just half of a chapter.
function openingPlan(id,t){
 const all=id===0?frontRow:faceOf(chapters[id][0])
 const current=id===0?[2]:row
 const end=box(8,side(8)),start=layout
 const near=i=>Math.min(...current.map(c=>Math.abs(all.indexOf(c)-all.indexOf(i))))
 const closed=all.filter(i=>!current.includes(i))
 const lead=i=>{
  if(!id&&i===1){
   const u=clamp((t-.16)/.84)
   return u*(2-u)
  }
  const u=id===0?clamp((t-.075)/.925):t
  const bias=clamp(1.14-near(i)*.30,-.88,.92)
  return u+bias*u*(1-u)
 }
 const progress=closed.reduce((a,i)=>a+lead(i),0)/closed.length
 const mix=(a,b)=>a+(b-a)*progress
 const h=mix(start.h,end.h),w=mix(start.w,end.w)
 const x=mix(start.x,end.x),cy=mix(start.y+start.h/2,end.y+end.h/2)
 const wave=Math.sin(progress*Math.PI),peak=wave*106,depth=peak*h/900
 const r={x,y:clamp(cy-(h+depth)/2,0,innerHeight-h-depth),h,w,lift:depth}
 const cover=id===0?1-smooth(clamp(t/.16)):0
 const points=[[0,all===frontRow?peak:0]]
 for(const [j,i] of all.entries()){
  const span=current.includes(i)?1:lead(i)*end.h/h
  const y=(j%2===0)===(all===frontRow)?0:peak
  points.push([points[j][0]+900*span,y])
 }
 // When the cover turns edge-on, grow its new silhouette from the
 // spine instead of flashing a full-height peak only one pixel wide.
 if(id===0)points[0][1]*=smooth(clamp(points[1][0]/100))
 return {r,all,points,cover,wave,progress}
}
function opening(id,t){
 const {r,all,points,cover,wave,progress}=openingPlan(id,t)
 drawCreases(all,points,r,wave,cover,1-progress,53*wave)
}
const smooth=t=>t*t*(3-2*t)
function unfolding(t){
 if(!overview||!stack.length){opening(chapterID,t);return}
 if(stack.length===1){
  const a=stack[0]
  hinge(a.before,a.j,1-t,layout.h)
  return
 }
 // Several folded pairs open in reverse order with overlapping movement.
 // Each projection is monotone and the unfurled panels stay at reading size.
 const items=stack[0].before,spans=items.map(()=>1),heights=Array(items.length+1).fill(0)
 stack.forEach(({before,j},n)=>{
  const ridge=ridgeAt(before,j),leaf=items.indexOf(before[ridge?j:j+1])
  const u=t+(.95*(2*n/(stack.length-1)-1))*t*(1-t)
  spans[leaf]=u
  const edge=ridge?leaf+1:leaf
  heights[edge]=(ridge?1:-1)*Math.sin(Math.PI*u)*70
 })
 const lo=Math.min(...heights),hi=Math.max(...heights)
 const points=[[0,-lo]]
 spans.forEach((v,j)=>points.push([points[j][0]+v*900,heights[j+1]-lo]))
 const r=stripBox(points[items.length][0]/900,layout.h)
 r.y+=lo*r.h/900;r.lift=(hi-lo)*r.h/900
 drawCreases(items,points,r,Math.sin(Math.PI*t),0,undefined,-lo)
}

function spread(initial=0,finish=true){
 if(overview&&!stack.length){camera.fit();return}
 const all=overview?faceOf(row[0]):chapterID===0?frontRow:faceOf(chapters[chapterID][0])
 const duration=overview?430+64*(stack.length-1):stack.length?755:710
 tween(duration*Math.abs(+finish-initial),u=>unfolding(initial+(+finish-initial)*u),()=>{
  if(finish){row=all.slice();overview=true;stack=[];readingSize=0;showTip()}
 })
}
// A real duplex strip: when it is turned over the far edge becomes the near edge.
function reverseStrip(p,dir){
 const next=faceOf(row[0])===frontRow?backRow:frontRow,c=Math.cos(p*Math.PI)
 const list=c>=0?row:next
 const w=Math.max(.018,Math.abs(c)),d=Math.sin(p*Math.PI)
 scene(stripBox(list.length*w,layout.h,{dx:camera.view.dx*c,dy:camera.view.dy}))
 list.forEach((i,j)=>paper(i,j*w*900,900*w,d*(.10+.07*(j%2))))
 gradient(dir>0?0:900*w*list.length,dir*180*d,['#6143224a','#f8f4e900'])
}
function reverse(dir,initial=0,finish=true){
 const next=faceOf(row[0])===frontRow?backRow:frontRow
 tween(490*Math.abs(+finish-initial),u=>reverseStrip(initial+(+finish-initial)*u,dir),()=>{
  if(finish){row=next.slice();stack=[];overview=true;camera.mount({...camera.view,dx:-camera.view.dx})}
 })
}
function enter(id){
 hideTip();camera.stop()
 chapterID=id;row=chapters[id].slice();overview=false;stack=[];readingSize=0
}
// Fly into the actual printed page. All paper stays at the same scale.
// The viewport, rather than the letters on the neighbouring pages, narrows.
function focusPlan(id,t){
 const after=chapters[id],to=side(after.length),stop=box(after.length,to)
 const list=faceOf(row[0]).filter(i=>row.includes(i)||after.includes(i))
 const first=list.indexOf(after[0]),a=layout.h*(1-t),b=to*t
 const unit=a+b,left=first*b
 const r={x:layout.x*(1-t)+stop.x*t,y:layout.y*(1-t)+stop.y*t,
  w:row.length*a+after.length*b,h:unit}
 const pos=list.map((i,k)=>{
  // A previously tucked sibling begins behind the page that survived.
  const rank=row.includes(i)?row.indexOf(i):row.findIndex(p=>after.includes(p))
  return rank*a+k*b
 })
 return {list,unit,left,r,pos}
}
function focusFrame(id,t){
 printSurface.hide()
 const {list,unit,left,r,pos}=focusPlan(id,t)
 foldSurface.hidden=true
 const k=900/unit,end=left+r.w
 plane.style.transform=PaperCamera.matrix(r.x-left,r.y,unit)
 {
  const a=left*k,b=end*k
  stage.style.clipPath='polygon('+a+'px 0,'+b+'px 0,'+b+'px 900px,'+a+'px 900px)'
  shade.style.left=a+'px';shade.style.width=r.w*k+'px'
 }
 list.forEach((i,j)=>{
  const el=sheets[i]
  el.hidden=false;el.style.zIndex=row.includes(i)?'1':'0'
  el.style.transform='translateX('+(pos[j]*k)+'px)'
 })
 seams.forEach((el,j)=>{
  const sx=row.includes(list[j+1])?pos[j+1]:pos[j]+unit
  el.hidden=j>=list.length-1||sx<=left+.5||sx>=end-.5
  if(!el.hidden)el.style.cssText='left:'+(sx*k-32)+'px;top:0;width:64px;height:900px;--bottom:846px'
 })
 clip(visible(r),t)
}

function focusPage(id){
 if(id<0||id>=chapters.length)return
 if(overview){
  tween(450,t=>focusFrame(id,t),()=>enter(id))
 }else if(id!==chapterID)turn(Math.sign(id-chapterID),0,true,id)
 else if(stack.length){const a=stack.pop();tween(350,t=>hinge(a.before,a.j,1-t,layout.h),()=>enter(id))}
}
// Turn one leaf over the gutter. The front and back share the same hinge.
// A cylindrical bend divides the projected page into strips near the roll.
const turnSpan=t=>Math.pow(Math.abs(Math.cos(Math.PI*t)),1.32)
// Reading and turning share the live articles. The flat page never leaves its
// compositor position, and the turning face uses the same layout on both ends.
let turnPose=null
const cast=document.createElement('div')
cast.style.cssText='position:absolute;top:0;height:900px;width:148px;pointer-events:none;transform-origin:0 0;z-index:2;background:linear-gradient(90deg,#0003,transparent)'
cast.hidden=true
plane.append(cast)
grabStyle.textContent+=
 'article.turning{transform-origin:0 0}article.turning:before{content:"";position:absolute;inset:0;z-index:20;pointer-events:none;background:linear-gradient(var(--azimuth),#0003,transparent 32%,#fff4 60%,#0002);opacity:var(--bend)}'
function releaseLeaf(){
 if(!turnPose)return
 const el=turnPose.el
 if(el){
  el.classList.remove('turning')
  for(const p of ['--bend','--azimuth','z-index'])el.style.removeProperty(p)
 }
 cast.hidden=true
 turnPose=null
}
function turnFrame(r,base,face,spine,sign,extent,wave,cover,underRight){
 const el=sheets[face]
 if(turnPose?.el!==el){
  const begin=!turnPose
  releaseLeaf()
  turnPose={el,cover}
  if(begin){
   printSurface.hide()
   game.hidden=foldSurface.hidden=true
   stage.className=''
   shade.style.visibility=''
   if(bridge&&cover){
    const a=box(1,side(1)),b=box(2,side(2))
    const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y)
    post('sweep:'+pixelBox({x,y,w:Math.max(a.x+a.w,b.x+b.w)-x,h:Math.max(a.y+a.h,b.y+b.h)-y}))
    lastClip=''
   }else if(!cover)clip(r)
  }
  for(const page of sheets)page.hidden=page!==el&&!base.includes(page)
  el.classList.add('turning')
  el.style.zIndex='3'
  el.style.setProperty('--azimuth',sign>0?'90deg':'270deg')
  seams.forEach((s,i)=>s.hidden=i!==0)
 }
 plane.style.transform=PaperCamera.matrix(r.x,r.y,r.h)
 if(!bridge)shade.style.cssText='left:0;top:0;width:'+r.w*900/r.h+'px;height:900px;box-shadow:0 4px 15px #0001,0 32px 90px -40px #0002'
 const edge=spine+sign*900*extent
 const left=Math.min(edge,spine),right=Math.max(edge,spine)
 base.forEach((page,i)=>{
  const x=cover?(underRight?spine:0):900*i
  // A completely covered page must not paint through subpixel paper edges.
  page.hidden=left<=x&&right>=x+900
  // Keep the right page last in paint order at the shared spine.
  page.style.zIndex=sign<0&&x>=spine?'4':''
  page.style.transform='translateX('+x+'px)'
 })
 const seam=seams[0]
 seam.style.cssText='left:'+(spine-32)+'px;top:0;width:64px;height:900px;--bottom:846px'
 seam.style.opacity=cover?String(clamp((r.w/r.h-1)*5)):''
 // Orthographic projection about the spine. Keep the same 2D text
 // rasterizer as the stationary page through the first and last frames.
 el.style.transform='matrix('+extent+',0,0,1,'+left+',0)'
 el.style.setProperty('--bend',String(wave))
 const gap=(sign>0?r.w/r.h*900-edge:edge)
 const width=Math.min(gap,148*wave)
 cast.hidden=width<.01
 cast.style.transform='translateX('+edge+'px) scaleX('+(sign*width/148)+')'
 cast.style.opacity=String(wave)
}
// The footprint of a single leaf is the union of the stationary page
// and the portion of the turning page that has crossed the spine.
function coverPose(t,one,two,forward){
 const crossed=t>.5,extent=turnSpan(t)
 const reveal=crossed?extent:0
 const h=one.h+(two.h-one.h)*reveal
 const w=h*(1+reveal)
 const cx=one.x+one.w/2+(two.x+two.w/2-one.x-one.w/2)*reveal
 const cy=one.y+one.h/2+(two.y+two.h/2-one.y-one.h/2)*reveal
 return {x:cx-w/2,y:cy-h/2,w,h,spine:forward?900*reveal:900,extent,crossed}
}
function flip(dir,p,target=chapterID+dir){
 const to=chapters[target],foldedPair=stack.length&&!overview
 // A collapsed spread must be restored before a turn, even when the
 // destination is a single cover. Reverse the same route on cancellation.
 if(foldedPair){
  const a=stack[stack.length-1]
  if(p<.32){hinge(a.before,a.j,1-smooth(p/.32),layout.h);return}
  p=smooth((p-.32)/.68)
 }
 const from=foldedPair?chapters[chapterID]:row
 const start=foldedPair?box(2,layout.h):layout
 if(from.length===2&&to.length===2){
  const left=dir>0?from:to,right=dir>0?to:from
  const t=dir>0?p:1-p,sign=t<.5?1:-1
  const face=t<.5?left[1]:right[0]
  turnFrame(start,[sheets[left[0]],sheets[right[1]]],face,900,sign,turnSpan(t),Math.sin(Math.PI*t),false)
 }else{
  const opening=to.length===2,t=opening?p:1-p
  const pair=opening?to:from,single=opening?from:to
  const forward=opening?dir>0:dir<0,stop=box(to.length,side(to.length))
  const r=coverPose(t,opening?start:stop,opening?stop:start,forward)
  const sign=(forward?1:-1)*(r.crossed?-1:1)
  const face=r.crossed?pair[forward?0:1]:single[0]
  turnFrame(r,[sheets[pair[forward?1:0]]],face,r.spine,sign,r.extent,Math.sin(Math.PI*t),true,forward)
 }
}

function turn(dir,initial=0,finish=true,target=chapterID+dir){
 if(target<0||target>=chapters.length)return flat()
 const d=Math.abs(+finish-initial)
 tween(445*Math.sqrt(d),t=>flip(dir,initial+(+finish-initial)*t,target),()=>{if(finish)enter(target)},initial?1.8:0)
}
function clearDemo(){}
function doubleTap(g,kind){
 const now=performance.now(),last=prevTap;prevTap={kind,x:g.x,y:g.y,t:now}
 if(last&&last.kind===kind&&now-last.t<510&&Math.hypot(last.x-g.x,last.y-g.y)<22){prevTap=null;return true}
 return false
}
document.addEventListener('pointerdown',e=>{
 if(anim||hold)return
 if(overview){
  if(e.button!==0&&e.button!==1)return
  hideTip()
  if(e.button===1){
   e.preventDefault()
   camera.grab(pointerInView(e))
   hold={kind:'pan',id:e.pointerId}
   document.body.setPointerCapture(e.pointerId)
   document.body.classList.add('pan-active')
   return
  }
  camera.stop()
 }
 if(e.button!==0)return
 const t=e.target,page=t.closest('article')
 let join=t.dataset.join
 if(join===undefined&&page&&row.length>1){
  const u=(e.clientX-layout.x)/layout.h,j=Math.round(u)
  if(j>0&&j<row.length&&Math.abs(u-j)*layout.h<(e.pointerType==='touch'?12:7))join=String(j-1)
 }
 if(!page&&join===undefined)return
 if(!t.closest('button'))e.preventDefault()
 const kind=join!==undefined?'seam':t.closest('button')?'footer':overview?'zoom':t.closest('header')?'move':'turn'
 if(kind==='move'&&bridge)post('anchor:'+e.pointerType)
 hold={kind,join:+join,x:e.clientX,y:e.clientY,sx:e.screenX,sy:e.screenY,id:e.pointerId,i:+page?.dataset.page,to:+t.closest('[data-to]')?.dataset.to,
 layout,at:performance.now()}
 document.body.setPointerCapture(e.pointerId)
})
function motion(e,final=false,cancel=false){
 const g=hold
 if(!g||g.id!==e.pointerId)return
 if(final){hold=null;cancelAnimationFrame(dragFrame);dragFrame=0;pendingMove=null}
 if(g.kind==='pan'){
  if(final)document.body.classList.remove('pan-active')
  if(cancel)camera.release()
  else if(final)camera.release(pointerInView(e))
  else camera.drag(pointerInView(e))
  return
 }
 const nativeMove=g.kind==='move'&&bridge
 const dx=nativeMove?e.screenX-g.sx:e.clientX-g.x,dy=nativeMove?e.screenY-g.sy:e.clientY-g.y,m=Math.hypot(dx,dy)
 if(m>6)g.drag=true
 if(cancel){
  flat();return
 }
 if(g.kind==='move'){
  if(m<3&&!g.axis)return
  if(!g.axis)g.axis=Math.abs(dx)>Math.abs(dy)*2?'x':'xy'
  if(Math.abs(dy)>12)g.axis='xy'
  const y=g.axis==='x'?0:dy
  if(nativeMove){post('shift:'+Math.round(dx*devicePixelRatio)+','+Math.round(y*devicePixelRatio));return}
  xShift=clamp(g.layout.x+dx,0,innerWidth-g.layout.w)-(innerWidth-g.layout.w)/2
  yShift=clamp(g.layout.y+y,0,innerHeight-g.layout.h)-(innerHeight-g.layout.h)/2
  flat();return
 }
 if(g.kind==='seam'||g.kind==='footer'){
  const open=g.kind==='footer'
  if(!g.drag){if(final){if(!open)fold(g.join);else if(doubleTap(g,'foot'))spread()}return}
  if(open&&overview&&!stack.length)return
  const p=clamp(m/Math.min(345,g.layout.h*.7))
  if(final){if(open)spread(p,p>.34);else fold(g.join,p,p>.34)}
  else if(open)unfolding(p);else hinge(row,g.join,p,g.layout.h)
  return
 }
 if(g.kind==='zoom'){
  if(!g.drag){if(final)focusPage(chapter(g.i));return}
  const p=clamp(Math.abs(dx)/Math.min(500,g.layout.w*.75)),dir=dx>0?-1:1
  if(final)reverse(dir,p,p>.30);else reverseStrip(p,dir)
  return
 }
 if(!g.drag){
  if(final){
   if(g.to)focusPage(g.to)
   else if(stack.length&&!overview)focusPage(chapterID)
   else if(g.x<layout.x+layout.w*.16)turn(-1)
   else if(g.x>layout.x+layout.w*.84)turn(1)
  }
  return
 }
 if(!g.dir){
  if(Math.abs(dx)<7||Math.abs(dx)<Math.abs(dy)*1.15)return
  g.dir=dx<0?1:-1
  if(chapterID+g.dir<0||chapterID+g.dir>=chapters.length)g.dir=0
  if(!g.dir)return
 }
 const dir=g.dir,distance=Math.max(0,-dx*dir-6),p=clamp(distance/(g.layout.h*.84))
 if(final)turn(dir,p,p>.31||(performance.now()-g.at<330&&distance>36))
 else flip(dir,p)
}
// Consume at most one move per painted frame, and always handle the final
// release synchronously so a queued move cannot replay after settling.
document.addEventListener('pointermove',e=>{
 if(!hold||hold.id!==e.pointerId)return
 pendingMove=e
 if(!dragFrame)dragFrame=requestAnimationFrame(()=>{dragFrame=0;motion(pendingMove);pendingMove=null})
})
document.addEventListener('pointerup',e=>motion(e,true))
document.addEventListener('pointercancel',e=>motion(e,true,true))
document.addEventListener('lostpointercapture',e=>motion(e,true,true))
document.addEventListener('visibilitychange',()=>{if(document.hidden&&sweeping){camera.stop();settleInput()}})
window.addEventListener('blur',()=>{hideTip();camera.stop();if(hold)motion({pointerId:hold.id},true,true);clearDemo()})
window.addEventListener('resize',()=>{hideTip();camera.stop();if(!anim&&!hold)flat()})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&bridge)return post('close')
 if(anim||hold)return
 if(overview&&e.key==='0'){hideTip();camera.fit();return}
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
  const dir=e.key==='ArrowRight'?1:-1
  if(overview)reverse(dir);else turn(dir)
 }
 if(e.key==='Enter'||e.key===' '){e.preventDefault();if(overview&&!stack.length)fold();else spread()}
 if(e.key==='Home'||e.key==='Escape'){clearDemo();enter(0);flat()}
})
flat();const ready=warmup()
window.paperfoldReady=ready
