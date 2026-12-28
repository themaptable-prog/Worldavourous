
import {test} from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import {webcrypto,createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import nacl from 'tweetnacl'
const src=f=>readFileSync(f,'utf8')
function app(){
 const el=()=>({addEventListener(){},classList:{}})
 const c=vm.createContext({window:el(),document:{getElementById:()=>el(),addEventListener(){}},crypto:webcrypto,TextEncoder,TextDecoder,Uint8Array,console,nacl,btoa,atob,structuredClone,confirm:()=>true})
 for(const f of ['editor','vault','world','live','desk','studio','atlas','storage','session'])vm.runInContext(src('public/'+f+'.js'),c)
 const run=s=>vm.runInContext(s,c)
 run("S={...fresh(),next:12,dates:[],links:[],events:[],maps:[],archive:[]};initCampaign();reindex(true,false);toast=()=>{};render=()=>{};mode='Build'")
 return run
}
test('linked sources, private provenance, occurrence positions, aliases and date rollovers',()=>{
 const run=app()
 run("S.facts.push({key:uid(),owner:1,refs:[2],title:'Ridge',kind:'Evidence',status:'Planned',values:['Falcon falcon']});reindex(false,false)")
 assert.equal(run("matches('falcon').length"),2)
 assert.equal(run("matches('falcon')[0].positions.length"),2)
 run("S.facts=[];reindex(false,false)")
 assert.match(run("provenance(S.first.falcon,[])"),/source removed/)
 assert.equal(run("worldDate(361)"),'2 · Spring 1')
 assert.equal(run("worldDate(0)"),'0 · Winter 90')
 assert.equal(run("paintWords('Mara Vale').match(/<span/g).length"),1)
 assert.equal(run("mapLength([[0,0],[30,80]],100,0.5)"),50)
})
test('inventory shares supplier capacity across routes and conserves reserve through production and losses',()=>{
 const run=app()
 run(`var bins=[{site:1,product:8,opening:40,reserve:4,local:0,output:0},{site:1,product:7,opening:0,reserve:2,local:3,output:20,labor:30,hours:2,input:8,ratio:2}];
 var order={from:1,to:2,product:7,orders:8,capacity:8,price:10,loss:25,tax:10,fee:2}
 var model=forecast(bins,[order,{...order,to:3}])`)
 assert.equal(run('model.moves[1].sent'),2)
 assert.equal(run('model.moves[0].net'),52)
 assert.equal(run('model.bins[0].closing'),10)
 assert.equal(run('model.bins[1].closing'),2)
 assert.equal(run('bins[0].opening'),40)
 assert.equal(run('forecast(bins,[{...order,paused:true},order]).moves[1].sent'),8)
})
test('encrypted vote, acknowledgement, role enforcement, delegated reveal once, host shutdown',()=>{
 const h=app(),g=app(),key=nacl.box.keyPair(),peer=nacl.box.keyPair()
 const keys=k=>`{publicKey:fromHex('${Buffer.from(k.publicKey).toString('hex')}'),secretKey:fromHex('${Buffer.from(k.secretKey).toString('hex')}')}`
 h(`var sent=[];wire=x=>sent.push(x);live={host:true,slots:['today'],keys:${keys(key)},peers:{a:{id:'a',uid:'user',pub:hex(${keys(peer)}.publicKey),seq:0,read:0,role:'Player',ok:true}}};
 S.dates=[{when:'today',votes:{}}];S.history=[{blocks:[{title:'Rumour',text:'Closed'}],ref:'abc',group:3,state:'Prepared',delegate:true,who:['user'],title:'Message'}];disconnect=()=>live=null`)
 g(`var sent=[];wire=x=>sent.push(x);live={host:false,role:'Player',keys:${keys(peer)},peers:{host:{pub:hex(${keys(key)}.publicKey),seq:0,read:0}}}`)
 function dispatch(type){
  const box=g(`guestAction(${JSON.stringify(type)});sent.pop()`)
  assert.equal(box.op,'box');assert.ok(!box.data.includes('today'))
  h(`unpack('a','${box.data}')`)
 }
 dispatch({type:'vote',when:'today',vote:'Maybe'})
 assert.equal(h('S.dates[0].votes.user'),'Maybe')
 const data=h('sent.pop().data')
 assert.match(g(`var receipt;toast=t=>receipt=t;unpack('host','${data}');receipt`),/recorded/)
 dispatch({type:'reveal',group:3});assert.equal(h("project('user').length"),0)
 h("live.peers.a.role='DM'")
 dispatch({type:'reveal',group:3});dispatch({type:'reveal',group:3})
 assert.equal(h('S.history.length'),2);assert.equal(h("project('user').length"),1)
 dispatch({type:'end'});assert.ok(h('live'))
 h("live.peers.a.role='Host'");dispatch({type:'end'});assert.equal(h('live'),null)
})
function backend(){
 const store=new DatabaseSync(':memory:')
 const ctx={storage:{sql:{exec:(q,...v)=>({toArray:()=>store.prepare(q).all(...v)})},getAlarm:async()=>1,transactionSync:f=>f()}}
 const code=src('worker.js').replace(/^import .*$/m,'').replace('export default','const svc=').replace('export class','class')+'\n({Desk,svc})'
 const {Desk,svc}=vm.runInNewContext(code,{crypto:webcrypto,Response,URL,TextEncoder,DurableObject:class{constructor(ctx,env){Object.assign(this,{ctx,env})}}})
 const messages=[]
 const env={TEST_HASH:hash('a'.repeat(64)),TEST_UNTIL:Date.now()+900000,ORIGIN:'https://example.org',FROM:'sender@example.org',EMAIL:{send:async m=>messages.push(m)}}
 const desk=new Desk(ctx,env)
 const call=(path,body,cookie='')=>desk.fetch(new Request('https://example.org/api/'+path,{method:'POST',headers:{cookie},body:JSON.stringify(body)}))
 return {call,messages,desk,env,svc}
}
const hash=s=>createHash('sha256').update(s).digest('hex')
test('one message diagnostic requires a valid temporary token and redacts service failure details',async()=>{
 const {call,env,messages}=backend(),payload={token:'a'.repeat(64),email:'test@example.org'}
 assert.equal((await call('mailtest',{...payload,token:'f'.repeat(64)})).status,403)
 assert.equal((await call('mailtest',payload)).status,200)
 assert.equal((await call('mailtest',payload)).status,429)
 assert.equal(messages.length,1);assert.doesNotMatch(messages[0].text,/approval#/)
 env.EMAIL.send=async()=>{throw Object.assign(Error('secret'),{code:'E_RECIPIENT_PLAN_RESTRICTED'})}
 const response=await call('request',{flow:'approve',email:payload.email,proof:hash('b')})
 const result=await response.json();assert.equal(result.code,'E_RECIPIENT_PLAN_RESTRICTED');assert.doesNotMatch(result.error,/secret/)
})
test('email page stays separate and GET never approves a session',async()=>{
 const {svc,env}=backend()
 const url=env.ORIGIN+'/api/approval'
 const page=await svc.fetch(new Request(url),env)
 assert.equal(page.status,200)
 assert.equal(page.headers.get('cache-control'),'no-store')
 assert.equal(page.headers.get('set-cookie'),null)
 assert.equal(page.headers.get('location'),null)
 assert.match(page.headers.get('content-security-policy'),/frame-ancestors 'none'/)
 const html=await page.text()
 assert.doesNotMatch(html,/<button|window\.open|location\.(replace|assign)|\/api\/claim|start\.js|localStorage/i)
 assert.match(html,/credentials:"omit"/)
 assert.equal((await svc.fetch(new Request(env.ORIGIN+'/api/approve'),env)).status,403)
})
test('mock inbox only approves the matching request, with one atomic claim',async()=>{
 const {call,desk,messages}=backend(),secret='2'.repeat(64)
 async function request(){
  const res=await call('request',{flow:'approve',email:'user@example.org',proof:hash(secret)})
  assert.equal(res.status,200)
  const {id}=await res.json(),mail=messages.at(-1).text
  assert.ok(mail.includes(id.slice(0,8).toUpperCase()))
  assert.ok(!mail.includes(id)&&!mail.includes(secret))
  const ticket=mail.match(/\/api\/approval#([a-f0-9]{64})/)[1]
  return {ticket,claim:{id,secret}}
 }
 const a=await request(),b=await request()
 assert.equal((await call('claim',a.claim)).status,202)
 const approve=await call('approve',{ticket:a.ticket})
 assert.equal(approve.status,200)
 assert.equal(approve.headers.get('set-cookie'),null)
 assert.equal(desk.db('SELECT * FROM device').length,0)
 assert.equal((await call('approve',{ticket:a.ticket})).status,410)
 assert.equal((await call('claim',{...a.claim,secret:'1'.repeat(64)})).status,410)
 assert.equal((await call('claim',b.claim)).status,202)
 const results=await Promise.all([call('claim',a.claim),call('claim',a.claim)])
 assert.deepEqual(results.map(r=>r.status).sort(),[200,410])
 const cookie=results.find(r=>r.ok).headers.get('set-cookie').split(';')[0]
 await call('approve',{ticket:b.ticket})
 const other=(await call('claim',b.claim)).headers.get('set-cookie').split(';')[0]
 const me=await (await call('me',{},cookie)).json()
 assert.equal(me.devices.length,2)
 await call('revoke',{did:me.did},other)
 assert.equal((await call('me',{},cookie)).status,401)
 const c=await request()
 assert.equal((await call('delete',{confirm:'DELETE'},other)).status,200)
 assert.equal((await call('me',{},other)).status,401)
 assert.equal((await call('approve',{ticket:c.ticket})).status,410)
 assert.equal(desk.db('SELECT * FROM member').length,0)
})
test('cancellation and expiry invalidate both sides of a sign-in',async()=>{
 const {call,desk,messages}=backend(),secret='3'.repeat(64)
 for(const action of ['cancel','expire','expire-after-approval']){
  const {id}=await (await call('request',{flow:'approve',email:'test@example.org',proof:hash(secret)})).json()
  const ticket=messages.at(-1).text.match(/approval#([a-f0-9]{64})/)[1]
  if(action==='expire-after-approval')await call('approve',{ticket})
  if(action==='cancel')await call('cancel',{id,secret})
  else desk.db('UPDATE signin SET expires=0')
  assert.equal((await call('approve',{ticket})).status,410)
  assert.equal((await call('claim',{id,secret})).status,410)
 }
 assert.equal(desk.db('SELECT * FROM device').length,0)
})
