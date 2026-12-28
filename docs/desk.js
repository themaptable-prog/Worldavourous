
let section='Connections',spot='',atOffset=-1,mapSpot='',lastScroll=new Map(),sketch=[]
const sections=['Connections','Dossiers','Timeline','Economy','Media']
function initCampaign(){
 for(const k of ['facts','routes','stock','transactions','scene','recaps','assets','pins','trail','recent','priority','ignored'])S[k]??=[]
 S.calendar??={day:1,epoch:1,months:'Spring, Summer, Autumn, Winter',length:90}
 S.rules??=[18,12,8,6]
 S.age??=0
 section=sections[0];mapNo=0;mapSpot=spot='';atOffset=-1;sketch=[];lastScroll.clear()
 for(const m of S.maps){m.lines??=[];m.hidden??=[];m.scale??=100}
}
function validateCampaign(w){
 for(const k of ['facts','routes','stock','transactions','scene','recaps','assets','pins','trail','recent','priority','ignored'])if(w[k]&&!Array.isArray(w[k]))throw Error()
 for(const a of w.assets||[])if(!safeAsset(a.asset))throw Error()
 const keyOK=k=>typeof k==='string'&&/^[a-f0-9]{32}$/.test(k)
 for(const obj of [...w.assets||[],...w.maps,...w.events,...w.links,...w.maps.flatMap(m=>[...m.pins,...m.lines||[]])])if(obj.key!==undefined&&!keyOK(obj.key))throw Error()
 for(const e of w.history)if(!Number.isSafeInteger(e.group)||!keyOK(e.ref)||!['Prepared','Released','Withdrawn'].includes(e.state))throw Error()
 for(const e of w.events)if(!Number.isSafeInteger(e.to)||!Number.isFinite(e.day))throw Error()
 if(w.rules&&!w.rules.every(Number.isFinite))throw Error()
 if(w.calendar&&(!Number.isSafeInteger(w.calendar.day)||!Number.isSafeInteger(w.calendar.length)||w.calendar.length<1||typeof w.calendar.months!=='string'))throw Error()
 for(const f of w.facts||[])for(const v of [f,...f.versions||[]])if(!Number.isSafeInteger(v.day)||!Object.hasOwn(schemas,v.kind)||!Array.isArray(v.values)||!v.refs.every(Number.isSafeInteger))throw Error()
 for(const m of w.maps)if(!m.image.startsWith('data:image/'))throw Error()
 for(const x of [...w.facts||[],...w.routes||[],...w.stock||[]])if(!/^[0-9a-f]{32}$/.test(x.key))throw Error()
 for(const f of w.facts||[])if(!Object.hasOwn(schemas,f.kind)||!f.refs.every(Number.isSafeInteger)||!Number.isSafeInteger(f.owner))throw Error()
 for(const m of w.maps)for(const l of m.lines||[])if(!l.points.every(p=>p.length===2&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=100)))throw Error()
 for(const a of w.rows)if(a.model&&!a.model.every(Number.isFinite))throw Error()
}
const byId=k=>S.rows.find(r=>r.id===k),label=k=>byId(k)?.name||'Archived'
function recordChip(k){return byId(k)?btn(esc(label(k)),'dismiss();go('+Number(k)+')',byId(k).type,'outline mini'):''}
function recordChecks(cls,selected=[]){
 return '<div class="checks">'+S.rows.map(r=>`<label><input class="${cls}" type="checkbox" value="${r.id}" ${selected.includes(r.id)?'checked':''}> ${esc(r.name)}</label>`).join('')+'</div>'
}
function chosenIds(cls){return [...document.querySelectorAll('.'+cls+':checked')].map(x=>+x.value)}
function createRecord(type,name,desc){
 const r={type,name,id:S.next++,desc,created:time(),tags:[],blocks:[]}
 S.rows.push(r);return r
}
function routeExtra(){
 if(mode==='Player')return ''
 return '/'+encodeURIComponent(JSON.stringify([kind,tag,min,atOffset,section,spot,S.maps[mapNo]?.key||'',mapSpot]))
}
function restoreExtra(raw){
 let a=[]
 try{const p=JSON.parse(decodeURIComponent(raw));if(Array.isArray(p))a=p}catch{}
 kind=types.includes(a[0])?a[0]:'All types'
 tag=S.rows.some(r=>r.tags.includes(a[1]))?a[1]:'All tags'
 min=a[2]===2?2:1;atOffset=Number.isSafeInteger(a[3])?a[3]:-1
 section=sections.includes(a[4])?a[4]:sections[0]
 spot=/^[a-f0-9]{32}$/.test(a[5])?a[5]:''
 mapNo=Math.max(0,S.maps.findIndex(m=>m.key===a[6]))
 mapSpot=/^[a-f0-9]{32}$/.test(a[7])?a[7]:''
 sketch=[]
}
function afterRoute(){
 if(mode==='Studio'&&spot)$('x'+spot)?.scrollIntoView({block:'center'})
 if(mode==='Atlas'&&mapSpot)$('m'+mapSpot)?.scrollIntoView({block:'center'})
 const pos=lastScroll.get(location.hash)
 if(pos&&!focusBlock)$('main').scrollTop=pos[0]
 if(pos)$('right').scrollTop=pos[1]
}
function sourceParts(r){
 const items=[{id:'top',text:[r.name,r.desc,...r.aliases||[],...r.tags].join(' ')},...r.blocks]
 function extra(o,title,text,tab,map){
  o.key??=uid();items.push({id:'x'+o.key,title,text,tab,map})
 }
 for(const l of S.links||[])if([l.a,l.b].includes(r.id))extra(l,'Relation',l.rel+' '+label(l.a===r.id?l.b:l.a),'Connections')
 for(const f of S.facts||[])if(f.owner===r.id||f.refs.includes(r.id))extra(f,f.title,[f.kind,f.status,...f.values,...f.refs.map(label)].join(' '),'Dossiers')
 for(const o of [...S.routes||[],...S.stock||[]])if([o.from,o.to,o.via,o.site,o.carrier,o.product,o.input].includes(r.id))extra(o,label(o.product),[o.name,...[o.from,o.to,o.site,o.via,o.carrier,o.input].filter(Boolean).map(label)].join(' '),'Economy')
 for(const a of S.assets||[])if(a.owner===r.id)extra(a,a.name,a.caption,'Media')
 for(const m of S.maps||[]){
  m.key??=uid()
  for(const p of m.pins)if(p.to===r.id)extra(p,m.name,p.caption||'Map pin','Atlas',m)
  for(const l of m.lines||[])if(l.to===r.id)extra(l,m.name,l.name+' '+l.layer,'Atlas',m)
 }
 for(const e of S.events||[])if(e.to===r.id)extra(e,e.title,e.note,'Timeline')
 return items
}
function trackSource(q,r,b){
 if(!S.facts)return
 const origins=S.origins??={}
 if(!Object.hasOwn(origins,q))Object.defineProperty(origins,q,{value:{},enumerable:true})
 const slot=r.id+'-'+b.id
 if(!origins[q][slot])origins[q][slot]=++S.age
}
function lineOf(b){return (b?.title?b.title+' ':'')+(b?.text||'')}
function snippet(b,q,pos){
 const line=lineOf(b),i=Math.max(0,pos-34),end=pos+q.length
 return (i?'…':'')+esc(line.slice(i,pos))+'<mark>'+esc(line.slice(pos,end))+'</mark>'+esc(line.slice(end,end+48))+(line.length>end+48?'…':'')
}
function occurrences(q){
 return matches(q).sort((a,b)=>a.r.id-b.r.id).filter(x=>(kind==='All types'||kind===x.r.type)&&(tag==='All tags'||x.r.tags.includes(tag))&&x.n>=min).flatMap(x=>x.positions.map(([bid,pos])=>({k:x.r.id,bid,pos})))
}
function jump(k,bid,pos){go(k,bid,term,'Build',pos)}
function jumpBy(delta){
 const all=occurrences(term),i=all.findIndex(x=>x.k===id&&x.bid===focusBlock&&x.pos===atOffset)
 if(!all.length)return
 const x=all[(i+delta+all.length)%all.length];jump(x.k,x.bid,x.pos)
}
function focusPassage(r){
 if(!focusBlock)return ''
 const b=sourceParts(r).find(o=>o.id===focusBlock),positions=index.get(term)?.get(id)?.positions.filter(([k])=>k===focusBlock)
 if(b&&!positions?.length&&atOffset<0)return ''
 if(!positions?.length||!b)return '<small>That passage has changed or moved.</small>'
 const pos=positions.find(x=>x[1]===atOffset)?.[1]??positions[0][1]
 atOffset=pos
 const target=b.map?'openMap('+S.maps.indexOf(b.map)+',"'+b.id.slice(1)+'")':'openSection('+JSON.stringify(b.tab)+',"'+b.id.slice(1)+'")'
 return `<div id="passage" class="box stack"><div class="row between"><small>${esc(b.title||'Title & details')} · ${pos+1}</small><div>${btn('Previous','jumpBy(-1)','back','mini')+btn('Next','jumpBy(1)','arrow','mini')}</div></div><p>${snippet(b,term,pos)}</p>${b.tab?btn('Open '+b.tab,target,'arrow','outline'):''}</div>`
}
function provenance(first,all){
 if(!first)return ''
 const rows=all.flatMap(x=>[...x.bs.keys()].map(k=>[x.r.id,k]))
 const alive=rows.some(([k,b])=>first[0]===k&&first[1]===b)
 const order=([k,b])=>S.origins?.[term]?.[k+'-'+b]||Infinity
 const next=rows.sort((a,b)=>order(a)-order(b))[0]
 const link=(k,b)=>btn(esc(label(k)),`go(${Number(k)},${JSON.stringify(b)})`,'History','mini acc')
 return '<div class="foot"><small>First recorded · '+esc(first[3])+'</small><br>'+(alive?link(...first):esc(first[2])+' · source removed or edited'+(next?'<br>Earliest surviving '+link(...next):''))+'</div>'
}
function markTerm(){
 const p=S.pins,i=p.indexOf(term)
 if(i<0)p.push(term);else p.splice(i,1)
 save();inspector()
}
function trail(){
 const line=(title,list)=>list.length?'<small>'+title+'</small><div class="minirow">'+list.map(q=>btn(esc(q),'inspect('+JSON.stringify(q)+')','','mini outline')).join('')+'</div>':''
 return '<div class="minirow">'+btn(S.pins.includes(term)?'Unpin':'Pin','markTerm()','Place','mini')+btn('Resolve & rank','resolveTerm()','tune','mini')+btn('Clear filters',`kind='All types';tag='All tags';min=1;route();inspector()`,'','mini')+'</div>'+line('Pinned',S.pins)+line('Recent',S.trail.filter(x=>x!==term).slice(0,5))
}
function bonus(q,r){
 const rules=S.rules||[0,0,0,0],p=S.priority?.find(x=>x.term===q)
 const scores=[['Table',S.scene?.includes(r.id)&&rules[0]],['Linked',S.links?.some(l=>[l.a,l.b].includes(id)&&[l.a,l.b].includes(r.id)&&r.id!==id&&(!S.relRule||norm(l.rel).includes(S.relRule)))&&rules[1]],['Recent',S.recent?.includes(r.id)&&rules[2]],['Category',r.type===S.typeRule&&rules[3]],['Preferred',p?.k===r.id&&1000]]
 return scores.filter(x=>x[1])
}
function resolveTerm(){
 const pref=S.priority.find(p=>p.term===term)
 modal('Reference rules · '+term,`<label>Preferred meaning<select id="preferred"><option value="0">Keep ambiguous</option>${matches(term).map(x=>`<option value="${x.r.id}" ${pref?.k===x.r.id?'selected':''}>${esc(x.r.name+' · '+x.r.type+' #'+x.r.id)}</option>`).join('')}</select></label><label><input type="checkbox" id="ignore" ${S.ignored.includes(term)?'checked':''}> Mute automatic highlighting and suggestions</label><h3>Universe rules</h3><label>Preferred category<select id="boostType">${options(['None',...types],S.typeRule)}</select></label>${field('Relationship contains (blank for all)','relRule',S.relRule)}${['Session focus','Linked record','Recently visited','Preferred category'].map((n,i)=>`<label>${n}<input type="number" min="0" max="100" id="boost${i}" value="${+S.rules[i]}"></label>`).join('')}${btn('Save rules','keepRules()','tune','primary')}`)
}
function keepRules(){
 S.priority=S.priority.filter(p=>p.term!==term);if(+$('preferred').value)S.priority.push({term,k:+$('preferred').value})
 S.ignored=S.ignored.filter(x=>x!==term);if($('ignore').checked)S.ignored.push(term)
 S.rules=S.rules.map((_,i)=>Math.max(0,Math.min(100,+$('boost'+i).value)))
 S.relRule=norm($('relRule').value);S.typeRule=$('boostType').value;save();dismiss();render()
}
function paintWords(str){
 let a='',i=0
 for(const m of tokens(str)){
  if(i>m.index)continue
  const word=norm(m[0]),phrase=(phrases.get(word)||[]).filter(p=>norm(str.slice(m.index,m.index+p.text.length))===p.text&&!/[\p{L}\p{N}]/u.test(str[m.index+p.text.length]||'')).sort((a,b)=>b.text.length-a.text.length)[0]
  const q=phrase?.text||word,end=m.index+(phrase?.text.length||m[0].length),high=!S.ignored.includes(q)&&(!!phrase||q.length>3&&namedTokens.has(q))
  a+=esc(str.slice(i,m.index))+`<span class="word ${high?'linked':''} ${q===term?'chosen':''}" ${high?'tabindex="0" role="button"':''}>${esc(str.slice(m.index,end))}</span>`
  i=end
 }
 return a+esc(str.slice(i))
}


function openHits(node,k){
 if(!node.open||node.children.length>1)return
 const r=byId(k),parts=new Map(sourceParts(r).map(b=>[b.id,b]))
 const hits=index.get(term)?.get(k)?.positions||[]
 node.insertAdjacentHTML('beforeend',hits.map(([key,pos])=>btn(snippet(parts.get(key),term,pos),'jump('+k+','+JSON.stringify(key)+','+pos+')','','hit')).join(''))
}
