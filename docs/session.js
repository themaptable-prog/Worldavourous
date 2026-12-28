// Only approved projections, ephemeral role messages and guest submissions cross the room.
function guestAction(message){
 if(!live?.role||live.host)return
 if(message.type==='end'&&!confirm('End this session for everyone?'))return
 sendBox(live.peers.host,message)
 toast('Waiting for host…')
}
function admitSeat(key){
 const p=live.peers[key],existing=project(p.uid)
 if(existing.length&&!confirm(p.label+' will regain '+existing.length+' active releases.\n'+existing.map(g=>g.title).join('\n')+'\nAdmit this account?'))return
 wire({op:'accept',id:key})
}
function seatAccess(key){
 const p=live?.peers[key];if(!p)return
 const active=latest().filter(e=>e.who.includes(p.uid)&&e.state!=='Withdrawn')
 modal('Access · '+p.label,'<p>Role changes last for this connection. The owner retains the source universe and admissions.</p><select id="seatRole">'+options(availableRoles,p.role)+'</select>'+btn('Assign role',"changeRole('"+key+"')",'Person','primary')+
 '<h3>Current and prepared releases</h3>'+active.map(e=>'<div class="row between">'+esc(e.title)+btn('Remove access',"removeGrant('"+key+"',"+e.group+")",'close','outline')+'</div>').join('')+
 '<small>Removing a connection alone preserves account grants. Removing access here updates all connected devices on that account.</small>')
}
function changeRole(key){
 const p=live?.peers[key];if(!p?.ok)return dismiss()
 const role=$('seatRole').value
 if(!availableRoles.includes(role)||!confirm('Assign '+role+' to '+p.label+'? DMs may reveal delegated content. Hosts can close the room.'))return
 p.role=role;sendBox(p,{type:'role',role});sync(p);dismiss();render()
}
function removeGrant(key,g){
 const p=live?.peers[key],e=latest().find(x=>x.group===g)
 if(!p||!e)return dismiss()
 const who=e.who.filter(i=>i!==p.uid)
 S.history.push({...e,who:who.length?who:e.who,state:who.length?e.state:'Withdrawn',actor:me?.uid||'Owner',time:time()})
 save();broadcast();render();seatAccess(key)
}
function pendingControls(){
 return '<details><summary>Invitation links</summary>'+Object.entries(live.tokens).map(([k,x])=>'<div class="row between">'+esc(x.label||x.role)+' · '+(x.named?'named':'public')+' · '+esc(new Date(x.at).toLocaleTimeString())+btn('Revoke',"revokeLink('"+k+"')",'close','mini')+'</div>').join('')+'</details>'
}
function revokeLink(token){
 wire({op:'revokeInvite',token});delete live.tokens[token]
 if(lastLink.includes(token))lastLink=''
 render()
}
function togglePrivate(checkbox){
 document.querySelectorAll('.pick[data-private]').forEach(el=>{el.disabled=!checkbox.checked;el.checked=false})
 $('reviewed').checked=false
}
function previewGrant(){
 const r=S.rows.find(x=>x.id===reviewId)
 const recipients=[...document.querySelectorAll('.recipient:checked')].map(x=>esc(labelFor(x.value)))
 $('grantPreview').innerHTML='<div class="box stack"><b>'+esc($('safeTitle').value)+'</b><small>For '+(recipients.join(', ')||'no recipients')+'</small>'+[...document.querySelectorAll('.pick')].map((p,i)=>p.checked&&!p.disabled?renderHandout({title:$('heading'+i).value,text:$('excerpt'+i).value,asset:$('send'+i)?.checked?r.blocks[i].asset:null}):'').join('')+'</div>'
}
document.addEventListener('input',e=>{
 if(!$('grantPreview')||e.target.id==='reviewed')return
 $('grantPreview').textContent='';$('reviewed').checked=false
})
function guestViews(views){
 const toc=views.map((v,i)=>btn(esc(v.title),"$('gv"+i+"').scrollIntoView({behavior:'smooth'})",'book','outline mini')).join('')
 return (toc?'<div class="minirow foot">'+toc+'</div>':'')+views.map((v,i)=>{
  const visible=norm(v.blocks.map(b=>b.text).join(' '))
  const links=views.map((u,j)=>i!==j&&u.title&&visible.includes(norm(u.title))?btn(esc(u.title),"$('gv"+j+"').scrollIntoView()",'link','outline mini'):'').join('')
  return '<section class="box guest" id="gv'+i+'"><h2>'+esc(v.title)+'</h2>'+v.blocks.map(renderHandout).join('')+'<div class="minirow">'+links+'</div></section>'
 }).join('')
}
function sessionPanel(){
 const cast=S.scene||[]
 return '<div class="box stack"><div class="row between"><h3>At the table</h3>'+btn('Prepare','sceneDialog()','tune','outline')+'</div><div class="minirow">'+cast.map(k=>recordChip(k)).join('')+'</div><p>'+esc(S.agenda||'Pin the current location, people and clues. Save a recap when play ends.')+'</p><div class="minirow">'+btn('Session recap','recapDialog()','book','outline')+btn('Session log','sessionLog()','History','outline')+(isLocal&&!live?btn('Host this local world online','openBridge()','run','primary'):'')+'</div>'+(bridgeClient?'<small>Keep the Cloudflare relay window open. Closing it ends this room.</small>':'')+'</div>'
}
function sceneDialog(){
 modal('Session preparation','<p>Private focus list. These records also receive a ranking boost in the reference desk.</p><textarea id="agenda" rows="3" placeholder="Questions, beats and stakes">'+esc(S.agenda||'')+'</textarea>'+recordChecks('cast',S.scene||[])+btn('Keep at hand',"S.scene=chosenIds('cast');S.agenda=$('agenda').value;save();dismiss();render()",'book','primary'))
}
function sessionLog(){
 modal('Session log',(S.recaps||[]).slice().reverse().map(r=>'<div class="box stack"><b>'+esc(r.title)+'</b><small>'+esc(r.when)+'</small><p>'+esc(r.body)+'</p><div class="minirow">'+r.cast.map(recordChip).join('')+'</div></div>').join('')||'Save a recap after your first session.')
}
function recapDialog(){
 modal('Session recap',field('Title','recTitle','Session '+((S.recaps||[]).length+1))+'<textarea id="recNotes" rows="5" placeholder="What changed? What remains unresolved?"></textarea>'+btn('Save private recap','recapSave()','book','primary'))
}
function recapSave(){
 const title=$('recTitle').value.trim(),body=$('recNotes').value.trim();if(!title||!body)return
 checkpoint();(S.recaps??=[]).push({title,body,cast:[...S.scene||[]],when:time()})
 const r=createRecord('Session',title,'Session recap');r.blocks.push(block('Recap',body));id=r.id;for(const k of S.scene||[])S.links.push({a:r.id,b:k,rel:'features'})
 finish()
}

