import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {webcrypto} from 'node:crypto'
import nacl from 'tweetnacl'
const src=f=>readFileSync('public/'+f,'utf8')
function sandbox(){
 const el=()=>({addEventListener(){},classList:{}})
 const c=vm.createContext({window:el(),document:{getElementById:()=>el(),addEventListener(){}},crypto:webcrypto,TextEncoder,TextDecoder,Uint8Array,console,nacl,btoa,atob,structuredClone})
 for(const f of ['editor','vault','world','live','desk','studio','atlas','storage','session'])vm.runInContext(src(f+'.js'),c)
 return s=>vm.runInContext(s,c)
}
test('app shell and service worker only cache shipped static assets',()=>{
 const s=src('index.html')
 for(const m of s.matchAll(/(?:href|src)="\.?(\/[^"]+)"/g))assert.ok(existsSync('public'+m[1]),m[1])
 const paths=vm.runInNewContext(src('sw.js')+';paths',{URL,self:{registration:{scope:'https://example.org/Worldavourous/'},addEventListener(){}}})
 for(const p of paths){assert.ok(!p.startsWith('/api'));assert.ok(existsSync('public'+p))}
 for(const f of readdirSync('public').filter(f=>f.endsWith('.js')))new vm.Script(src(f))
})
test('per-universe index, ranking and duplicate word counts',()=>{
 const run=sandbox()
 run('S=fresh();reindex(true)')
 assert.equal(run("matches('salt').length"),10)
 assert.equal(run("matches('salt')[0].r.name"),'Salt')
 run("S.rows[0].blocks[0].text+=' Mistfall mistfall.';reindex()")
 assert.equal(run("matches('mistfall')[0].n"),2)
 run('S.rows[0].blocks[0].text="Other";reindex()')
 assert.equal(run("matches('mistfall').length"),0)
 assert.equal(run("S.first.mistfall[2]"),'Greyhaven')
})
test('prepared, disclosed, overlapping and withdrawn versions',()=>{
 const run=sandbox()
 run("S=fresh();S.history=[{group:1,who:['a'],ref:'link',state:'Prepared',title:'Open',blocks:[{text:'Public',title:'Visible',internal:'SECRET'}],private:'SECRET'}]")
 assert.equal(run("project('a').length"),0)
 run("S.history.push({...S.history[0],state:'Released'})")
 assert.equal(run("project('a')[0].blocks[0].text"),'Public')
 assert.equal(run("project('b').length"),0)
 assert.ok(!run("JSON.stringify(project('a'))").includes('SECRET'))
 run("S.history.push({...S.history[1],group:2});S.history.push({...S.history[1],state:'Withdrawn'})")
 assert.equal(run("project('a').length"),1)
 run("S.history.push({...S.history[1],group:2,state:'Withdrawn'})")
 assert.equal(run("project('a').length"),0)
})
test('backup opens only with its password and preserves unicode',async()=>{
 const run=sandbox()
 await run("(async()=>{let salt=rng(16),a=await passwordKey('first example',salt),c=await encrypt(JSON.stringify('Łódź 夜'),a);if(await decrypt(c,a)!=='Łódź 夜')throw Error();globalThis.c=c;globalThis.salt=salt})()")
 await assert.rejects(run("(async()=>decrypt(c,await passwordKey('second example',salt)))()"))
})
test('media allowlist and theme artwork',()=>{
 const run=sandbox()
 assert.equal(run("safeAsset('data:image/svg+xml;base64,AAAA')"),false)
 assert.equal(run("safeAsset('data:image/png;base64,AAAA')"),true)
 assert.equal(run("new Set(Object.values(themeArt)).size"),4)
})
test('supply route accounts for loss, reserve and unmet orders',()=>{
 const run=sandbox()
 run('var result=shipment({opening:5,produced:24,local:9,reserve:5,carrier:12,road:10,orders:14,loss:10,price:5,fee:18})')
 assert.deepEqual(JSON.parse(run('JSON.stringify(result)')),{used:9,sent:10,arrived:9,localShort:0,closing:10,missing:5,margin:27})
})
test('multiword reference and one-record reindex',()=>{
 const run=sandbox()
 run('S=fresh();reindex(true)')
 assert.ok(run("matches('mara vale').length")>=3)
 run("S.rows[0].blocks[1].text='Newalias';refreshRecord(S.rows[0])")
 assert.equal(run("matches('newalias')[0].n"),1)
 assert.ok(run("matches('mara vale').length")>=3)
})
test('media bytes deduplicate and restore with release snapshots',()=>{
 const run=sandbox()
 run("var packed=packVault([{asset:'data:image/png;base64,AAAA'},{image:'data:image/png;base64,AAAA'}])")
 assert.equal(run('JSON.parse(packed).files.length'),1)
 assert.equal(run('unpackVault(JSON.parse(packed))[1].image'),'data:image/png;base64,AAAA')
})
test('offline world deep links reuse only the correct project shell',async()=>{
 const listeners={},scope='https://test.example/Worldavourous/'
 const self={registration:{scope},addEventListener(k,listener){listeners[k]=listener}}
 const caches={open:async()=>({match:async x=>x})}
 vm.runInNewContext(src('sw.js'),{self,location:new URL(scope),URL,caches})
 for(const [url,expected] of [[scope+'?home#/u/test/Build/1',scope],[scope+'index.html?setup',scope],[scope+'downloads/install-phone.sh',undefined],[scope+'api/me',undefined],['https://test.example/other/',undefined]]){
  let answer
  listeners.fetch({request:{url,method:'GET'},respondWith(v){answer=v}})
  assert.equal(await answer,expected)
 }
})

