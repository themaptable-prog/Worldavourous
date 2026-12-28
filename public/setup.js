const releaseNumber='2026.12.29.1'
const baseURL=new URL('./',location.href)
const isLocal=/^127\./.test(location.hostname)||location.hostname==='localhost'
const localPrefs='worldavourous.setup.'+baseURL.pathname
const inApp=()=>localStorage.getItem(localPrefs+'.seen')==='yes'
let offlineFiles=false
let cloudAddress='https://worldavourous.themaptable.com/',sourceAddress='',portalBase=isLocal?cloudAddress:baseURL.href
let tabChoice=/Android/i.test(navigator.userAgent)?'Android':'Windows'
let device={ip:'127.0.0.1',port:8799},probeSeq=0
try{let prev=JSON.parse(localStorage.getItem(localPrefs));if(prev&&validHost(prev))device=prev}catch{}
if(isLocal&&location.port&&location.hostname.startsWith('127.'))device={ip:location.hostname,port:+location.port}
function validHost(d){return /^127(\.([0-9]|[1-9][0-9]|1[0-9][0-9]|2[0-4][0-9]|25[0-5])){3}$/.test(d.ip)&&Number.isInteger(d.port)&&d.port>=1024&&d.port<=65534}
function endpoint(plus=0){return 'http://'+device.ip+':'+(device.port+plus)+'/'}
function changeDevice(){
 const d={ip:$('hostIP').value.trim(),port:Number($('hostPort').value)}
 if(!validHost(d)){alert('Choose a loopback address starting with 127 and a port from 1024 to 65534.');return}
 device=d;localStorage.setItem(localPrefs,JSON.stringify(d));checkLocal();drawPlatform(tabChoice)
}
async function statusAt(extra){
 const ac=new AbortController(),t=setTimeout(()=>ac.abort(),2000)
 try{
  const r=await fetch(endpoint(extra)+'wv/status',{signal:ac.signal,cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'})
  if(!r.ok)return null
  const data=await r.json()
  return data.product==='Worldavourous'&&data.port===device.port&&typeof data.version==='string'&&!!data.manager===!!extra?data:null
 }catch{return null}finally{clearTimeout(t)}
}
async function checkLocal(){
 const n=++probeSeq,root=$('serverStatus')
 if(!root)return
 root.textContent='Checking '+device.ip+' · '+device.port+'…'
 const s=await statusAt(0),manager=(!s||s.platform==='debian')?await statusAt(1):null
 if(n!==probeSeq||!root.isConnected)return
 if(s||manager)localStorage.setItem(localPrefs+'.probe','yes')
 let local=!!s?.running
 root.innerHTML='<div class="row wrap between"><span class="row"><i class="lamp '+(local?'on':'')+'"></i><b>'+(local?'Server running':manager?'Manager online':'No response')+'</b></span><small>'+esc(s?.version||manager?.version||device.ip+' · '+device.port)+'</small></div><p>'+(local?'Ready on this device. Local worlds are separate from the hosted edition.':manager?'Use the local manager to start the app server.':'Allow local network access when prompted. A blocked check also looks like a stopped server.')+'</p><div class="row wrap">'+(local?'<a class="goBtn" href="'+endpoint()+'?home">Open local app ↗</a>':'')+(!local&&!manager?'<a class="goBtn" href="'+endpoint()+'?setup">Try local address ↗</a>':'')+(manager?'<a class="goBtn" href="'+endpoint(1)+'">Manage server ↗</a>':'')+btn('Check again','checkLocal()','History','outline')+'</div>'
 const detected=s||manager
 if(detected&&releaseNumber.localeCompare(detected.version,undefined,{numeric:true})>0){
  const help=detected.platform==='debian'?'Run wv update in Termux.':'Stop the server and run option 2 in the latest Windows download.'
  root.insertAdjacentHTML('beforeend','<small>Update available · '+releaseNumber+'. '+help+'</small>')
 }
 if(!isLocal&&local&&localStorage.getItem(localPrefs+'.launch')==='local'&&!location.search.includes('setup')&&!location.hash)location.replace(endpoint()+'?home')
}
function titleArt(){return V?.theme||'Dark'}
function openHome(){
 localStorage.setItem(localPrefs+'.seen','yes')
 history.replaceState(null,'',baseURL.pathname+'?home')
 if(V.active)pickWorld(V.active,false);else welcome()
}
function openSetup(){
 if(live)return toast('Leave the live room before opening setup.')
 closePeek();dismiss();history.pushState(null,'',baseURL.pathname+'?setup');showSetup()
}
function appSettingsLink(){return btn('','openSetup()','tune','outline','Setup & downloads')}
function showSetup(){
 $('grid').className='grid single portal';$('left').innerHTML=$('right').innerHTML=''
 document.body.dataset.t=titleArt()
 $('head').innerHTML=brand()+'<div class="end row">'+btn('','setupTheme()','palette','outline','Appearance')+btn('Open app','openHome()','book','outline')+'</div>'
 $('main').innerHTML='<div class="setupPage"><div class="landingArt" id="landingArt"><div class="kicker">SETUP & DOWNLOADS　 /　 V'+releaseNumber+'</div><h1>Worldavourous</h1><p>Build your universe. Bring it to the table.</p><div class="row wrap">'+btn('Open in browser','openHome()','arrow','primary')+'<button type="button" class="glass" id="pwaAction" onclick="installWeb()">Install Chrome app</button></div></div><div class="setupColumns"><section><div class="kicker acc">01　/　Choose a platform</div><div class="platforms" id="platforms"></div><div id="platform" class="stack"></div></section><aside class="checks"><div class="kicker acc">02　/　Local server</div><div class="stack" id="serverStatus"><p>Check this device for a running Worldavourous server. Your browser may ask for permission.</p>'+btn('Check this device','checkLocal()','search','outline')+'</div><details><summary>Address & startup</summary><div class="stack"><label>Loopback IPv4<input id="hostIP" value="'+device.ip+'"></label><label>Server port<input id="hostPort" type="number" min="1024" max="65534" value="'+device.port+'"></label><label class="check"><input id="preferLocal" type="checkbox" '+(localStorage.getItem(localPrefs+'.launch')==='local'?'checked':'')+' onchange="localStorage.setItem(localPrefs+\'.launch\',this.checked?\'local\':\'browser\')">Open a running local server on return</label><small>The phone manager uses the next port. Set the matching address in the installer. For hosted detection use 127.0.0.1. Other loopback addresses may require opening the server directly.</small>'+btn('Save & check','changeDevice()','arrow','outline')+'</div></details><div class="foot stack" id="releaseLinks"></div></aside></div><div class="foot sub">Local worlds belong to this browser and address. Export an encrypted backup before changing site, address or port. Live invitations require the Cloudflare edition.</div></div>'
 $('main').scrollTop=0
 drawCover();updateInstall();drawPlatform(tabChoice);drawLinks()
 if(isLocal||localStorage.getItem(localPrefs+'.launch')==='local'||localStorage.getItem(localPrefs+'.probe')==='yes')checkLocal()
 else if(navigator.permissions)navigator.permissions.query({name:'local-network-access'}).then(s=>{if(s.state==='granted'&&$('serverStatus'))checkLocal()}).catch(()=>{})
 loadDestinations()
}
async function loadDestinations(){
 try{
  const r=await fetch('./distribution.json',{cache:'no-store'})
  if(r.ok){
   const info=await r.json()
   if(/^https:\/\/[a-z0-9.-]+\/$/i.test(info.cloud))cloudAddress=info.cloud
   if(/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/i.test(info.repo))sourceAddress=info.repo
   if(isLocal){offlineFiles=info.downloads===true;portalBase=offlineFiles?baseURL.href:cloudAddress}
  }
 }catch{}
 if($('releaseLinks')){drawLinks();drawPlatform(tabChoice)}
}
function drawCover(){$('landingArt').style.backgroundImage='linear-gradient(90deg,#041316ee 0%,#06161ba6 35%,transparent 85%),url("'+covers[themeArt[titleArt()]]+'")'}
function setupTheme(){modal('Choose a theme','<div class="twocol">'+Object.entries(themeArt).map(([t,n])=>btn('<div><img style="width:100%;border-radius:6px" alt="" src="'+covers[n]+'"><br>'+t+' · '+n+'</div>',"V.theme='"+t+"';if(S){S.theme=V.theme;S.cover=themeArt[V.theme]};save();dismiss();showSetup()",'',t===V.theme?'active':'outline')).join('')+'</div>')}
function artifact(file,label,primary=false){return '<a class="goBtn '+(primary?'primary':'')+'" href="'+esc(new URL('downloads/'+file,portalBase).href)+'" download>'+icon('down')+esc(label)+'</a>'}
function drawLinks(){
 $('releaseLinks').innerHTML='<h3>Source & releases</h3>'+artifact('Worldavourous-Source.zip','Source ZIP')+artifact('Install-Worldavourous.ps1','PowerShell installer')+'<a href="'+esc(portalBase)+'downloads/SHA256SUMS.txt">File checksums ↗</a>'+(sourceAddress?'<a href="'+esc(sourceAddress)+'" target="_blank" rel="noopener">GitHub repository ↗</a>':'')+(!isLocal&&location.origin===new URL(cloudAddress).origin?'':'<a href="'+esc(cloudAddress)+'">Cloudflare edition ↗</a>')+(isLocal&&offlineFiles?'<small>All release files are available from this local server.</small>':isLocal?'<small>Downloads require the published site. Your local server contains the app itself.</small>':'')
}
function drawPlatform(t){
 tabChoice=t
 $('platforms').innerHTML=['Windows','Android','Publish'].map(n=>btn(n,"drawPlatform('"+n+"')",'',n===t?'active':'')).join('')
 let body
 if(t==='Windows')body='<h2>Windows server</h2><p>The standalone x64 server includes the complete offline app. No Node.js, Debian or Termux needed.</p><div class="row wrap">'+artifact('Worldavourous-Server-x64.exe','Download for Windows',true)+'<a class="goBtn" href="worldavourous://start" onclick="waitForServer()">'+icon('run')+'Start installed server</a></div><ol><li>Run the downloaded EXE. Choose <b>1</b> to run once, or <b>2</b> to enable browser launch for your Windows user.</li><li>Choose <b>3</b> for a different port. Close the server console to stop.</li></ol><small>The EXE is unsigned. Verify its checksum. Only use Start installed server after registering it with option 2.</small>'
 if(t==='Android'){
  const src=isLocal?cloudAddress:portalBase
  const u=new URL('downloads/install-phone.sh',src).href
  const cmd="(command -v curl >/dev/null || pkg install curl) && curl --proto '=https' --proto-redir '=https' -fLsS '"+u+"' -o \"$HOME/worldavourous-setup.sh\" && bash \"$HOME/worldavourous-setup.sh\" '"+src+"' "+device.ip+" "+device.port
  body='<h2>Android · Termux & Debian</h2><p>Run this once in Termux. The script checks for Debian, offers missing packages and starts a local manager. Your browser cannot inspect installed packages.</p><div class="row wrap"><a class="goBtn" href="https://f-droid.org/packages/com.termux/" rel="noopener" target="_blank">Get Termux ↗</a>'+artifact('install-phone.sh','Download script')+'</div><textarea readonly id="phoneCommand" rows="4">'+esc(cmd)+'</textarea><div class="row wrap">'+btn('Copy command','copyLink($(\'phoneCommand\').value)','link','primary')+'<a class="goBtn" href="'+endpoint(1)+'">Open manager ↗</a></div><small>The copy command needs a published HTTPS site. You can also run the downloaded file in Termux with bash. Set the address first under Local server. After installation, run <b>wv</b> in Termux for start, stop, status and updates. Use <b>wv start</b> after a phone restart. Keep Termux running.</small>'
 }
 if(t==='Publish')body='<h2>Publish from PowerShell</h2><p>For a new deployment, use the general installer below. For the existing Worldavourous repository, use the separate owner upgrade script.</p><div class="row wrap">'+artifact('Install-Worldavourous.ps1','Download installer',true)+artifact('Worldavourous-Source.zip','Source ZIP')+'</div><ol><li>Save the installer in a folder you can write to, then open PowerShell there.</li><li>Run <code>.\\Install-Worldavourous.ps1</code> and choose a numbered action.</li><li>Check the destination before publishing. The script prints a support block if a step fails.</li></ol>'
 $('platform').innerHTML=body
}
function waitForServer(){let n=0;const t=setInterval(async()=>{if(!$('serverStatus')||++n>6){clearInterval(t);return}await checkLocal();if($('serverStatus')?.textContent.includes('Server running'))clearInterval(t)},1800)}
