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
 const done=installed()||installing
 $('installTitle').textContent=installed()?'Using the installed app':installing?'Chrome app installed':'Install the Chrome app'
 $('installDesc').textContent=done?'You can launch from your desktop or home screen. You already have the full set of tools.':'Open Worldavourous from your desktop or home screen. You get the same tools and worlds in this Chrome profile.'
 b.textContent=installOffer?'Install Chrome app':'How to install'
 b.hidden=done
}
async function installWeb(){
 if(installOffer){
  const offer=installOffer;installOffer=null
  try{await offer.prompt();installing=(await offer.userChoice).outcome==='accepted';updateInstall();return}catch{}
 }
 const phone=/Android/i.test(navigator.userAgent)
 const apple=/iPhone|iPad|iPod/i.test(navigator.userAgent)
 const desktop='On a computer, use the install icon in Chrome’s address bar, or open the Chrome menu → Cast, save and share → Install page as app.'
 const android='On Android, open the Chrome menu → Install and create shortcut → Install. Some versions show Add to Home screen.'
 const ios='On iPhone or iPad, use Safari → Share → Add to Home Screen. A different browser may have a separate library.'
 const steps=apple?[ios,android,desktop]:phone?[android,desktop,ios]:[desktop,android,ios]
 modal('Install Worldavourous','<p>'+steps[0]+'</p><p>If you see Open in app, this site is already installed. You can also keep using it here.</p><details><summary>Other devices</summary><p>'+steps[1]+'</p><p>'+steps[2]+'</p></details>'+btn('Done','dismiss()','','primary'))
}
