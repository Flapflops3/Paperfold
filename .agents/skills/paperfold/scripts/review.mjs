import fs from 'node:fs';import path from 'node:path';import {spawn} from 'node:child_process';import {once} from 'node:events';import {pathToFileURL,fileURLToPath} from 'node:url';
import os from 'node:os'
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
if(!process.argv[2])throw Error('Expected a generated manual HTML file')
const bin=process.env.CHROME_PATH || [
 'C:/Program Files/Google/Chrome/Application/chrome.exe',
 '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
 '/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'
].find(p=>fs.existsSync(p))
if(!bin || !fs.existsSync(bin))throw Error('Set CHROME_PATH to a Chrome or Chromium executable')
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'paperfold-'))
const chrome=spawn(bin,['--headless=new','--mute-audio','--disable-dev-shm-usage','--remote-debugging-port=0','--disable-extensions','--no-first-run','--disable-background-networking','--no-default-browser-check','--hide-scrollbars','--window-size=1920,1080','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
let sock,deadline;try{
deadline=setTimeout(()=>{chrome.kill();console.error('Review timed out');process.exit(1)},90000)
const portFile=path.join(profile,'DevToolsActivePort');for(let i=0;i<400&&!fs.existsSync(portFile);i++)await sleep(100);
const port=fs.readFileSync(portFile,'utf8').split(/\r?\n/)[0];const tab=(await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(t=>t.type==='page');sock=new WebSocket(tab.webSocketDebuggerUrl);await once(sock,'open');
let n=0;const pending=new Map();sock.onmessage=e=>{let m=JSON.parse(e.data);if(!pending.has(m.id))return;let [ok,no]=pending.get(m.id);pending.delete(m.id);m.error?no(Error(m.error.message)):ok(m.result);};
function cmd(method,params={}){return new Promise((ok,no)=>{let id=++n;pending.set(id,[ok,no]);sock.send(JSON.stringify({id,method,params}));});}
async function js(expression){const r=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
const errs=[]
sock.addEventListener('message',e=>{let m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.exception?.description?.slice(0,300))})
await cmd('Runtime.enable')
const src=path.resolve(process.argv[2])
const dest=path.resolve(process.argv[3]||'review')
fs.mkdirSync(dest,{recursive:true})
await cmd('Emulation.setDeviceMetricsOverride',{width:1250,height:820,deviceScaleFactor:1,mobile:false})
await cmd('Page.navigate',{url:pathToFileURL(src).href})
await sleep(670)
if(errs.length)throw Error(errs[0])
await js('Promise.all([...document.images].map(i=>i.decode())).then(()=>window.paperfoldReady).then(()=>true)')
if(errs.length)throw Error(errs[0])
const take=async filename=>{
 await sleep(95)
 const r=await cmd('Page.captureScreenshot',{format:'jpeg',quality:92,fromSurface:true})
 fs.writeFileSync(path.join(dest,filename+'.jpg'),Buffer.from(r.data,'base64'))
}
// Check physical pairs independently from the reader's own mapping.
const paired=await js(`[1,0,14,13,12,11,10,9,15,7,6,5,4,3,2,8].every((k,i)=>{
 const layers=sheets[i].querySelectorAll(':scope > canvas.verso')
 if(layers.length!==1)return false
 const el=layers[0],s=getComputedStyle(el)
 return +el.dataset.reverse===k && +s.opacity===(i===0 ? .031 : .043) &&
  s.pointerEvents==='none' && s.display!=='none' && el.width===450 && el.height===450
})`)
if(!paired)throw Error('Missing or incorrect reverse-side ink')
const count=await js("sprites.filter(Boolean).length")
if(count!==16)throw Error('Page textures: '+count)
await cmd('Emulation.setEmulatedMedia',{media:'print'})
const printInk=await js("sheets.some(a=>getComputedStyle(a.querySelector('.verso')).display!=='none')")
// Clear the override so printToPDF can apply the full 16-page print layout
await cmd('Emulation.setEmulatedMedia',{media:''})
if(printInk)throw Error('Reverse-side ink in print output')
const warnings=[]
for(let k=0;k<9;k++){
 const layout=await js(`enter(${k});flat();row.map(i=>{const a=sheets[i],f=a.querySelector('footer');return [i,a.scrollWidth,a.scrollHeight,[...a.querySelectorAll('.hero,.plate,.contents,.caption,.steps,.langs,.misc,.colophon,.cover p')].some(x=>x.offsetTop+x.offsetHeight>f.offsetTop+4),[...a.querySelectorAll('.steps>div,.contents>span,.langs>div,h1,.steps')].some(x=>x.scrollWidth>x.clientWidth+2||x.scrollHeight>x.clientHeight+3)]})`)
 for(const [i,w,h,foot,overflow] of layout)if(w>901||h>901||foot||overflow)warnings.push([i,w,h,foot,overflow])
 await take('spread-'+k)
}
await js('enter(0);flat();1')
for(const [action,n] of [['turn(1)',2],['spread()',8],['fold(3)',7],['spread()',8],['reverse(1)',8],['focusPage(5)',2],['turn(-1)',2]]){
 await js(action+';1')
 for(let k=0;k<65 && await js('anim');k++)await sleep(100)
 if(errs.length)throw Error(errs[0])
 const rowN=await js('row.length')
 if(rowN!==n)throw Error(action+' got '+rowN)
 if(action==='reverse(1)')await take('back')
 if(action==='fold(3)')await take('seam')
}
console.log(JSON.stringify({pages:count,problems:warnings,errors:errs,gestures:'OK'}))
if(warnings.length||errs.length)process.exitCode=1
if(!process.exitCode && process.argv.includes('--pdf')){
 await js('enter(0);flat();1')
 const pdf=await cmd('Page.printToPDF',{printBackground:true,preferCSSPageSize:true,displayHeaderFooter:false,marginLeft:0,marginRight:0,marginTop:0,marginBottom:0})
 fs.writeFileSync(path.join(dest,path.parse(src).name+'.pdf'),Buffer.from(pdf.data,'base64'))
}
 }finally{
 clearTimeout(deadline)
 sock?.close()
 const ended=once(chrome,'close')
 chrome.kill()
 if(chrome.exitCode===null && !chrome.signalCode)await ended.catch(()=>{})
 fs.rmSync(profile,{recursive:true,force:true,maxRetries:4,retryDelay:120})
}
