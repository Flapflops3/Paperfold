const english=product.lang==='en'
const ui=(en,zh)=>english?en:zh
const escapeText=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const num=x=>String(x).padStart(2,'0')
const picture=(src,alt)=>'<img draggable="false" alt="'+escapeText(alt)+'" src="'+src+'">'
function panel(i){
 const section=Math.ceil(i/2),data=product.chapters[section-1],E=escapeText
 const head='<header><span class="brandmark">'+(i?E(product.name):ui('User Guide <span class="guide">使用手册</span>','使用手册 <span class="guide">User Guide</span>'))+'</span><span class="edition">'+(data?num(section)+'<i></i>'+E(data.title[1]):E(product.edition))+'</span></header>'
 const foot='<footer><span class="folio">'+num(i+1)+'<b> / 16</b></span><button aria-label="'+ui('Double-click to unfold','双击铺开')+'">〈 〉 '+ui('Double-click to unfold','双击铺开')+' <span>'+ui('双击铺开','Double-click to unfold')+'</span></button><span class="dots">'+Array.from({length:9},(_,k)=>'<i class="'+(section===k?'lit':'')+'"></i>').join('')+'</span></footer>'
 const step=([a,b,c],k)=>'<div><em>'+(k+1)+'</em><h3>'+E(a)+'</h3><p>'+E(b)+'</p><small>'+E(c)+'</small></div>'
 const body=()=>{
  if(!i){
   const links=product.chapters.map((p,k)=>'<span data-to="'+(k+1)+'"><b>'+num(k+1)+'</b>'+E(p.title[0])+'<small>'+E(p.title[1])+'</small></span>').join('')
   return '<section class="cover"><h1>'+E(product.name)+'</h1><div class="hero">'+picture(product.cover,product.coverAlt)+'</div><div class="contents">'+links+'<span data-to="8"><b>＋</b>'+ui('Notes','附记')+'<small>'+ui('附记','Notes')+'</small></span></div><p>'+ui('Select a topic  ·  Drag to turn  ·  Home for cover','点击目录直达　·　左右拖动翻页　·　Home 回封面')+'</p></section>'
  }
  if(i===15)return '<div class="heading"><h2>'+ui('Notes','附记')+'</h2><span>'+ui('附记','Notes')+'</span></div><div class="misc">'+product.notes.map(([a,b,c])=>'<section><h3>'+E(a)+'</h3><p>'+E(b)+'</p><small>'+E(c)+'</small></section>').join('')+'</div><div class="colophon"><div>'+E(product.about[0])+'<br>'+E(product.about[1])+'</div>'+(product.signature?'<span class="signature">'+picture(product.signature,ui('Signature','署名'))+'</span>':'')+'</div>'
  const heading='<div class="heading"><h2>'+E(i%2?data.title[0]:data.guide)+'</h2></div>'
  if(i%2)return heading+'<div class="plate">'+picture(data.art,data.alt)+'</div><div class="caption">'+E(data.caption[0])+'<small>'+E(data.caption[1])+'</small></div>'
  return heading+'<div class="steps">'+data.steps.map(step).join('')+'</div><div class="langs">'+data.translations.map(([l,v])=>'<div><em>'+E(l)+'</em>'+E(v)+'</div>').join('')+'</div>'
 }
 return head+body()+foot
}
if(product.sound){
 const cue=new Audio(product.sound);cue.volume=.22
 let last=-1e3
 const play=()=>{if(performance.now()-last<220)return;last=performance.now();cue.currentTime=0;cue.play().catch(()=>{})}
 document.addEventListener('pointerup',e=>{if(e.button===0&&hold&&['seam','turn'].includes(hold.kind))play()},true)
 document.addEventListener('keydown',e=>{if(['ArrowRight','ArrowLeft'].includes(e.key))play()})
}
