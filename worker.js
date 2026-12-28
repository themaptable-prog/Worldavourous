// Single small-group service. SQLite holds account metadata only. Live rooms exist in memory.
import {DurableObject} from 'cloudflare:workers'
const version='2026.12.29.4', enc=new TextEncoder(), hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('')
const random=(n=32)=>hex(crypto.getRandomValues(new Uint8Array(n)))
const sha=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)))
const reply=(o,status=200,extra={})=>Response.json(o,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extra}})
const bad=(error='Request unavailable',status=400)=>reply({error},status)
const validMail=s=>typeof s==='string'&&s.length<255&&/^[a-z0-9._%+\-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(s)
const key=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
const roles=['Player','Co-DM','DM','Host']
const send=(socket,msg)=>{try{socket.send(JSON.stringify(msg))}catch{}}
function end(socket){try{socket.close(1000,'Room closed')}catch{}}
const mailAdvice={
 E_SENDER_NOT_VERIFIED:'Check the sender against the allowed sender addresses on the EMAIL binding.',
 E_SENDER_DOMAIN_NOT_AVAILABLE:'Onboard the sending domain in Cloudflare Email Service.',
 E_SENDER_DOMAIN_NOT_CONFIGURED:'Complete Email Sending setup for the sending zone and check its DNS records.',
 E_EMAIL_SENDING_NOT_READY:'Wait for the Email Sending domain to finish verification.',
 E_RECIPIENT_NOT_ALLOWED:'Check sender domain onboarding, the verified recipient and the EMAIL destination restrictions.',
 E_RECIPIENT_PLAN_RESTRICTED:'Verify this destination in Cloudflare or use a plan that permits other recipients.',
 E_RECIPIENT_SUPPRESSED:'Review the destination in Email Sending suppressions before retrying.',
 E_ACCOUNT_SUSPENDED:'Review account status and contact Cloudflare support.',
 E_DAILY_LIMIT_EXCEEDED:'Sending has reached its daily quota.',
 E_RATE_LIMIT_EXCEEDED:'Wait before requesting another email.',
 E_DELIVERY_FAILED:'Check the destination and the Email Sending activity log.',
 E_INTERNAL_SERVER_ERROR:'Email Service is temporarily unavailable. Try again later.',
 E_FIELD_MISSING:'A required mail header is missing.',
 E_TOO_MANY_ATTACHMENTS:'The email exceeded the attachment limit.',
 E_TOO_MANY_RECIPIENTS:'The email exceeded the recipient limit.',
 E_CONTENT_TOO_LARGE:'The email exceeded the content limit.',
 E_VALIDATION_ERROR:'Review the sender, recipient and email format.',
 MAIL_BINDING_MISSING:'Check EMAIL and FROM in the Worker deployment.',
 MAIL_PAYLOAD:'The binding rejected the email format.',
 MAIL_UNKNOWN:'Inspect the Email Sending activity log for this time.'
}
function mailFailure(e){
 const c=Object.hasOwn(mailAdvice,e?.code)?e.code:e instanceof TypeError?'MAIL_PAYLOAD':'MAIL_UNKNOWN'
 return reply({error:c+' · '+mailAdvice[c],code:c},502)
}
// A standalone document. No app boot, vault, manifest, redirect or device login.
function approvalPage(){
 const nonce=random(16)
 const page=`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Worldavourous · Sign-in</title><link rel="icon" href="data:,">
<style nonce="${nonce}">
*{box-sizing:border-box}body{margin:0;min-height:100vh;min-height:100svh;display:grid;place-items:center;background:radial-gradient(ellipse at top,#213648,#101623 70%);color:#fff7e4;font:17px/1.55 system-ui;text-align:center;padding:20px}
main{width:min(100%,438px);padding:42px 24px;border:1px solid #dac18a52;border-radius:22px;background:#172130;box-shadow:0 20px 85px #0003}
svg{width:68px;color:#edca82}small{display:block;color:#edca82;font-size:12px;letter-spacing:.22em;text-transform:uppercase;margin:.8rem 0 1.8rem}
h1{font:normal clamp(1.75rem,7vw,2.25rem)/1.2 Georgia,serif;margin:0}p{color:#cad7e2;margin:14px auto 0;max-width:32ch}main[data-ok] h1{color:#9ae6cc}
</style><main><svg aria-hidden="true" viewBox="0 0 72 60" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="2"><path fill="currentColor" stroke="none" d="M39 2a15 15 0 1 0 11 22A16 16 0 0 1 39 2M51 6l1.5 5 5 1.5-5 1.5-1.5 5-1.5-5-5-1.5 5-1.5Z"/><path d="M36 40Q25 31 8 32v17q17-1 28 7 11-8 28-7V32Q47 31 36 40v16M3 37v17q16-1 25 3m16 0q9-4 25-3V37"/></svg>
<small>Worldavourous</small><div role="status"><h1>Checking your link…</h1><p>Keep this page open for a moment.</p></div>
<noscript>Open the email link in a browser with JavaScript enabled.</noscript></main>
<script nonce="${nonce}">
let ticket="", started=false, generation=0
function readLink(){
 generation++
 ticket=location.hash.slice(1)
 try{history.replaceState(null,"",location.pathname)}catch{}
 started=false
 delete document.querySelector("main").dataset.ok
 show("Checking your link…","Keep this page open for a moment.")
 approve()
}
function show(title,detail){
 document.querySelector("h1").textContent=title
 document.querySelector("p").textContent=detail
}
async function approve(){
 if(started||document.prerendering||document.visibilityState!=="visible"||self!==top)return
 started=true
 const attempt=generation
 if(!/^[a-f0-9]{64}$/.test(ticket))return show("Incomplete link","Open the full link from your sign-in email.")
 try{
  const r=await fetch("/api/approve",{method:"POST",credentials:"omit",redirect:"error",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify({ticket})})
  if(attempt!==generation)return
  if(r.status===410)return show("Link no longer active","It was used, cancelled or expired. Check your original session before requesting another link.")
  if(!r.ok||!(await r.json()).approved)throw Error()
  if(attempt!==generation)return
  document.querySelector("main").dataset.ok="yes"
  show("Sign-in approved","Your original session will sign in automatically. You can close this page.")
 }catch{if(attempt===generation)show("Couldn’t confirm approval","Check your original session and connection, then reopen the email link if needed.")}
}
document.addEventListener("visibilitychange",approve)
document.addEventListener("prerenderingchange",approve)
window.addEventListener("hashchange",readLink)
readLink()
</script></html>`
 return new Response(page,{headers:{
  'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer',
  'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','X-Robots-Tag':'noindex, nofollow',
  'Content-Security-Policy':`default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; connect-src 'self'; img-src data:; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'`
 }})
}

export default {
 async fetch(req,env){
  const url=new URL(req.url)
  if(!url.pathname.startsWith('/api/'))return env.ASSETS.fetch(req)
  if(url.origin!==env.ORIGIN)return bad('Wrong site origin',403)
  if(url.pathname==='/api/approval'&&req.method==='GET')return approvalPage()
  if(url.pathname==='/api/health'){
   try{
    const ready=await env.DESK.get(env.DESK.idFromName('accounts-v1')).ready()
    return reply({version,email:!!env.EMAIL&&!!env.FROM,storage:ready})
   }catch{return bad('Storage unavailable',503)}
  }
  if(req.headers.get('Origin')!==env.ORIGIN)return bad('Wrong origin',403)
  if(url.pathname==='/api/live'){
   if(req.headers.get('Upgrade')?.toLowerCase()!=='websocket')return bad()
  }else if(req.method!=='POST'||!req.headers.get('Content-Type')?.startsWith('application/json'))return bad()
  if(Number(req.headers.get('Content-Length'))>8192)return bad()
  try{return await env.DESK.get(env.DESK.idFromName('accounts-v1')).fetch(req)}
  catch{return bad('Service error. Retry or ask the host to check deployment.',503)}
 }
}
export class Desk extends DurableObject{
 constructor(ctx,env){
  super(ctx,env)
  this.sql=ctx.storage.sql
  this.rooms=new Map()
  this.db('CREATE TABLE IF NOT EXISTS config (id INTEGER PRIMARY KEY, secret TEXT)')
  this.db('INSERT OR IGNORE INTO config VALUES (1,?)',random())
  this.hmac=crypto.subtle.importKey('raw',enc.encode(this.db('SELECT secret FROM config')[0].secret),{name:'HMAC',hash:'SHA-256'},false,['sign'])
  this.db('CREATE TABLE IF NOT EXISTS member (uid TEXT PRIMARY KEY, address TEXT UNIQUE)')
  this.db('CREATE TABLE IF NOT EXISTS pending (ticket TEXT PRIMARY KEY, proof TEXT, address TEXT, expires INTEGER)')
  this.db('CREATE TABLE IF NOT EXISTS signin (id TEXT PRIMARY KEY, ticket TEXT UNIQUE, proof TEXT, address TEXT, expires INTEGER, approved INTEGER)')
  this.db('CREATE TABLE IF NOT EXISTS device (sid TEXT PRIMARY KEY, did TEXT, uid TEXT, expires INTEGER)')
  this.db('CREATE TABLE IF NOT EXISTS throttle (id TEXT PRIMARY KEY, hits INTEGER, expires INTEGER)')
 }
 async ready(){return this.db('SELECT 1 AS ok')[0].ok===1}
 db(q,...args){return this.sql.exec(q,...args).toArray()}
 async tag(s){return hex(await crypto.subtle.sign('HMAC',await this.hmac,enc.encode(s)))}
 limit(id,max,ms){
  const now=Date.now()
  const a=this.db('INSERT INTO throttle VALUES (?,1,?) ON CONFLICT(id) DO UPDATE SET hits=CASE WHEN expires<=? THEN 1 ELSE hits+1 END, expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END RETURNING hits',id,now+ms,now,now)
  return a[0].hits<=max
 }
 async mail(to,subject,text){
  if(!this.env.EMAIL||!this.env.FROM)throw Object.assign(Error('Email unavailable'),{code:'MAIL_BINDING_MISSING'})
  await this.env.EMAIL.send({from:this.env.FROM,to,subject,text})
 }
 async alarm(){
  for(const t of ['pending','signin','device','throttle'])this.db('DELETE FROM '+t+' WHERE expires<=?',Date.now())
  if(['pending','signin','device','throttle'].some(t=>this.db('SELECT 1 FROM '+t+' LIMIT 1').length))await this.ctx.storage.setAlarm(Date.now()+3600000)
 }
 async fetch(req){
  const path=new URL(req.url).pathname.slice(5),env=this.env
  if(!await this.ctx.storage.getAlarm())await this.ctx.storage.setAlarm(Date.now()+3600000)
  let b={}
  if(path!=='live'){
   let raw=await req.text()
   if(raw.length>8192)return bad()
   try{b=JSON.parse(raw)}catch{return bad()}
   if(!b||typeof b!=='object')return bad()
  }
  const now=Date.now()
  if(path==='mailtest'){
   if(!key(b.token)||!validMail(b.email)||!(Number(env.TEST_UNTIL)>now)||!key(env.TEST_HASH)||await sha(b.token)!==env.TEST_HASH)return bad('Test unavailable',403)
   if(!this.limit('test:'+env.TEST_HASH,1,3600000))return bad('Test already used',429)
   try{await this.mail(b.email,'Worldavourous delivery check','Your Worldavourous setup sent this one-time delivery check. No sign-in or reply is needed.');return reply({accepted:true})}
   catch(e){return mailFailure(e)}
  }
  if(path==='request'){
   if(b.flow!=='approve')return bad('Close all Worldavourous windows and reopen the updated app to request a new link.',409)
   if(!validMail(b.email)||!key(b.proof))return bad('Check email address and device')
   const email=b.email.toLowerCase(),address=await this.tag(email),ip=await this.tag('ip:'+req.headers.get('CF-Connecting-IP'))
   if(!this.limit(ip,16,900000)||!this.limit(address,4,900000)||!this.limit('mail',250,3600000))return bad('Request limit reached. Please wait before retrying.',429)
   const link=random(),ticket=await sha(link),id=random(),expires=now+600000
   const ref=id.slice(0,8).toUpperCase()
   this.db('INSERT INTO signin VALUES(?,?,?,?,?,0)',id,ticket,b.proof,address,expires)
   try{
    await this.mail(email,'Worldavourous sign-in · '+ref,
     'Only open this link if you just requested sign-in and your Worldavourous screen shows '+ref+'.\n\nOpening this link immediately approves that session. You can use any browser. The link expires in 10 minutes.\n\n'+env.ORIGIN+'/api/approval#'+link+'\n\nIf you did not start this request, ignore the message. Never forward this link.')
    return reply({sent:true,id,expires})
   }catch(e){this.db('DELETE FROM signin WHERE id=?',id);return mailFailure(e)}
  }
  if(path==='approve'){
   if(!key(b.ticket))return bad()
   const ticket=await sha(b.ticket)
   const approved=this.db('UPDATE signin SET approved=1,ticket=NULL WHERE ticket=? AND approved=0 AND expires>? RETURNING approved',ticket,Date.now())
   return approved.length?reply({approved:true}):bad('Link no longer active',410)
  }
  const cookie=(s,age)=>'wv_device='+s+'; Path=/; Max-Age='+age+'; HttpOnly; SameSite=Strict'+(env.ORIGIN.startsWith('https:')?'; Secure':'')
  if(path==='claim'||path==='cancel'){
   if(!key(b.id)||!key(b.secret))return bad()
   const proof=await sha(b.secret)
   if(path==='cancel'){
    this.db('DELETE FROM signin WHERE id=? AND proof=?',b.id,proof)
    return reply({ok:true})
   }
   const current=await sha(req.headers.get('cookie')?.match(/(?:^|;\s*)wv_device=([a-f0-9]{64})/)?.[1]||'')
   const token=random(),hash=await sha(token)
   const state=this.ctx.storage.transactionSync(()=>{
    const time=Date.now()
    const q=this.db('SELECT approved,address FROM signin WHERE id=? AND proof=? AND expires>?',b.id,proof,time)[0]
    if(!q)return 'expired'
    if(this.db('SELECT 1 FROM device WHERE sid=? AND expires>?',current,time).length){
     this.db('DELETE FROM signin WHERE id=?',b.id)
     return 'existing'
    }
    if(!q.approved)return 'waiting'
    this.db('DELETE FROM signin WHERE id=?',b.id)
    this.db('INSERT OR IGNORE INTO member VALUES (?,?)',random(16),q.address)
    const {uid}=this.db('SELECT uid FROM member WHERE address=?',q.address)[0]
    this.db('INSERT INTO device VALUES(?,?,?,?)',hash,random(12),uid,time+2592000000)
    return 'complete'
   })
   if(state==='waiting')return reply({pending:true},202)
   if(state==='existing')return bad('This browser already has a session.',409)
   if(state==='expired')return bad('Request expired, cancelled or already used.',410)
   return reply({ok:true},200,{'Set-Cookie':cookie(token,2592000)})
  }
  const sid=await sha(req.headers.get('cookie')?.match(/(?:^|;\s*)wv_device=([a-f0-9]{64})/)?.[1]||'')
  const user=this.db('SELECT device.*,member.address FROM device JOIN member ON member.uid=device.uid WHERE sid=? AND expires>?',sid,now)[0]
  if(!user)return bad('Sign in first',401)
  const uid=user.uid
  if(path==='me')return reply({uid,did:user.did,devices:this.db('SELECT did,expires FROM device WHERE uid=? AND expires>?',uid,now)})
  if(['logout','revoke','delete'].includes(path)){
   if(path==='delete'&&b.confirm!=='DELETE')return bad()
   const did=path==='revoke'?String(b.did):user.did
   if(path==='delete'){
    this.db('DELETE FROM member WHERE uid=?',uid)
    this.db('DELETE FROM device WHERE uid=?',uid)
    this.db('DELETE FROM pending WHERE address=?',user.address)
    this.db('DELETE FROM signin WHERE address=?',user.address)
    this.db('DELETE FROM throttle WHERE id=?',user.address)
   }else this.db('DELETE FROM device WHERE uid=? AND did=?',uid,did)
   for(let room of this.rooms.values()){
    for(let p of [room.host,...room.guests.values()])if(p.uid===uid&&(p.did===did||path==='delete'))this.drop(p)
   }
   return reply({ok:true},200,did===user.did||path==='delete'?{'Set-Cookie':cookie('',0)}:{})
  }
  if(path==='live')return this.socket(user)
  if(path==='invite'){
   const room=this.rooms.get(b.room)
   if(!room||room.host.closed||room.host.did!==user.did||!key(b.token)||!key(b.hostKey)||room.pub!==b.hostKey||!roles.includes(b.role)||room.invites.size>=100)return bad()
   if(b.email&&!validMail(b.email))return bad('Invalid email')
   if(!b.email&&b.role!=='Player')return bad('Use a named email for elevated roles')
   if(!this.limit('invites:'+uid,30,3600000))return bad('Invitation limit reached',429)
   const address=b.email?await this.tag(b.email.toLowerCase()):null
   room.invites.set(b.token,{address,role:b.role,until:now+14400000})
   if(address)try{
    await this.mail(b.email,'Join Worldavourous','Sign in and request admission. The owner will approve your device. This invitation lasts up to four hours while the room is open.\n\n'+env.ORIGIN+'/#join/'+b.room+'/'+b.token+'/'+room.pub)
   }catch(e){room.invites.delete(b.token);return mailFailure(e)}
   return reply({ok:true})
  }
  return bad()
 }
 socket(user){
  if(!this.limit('socket:'+user.uid,50,600000))return bad('Too many connections',429)
  const pair=new WebSocketPair(),ws=pair[1]
  ws.accept()
  let p={ws,uid:user.uid,did:user.did,address:user.address,expires:user.expires,last:Date.now(),id:random(12)}
  const ticker=setInterval(()=>{if(p.last<Date.now()-35000||p.expires<=Date.now())this.drop(p)},7000)
  ws.addEventListener('message',e=>{
   try{
    if(p.closed)return
    if(typeof e.data!=='string'||e.data.length>200000||!this.db('SELECT 1 FROM device WHERE did=? AND expires>?',p.did,Date.now()).length)return this.drop(p)
    const m=JSON.parse(e.data)
    if(m.op==='ping'){p.last=Date.now();return send(ws,{op:'pong'})}
    if(!p.room){
     if(!key(m.pub))return this.drop(p)
     p.pub=m.pub
     if(m.op==='host'){
      const id=random(16),room={id,pub:p.pub,host:p,invites:new Map(),guests:new Map()}
      this.rooms.set(id,room);p.room=room
      return send(ws,{op:'hosting',room:id})
     }
     const room=this.rooms.get(m.room),grant=room?.invites.get(m.token)
     if(m.op!=='join'||!grant||grant.until<Date.now()||room.guests.size>=24||(grant.address&&grant.address!==p.address)||room.host.uid===p.uid)return this.drop(p)
     p.room=room;p.grant=grant;p.token=m.token
     room.guests.set(p.id,p)
     send(ws,{op:'pending',id:p.id})
     return send(room.host.ws,{op:'request',id:p.id,uid:p.uid,pub:p.pub,role:grant.role,token:m.token})
    }
    const room=p.room
    if(p===room.host){
     if(m.op==='clear'){room.invites.clear();for(let g of room.guests.values())if(!g.ok)this.drop(g);return}
     if(m.op==='revokeInvite'&&key(m.token)){room.invites.delete(m.token);for(let item of room.guests.values())if(!item.ok&&item.token===m.token)this.drop(item);return}
     const g=room.guests.get(m.id)
     if(!g||g.closed)return
     if(m.op==='remove')return this.drop(g)
     if(m.op==='accept'){
      if(!room.invites.has(g.token)||g.grant.until<Date.now())return this.drop(g)
      g.ok=true
      if(g.grant.address)room.invites.delete(g.token)
      send(g.ws,{op:'accepted',role:g.grant.role})
      return send(ws,{op:'ready',id:g.id})
     }
     if(g.ok&&m.op==='box')send(g.ws,{op:'box',data:m.data})
    }else if(p.ok&&m.op==='box'&&typeof m.data==='string'&&m.data.length<30000)send(room.host.ws,{op:'box',id:p.id,data:m.data})
   }catch{this.drop(p)}
  })
  ws.addEventListener('close',()=>{clearInterval(ticker);this.drop(p)})
  ws.addEventListener('error',()=>{clearInterval(ticker);this.drop(p)})
  return new Response(null,{status:101,webSocket:pair[0]})
 }
 drop(p){
  if(p.closed)return
  p.closed=true;end(p.ws)
  const r=p.room
  if(!r)return
  if(r.host===p){this.rooms.delete(r.id);for(let g of r.guests.values())this.drop(g)}
  else{r.guests.delete(p.id);send(r.host.ws,{op:'left',id:p.id})}
 }
}
