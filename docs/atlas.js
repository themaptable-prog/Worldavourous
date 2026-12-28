
let mapTool='Pin',mapZoom=1
const mapLayers=['Roads','Borders','Notes','Secrets']
function openMap(i,key=''){
 mapNo=i;mapSpot=key;sketch=[];mapZoom=1;go(id,'',term,'Atlas');afterRoute()
}
function mapLength(points,scale,ratio){
 let distance=0
 for(let j=1;j<points.length;j++)distance+=Math.hypot(points[j][0]-points[j-1][0],(points[j][1]-points[j-1][1])*ratio)
 return rounded(distance*scale/100)
}
function atlasPage(){
 mapNo=Math.min(mapNo,Math.max(0,S.maps.length-1))
 const m=S.maps[mapNo]
 if(!m)return atlas()
 const visible=l=>!m.hidden.includes(l.layer)
 return `<div class="sheet stack"><div class="row between">${menu()}<div class="kicker">Atlas · private</div>${btn('Copy path','copyPath()','link','mini')}${side()}</div><h1>${esc(m.name)}</h1><select aria-label="Choose map" onchange="openMap(this.selectedIndex)">${S.maps.map((o,i)=>`<option ${i===mapNo?'selected':''}>${esc(o.name)}</option>`).join('')}</select><div class="minirow">${S.maps.map((o,i)=>m.parent===o.key?btn('Up · '+esc(o.name),'openMap('+i+')','back','outline'):o.parent===m.key?btn(esc(o.name),'openMap('+i+')','down','outline'):'').join('')}${btn('Add map','mapDialog()','plus','outline')+btn('Scale & parent','mapSettings()','tune','outline')+btn('Player edition','editionDialog()','eye','primary')}</div><div class="minirow">${['Pin','Measure','Path','Region','Fog'].map(t=>btn(t,`mapTool='${t}';sketch=[];render()`,'',t===mapTool?'active':'outline')).join('')}${btn('−','zoomMap(-1)','','mini')+btn('+','zoomMap(1)','','mini')}</div><small>Width ${+m.scale} km · tap the chart to ${mapTool==='Pin'?'place a pin':'add points'}. Fog marks an area to obscure in the export.</small><div class="chart"><div class="map" id="mapWrap" style="width:${mapZoom*100}%"><img class="pin" id="baseMap" src="${m.image}" onclick="chartPoint(event)" alt="Private map"><svg viewBox="0 0 100 100" preserveAspectRatio="none" class="drawing">${m.lines.filter(visible).map(l=>drawShape(l.points,l.tool)).join('')}<g id="draft"></g></svg>${m.pins.map((p,i)=>`<button style="left:${+p.x}%;top:${+p.y}%" onclick="pinInfo(${i})">${i+1}</button>`).join('')}</div></div><div class="minirow"><b id="distance"></b>${btn('Undo point','sketch.pop();updateDraft()','back','mini')+btn('Save drawing','lineDialog()','edit','outline')}</div><div class="minirow">${mapLayers.map((n,i)=>btn(n,'toggleLayer('+i+')','',m.hidden.includes(n)?'outline':'active')).join('')}</div>
 ${[...m.pins,...m.lines].map((p,j)=>{
 const i=j-m.pins.length,isPin=i<0
 return `<div class="box row wrap ${mapSpot===p.key?'focus':''}" id="m${p.key}"><span class="grow">${isPin?'Pin '+(j+1):esc(p.layer+' · '+p.name+' · '+p.km+' km')}</span>${recordChip(p.to)}${btn('Link',`mapSpot='${p.key}';route();copyPath()`,'link','mini')}${isPin?btn('Details','pinInfo('+j+')','Place','mini'):btn('Remove',`checkpoint();S.maps[mapNo].lines.splice(${i},1);reindex();render()`,'close','mini')}</div>`
 }).join('')}${btn('Remove map','removeMap()','close','warn')}</div>`
}
function zoomMap(n){mapZoom=Math.max(1,Math.min(5,mapZoom+n));$('mapWrap').style.width=mapZoom*100+'%'}
function toggleLayer(i){
 const m=S.maps[mapNo],l=mapLayers[i]
 m.hidden=m.hidden.includes(l)?m.hidden.filter(x=>x!==l):[...m.hidden,l];save();render();updateDraft()
}
function drawShape(points,tool){
 const shape=['Fog','Region'].includes(tool)?'polygon':'polyline'
 return `<${shape} points="${points.map(([x,y])=>+x+','+ +y).join(' ')}" fill="${tool==='Fog'?'#172634cf':shape==='polygon'?'#91ead44d':'none'}" stroke="${tool==='Region'?'#9bffec':'#ffc96f'}" stroke-width="2.5" vector-effect="non-scaling-stroke"/>`
}
function chartPoint(e){
 if(mapTool==='Pin')return pinDialog(e)
 const r=e.target.getBoundingClientRect()
 sketch.push([100*(e.clientX-r.left)/r.width,100*(e.clientY-r.top)/r.height]);updateDraft()
}
function updateDraft(){
 const img=$('baseMap')
 $('draft').innerHTML=drawShape(sketch,mapTool)+sketch.map(([x,y])=>`<circle cx="${x}" cy="${y}" r=".8" fill="#ffc96f"/>`).join('')
 $('distance').textContent=sketch.length+' points · '+mapLength(sketch,S.maps[mapNo].scale,img.naturalHeight/img.naturalWidth)+' km'
}
function mapSettings(){
 const m=S.maps[mapNo]
 modal('Scale and nesting',`<form class="stack" onsubmit="event.preventDefault();applyMap()">${numField('Full image width in km','scale',m.scale,.001)}<label>Parent map<select id="mapParent"><option value="">Top level</option>${S.maps.filter(o=>o!==m).map(o=>`<option value="${esc(o.key)}" ${o.key===m.parent?'selected':''}>${esc(o.name)}</option>`).join('')}</select></label><button class="primary">Apply</button></form>`)
}
function applyMap(){
 const m=S.maps[mapNo],parent=$('mapParent').value
 let next=parent,seen=new Set([m.key])
 while(next){if(seen.has(next))return alert('A map cannot contain itself.');seen.add(next);next=S.maps.find(o=>o.key===next)?.parent}
 checkpoint();m.parent=parent;m.scale=+$('scale').value
 for(const l of m.lines)l.km=mapLength(l.points,m.scale,$('baseMap').naturalHeight/$('baseMap').naturalWidth)
 save();dismiss();render()
}
function lineDialog(){
 if(mapTool==='Pin'||sketch.length<(['Region','Fog'].includes(mapTool)?3:2))return toast('Choose a drawing tool and tap more points.')
 modal('Save '+mapTool,`<form class="stack" onsubmit="event.preventDefault();saveLine()">${field('Private annotation','lineName','',true)}${selectRecord('Linked record','lineRecord',id)}<label>Layer<select id="layer">${options(mapLayers,mapTool==='Fog'?'Secrets':mapTool==='Region'?'Borders':'Roads')}</select></label><button class="primary">Save drawing</button></form>`)
}
function saveLine(){
 const img=$('baseMap'),m=S.maps[mapNo]
 checkpoint();m.lines.push({key:uid(),name:$('lineName').value,to:+$('lineRecord').value,tool:mapTool,layer:$('layer').value,points:sketch,km:mapLength(sketch,m.scale,img.naturalHeight/img.naturalWidth)})
 sketch=[];reindex();dismiss();render()
}
function editionDialog(){
 const m=S.maps[mapNo]
 modal('Player edition',`<p>Start with a blank chart or choose a separate player background with matching proportions. Only checked annotations and their public labels are drawn. Fog always covers the final image. Private notes stay here.</p><label>Optional player background<input type="file" id="safeBg" accept="image/*"></label>${[...m.pins,...m.lines].map((p,i)=>p.tool==='Fog'?'':`<div class="box"><label class="check"><input type="checkbox" id="draw${i}">${esc(p.name||label(p.to))}</label>${field('Public label','cap'+i,'')}</div>`).join('')}${field('Handout name','editionName','Travellers’ chart')}${btn('Render preview','makeEdition()','eye','primary')}<div id="editionPreview"></div>`,true)
}
async function makeEdition(){
 const m=S.maps[mapNo],base=$('baseMap'),f=$('safeBg').files[0],dest=$('editionPreview'),c=document.createElement('canvas'),ctx=c.getContext('2d')
 if(!base.naturalWidth)return
 const ratio=base.naturalHeight/base.naturalWidth
 c.width=Math.round(1500/Math.max(1,ratio));c.height=Math.round(c.width*ratio)
 if(Math.min(c.width,c.height)<30)return alert('Map is too narrow')
 ctx.fillStyle='#234452';ctx.fillRect(0,0,c.width,c.height)
 if(f){
  try{
   const img=new Image();img.src=await readFile(f);await img.decode()
   if(Math.abs(img.width/img.height*ratio-1)>.01)throw Error()
   ctx.drawImage(img,0,0,c.width,c.height)
  }catch{return alert('Choose an image with the same proportions.')}
 }
 const projectPoint=([x,y])=>[c.width*x/100,c.height*y/100]
 const draw=(p,i)=>{
  const fog=p.tool==='Fog'
  if(!fog&&!$('draw'+i).checked)return
  const [x,y]=projectPoint(p.points?.[0]||[p.x,p.y])
  ctx.beginPath();ctx.strokeStyle='#ffcc79';ctx.lineWidth=4
  if(p.points){
   for(const xy of p.points)ctx.lineTo(...projectPoint(xy))
   if(fog||p.tool==='Region'){ctx.closePath();ctx.fillStyle=fog?'#16242e':'#71ffe833';ctx.fill()}
   if(!fog)ctx.stroke()
  }else{ctx.arc(x,y,9,0,Math.PI*2);ctx.fillStyle='#ffce74';ctx.fill()}
  if(!fog){
   ctx.font='bold 21px sans-serif';ctx.strokeStyle='#142027';ctx.fillStyle='#fff9e4'
   const t=$('cap'+i).value;ctx.strokeText(t,x+12,y);ctx.fillText(t,x+12,y)
  }
 }
 const list=[...m.pins,...m.lines]
 list.forEach((p,i)=>{if(p.tool!=='Fog')draw(p,i)})
 list.filter(p=>p.tool==='Fog').forEach(draw)
 const asset=c.toDataURL('image/png'),title=$('editionName').value
 if(!safeAsset(asset))return alert('Cannot create this image. Choose another background.')
 dest.innerHTML=attachment({asset})+'<p>'+esc(title)+' · adds a snapshot to '+esc(label(id))+'. Use Prepare reveal to select recipients and include the image.</p><button class="primary">Keep this snapshot</button>'
 dest.querySelector('button').onclick=()=>{
  checkpoint();rec().blocks.push({...block(title,'Map handout','Public'),asset});finish()
 }
}
function mediaPage(){
 return `<div class="box stack"><h3>Media collection</h3><label>Image, audio or video · 8 MiB maximum<input id="uploadAsset" type="file" accept="image/*,audio/*,video/*"></label>${field('Title','assetTitle')+field('Caption','assetCaption')+btn('Add to library','uploadMedia()','plus','primary')}</div>${S.assets.map((a,i)=>`<div id="x${a.key}" class="box stack"><h3>${esc(a.name)}</h3>${attachment(a)}<p>${esc(a.caption)}</p><div class="minirow">${btn('Present','present('+i+')','run','outline')+btn('Attach privately','attachAsset('+i+')','link','outline')+btn('Remove',`dropItem('assets',${i})`,'close','mini')}</div></div>`).join('')}<h3>Existing attachments</h3>${S.rows.flatMap(r=>r.blocks.map((b,i)=>b.asset&&!S.assets.some(a=>a.asset===b.asset)?btn(esc(r.name+' · '+b.title),`keepMedia(${r.id},${i})`,'plus','outline'):'')).join('')}`
}
async function uploadMedia(){
 try{
  const f=$('uploadAsset').files[0],asset=await readFile(f)
  checkpoint();S.assets.push({key:uid(),owner:id,name:$('assetTitle').value||'Untitled',caption:$('assetCaption').value,asset})
  reindex();render()
 }catch(e){alert(e.message)}
}
function keepMedia(k,i){
 const b=byId(k).blocks[i];checkpoint();S.assets.push({key:uid(),name:b.title,owner:k,asset:b.asset,caption:''});reindex();render()
}
function attachAsset(i){
 const a=S.assets[i];checkpoint();rec().blocks.push({...block(a.name,a.caption||'Attachment'),asset:a.asset});finish()
}
function present(i){
 const a=S.assets[i]
 modal(a.name,`<div class="projector">${attachment(a)}<p>${esc(a.caption)}</p>${btn('Full screen','this.parentElement.requestFullscreen?.()','run','outline')}</div><div class="row between">${btn('Previous',`present(${(i+S.assets.length-1)%S.assets.length})`,'back','outline')+btn('Next',`present(${(i+1)%S.assets.length})`,'arrow','outline')}</div>`,true)
}
document.addEventListener('click',e=>{if(e.target.matches('img.previewfile'))e.target.requestFullscreen?.().catch(()=>{})})

