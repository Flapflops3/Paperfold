// One camera for the entire sheet. Units are page widths relative to its
// centre. Keep the transform continuous; only Win32 needs integer pixels.
// Pointer anchoring follows https://github.com/d3/d3-zoom/blob/main/src/zoom.js
// and https://konvajs.org/docs/sandbox/Zooming_Relative_To_Pointer.html
// Time sampling and reduced motion follow the local spatial/camera.mjs.
class PaperCamera {
 constructor({paint,constrain,minimum,maximum,home,instant,begin=()=>{},end=()=>{}}){
  this.begin=begin
  this.end=end
  this.view=null
  this.grip=null
  this.home=home
  this.paint=paint
  this.constrain=constrain
  this.minimum=minimum
  this.maximum=maximum
  this.instant=instant
  this.tick=this.tick.bind(this)
  this.stop()
 }
 static invert(v,p){
  return {u:(p.x-v.dx)/v.h,v:(p.y-v.dy)/v.h}
 }
 static at(h,p,q){
  return {h,dx:p.x-q.u*h,dy:p.y-q.v*h}
 }
 static matrix(x,y,h){
  const k=h/900
  return 'matrix('+k+',0,0,'+k+','+x+','+y+')'
 }
 stop(){
  if(this.motion||this.grip)this.end()
  if(this.frame)cancelAnimationFrame(this.frame)
  this.frame=0
  this.motion=null
  this.last=null
 }
 // Mounting a different strip invalidates all previous gestures.
 mount(v){
  this.stop()
  this.grip=null
  this.view=v?this.constrain(v):null
 }
 present(v){
  const next=this.constrain(v),current=this.view
  if(!current||next.h!==current.h||next.dx!==current.dx||next.dy!==current.dy){
   this.view=next
   this.paint(next)
  }
 }
 schedule(motion){
  this.begin(this.constrain(motion.destination))
  this.motion=motion
  if(this.instant()){
   this.stop()
   this.present(motion.destination)
  }else if(!this.frame)this.frame=requestAnimationFrame(this.tick)
 }
 wheel(pointer,delta){
  if(this.grip||!delta||!this.view)return
  const current=this.view,pending=this.motion
  const step=-delta*.0018
  // Only scale intent carries forward. The page under a changed pointer
  // comes from the last presented frame, never an unpainted destination.
  const carry=pending?.kind==='scale'&&Math.sign(pending.step)===Math.sign(step)
  const base=carry?pending.destination.h:current.h
  const h=Math.max(this.minimum(),Math.min(this.maximum(),base*Math.exp(step)))
  if(h===current.h){this.stop();return}
  const same=carry&&pointer.x===pending.pointer.x&&pointer.y===pending.pointer.y
  const point=same?pending.point:PaperCamera.invert(current,pointer)
  this.schedule({kind:'scale',step,pointer,point,destination:PaperCamera.at(h,pointer,point)})
 }
 scroll(dx){
  if(this.grip||!dx||!this.view)return
  const v=this.motion?.kind==='pan'?this.motion.destination:this.view
  this.schedule({kind:'pan',destination:this.constrain({...v,dx:v.dx-dx})})
 }
 fit(v=this.home()){
  if(this.grip||!this.view)return
  this.schedule({kind:'fit',destination:this.constrain(v)})
 }
 grab(pointer){
  this.stop()
  this.begin(null)
  this.grip={start:this.view,point:PaperCamera.invert(this.view,pointer)}
 }
 drag(pointer){
  if(!this.grip)return
  this.present(PaperCamera.at(this.grip.start.h,pointer,this.grip.point))
 }
 release(pointer){
  if(pointer)this.drag(pointer)
  if(this.grip)this.end()
  this.grip=null
 }
 cancel(){
  this.stop()
  if(this.grip)this.present(this.grip.start)
  this.grip=null
 }
 tick(now){
  this.frame=0
  const m=this.motion
  if(!m)return
  const v=this.view,dest=m.destination
  const dt=this.last===null?1000/60:Math.max(0,now-this.last)
  this.last=now
  const t=this.instant()?1:1-Math.exp(-dt/46)
  const h=v.h*Math.pow(dest.h/v.h,t)
  const next=m.kind==='scale'?PaperCamera.at(h,m.pointer,m.point):
   {h,dx:v.dx+(dest.dx-v.dx)*t,dy:v.dy+(dest.dy-v.dy)*t}
  // Bound remaining motion at the furthest edge of an eight-panel sheet.
  const error=4*Math.abs(dest.h-next.h)+Math.hypot(dest.dx-next.dx,dest.dy-next.dy)
  if(error*devicePixelRatio<.01){
   this.stop();this.present(dest)
  }else{
   this.present(next)
   this.frame=requestAnimationFrame(this.tick)
  }
 }
}