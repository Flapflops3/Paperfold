// A retained print surface for the unfolded sheet. The page layout remains
// the accessible hit map. Text and art are sampled together at device
// resolution instead of re-hinting individual glyphs on each wheel tick.
class PaperRenderer {
 constructor(plane,stage){
  this.stage=stage
  this.plane=plane
  this.surface=document.createElement('canvas')
  this.surface.setAttribute('aria-hidden','true')
  this.surface.style.cssText='position:fixed;left:0;top:0;pointer-events:none'
  this.surface.hidden=true
  plane.before(this.surface)
  this.surface.addEventListener('webglcontextlost',event=>{
   event.preventDefault()
   this.hide();this.disabled=true;this.gl=null;this.dpr=null
  })
  this.surface.addEventListener('webglcontextrestored',()=>{this.disabled=false})
 }
 init(){
  const gl=this.surface.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false})
  if(!gl)return false
  const program=gl.createProgram()
  const attach=(type,source)=>{
   const shader=gl.createShader(type)
   gl.shaderSource(shader,source);gl.compileShader(shader)
   gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  attach(gl.VERTEX_SHADER,`#version 300 es
uniform vec2 size;
uniform vec4 rect;
out vec2 uv;
void main(){
 uv=vec2(gl_VertexID&1,gl_VertexID>>1);
 vec2 xy=mix(rect.xy,rect.zw,uv)/size;
 gl_Position=vec4(2.0*xy.x-1.0,1.0-2.0*xy.y,0.0,1.0);
}`)
  attach(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D page;
uniform vec2 folds;
out vec4 color;
void main(){
 // Reconstruct fine strokes from smooth levels, with a small four-tap
 // contrast adjustment in screen space. No change of source at rest.
 vec2 dx=dFdx(uv),dy=dFdy(uv);
 vec3 ink=texture(page,uv,-0.23).rgb;
 vec3 around=texture(page,uv+dx).rgb+texture(page,uv-dx).rgb
            +texture(page,uv+dy).rgb+texture(page,uv-dy).rgb;
 // Print both halves of a crease into the very same samples as the ink.
 // Distances are expressed in the 900-unit layout of a printed leaf.
 vec2 dist=vec2(uv.x,1.0-uv.x)*900.0;
 float edge=min(uv.y,1.0-uv.y);
 float tip=1.0-smoothstep(.04-fwidth(uv.y)*.5,.04+fwidth(uv.y)*.5,edge);
 float pixel=900.0*fwidth(uv.x);
 vec2 weight=clamp((vec2(1.0+tip*.5)-dist)/pixel+.5,0.0,1.0);
 float line=dot(weight,folds)*mix(.145,.92,tip);
 color=vec4(mix(ink+0.45*(ink-0.25*around),vec3(0.03),line),1.0);
}`)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return false
  gl.useProgram(program)
  this.folds=gl.getUniformLocation(program,'folds')
  this.origin=gl.getUniformLocation(program,'rect')
  this.size=gl.getUniformLocation(program,'size')
  this.tiles=new Map()
  this.max=gl.getParameter(gl.MAX_VIEWPORT_DIMS)
  this.gl=gl
  return true
 }
 hide(){
  if(!this.surface.hidden){this.surface.hidden=true;this.plane.classList.remove('printed');this.stage.style.opacity=''}
 }
 upload(page,key){
  const gl=this.gl
  const old=this.tiles.get(key)
  const texture=old?.texture||gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,texture)
  if(old?.page===page)return
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,page)
  gl.generateMipmap(gl.TEXTURE_2D)
  this.tiles.set(key,{page,texture})
 }
 draw(rect,items,pages){
  if(this.disabled||items.some(k=>!pages[k]))return this.hide()
  if(!this.gl&&!this.init()){this.disabled=true;return}
  const gl=this.gl,d=devicePixelRatio
  const w=Math.ceil(innerWidth*d),h=Math.ceil(innerHeight*d)
  if(w>this.max[0]||h>this.max[1])return this.hide()
  if(this.surface.width!==w||this.surface.height!==h||this.dpr!==d){
   this.dpr=d
   this.surface.width=w;this.surface.height=h
   this.surface.style.width=w/d+'px';this.surface.style.height=h/d+'px'
   gl.viewport(0,0,w,h)
   gl.uniform2f(this.size,w,h)
  }
  gl.clear(gl.COLOR_BUFFER_BIT)
  for(const [key,tile] of this.tiles){
   if(!items.includes(key)){gl.deleteTexture(tile.texture);this.tiles.delete(key)}
  }
  const span=rect.h*d
  for(let j=0;j<items.length;j++){
   const x=(rect.x+j*rect.h)*d
   if(x+span<=0||x>=w)continue
   const key=items[j]
   this.upload(pages[key],key)
   gl.uniform2f(this.folds,j>0?1:0,j+1<items.length?1:0)
   gl.uniform4f(this.origin,x,rect.y*d,(rect.x+(j+1)*rect.h)*d,(rect.y+rect.h)*d)
   gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
  }
  if(this.surface.hidden){this.plane.classList.add('printed');this.stage.style.opacity='0';this.surface.hidden=false}
 }
}