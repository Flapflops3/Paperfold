import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const [, ,input,dst]=process.argv
if(!dst||!input) throw Error('node scripts/build.mjs product.json output-directory')
const root=path.dirname(fs.realpathSync(input)),assets=fileURLToPath(new URL('../assets/',import.meta.url))
const read=f=>fs.readFileSync(path.join(assets,f),'utf8')
const book=JSON.parse(fs.readFileSync(input,'utf8').replace(/^\uFEFF/,''))
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const label=(x,length,at)=>{check(typeof x==='string'&&x.trim()&&[...x].length<=length,'Missing or long text at '+at+' (limit '+length+')');return x.trim()}
const rows=(list,n,at)=>{check(Array.isArray(list)&&list.length===n,at+' needs '+n+' items');return list}
const str=(v,n,i)=>label(v,n,i)
const pair=(p,i,a,b)=>rows(p,2,i).map((v,k)=>str(v,k?b:a,i+' / '+k))
const tri=(p,i)=>rows(p,3,i).map((v,k)=>str(v,[25,90,91][k],i+' / '+k))
let bytes=0
function media(file,sound=false){
 check(typeof file==='string'&&file.length>0,'Local asset path required')
 const target=fs.realpathSync(path.resolve(root,file)),r=path.relative(root,target)
 check(!r.startsWith('..')&&!path.isAbsolute(r),'Asset must be inside product folder')
 const type=(sound?{wav:'audio/wav',mp3:'audio/mpeg'}:{jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml'})[path.extname(file).slice(1).toLowerCase()]
 check(type,'Unsupported asset '+r)
 check(fs.statSync(target).isFile() && !path.isAbsolute(file),'Use a relative file inside the product folder')
 const buffer=fs.readFileSync(target)
 if(type==='image/svg+xml')check(!/<(?:script|foreignObject|iframe|object|embed)\b|\son\w+\s*=|(?:href|src)\s*=\s*["'](?!#)|@import|url\(\s*['"]?(?!#)/i.test(buffer.toString('utf8')),'Use static self-contained SVG '+r)
 bytes+=buffer.length
 return 'data:'+type+';base64,'+buffer.toString('base64')
}
check(['en','zh-Hans'].includes(book.lang??'en'),'lang must be en or zh-Hans')
check(typeof book.slug==='string' && /^[a-z0-9][a-z0-9_-]{0,64}$/i.test(book.slug),'Invalid file slug')
check(/^#[0-9a-f]{6}$/i.test(book.accent??'#252527'),'Expected six-digit hex accent')
const spec={lang:book.lang??'en',name:str(book.name,30,'name'),edition:str(book.edition,28,'edition'),cover:media(book.cover),coverAlt:str(book.coverAlt,120,'coverAlt'),about:pair(book.about,'about',38,78),signature:book.signature?media(book.signature):null,
 sound:book.sound?media(book.sound,true):null,notes:rows(book.notes,4,'notes').map((r,i)=>tri(r,'note '+i)),
 chapters:rows(book.chapters,7,'chapters').map((v,i)=>{
  let key='chapter '+(i+1)
  const translations=v.translations??[]
  check(Array.isArray(translations)&&translations.length<=4,'Use up to four short translation lines')
  return {title:pair(v.title,key,12,23),caption:pair(v.caption,key,62,66),guide:str(v.guide,16,key),art:media(v.art),alt:str(v.alt,130,key),steps:rows(v.steps,3,key).map((r,j)=>tri(r,key+' step '+(j+1))),translations:translations.map(r=>pair(r,key,6,66))}
 })}
check(Array.isArray(book.sources)&&book.sources.length,'Supply a source record')
const value=JSON.stringify(spec).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026')
const css=read('paper.css')+'\n'+read('theme.css')+'\n:root{--spot:'+(book.accent||'#252527')+'}'
const js=['const product='+value,...['layout.js','paper-renderer.js','paper-camera.js','fold.js'].map(read)].join('\n;\n')
const name=spec.name.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const html='<!doctype html><html lang="'+spec.lang+'"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\';script-src \'unsafe-inline\';style-src \'unsafe-inline\';img-src data:;media-src data:;base-uri \'none\';form-action \'none\'"><title>'+name+(spec.lang==='en'?' · User Guide':' · 使用手册')+'</title><style>'+css+'</style><body><div id="shadow"></div><main></main><script>'+js+'</script></body></html>'
fs.mkdirSync(dst,{recursive:true})
const target=path.join(dst,book.slug)
if(!process.argv.includes('--replace'))check(!['.html','.sources.json'].some(ext=>fs.existsSync(target+ext)),'Output exists. Pick a new name or use --replace for a rebuild')
fs.writeFileSync(target+'.html',html)
fs.writeFileSync(target+'.sources.json',JSON.stringify({product:spec.name,edition:spec.edition,sources:book.sources},null,2))
console.log(path.resolve(target+'.html'),bytes+' bytes of media')
