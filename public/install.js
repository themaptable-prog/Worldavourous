// Load before the main app so the browser's install prompt is captured as early as possible.
let installOffer=null, installing=false
const installed=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true
window.addEventListener('beforeinstallprompt',e=>{
 e.preventDefault();installOffer=e
 if(document.getElementById('pwaAction'))updateInstall()
})
window.addEventListener('appinstalled',()=>{installOffer=null;installing=true;updateInstall()})
function updateInstall(){
 const b=document.getElementById('pwaAction')
 if(!b)return
 b.textContent=installed()||installing?'App installed':installOffer?'Install Chrome app':'Install Chrome app'
 b.disabled=installed()||installing
}
async function installWeb(){
 if(installOffer){
  const offer=installOffer;installOffer=null
  try{await offer.prompt();installing=(await offer.userChoice).outcome==='accepted';updateInstall();return}catch{}
 }
 modal('Install Worldavourous','<p>In Chrome on a computer, use the install icon in the address bar or open the menu and choose Cast, save and share → Install page as app.</p><p>On Android, open Chrome’s menu and choose Add to Home screen, then Install. On iPhone or iPad, use Safari → Share → Add to Home Screen.</p><p>If you see Open in app, it is already installed for this address. Chrome decides when its install prompt is available.</p><small>Each site and port stores its own worlds. Make a backup before switching.</small>'+btn('Continue here','dismiss();openHome()','book','primary'))
}
