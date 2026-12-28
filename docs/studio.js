
const schemas={
 'Purpose':['Original use','Current purpose','Why it changed','Future plans','If the party acts','If left alone'],
 'Character':['Naming tradition','Occupation or office','Goal','Obligation','Loyalty','Secret','What could change their mind?'],
 'Kinship':['Relationship to linked people','Family name or house','Inheritance','Promise or conflict','How the relationship changed'],
 'Settlement':['Terrain and seasons','Occupations and labour','Guild demand','Water and food sources','Services','Important places','Seasonal pressure'],
 'Authority':['Jurisdiction','Office or title','Succession','Rivals','Source of influence','Disputes'],
 'Law or treaty':['Signatories','Jurisdiction','Terms','Enforcement','Exemptions','Dispute or breach'],
 'Story arc':['Stakes','Scenes','Clues','Dependencies','If the party acts','If left alone','Chosen outcome'],
 'Scene':['Location','Trigger','People','Evidence','Choices','Fallout','Next scene'],
 'Evidence':['Claim or rumour','Private truth','Who knows','How learned','Where kept','Conflicts with','What could verify it?'],
 'History':['Previous purpose','Pressure or cause','Witnesses','Source','Immediate change','Long-term effects'],
 'Magic':['Source','Cost','Prerequisites','Limits','Interactions','Exceptions','Consequence'],
 'Homebrew':['Version','Base rule','Campaign override','Requirements','Cost and limits','Interactions','Exceptions','Playtest result']
}
const defaults={Town:'Settlement',Person:'Character',Family:'Kinship',Story:'Story arc',Nation:'Authority',Faction:'Authority',Rule:'Homebrew',Guild:'Authority',Magic:'Magic',History:'History',Session:'Scene'}
const numField=(title,key,val,min=0,max=1e9,step='any')=>`<label>${esc(title)}<input type="number" required min="${min}" max="${max}" step="${step}" id="${key}" value="${Number(val)}"></label>`
function openSection(tab,key=''){section=tab;spot=key;go(id,'',term,'Studio');afterRoute()}
function profileSummary(r){
 const facts=S.facts.filter(x=>x.owner===r.id||x.refs.includes(r.id))
 const places=S.maps.flatMap((m,i)=>m.pins.filter(p=>p.to===r.id).map(p=>btn(esc(m.name),`openMap(${i},'${p.key}')`,'Place','mini')))
 return `<div class="minirow foot">${btn('Add detail','editFact()','plus','mint')+btn('Connections',"openSection('Connections')",'link','mini')+btn('Dossier · '+facts.length,"openSection('Dossiers')",'book','mini')+places.join('')} </div>${facts.slice(0,3).map(f=>btn(esc(f.title),`openSection('Dossiers','${f.key}')`,'','mini outline')).join('')}`
}
function studioPage(){
 return `<div class="sheet stack"><div class="row between">${menu()}<div class="kicker">Campaign studio</div>${btn('Copy path','copyPath()','link','mini')}${side()}</div><div class="row between wrap"><h1>${esc(rec().name)}</h1>${btn('Record','go(id)','book','outline')}</div><div class="minirow tabs">${sections.map(s=>btn(s,"openSection('"+s+"')",'',section===s?'active':'outline')).join('')}</div>${[connections,dossiers,timelinePage,tradePage,mediaPage][sections.indexOf(section)]()}</div>`
}
function connections(){
 const edges=new Map()
 function add(k,t){if(k!==id&&byId(k)){if(!edges.has(k))edges.set(k,new Set());edges.get(k).add(t)}}
 for(const l of S.links){if(l.a===id)add(l.b,l.rel);if(l.b===id)add(l.a,l.rel)}
 for(const f of S.facts){const ks=[f.owner,...f.refs];if(ks.includes(id))ks.forEach(k=>add(k,f.kind))}
 for(const r of S.routes){const ks=[r.from,r.to,r.via,r.carrier,r.product];if(ks.includes(id))ks.forEach(k=>add(k,r.name))}
 for(const r of S.rows)for(const n of [r.name,...r.aliases||[]]){
  const q=norm(n),pref=S.priority.find(p=>p.term===q)
  if(S.ignored.includes(q)||pref&&pref.k!==r.id)continue
  const sources=index.get(q)
  if(r.id===id)for(const x of sources?.values()||[])add(x.r.id,'Mentions '+n)
  else if(sources?.has(id))add(r.id,'Possible · '+n)
 }
 const nodes=[...edges.keys()].slice(0,10)
 return `<p>Lines trace direct connections and possible name matches. Select a neighbour to explore. Confirm a relationship to give it a name.</p><div class="minirow">${btn('Connect records','linkDialog()','plus','primary')+btn('Add detail','editFact()','book','outline')}</div>`+(nodes.length?`<svg class="graph" viewBox="0 0 420 250" role="group" aria-label="Connected records">${nodes.map((k,i)=>{const t=i*2*Math.PI/nodes.length,x=210+148*Math.cos(t),y=125+102*Math.sin(t);return `<path d="M210 125 L${x} ${y}"/><g transform="translate(${x} ${y})" tabindex="0" role="button" onkeydown="if(event.key==='Enter')this.dispatchEvent(new MouseEvent('click'))" onclick="go(${k},'',term,'Studio')"><rect x="-58" y="-15" width="116" height="30" rx="10"/><text y="4">${esc(label(k).slice(0,17))}</text></g>`}).join('')}<g transform="translate(210 125)"><rect x="-53" y="-17" width="106" height="34" rx="10"/><text y="4">${esc(label(id).slice(0,15))}</text></g></svg>`:'<p>Add a name to a paragraph to discover other records.</p>')+[...edges].map(([k,reasons])=>`<div class="box row wrap">${recordChip(k)}<span class="grow">${esc([...reasons].join(' · '))}</span>${btn('Connect',`linkDialog();$('dest').value='${k}'`,'link','mini')}</div>`).join('')
}
function editFact(i=-1,kindName){
 const f=S.facts[i],type=f?.kind||kindName||defaults[rec().type]||'Purpose'
 modal(type+' · '+label(f?.owner||id),`<form class="stack" onsubmit="event.preventDefault();saveFact(${i})"><label>Detail type<select id="factKind" ${f?'disabled':''} onchange="editFact(-1,this.value)">${options(Object.keys(schemas),type)}</select></label>${field('Title','factTitle',f?.title,true)}<div class="twocol">${numField('World day','factDay',f?.day??S.calendar.day,-1e8,1e8,1)}<label>Deadline or end day<input id="factEnd" type="number" value="${f?.end??''}"></label></div><div class="twocol"><label>Status<select id="factStatus">${options(['Current','Planned','Disputed','History'],f?.status)}</select></label><label>Knowledge<select id="knowledge">${options(knowledge,f?.known||'DM only')}</select></label></div>${schemas[type].map((t,j)=>`<label>${t}<textarea rows="2" id="fact${j}">${esc(f?.values[j])}</textarea></label>`).join('')}<b>Linked people, places, evidence and dependencies</b>${recordChecks('factRefs',f?.refs)}<small>Private working notes. Create separate excerpts in Build for players.</small><button class="primary">Save detail</button></form>`,true)
}
function saveFact(i){
 const old=S.facts[i],kind=$('factKind').value,day=+$('factDay').value,end=$('factEnd').value
 if(end&&+end<day)return toast('End day comes before the start')
 const data={key:old?.key||uid(),known:$('knowledge').value,title:$('factTitle').value,day,end:end?+end:null,kind,status:$('factStatus').value,owner:old?.owner||id,refs:chosenIds('factRefs'),values:schemas[kind].map((_,j)=>$('fact'+j).value),when:time()}
 checkpoint()
 if(old){const {versions,...v}=old;data.versions=[v,...versions||[]];S.facts[i]=data}else S.facts.push(data)
 reindex();dismiss();openSection('Dossiers',data.key)
}
function dropItem(list,i){
 if(!confirm('Remove this entry?'))return
 checkpoint();S[list].splice(i,1);spot='';reindex();dismiss();route();render()
}
function worldDate(day){
 const c=S.calendar,m=c.months.split(','),span=c.length*m.length,d=((day-1)%span+span)%span
 return (c.epoch+Math.floor((day-1)/span))+' · '+m[Math.floor(d/c.length)].trim()+' '+(d%c.length+1)
}
function calendarDialog(){
 const c=S.calendar
 modal('World calendar',`<form class="stack" onsubmit="event.preventDefault();checkpoint();S.calendar={day:+$('today').value,epoch:+$('epoch').value,months:$('months').value,length:+$('span').value};save();dismiss();render()">${numField('Current world day','today',c.day,-1e8,1e8,1)+numField('Year containing day one','epoch',c.epoch,-1e8,1e8,1)+field('Months or seasons in order, separated by commas','months',c.months,true)+numField('Days per month','span',c.length,1,10000,1)}<button class="primary">Apply calendar</button></form>`)
}
function factBody(f){
 return `<small>${esc(f.when+' · '+f.known+' · '+f.status+' · '+worldDate(f.day))}</small>`+f.values.map((v,i)=>v?`<p><b>${schemas[f.kind][i]}</b><br>${paint(v)}</p>`:'').join('')+'<div class="minirow">'+[...new Set([f.owner,...f.refs])].map(recordChip).join('')+'</div>'
}
function detailCard(f){
 const i=S.facts.indexOf(f)
 return `<div id="x${f.key}" class="box stack ${spot===f.key?'focus':''}"><div class="row between wrap"><small>${esc(f.kind)} · day ${f.day}</small>${btn('Link',`spot='${f.key}';route();copyPath()`,'link','mini')}</div><h3>${esc(f.title)}</h3>${f.end!=null?'<strong class="acc">Ends '+esc(worldDate(f.end))+' · '+(f.end-S.calendar.day)+' days from today</strong>':''}${factBody(f)}<div class="minirow">${btn('Edit','editFact('+i+')','edit','outline')+btn('Remove',`dropItem('facts',${i})`,'close','mini')}</div>${f.versions?.length?'<details><summary>Earlier versions · '+f.versions.length+'</summary>'+f.versions.map(v=>'<h3>'+esc(v.title)+'</h3>'+factBody(v)).join('')+'</details>':''}</div>`
}
function dossiers(){
 const rows=S.facts.filter(f=>f.owner===id||f.refs.includes(id))
 return '<div class="minirow">'+btn('New detail','editFact()','plus','primary')+btn('Evidence',`editFact(-1,'Evidence')`,'book','outline')+btn('Purpose',`editFact(-1,'Purpose')`,'History','outline')+'</div>'+(rec().type==='Town'?townPanel():'')+(rows.length?rows.map(detailCard).join(''):'<p>Choose a detail type to create a dated entry. Link a source, witness or dependent and the same detail appears in their dossier.</p>')
}
function townPanel(){
 const [h,o,p,v]=rec().model||S.work,n=Math.round(h*o/100)*p+v
 return `<div class="box stack"><h3>Daily provisions · ${n} people</h3><p>Set the assumptions for this settlement. Workshop controls occupancy and travel.</p><div class="twocol">${numField('Water per person (L)','water',rec().water??3)+numField('Food per person (kg)','food',rec().food??0.7)+numField('Workers per specialist','jobs',rec().jobs??40,1)+numField('Workforce %','labor',rec().labor??45,0,100)}</div><p>${+(n*(rec().water??3)).toFixed(2)} L water · ${+(n*(rec().food??0.7)).toFixed(2)} kg food · ${Math.floor(n*(rec().labor??45)/100/(rec().jobs??40))} specialist roles</p><div class="minirow">${btn('Recalculate',`for(const k of ['water','food','jobs','labor']){if(!$(k).reportValidity())return;rec()[k]=+$(k).value}save();render()`,'tune','outline')+btn('Workshop',`go(id,'',term,'Workshop')`,'work','outline')}</div></div>`
}
function timelinePage(){
 const rows=[...S.events,...S.facts].sort((a,b)=>a.day-b.day)
 return `<h3>${esc(worldDate(S.calendar.day))}</h3><div class="minirow">${btn('Calendar','calendarDialog()','tune','outline')+btn('Add event','chronicle()','History','primary')+btn('Story arc',"editFact(-1,'Story arc')",'Story','outline')}</div>${rows.map(e=>e.kind?detailCard(e):`<div class="box" id="x${e.key}"><small>${esc(worldDate(e.day)+' · '+e.state)}</small><h3>${esc(e.title)}</h3><p>${paint(e.note)}</p>${recordChip(e.to)}${btn('Link',`spot='${e.key}';route();copyPath()`,'link','mini')}${e.state==='Plan'?btn('Record outcome','outcome('+S.events.indexOf(e)+')','History','outline'):''}</div>`).join('')}`
}
function selectRecord(title,k,v,optional=false){
 return `<label>${title}<select id="${k}">${optional?'<option value="0">None</option>':''}${S.rows.map(r=>`<option value="${r.id}" ${r.id===v?'selected':''}>${esc(r.name+' · '+r.type)}</option>`).join('')}</select></label>`
}
const stockFields={site:'Location or NPC',product:'Product or service',input:'Input product',opening:'On hand',output:'Production per period',ratio:'Inputs per unit',labor:'Available labour hours',hours:'Hours per unit',local:'Local demand',reserve:'Protected reserve'}
const routeFields={from:'Supplier',to:'Buyer',product:'Goods or service',carrier:'Carrier',via:'Road or port',orders:'Units ordered',capacity:'Capacity',loss:'Transit loss %',price:'Unit price',tax:'Tax %',fee:'Trip cost'}
function tradeDialog(route,i=-1){
 const old=(route?S.routes:S.stock)[i],x=old||{site:id,from:id,to:S.rows.find(r=>r.id!==id)?.id,product:S.rows.find(r=>['Trade','Item','Service'].includes(r.type))?.id,capacity:10,orders:10,ratio:1}
 modal(route?'Trade route':'Local inventory',`<form class="stack" onsubmit="event.preventDefault();saveTrade(${route},${i})">${field('Label','tradeName',x.name,true)}<div class="twocol">${Object.entries(route?routeFields:stockFields).map(([k,t])=>['site','product','input','from','to','via','carrier'].includes(k)?selectRecord(t,'tr'+k,x[k],['input','via','carrier'].includes(k)):numField(t,'tr'+k,x[k]??0,0,['loss','tax'].includes(k)?100:1e8)).join('')}</div>${route?'<label><input id="paused" type="checkbox" '+(x.paused?'checked':'')+'> Temporarily closed</label>':'<small>Zero hours per unit disables the labour limit. Inputs come from stock at this location.</small>'}<button class="primary">Save</button></form>`,true)
}
function saveTrade(route,i){
 const list=route?S.routes:S.stock,item={key:list[i]?.key||uid(),name:$('tradeName').value}
 for(const k of Object.keys(route?routeFields:stockFields))item[k]=+$('tr'+k).value
 if(route){
  if(item.from===item.to)return alert('Choose a different buyer.')
  item.paused=$('paused').checked
 }else if(item.input===item.product||S.stock.some((v,j)=>i!==j&&v.product===item.product&&v.site===item.site))return alert('Use one inventory per product per site and a different input.')
 checkpoint();list[i<0?list.length:i]=item;reindex();dismiss();openSection('Economy',item.key)
}
const rounded=n=>Math.round(n*10000)/10000
function forecast(stock,routes){
 const bins=structuredClone(stock),moves=[]
 const find=(site,p)=>bins.find(b=>b.site===site&&b.product===p)
 for(const r of routes)for(const site of [r.from,r.to])if(!find(site,r.product))bins.push({site,product:r.product,name:'Imported stock',opening:0,output:0,local:0,reserve:0})
 for(const b of bins)b.closing=b.opening
 for(const b of bins){
  const raw=find(b.site,b.input),cap=b.hours?b.labor/b.hours:Infinity
  const qty=b.input&&b.ratio?Math.max(0,(raw?.closing||0)-(raw?.reserve||0))/b.ratio:Infinity
  b.made=rounded(Math.min(b.output,cap,qty))
  if(raw)raw.closing=Math.max(0,rounded(raw.closing-b.made*b.ratio))
  b.closing=rounded(b.closing+b.made)
 }
 for(const b of bins){b.need=Math.max(0,rounded(b.local-b.closing));b.closing=Math.max(0,rounded(b.closing-b.local))}
 for(const r of routes){
  const a=find(r.from,r.product),b=find(r.to,r.product),sent=r.paused?0:Math.min(r.orders,r.capacity,Math.max(0,rounded(a.closing-a.reserve)))
  const arrived=rounded(sent*(1-r.loss/100)),gross=arrived*r.price,tax=rounded(gross*r.tax/100)
  a.closing=rounded(a.closing-sent);b.closing=rounded(b.closing+arrived)
  const use=Math.min(b.need,b.closing);b.closing=rounded(b.closing-use);b.need=rounded(b.need-use)
  moves.push({name:r.name,sent,arrived,missing:rounded(r.orders-arrived),tax,net:rounded(gross-tax-(sent?r.fee:0))})
 }
 return {bins,moves}
}
function commitPeriod(){
 if(!confirm('Post this period and carry closing inventory forward?'))return
 checkpoint()
 const {bins,moves}=forecast(S.stock,S.routes)
 S.transactions.push({day:S.calendar.day,when:time(),moves,bins})
 S.stock=bins.map(({made,closing,need,...b})=>({...b,key:b.key||uid(),opening:byId(b.product)?.type==='Service'?0:closing}))
 reindex();render()
}
function tradePage(){
 const {bins,moves}=forecast(S.stock,S.routes)
 const tools=(x,i,list)=>`<div class="minirow">${btn('Edit',`tradeDialog(${list==='routes'},${i})`,'edit','mini')+btn('Link',`spot='${x.key}';route();copyPath()`,'link','mini')+btn('Delete',`dropItem('${list}',${i})`,'close','mini')}</div>`
 return `<div class="minirow">${btn('Inventory','tradeDialog(false)','plus','primary')+btn('Route','tradeDialog(true)','Trade','outline')+btn('Post period','commitPeriod()','History','outline')}</div><p>Preview one period. Production uses inputs in list order, then local demand is met and routes run from top to bottom. Imports cover shortages first. Unused services expire at period end.</p><h3>${esc(label(id))} · trade report</h3>${['from','to'].map(k=>'<p>'+(k==='from'?'Exports ':'Imports ')+S.routes.map((r,i)=>r[k]===id?esc(label(r.product))+' × '+moves[i][k==='from'?'sent':'arrived']:'').filter(Boolean).join(', ')+'</p>').join('')}<h3>Inventory</h3>${bins.map((b,i)=>`<div class="box stack" id="x${b.key||''}">${recordChip(b.site)}<b>${esc(b.name+' · '+label(b.product))}</b><p>Open ${+b.opening} · made ${b.made} · close ${b.closing} · unmet demand ${b.need}</p>${b.key?tools(b,i,'stock'):''}</div>`).join('')}<h3>Delivery routes</h3>${S.routes.map((r,i)=>{
 const m=moves[i],other=S.routes.filter(x=>x!==r&&x.to===r.to&&x.product===r.product&&!x.paused)
 return `<div id="x${r.key}" class="box stack"><small>${esc(r.paused?'Closed':label(r.product))}</small><h3>${esc(r.name)}</h3><div class="minirow">${recordChip(r.from)} → ${recordChip(r.to)}${[r.via,r.carrier].filter(Boolean).map(recordChip).join('')}</div><p>Sent ${m.sent} · received ${m.arrived} · short ${m.missing}<br>Tax ${m.tax} · net ${m.net}</p>${m.missing?'<small>Other routes to review · '+(other.map(x=>esc(x.name)).join(', ')||'none')+'</small>':''}${tools(r,i,'routes')}${btn(r.paused?'Reopen':'Model closure',`checkpoint();S.routes[${i}].paused=!S.routes[${i}].paused;save();render()`,'Trade','outline')}</div>`
 }).join('')}<h3>Posted periods</h3>${S.transactions.slice().reverse().map(t=>`<details><summary>${esc(worldDate(t.day)+' · '+t.when)}</summary>${t.moves.map(m=>'<p>'+esc(m.name+' · '+m.arrived+' delivered · net '+m.net+' · tax '+m.tax)+'</p>').join('')}${t.bins.map(b=>'<p>'+esc(label(b.site)+' · '+label(b.product)+' × '+b.closing)+'</p>').join('')}</details>`).join('')}`
}

