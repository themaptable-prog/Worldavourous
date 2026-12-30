const releaseNumber='2026.12.30.1'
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
 if(s?.platform==='debian'||manager)drawPlatform('Android')
 else if(s?.platform==='windows')drawPlatform('Windows')
 if(s||manager)localStorage.setItem(localPrefs+'.probe','yes')
 let local=!!s?.running
 root.innerHTML='<div class="row wrap between"><span class="row"><i class="lamp '+(local?'on':'')+'"></i><b>'+(local?'Server running':manager?'Manager online':'No response')+'</b></span><small>'+esc(s?.version||manager?.version||device.ip+' · '+device.port)+'</small></div><p>'+(local?'Running on this device. This address has its own library.':manager?'Use the local manager to start the app server.':'The server may be stopped or the browser may have blocked this check. Allow local network access if prompted.')+'</p><div class="row wrap">'+(local&&(!isLocal||endpoint()!==baseURL.href)?'<a class="goBtn" href="'+endpoint()+'?home">Open local app ↗</a>':'')+(!local&&!manager?'<a class="goBtn" href="'+endpoint()+'?setup">Try local address ↗</a>':'')+(manager?'<a class="goBtn" href="'+endpoint(1)+'">Manage server ↗</a>':'')+btn('Check again','checkLocal()','History','outline')+'</div>'
 $('server').classList.toggle('running',local)
 $('server').classList.toggle('hasManager',!!manager)
 const detected=s||manager
 if(detected&&releaseNumber.localeCompare(detected.version,undefined,{numeric:true})>0){
  const help=detected.platform==='debian'?'Run wv update in Termux.':'Stop the server and run option 2 in the latest Windows download.'
  root.insertAdjacentHTML('beforeend','<small>Update available · '+releaseNumber+'. '+help+'</small>')
 }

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
function appSettingsLink(){return btn('','openSetup()','tune','outline','Getting started & setup')}
// The browser is the starting point. These are independent additions, not a wizard.
const onPages=location.hostname.endsWith('.github.io')
function useMainSite(){
 return onPages && !installed() && !V.worlds.length && !inApp() && navigator.onLine!==false
}
function setupOption(id,path,title,summary,content){
 return `<details class="setupOption" id="${id}"><summary>
 <span class="setupGlyph"><svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg></span>
 <span><strong id="${id}Title">${title}</strong><span id="${id}Desc">${summary}</span></span>
 <span class="fold" aria-hidden="true"></span></summary><div class="optionBody stack" id="${id}Body">${content}</div></details>`
}
function showSetup(){
 $('grid').className='grid single portal'
 $('left').innerHTML=$('right').innerHTML=''
 document.body.dataset.t=titleArt()
 $('head').innerHTML=brand()+'<div class="end row">'+btn('','setupTheme()','palette','outline','Appearance')+'</div>'
 const active=V.worlds.find(w=>w.uid===V.active)
 const local=isLocal, main=useMainSite(), app=installed()
 const place=local?'Local server':onPages?'GitHub Pages':'Main site'
 const heading=active?'Welcome back':V.worlds.length?'Your worlds':inApp()?'Continue building':'Build your first world'
 const action=active?'Return to '+active.name:V.worlds.length?'Open library':app?'Continue in app':local?'Continue locally':main?'Start on the main site':'Start in browser'
 const start=main?`<a class="goBtn primary" id="mainStart" href="${esc(cloudAddress)}?home">${action} ${icon('arrow')}</a>`:
   btn(esc(action),V.worlds.length&&!active?'openHome();libraryView()':'openHome()','book','primary')
 const intro=active||V.worlds.length?'Your worlds are saved in this browser profile at this address. You can write and plan without signing in.':
   'Create characters, map towns and plan sessions. '+(app||local?'You can start without an account.':'No installation or sign-in needed.')
 const route=main?'Opens '+esc(new URL(cloudAddress).host)+' in this tab.':local?'This device runs its own copy of the site.':onPages?'This copy has its own library on GitHub Pages.':''
 $('main').innerHTML=`<div class="setupPage">
 <section class="landingArt" id="landingArt">
   <div class="kicker">${place} <span>·</span> ${app?'Installed app':'Browser'}</div>
   <h1>${heading}</h1><p>${intro}</p>${start}
   ${route?'<small id="setupRoute">'+route+'</small>':''}
 </section>
 <div class="libraryNote"><div>${icon('book',20)}<span>${main?'Worlds save in the browser you start in.':V.worlds.length?V.worlds.length+' world'+(V.worlds.length===1?'':'s')+' saved here':'Worlds save in this browser.'}
 <span id="offlineState" role="status"></span></span></div>
 <details><summary>Where are my worlds?</summary>
 <p>Each device, browser profile and site address has its own library. Signing in won’t move or back up your worlds. Installing from the same Chrome profile and site keeps the same library.</p>
 <p>To move a world, export an encrypted backup in the original library, then restore it at the new address. Back up before clearing browser data or changing ports.</p>
 <p>Current address <b>${esc(location.host)}</b> · ${V.worlds.length} saved here</p>
 ${main?btn('Use this GitHub copy instead','openHome()','book','outline'):btn('Universes & backups','libraryView()','book','outline')}
 </details></div>
 <div class="optionHeading"><h2>Optional extras</h2><span>Find these later with the sliders button.</span></div>
 <section class="setupList" aria-label="Optional extras">
 ${setupOption('install','M3 4H21V17H3ZM8 21H16M12 17V21M12 7V14M9 11L12 14L15 11','Install the Chrome app',
 'Open Worldavourous from your desktop or home screen. You get the same tools and worlds in this Chrome profile.',
 `<p>Chrome adds an icon and a dedicated window. Both the browser and installed app can work offline once the site files have been saved. Neither needs a local server.</p>
 ${main?'<p>Install from the main site to keep your work and live games together.</p><div><a class="goBtn" id="mainInstall" href="'+esc(cloudAddress)+'?setup=install">Go to installation on the main site '+icon('arrow')+'</a></div>':'<div><button type="button" class="outline" id="pwaAction" onclick="installWeb()">Install Chrome app</button></div>'}`)}
 ${setupOption('play','M2 20V18Q2 14 9 14T16 18V20M13 7A4 4 0 1 1 5 7A4 4 0 0 1 13 7M16 4Q22 7 16 10M18 14Q22 15 22 18V20',
 'Sign in for live play','Host or join a game, invite players and reveal handouts. Signing in doesn’t sync worlds.','')}
 ${setupOption('server','M3 4H21V10H3ZM3 14H21V20H3ZM6 7H7M6 17H7M16 7H18M16 17H18',
 local?'Manage the local server':'Run a local server',
 'Keep a copy of the website on Windows or Android that can start without internet, even in a fresh browser.',
 serverPanel())}
 </section>
 <footer class="setupFoot"><details id="publishing"><summary>Source files & publishing</summary>
 <div class="stack"><p>For people who maintain or publish a website. You can build worlds and host games without deploying anything.</p><div id="releaseLinks" class="row wrap"></div>
 <details><summary>Publish a new site with PowerShell</summary><p>Save the PowerShell installer in a writable folder. In that folder run <code>.\\Install-Worldavourous.ps1</code> and choose the publishing option. Check your destination before continuing. For upgrades to the existing Worldavourous site use its separate owner script.</p></details></div>
 </details><small>v${releaseNumber}</small></footer></div>`
 $('main').scrollTop=0
 drawCover();updateInstall();drawPlatform(tabChoice);drawLinks();refreshSetupPlay();checkOfflineFiles()
 $('server').addEventListener('toggle',()=>{
  if($('server')?.open && (isLocal||localStorage.getItem(localPrefs+'.probe')==='yes'||localStorage.getItem(localPrefs+'.launch')==='local'))checkLocal()
 })
 loadDestinations()
 const focus=new URLSearchParams(location.search).get('setup')
 if(['play','install','server','publishing'].includes(focus)){
  const el=$(focus);el.open=true
  requestAnimationFrame(()=>{if(el.isConnected)el.scrollIntoView({block:'nearest'})})
 }
}
function refreshSetupPlay(){
 const body=$('playBody')
 if(!body)return
 $('playTitle').textContent=me?'Signed in for live play':approval?'Waiting for email approval':'Sign in for live play'
 const hosted=!isLocal&&!onPages
 const accountLink=`<a id="mainAccount" class="goBtn" href="${esc(cloudAddress)}?setup=play" ${isLocal?'target="_blank" rel="noopener"':''}>Open sign-in on the main site ${icon('arrow')}</a>`
 const guidance=isLocal?'Sign in on the main site in the same browser. To host a local world, choose Run → Host this local world online and keep both windows open. Join games on the main site.':
 onPages?'Sign-in and invitations work on the main site. Worlds saved on GitHub Pages stay here. To host one there, move it with an encrypted backup.':
 me?'Open your world and choose Run → Start hosting, or use a host’s invitation to join.':'Request a link by email. Check that its reference matches before opening it on any device. This session signs in automatically.'
 const action=!hosted?accountLink:me||approval||onlineService?btn(me?'Manage account':approval?'View request':'Sign in by email','account()','Person','outline'):
   setupIdentityChecked?'<p>Sign-in is unavailable right now. You can keep building offline.</p>'+btn('Check again','retrySetupIdentity()','History','outline'):'<small>Checking sign-in availability…</small>'
 body.innerHTML=`<p>All worldbuilding tools work signed out. Live games need internet and a signed-in host and players. The host chooses what each player sees and must stay connected.</p><p>${guidance}</p><div>${action}</div>`
}
let setupIdentityChecked=false
async function retrySetupIdentity(){
 if(!onlineService&&!me){await identity();setupIdentityChecked=true}
 refreshSetupPlay()
}
async function checkOfflineFiles(){
 const label=$('offlineState')
 if(!label||useMainSite())return
 label.textContent='Stay online until the site is saved for offline use.'
 try{
  if(!('serviceWorker' in navigator)||!('caches' in window)){label.textContent='Offline access unavailable in this browser.';return}
  const reg=await Promise.race([navigator.serviceWorker.ready,new Promise(resolve=>setTimeout(()=>resolve(null),12000))])
  if(!reg){label.textContent='Offline setup incomplete. Reopen while online to retry.';return}
  if(!label.isConnected||reg.scope!==baseURL.href)return
  const name='worldavourous-'+releaseNumber+'@'+baseURL.pathname
  if(!await caches.has(name))return
  const cache=await caches.open(name)
  const urls=(await cache.keys()).map(x=>x.url)
  if([baseURL.href,...Array.from(document.scripts,x=>x.src).filter(Boolean),...Array.from(document.querySelectorAll('link[rel="stylesheet"]'),x=>x.href),...Object.values(covers).map(u=>new URL(u,baseURL).href)].every(u=>urls.includes(u)))
   label.textContent='Ready for offline writing.'
  else label.textContent='Reopen while online to finish saving the site.'
 }catch{label.textContent='Offline access unavailable in this browser.'}
}
function serverPanel(){
 return `<p>The local server delivers the app files to this device. Your browser still saves your worlds. It doesn’t create a multiplayer room or back up your work.</p>
 <p>${isLocal?'You are using the local address.':'The local address has a separate library. Export a backup before switching if you want your existing world there.'}</p>
 <div class="serverCheck stack" id="serverStatus" aria-live="polite">${isLocal?'<p>Checking this server…</p>':'<p>Already set up? Check whether the server is running on this device. Your browser may ask for local network access.</p><div>'+btn('Check this device','checkLocal()','search','outline')+'</div>'}</div>
 <details><summary>Install, start or update the server</summary><div class="platforms" aria-label="Server platform" id="platforms"></div><div id="platform" class="stack"></div></details>
 <details><summary>Advanced server settings</summary><div class="stack"><p>Only change these if you used a different address in the server installer. The phone manager uses the next port.</p>
 <label>Local IP address<input id="hostIP" value="${device.ip}" inputmode="decimal"></label><label>Server port<input id="hostPort" type="number" min="1024" max="65534" value="${device.port}"></label>
 ${isLocal?'':'<label class="check"><input id="preferLocal" type="checkbox" '+(localStorage.getItem(localPrefs+'.launch')==='local'?'checked':'')+' onchange="localStorage.setItem(localPrefs+&quot;.launch&quot;,this.checked?&quot;local&quot;:&quot;browser&quot;)">Open the local address on return when running</label>'}
 <small>Use 127.0.0.1 for detection from the main site. For other addresses you may need to open the server directly.</small><div>${btn('Save & check','changeDevice()','arrow','outline')}</div></div></details>`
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
 if($('releaseLinks')){
  drawLinks();drawPlatform(tabChoice);refreshSetupPlay()
  if($('mainStart'))$('mainStart').href=cloudAddress+'?home'
  if($('mainInstall'))$('mainInstall').href=cloudAddress+'?setup=install'
  if($('setupRoute')&&$('mainStart'))$('setupRoute').textContent='Opens '+new URL(cloudAddress).host+' in this tab.'
 }
}
function drawCover(){$('landingArt').style.backgroundImage='linear-gradient(90deg,#041316ee 0%,#06161ba6 35%,transparent 85%),url("'+covers[themeArt[titleArt()]]+'")'}
function setupTheme(){modal('Choose a theme','<div class="twocol">'+Object.entries(themeArt).map(([t,n])=>btn('<div><img style="width:100%;border-radius:6px" alt="" src="'+covers[n]+'"><br>'+t+' · '+n+'</div>',"V.theme='"+t+"';if(S){S.theme=V.theme;S.cover=themeArt[V.theme]};save();dismiss();showSetup()",'',t===V.theme?'active':'outline')).join('')+'</div>')}
function artifact(file,label,primary=false){return '<a class="goBtn '+(primary?'primary':'')+'" href="'+esc(new URL('downloads/'+file,portalBase).href)+'" download>'+icon('down')+esc(label)+'</a>'}
function drawLinks(){
 $('releaseLinks').innerHTML=artifact('Worldavourous-Source.zip','Source ZIP')+artifact('Install-Worldavourous.ps1','PowerShell installer')+'<a href="'+esc(portalBase)+'downloads/SHA256SUMS.txt">File checksums ↗</a>'+(sourceAddress?'<a href="'+esc(sourceAddress)+'" target="_blank" rel="noopener">GitHub repository ↗</a>':'')+(isLocal&&!offlineFiles?'<small>Downloads need an internet connection.</small>':'')
}
function drawPlatform(t){
 tabChoice=t
 $('platforms').innerHTML=['Windows','Android'].map(n=>'<button type="button" aria-pressed="'+(n===t)+'" onclick="drawPlatform(this.textContent)">'+n+'</button>').join('')
 let body
 if(t==='Windows')body='<h2>Windows server</h2><p>Download the x64 program once. No extra software is required.</p><div class="row wrap">'+artifact('Worldavourous-Server-x64.exe','Download for Windows',true)+'<a class="goBtn startNative" href="worldavourous://start" onclick="waitForServer()">'+icon('run')+'Start installed server</a></div><ol><li>Run the downloaded EXE. Choose <b>1</b> to run once, or <b>2</b> to enable browser launch for your Windows user.</li><li>Choose <b>3</b> for a different port. Close the server console to stop.</li></ol><small>The EXE is unsigned. Verify its checksum. Use Start installed server only after choosing option 2.</small>'
 if(t==='Android'){
  const src=isLocal?cloudAddress:portalBase
  const u=new URL('downloads/install-phone.sh',src).href
  const cmd="(command -v curl >/dev/null || pkg install curl) && curl --proto '=https' --proto-redir '=https' -fLsS '"+u+"' -o \"$HOME/worldavourous-setup.sh\" && bash \"$HOME/worldavourous-setup.sh\" '"+src+"' "+device.ip+" "+device.port
  body='<h2>Android · Termux & Debian</h2><p>Run this once in Termux. The script checks for Debian, offers missing packages and starts a local manager. Your browser cannot inspect installed packages.</p><div class="row wrap"><a class="goBtn" href="https://f-droid.org/packages/com.termux/" rel="noopener" target="_blank">Get Termux ↗</a>'+artifact('install-phone.sh','Download script')+'</div><textarea readonly id="phoneCommand" rows="4">'+esc(cmd)+'</textarea><div class="row wrap">'+btn('Copy command','copyLink($(\'phoneCommand\').value)','link','primary')+'<a class="goBtn startManager" href="'+endpoint(1)+'">Open manager ↗</a></div><small>The copy command needs a published HTTPS site. You can also run the downloaded file in Termux with bash. To use another port, change Advanced server settings before copying. After installation, run <b>wv</b> in Termux for start, stop, status and updates. Use <b>wv start</b> after a phone restart. Keep Termux running.</small>'
 }
 $('platform').innerHTML=body
}
let serverPoll
function waitForServer(){
 clearTimeout(serverPoll)
 let n=0
 async function check(){
  if(!$('server')?.open)return
  await checkLocal()
  if(++n<6&&$('serverStatus')&&!$('serverStatus').querySelector('.lamp.on'))serverPoll=setTimeout(check,1800)
 }
 serverPoll=setTimeout(check,1800)
}