// An explicitly approved Cloudflare window owns the session cookie. No vault is copied.
const cloudOrigin='https://worldavourous.themaptable.com'
let bridgeClient=null
function openBridge(){
 if(!isLocal||live)return
 const world=S,ticket=uid(),win=window.open(cloudOrigin+'/?relay='+ticket,'_blank','popup,width=510,height=640')
 if(!win)return alert('Allow a popup for the signed-in Cloudflare relay.')
 const handler=e=>{
  if(e.source!==win||e.origin!==cloudOrigin||e.data?.ticket!==ticket||!e.ports[0])return
  window.removeEventListener('message',handler)
  if(live||!S||S!==world){win.close();return}
  const channel=e.ports[0]
  let check,waiting=new Map()
  const proxy={readyState:1,send:data=>channel.postMessage({type:'wire',data}),waiting,channel,
   close(){clearInterval(check);channel.postMessage({type:'close'});channel.close();this.readyState=3;bridgeClient=null;for(const a of waiting.values())a.reject(Error('Relay closed'))}}
  bridgeClient=proxy
  channel.onmessage=({data:m})=>{
   if(m.type==='wire')proxy.onmessage({data:m.data})
   if(m.type==='close')proxy.onclose()
   if(m.type==='invite'){const a=waiting.get(m.key);if(a){waiting.delete(m.key);if(m.error)a.reject(Error(m.error));else a.resolve()}}
  }
  check=setInterval(()=>{if(win.closed)proxy.onclose()},1500)
  connect(true);proxy.onopen()
 }
 window.addEventListener('message',handler)
 win.postMessage({type:'hello',ticket},cloudOrigin)
 const pulse=setInterval(()=>{if(win.closed||bridgeClient)clearInterval(pulse);else win.postMessage({type:'hello',ticket},cloudOrigin)},900)
 setTimeout(()=>{clearInterval(pulse);window.removeEventListener('message',handler)},600000)
}
function bridgeInvite(path,data){
 return new Promise((resolve,reject)=>{
  const key=uid();bridgeClient.waiting.set(key,{resolve,reject});bridgeClient.channel.postMessage({type:'invite',key,data})
 })
}
function relayWindow(){
 const ticket=new URLSearchParams(location.search).get('relay')
 if(!ticket||!window.opener||location.origin!==cloudOrigin||!/^[a-f0-9]{32}$/.test(ticket))return false
 $('grid').className='grid single';$('head').innerHTML=brand()
 $('main').innerHTML='<div class="sheet stack"><h2>Local hosting</h2><p id="relayInfo">Waiting for your local window…</p><div id="relayButtons"></div></div>'
 const ready=e=>{
  if(e.source!==opener||!/^http:\/\/127\.\d+\.\d+\.\d+:\d+$/.test(e.origin)||e.data?.type!=='hello'||e.data.ticket!==ticket)return
  window.removeEventListener('message',ready)
  $('relayInfo').textContent='Allow '+e.origin+' to host with this account and create invitations? Only approve a local server you started. Keep this window open during play.'
  const b=document.createElement('button');b.className='primary';b.textContent='Approve local host'
  $('relayButtons').append(b)
  b.onclick=async()=>{
   try{await api('me')}catch{return alert('Sign in at '+cloudOrigin+' in another tab of this browser first. Then retry approval.')}
   b.disabled=true
   const ws=new WebSocket('wss://'+location.host+'/api/live')
   const {port1:port,port2}=new MessageChannel()
   let activeRoom=''
   ws.onopen=()=>{opener.postMessage({ticket},e.origin,[port2]);$('relayInfo').textContent='Connected. Closing this window ends live hosting.'}
   ws.onmessage=m=>{const data=JSON.parse(m.data);if(data.op==='hosting')activeRoom=data.room;port.postMessage({type:'wire',data:m.data})}
   ws.onclose=()=>{port.postMessage({type:'close'});$('relayInfo').textContent='Session ended. Close this window.'}
   port.onmessage=async({data:m})=>{
    if(m.type==='close')return ws.close()
    if(m.type==='wire'){const {op}=JSON.parse(m.data);if(['host','box','ping','accept','remove','clear','revokeInvite'].includes(op))ws.send(m.data)}
    if(m.type==='invite'&&activeRoom&&m.data.room===activeRoom){
     try{
      if(m.data.email&&!confirm('Send invitation to '+m.data.email+'?'))throw Error('Invitation cancelled')
      await api('invite',m.data);port.postMessage({type:'invite',key:m.key})
     }catch(err){port.postMessage({type:'invite',key:m.key,error:err.message})}
    }
   }
   const timer=setInterval(()=>{if(!opener||opener.closed||ws.readyState>=2){clearInterval(timer);ws.close()}},1500)
  }
 }
 window.addEventListener('message',ready);return true
}
