let lockSalt=null,lastStoreTime=0,lockChannel
function storeLabel(){
 return (isLocal?'Local server':location.hostname.endsWith('github.io')?'GitHub Pages':'Hosted app')+' · '+location.host
}
function storageTools(){
 return '<div class="box stack"><b>'+esc(storeLabel())+'</b><small>This browser stores its own campaign library. Email login does not synchronise worlds. '+(S?.backupAt?'Last export requested '+esc(S.backupAt):'No backup recorded here.')+'</small><div class="minirow">'+btn(lockSalt?'Change passphrase':'Protect local library','setLock()','lock','outline')+(lockSalt?btn('Lock now','lockNow()','lock','outline')+btn('Remove lock','setLock(true)','close','outline'):'')+btn('Export journal','journalBackup(false)','down','outline')+btn('Restore journal','journalBackup(true)','book','outline')+'</div></div>'
}
async function unlockLibrary(item){
 return new Promise(resolve=>{
  $('grid').className='grid single';$('head').innerHTML=brand()
  $('main').innerHTML='<form id="unlock" class="sheet stack"><h2>Unlock this browser</h2><p>'+esc(storeLabel())+'</p><label>Local passphrase<input type="password" id="unlockPass" autocomplete="current-password" required></label><button class="primary">Unlock</button><p id="lockError" role="alert">Use the passphrase for this library. If lost, restore a separate encrypted backup in a new browser profile.</p></form>'
  $('unlock').onsubmit=async e=>{
   e.preventDefault()
   try{
    const key=await passwordKey($('unlockPass').value,lockSalt)
    const data=await decrypt(item,key)
    deviceKey=key;$('main').innerHTML='';resolve(unpackVault(data))
   }catch{$('lockError').textContent='Could not unlock. Check your passphrase.'}
  }
 })
}
function setLock(remove=false){
 if(live)return toast('Leave the live session first.')
 modal(remove?'Remove library lock':'Protect this library','<p>Applies to all universes on this site in this browser. Close other tabs first. Export an encrypted backup before changing protection. A forgotten passphrase cannot be reset.</p><form class="stack" onsubmit="event.preventDefault();rotateLock('+remove+')">'+(lockSalt?'<label>Current passphrase<input required type="password" id="oldPass"></label>':'')+(remove?'': '<label>New passphrase · 12+ characters<input required minlength="12" type="password" id="newPass"></label><label>Repeat new passphrase<input required type="password" id="samePass"></label>')+'<button class="primary" id="rotate">Confirm change</button><p id="rotateMsg"></p></form>')
}
async function rotateLock(remove){
 const msg=$('rotateMsg'),button=$('rotate')
 if(!remove&&$('samePass').value!==$('newPass').value){msg.textContent='Passwords differ.';return}
 button.disabled=true;msg.textContent='Securing the library…'
 try{
  await queue
  if(failed)throw Error()
  const item=await dbRequest(db.transaction('local').objectStore('local').get('worlds'))
  if(lockSalt)await decrypt(item,await passwordKey($('oldPass').value,lockSalt))
  const salt=remove?null:rng(16)
  const key=remove?await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']):await passwordKey($('newPass').value,salt)
  const before=revision,data=await encrypt(packVault(V),key)
  await new Promise((ok,no)=>{
   const tx=db.transaction('local','readwrite'),s=tx.objectStore('local'),q=s.get('worlds')
   tx.oncomplete=ok;tx.onabort=no
   q.onsuccess=()=>{
    if((q.result?.revision||0)!==before||saving)return tx.abort()
    s.put({...data,revision:before+1},'worlds')
    if(remove){s.delete('salt');s.put(key,'key')}else{s.delete('key');s.put(salt,'salt')}
   }
  })
  deviceKey=key;lockSalt=salt;revision=before+1
  lockChannel?.postMessage('lock')
  dismiss();if(S)header();else welcome();toast(remove?'Lock removed':'Passphrase set. Use Lock now when leaving.')
 }catch{button.disabled=false;msg.textContent='No change. Check the current password, other tabs and storage.'}
}
async function lockNow(){
 await queue
 if(failed)return libraryView()
 if(lockSalt){lockChannel?.postMessage('lock');reloadLocked()}
}
function journalBackup(read){
 modal(read?'Restore private journal':'Export private journal','<p>This encrypted file covers the current profile’s journal and local display name. Restoring merges entries with this profile.</p><form class="stack" onsubmit="event.preventDefault();journalFile('+read+')">'+(read?'<input type="file" id="journalUpload" required>':'')+'<label>Journal password<input id="journalPass" minlength="12" type="password" required></label><button class="primary">'+(read?'Restore':'Export')+'</button><p id="journalState"></p></form>')
}
async function journalFile(read){
 const key=me?.uid||'offline',pass=$('journalPass').value
 V.journals??={}
 try{
  if(read){
   const f=JSON.parse(await $('journalUpload').files[0].text())
   if(f.format!=='WVJ1')throw Error()
   const j=await decrypt({iv:un64(f.iv),bytes:un64(f.data)},await passwordKey(pass,un64(f.salt)))
   if(!Array.isArray(j.rows)||!j.rows.every(x=>typeof x.text==='string'&&typeof x.date==='string'))throw Error()
   const rows=V.journals[key]??=[]
   for(const x of j.rows)if(!rows.some(a=>a.date===x.date&&a.text===x.text))rows.push(x)
   if(typeof j.name==='string'&&j.name&&!V.profiles[key])V.profiles[key]=j.name
   await save();if(failed)throw Error()
  }else{
   const salt=rng(16),e=await encrypt(JSON.stringify({name:V.profiles[key],rows:V.journals[key]||[]}),await passwordKey(pass,salt))
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'WVJ1',salt:b64(salt),iv:b64(e.iv),data:b64(new Uint8Array(e.bytes))})]));a.download='Worldavourous-journal.wvj';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)
  }
  dismiss();toast(read?'Journal restored':'Journal export requested')
 }catch{$('journalState').textContent='Check the journal file, password and available storage.'}
}
function refreshSaveState(){
 const v=$('vaultState')
 if(v)v.textContent=failed?'Unsaved · export now':saving?'Saving…':lastStoreTime?'Saved '+new Date(lastStoreTime).toLocaleTimeString():'On device'
}

function reloadLocked(){
 history.replaceState(null,'',baseURL.pathname+'?home')
 location.reload()
}
window.addEventListener('pageshow',e=>{if(e.persisted&&lockSalt)reloadLocked()})