function onboarding(url,properties={}){
 const state=new Map(),V={worlds:[]}
 const c=vm.createContext({location:new URL(url),URL,URLSearchParams,localStorage:{getItem:k=>state.get(k),setItem:(k,v)=>state.set(k,v)},navigator:{userAgent:'Chrome',onLine:true},installed:()=>false,V,...properties})
 vm.runInContext(src('setup.js'),c)
 return text=>vm.runInContext(text,c)
}
test('only a new online GitHub visitor defaults to the shared site',()=>{
 const pages='https://themaptable-prog.github.io/Worldavourous/'
 const run=onboarding(pages)
 assert.equal(run('useMainSite()'),true)
 assert.equal(run('V.worlds.push({uid:"a"}); useMainSite()'),false)
 assert.equal(run('V.worlds=[];localStorage.setItem(localPrefs+".seen","yes");useMainSite()'),false)
 assert.equal(onboarding(pages)('navigator.onLine=false;useMainSite()'),false)
 assert.equal(onboarding(pages,{installed:()=>true})('useMainSite()'),false)
 assert.equal(onboarding('https://worldavourous.themaptable.com/')('useMainSite()'),false)
 assert.equal(onboarding('http://127.0.0.1:8799/')('useMainSite()'),false)
})
test('server settings keep the manager on the next port and on this device',()=>{
 const run=onboarding('http://127.0.0.1:9050/')
 assert.equal(run('endpoint(1)'),'http://127.0.0.1:9051/')
 assert.equal(run('validHost({ip:"192.168.0.1",port:9000})'),false)
 assert.equal(run('validHost({ip:"127.0.0.1",port:65535})'),false)
 assert.equal(run('validHost({ip:"127.0.0.1",port:8799})'),true)
})
test('the install, sign-in and server panels start collapsed',()=>{
 const run=onboarding('https://worldavourous.themaptable.com/')
 for(const id of ['install','play','server']){
  const panel=run('setupOption("'+id+'","M1 1","title","description","action")')
  assert.match(panel,/^<details class="setupOption" id="\w+"><summary>/)
  assert.ok(panel.indexOf('description')<panel.indexOf('</summary>'))
  assert.ok(panel.indexOf('action')>panel.indexOf('</summary>'))
 }
})
