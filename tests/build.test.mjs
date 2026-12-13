import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync, readFileSync, writeFileSync, cpSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const run=(...args)=>spawnSync(process.execPath,args,{encoding:'utf8'})
function fixture(t){
  const temp=mkdtempSync(join(tmpdir(),'paperfold-test-'))
  t.after(()=>rmSync(temp,{recursive:true,force:true}))
  const dir=join(temp,'input'), dst=join(temp,'output'), src=join(dir,'product.json')
  cpSync('examples',dir,{recursive:true})
  const book=JSON.parse(readFileSync(src,'utf8'))
  const build=()=>{
    writeFileSync(src,JSON.stringify(book))
    return run('.agents/skills/paperfold/scripts/build.mjs',src,dst)
  }
  return {temp,dir,dst,book,build}
}
test('offline example, English first, existing outputs protected',t=>{
  const {build,dst}=fixture(t)
  const r=build()
  assert.equal(r.status,0,r.stderr)
  const html=readFileSync(join(dst,'Paperfold.html'),'utf8')
  assert.match(html,/lang="en"/)
  assert.match(html,/data:image\/svg\+xml;base64,/)
  assert.doesNotMatch(html,/<script src=|<img src="https?:/)
  assert.match(build().stderr,/Output exists/)
})
test('Chinese labels and escaped text',t=>{
  const {book,build,dst}=fixture(t)
  book.lang='zh-Hans'
  book.name='A < B & C'
  assert.equal(build().status,0)
  const html=readFileSync(join(dst,'Paperfold.html'),'utf8')
  assert.match(html,/lang="zh-Hans"/)
  assert.match(html,/A &lt; B &amp; C/)
})
test('reject invalid chapters, outside paths and active SVG',t=>{
  const {temp,dir,book,build}=fixture(t)
  const last=book.chapters.pop()
  assert.match(build().stderr,/needs 7/)
  book.chapters.push(last)
  writeFileSync(join(temp,'outside.svg'),'<svg/>')
  book.cover='../outside.svg'
  assert.match(build().stderr,/inside product folder/)
  book.cover='invalid.svg'
  writeFileSync(join(dir,book.cover),'<svg onload="example()"/>')
  assert.match(build().stderr,/static self-contained/)
})
test('installer refuses a second installation',t=>{
  const {temp}=fixture(t)
  const install=()=>run('install.mjs','--home',temp)
  assert.equal(install().status,0)
  assert.match(install().stderr,/Already installed/)
})
