const prompts = {
  Town: ["Who lives here year-round and seasonally?", "Which trades sustain the town and who controls them?", "What limits growth?", "Which people, places and events are worth tracking?"],
  Region: ["What separates settlements?", "What changes with the seasons?", "Where does authority end?"],
  Nation: ["Who governs in law and in practice?", "What funds the government?", "Which succession, border or treaty is disputed?"],
  Place: ["Who owns the site?", "How is it reached?", "What evidence remains?"],
  Person: ["Names, language and family ties", "What do they need and why?", "What can they risk losing?", "Who could change their mind?"],
  Family: ["Ancestry, heirs and naming conventions", "What do generations disagree about?"],
  Faction: ["What unites the members?", "Who has influence?", "Which resources and rivals constrain them?"],
  Guild: ["Who trains apprentices?", "Which licences, fees or monopolies matter?"],
  Trade: ["Unit and source", "Who produces, carries and buys it?", "What spoils or interrupts supply?"],
  Service: ["Provider and customers", "Hours, capacity and price", "Who sets the terms?"],
  History: ["When and where?", "What pressures shaped the period?", "Who witnessed it? Which accounts disagree?"],
  Story: ["Inciting pressure", "Which clues can be found independently?", "What changes by the deadline?"],
  Magic: ["Source and cost", "Who teaches, permits or forbids it?", "Failure and countermeasures"],
  Rule: ["Edition, scope and precedence", "Original rule and proposed change", "Who is affected? How will you test it?"],
  Faith: ["Rites, obligations and sacred places", "Conflicting traditions"],
  Item: ["Origin, maker and bearer", "Materials and creation cost", "Effects, requirements and limits"],
  Creature: ["Habitat, food and behaviour", "Predators and dependencies"],
  Session: ["Party and location", "What changed?", "Unresolved promises and discoveries"],
  Plan: ["Who benefits?", "Resources, deadline and obstacles"]
};
const common = ["Previous purpose", "Present purpose", "Future plans", "If the party intervenes", "If the party stays away"];
function recordTools(r) {
  let linked = S.links.map((l, i) => ({ ...l, i })).filter((l) => [l.a, l.b].includes(id));
  return '<div class="minirow" style="margin-top:14px">' + btn("Claims", "claims()", "book", "outline") + btn("Develop", "guidedStart()", "Magic", "outline") + btn("Connect", "linkDialog()", "link", "outline") + btn("Timeline", "chronicle()", "History", "outline") + btn("Archive", "archiveRecord()", "down", "outline") + "</div>" + (linked.length ? '<div class="minirow foot">' + linked.map((l) => {
    let other = S.rows.find((x) => x.id === (l.a === id ? l.b : l.a));
    return other ? btn(esc(l.a === id ? l.rel + " → " + other.name : other.name + " → " + l.rel), "go(" + other.id + ")", "", "active") + btn("", "unlink(" + l.i + ")", "close", "tiny", "Remove relation") : "";
  }).join("") + "</div>" : "");
}
function archiveRecord() {
  if (S.rows.length === 1) return toast("Keep one record in this universe");
  if (latest().some((e) => e.page === id && e.state !== "Withdrawn")) return toast("Withdraw active or prepared releases first");
  if (!confirm("Remove this record and its links from the active universe? You can undo from Universes.")) return;
  checkpoint();
  S.rows = S.rows.filter((r) => r.id !== id);
  S.links = S.links.filter((l) => l.a !== id && l.b !== id);
  S.maps.forEach((m) => m.pins = m.pins.filter((p) => p.to !== id));
  S.events = S.events.filter((e) => e.to !== id);
  S.facts=S.facts.filter(f=>f.owner!==id)
  S.stock=S.stock.filter(x=>![x.site,x.product,x.input].includes(id))
  S.routes=S.routes.filter(x=>![x.from,x.to,x.via,x.product,x.carrier].includes(id))
  S.scene=S.scene.filter(k=>k!==id)
  reindex();
  go(S.rows[0].id);
}
function guidedStart() {
  const r = rec(), items = [...prompts[r.type] || ["Origin", "What matters here?"], ...common];
  modal("Develop " + r.name, '<p>Answer any questions. Each answer becomes an editable DM-only block. Leave unknowns blank.</p><form class="stack" id="questions" onsubmit="event.preventDefault();addAnswers()">' + items.map((t, i) => "<label>" + esc(t) + '<textarea data-label="' + esc(t) + '" rows="2"></textarea></label>').join("") + '<button class="primary">Add answered blocks</button></form>' + btn("Free writing", "editBlock(-1)", "edit", "outline"));
}
function block(title, text, k = "DM only") {
  return { title, text, k, id: "b" + Date.now() + "-" + crypto.getRandomValues(new Uint32Array(1))[0], created: time() };
}
function addAnswers() {
  let items = [...$("questions").querySelectorAll("textarea")].filter((x) => x.value.trim());
  if (!items.length) return editBlock(-1);
  checkpoint();
  for (let x of items) rec().blocks.push(block(x.dataset.label, x.value));
  finish();
}
function finish() {
  reindex();
  dismiss();
  go(id);
}
function pickRecord(name, exclude = 0) {
  return '<select id="' + name + '">' + S.rows.filter((r) => r.id !== exclude).map((r) => '<option value="' + r.id + '" ' + (id === r.id ? "selected" : "") + ">" + esc(r.name) + " · " + esc(r.type) + "</option>").join("") + "</select>";
}
function linkDialog() {
  if (S.rows.length < 2) return toast("Create a second record to connect");
  modal("Connect records", `<form class="stack" onsubmit="event.preventDefault();checkpoint();S.links.push({a:id,b:+$('dest').value,rel:$('rel').value});finish()"><h3>` + esc(rec().name) + "</h3>" + field("Relationship, for example governs or imports from", "rel", "", true) + pickRecord("dest", id) + '<button class="primary">Connect both records</button></form>');
}
function unlink(i) {
  checkpoint();
  S.links.splice(i, 1);
  finish();
}
function chronicle() {
  modal("History & plans", '<p>Use a numeric world day so events sort across any calendar. Plans stay separate from recorded history.</p><form class="stack" onsubmit="event.preventDefault();addEvent()"><div class="twocol"><label>World day<input type="number" id="day" required></label><label>State<select id="phase">' + options(["Plan", "History"]) + "</select></label></div>" + field("Event or pressure", "eventTitle", "", true) + pickRecord("at") + '<label>Source, location or witness<textarea id="evidence"></textarea></label><button class="primary">Add to timeline</button></form>' + S.events.map((e, i) => ({ ...e, i })).sort((a, b) => a.day - b.day).map((e) => '<div class="box"><small>Day ' + esc(e.day) + " · " + esc(e.state) + "</small><h3>" + esc(e.title) + "</h3><p>" + esc(e.note) + '</p><div class="minirow">' + btn(esc(S.rows.find((r) => r.id === e.to)?.name), "dismiss();go(" + Number(e.to) + ")", "link", "mint") + (e.state === "Plan" ? btn("Record outcome", "outcome(" + e.i + ")", "History", "outline") : "") + "</div></div>").join(""));
}
function addEvent() {
  checkpoint();
  S.events.push({ title: $("eventTitle").value, day: +$("day").value, state: $("phase").value, to: +$("at").value, note: $("evidence").value });
  let e = S.events.at(-1);
  S.rows.find((r) => r.id === e.to).blocks.push(block(e.state + " · day " + e.day, e.title + "\n" + e.note));
  finish();
  chronicle();
}
function outcome(i) {
  let text = prompt("What actually happened?");
  if (!text) return;
  checkpoint();
  let e = S.events[i];
  e.state = "History";
  e.note += "\n" + text;
  S.rows.find((r) => r.id === e.to).blocks.push(block("Day " + e.day + " · " + e.title, text));
  finish();
  chronicle();
}
function workTools() {
  return '<div class="collection">' + btn("Supply route", "supply()", "Trade", "outline") + btn("Private journal", "journal()", "book", "outline") + btn("Trade ledger", "ledger()", "Trade", "outline") + btn("Town generator", "settlement()", "Town", "outline") + btn("Story & history", "chronicle()", "History", "outline") + btn("Session poll", "poll()", "Person", "outline") + btn("Develop " + esc(rec().name), "guidedStart()", "Magic", "outline") + btn("New record", "editRecord(true)", "plus", "outline") + "</div>";
}
function settlement() {
  modal("Settlement outline", "<p>The workshop gives " + Math.round(S.work[0] * S.work[1] / 100) + " occupied homes. Pick only the roles and locations you need. Names and events remain yours to write.</p>" + field("Town name", "town", "", true) + ["Water steward", "Guild speaker", "Market square", "Warehouses", "Carriers’ guild", "Regional market", "Seasonal workforce", "Historical pressures"].map((t, i) => '<label class="check"><input type="checkbox" class="slot" value="' + i + '">' + esc(t) + "</label>").join("") + btn("Create linked outline", "generateTown()", "Town", "primary"));
}
function generateTown() {
  let name = $("town").value.trim();
  if (!name) {
    $("town").focus();
    return;
  }
  checkpoint();
  const create = (type, name2, text) => {
    let r = { name: name2, id: S.next++, desc: "", tags: ["settlement"], type, created: time(), blocks: [block("Planning notes", text)] };
    S.rows.push(r);
    return r.id;
  };
  let town = create("Town", name, summary || "Estimate homes and travel in Workshop.");
  byId(town).model=[...S.work];
  for (let c of document.querySelectorAll(".slot:checked")) {
    let type = ["Person", "Person", "Place", "Place", "Guild", "Trade", "Faction", "History"][+c.value], rid = create(type, name + " · " + c.parentElement.textContent, prompts[type].join("\n"));
    S.links.push({ a: town, b: rid, rel: "includes" });
  }
  reindex();
  dismiss();
  go(town);
}
function ledger() {
  modal("Trade & services", '<p>Track a shipment or a booking. Producers, buyers and carriers can be people, organisations or settlements. Services expire after the period.</p><form class="stack" onsubmit="event.preventDefault();postTrade()"><div class="twocol"><label>Supplier' + pickRecord("seller") + "</label><label>Buyer" + pickRecord("buyer") + "</label></div><label>Carrier or provider" + pickRecord("carrier") + "</label>" + field("Goods or service and unit", "product", "", true) + '<div class="twocol"><label>Kind<select id="commodity">' + options(["Goods", "Service"]) + "</select></label>" + field("Period", "period", "Week 1", true) + '</div><div class="twocol">' + ["Available units", "Demand", "Capacity", "Loss %", "Unit price", "Total cost"].map((v, i) => "<label>" + v + '<input type="number" min="0" max="' + (i === 3 ? 100 : 1e9) + '" step="any" id="num' + i + '" required value="' + [15, 14, 10, 10, 5, 18][i] + '" oninput="estimate()"></label>').join("") + '</div><p id="estimate"></p><button class="primary">Post transaction</button></form>' + S.ledger.slice().reverse().map((l) => '<div class="box">' + esc(l) + "</div>").join(""));
  estimate();
  $("commodity").onchange = estimate;
}
function estimate() {
  let [a, d, c, l, p, x] = Array.from({ length: 6 }, (_, i) => +$("num" + i).value), qty = Math.min(a, d, c), goods = $("commodity").value === "Goods", n = qty * (goods ? 1 - l / 100 : 1);
  return $("estimate").textContent = qty + " allocated · " + n.toFixed(2) + " delivered · " + (d - n).toFixed(2) + " unmet · " + (a - qty).toFixed(2) + (goods ? " remaining" : " unused hours") + " · margin " + (n * p - x).toFixed(2);
}
function postTrade() {
  let [a, b, c] = ["seller", "buyer", "carrier"].map((k) => S.rows.find((x) => x.id === +$(k).value));
  if (a === b) {
    $("estimate").textContent = "Choose a different buyer.";
    return;
  }
  let t = $("period").value + " · " + $("product").value + " · " + a.name + " → " + b.name + " via " + c.name + " · " + estimate();
  if (S.ledger.includes(t)) {
    alert("This entry already exists. Change the period or details.");
    return;
  }
  checkpoint();
  S.ledger.push(t);
  for (let r of new Set([a, b, c])) r.blocks.push(block("Ledger · " + $("commodity").value, t));
  S.links.push({ a: a.id, b: b.id, rel: "supplies " + $("product").value + " to" });
  finish();
  ledger();
}
function poll() {
  modal("Session planner", `<p>Enter a local date and time. Send these slots during a live session to collect availability. Players see their local times.</p><form class="row wrap" onsubmit="event.preventDefault();checkpoint();S.dates.push({when:new Date($('slot').value).toISOString(),votes:{}});save();poll()"><input id="slot" type="datetime-local" required><button class="primary">Add slot</button></form>` + S.dates.map((d, i) => '<div class="box"><b>' + esc(new Date(d.when).toLocaleString()) + "</b><p>" + Object.entries(d.votes).map(([k, v]) => esc(S.people[k] || k) + " · " + esc(v)).join(", ") + "</p>" + btn("Remove", "S.dates.splice(" + i + ",1);save();poll()", "close", "warn") + "</div>").join("") + btn("Send slots to all admitted players", "sendPoll()", "arrow", "outline"));
}
const safeAsset = (a) => typeof a === "string" && /^data:(image\/(png|jpeg|gif|webp|avif)|audio\/(mpeg|wav|ogg|mp4|webm|x-wav)|video\/(mp4|webm|ogg));base64,[a-z0-9+/=]+$/i.test(a);
function readFile(f) {
  return new Promise((ok, no) => {
    if (!f || f.size > 8388608) return no(Error("Choose a supported file up to 8 MiB."));
    let reader = new FileReader();
    reader.onload = () => safeAsset(reader.result) ? ok(reader.result) : no(Error("Use PNG, JPEG, GIF, WebP, AVIF, MP3, WAV, Ogg, WebM or MP4."));
    reader.onerror = () => no(Error("Cannot read file."));
    reader.readAsDataURL(f);
  });
}
function attachment(b) {
  if (!b.asset || !safeAsset(b.asset)) return "";
  return b.asset.startsWith("data:image") ? '<img class="previewfile" alt="Attached illustration" src="' + b.asset + '">' : b.asset.startsWith("data:audio") ? '<audio preload="none" controls src="' + b.asset + '"></audio>' : '<video controls preload="metadata" src="' + b.asset + '"></video>';
}
async function saveBlock(i) {
  try {
    let f = $("attach").files[0];
    writeBlock(i, f ? await readFile(f) : null);
  } catch (e) {
    alert(e.message);
  }
}
let mapNo = 0;
function atlas() {
  mapNo = Math.min(mapNo, Math.max(0, S.maps.length - 1));
  let m = S.maps[mapNo];
  return '<div class="sheet"><div class="row between">' + menu() + '<div class="kicker">Geography</div>' + side() + '</div><h1>World atlas</h1><p style="margin:12px 0">Use your map artwork. Tap a point to attach a location and private note. To share a map, attach a player-safe copy to a record.</p><div class="row wrap">' + btn("Add map", "mapDialog()", "plus", "primary") + btn("Travel estimates", "go(id,'',term,'Workshop')", "Trade", "outline") + "</div>" + (m ? '<div class="stack foot"><select aria-label="Active map" onchange="mapNo=this.selectedIndex;render()">' + S.maps.map((x, i) => "<option " + (i === mapNo ? "selected" : "") + ">" + esc(x.name) + "</option>").join("") + '</select><div class="map"><img alt="Map" onclick="pinDialog(event)" class="pin" src="' + m.image + '">' + m.pins.map((p, i) => '<button style="left:' + Number(p.x) + "%;top:" + Number(p.y) + '%" onclick="pinInfo(' + i + ')">' + (i + 1) + "</button>").join("") + "</div>" + m.pins.map((p, i) => btn(i + 1 + " · " + esc(S.rows.find((r) => r.id === p.to)?.name), "pinInfo(" + i + ")", "Place", "outline")).join("") + btn("Remove map", "removeMap()", "close", "warn") + "</div>" : '<div class="box">Add your first regional or town map.</div>') + "</div>";
}
function removeMap() {
  if (confirm("Remove this map and its pins?")) {
    checkpoint();
    S.maps.splice(mapNo, 1);mapNo=0;mapSpot="";sketch=[];reindex();route();
    save();
    render();
  }
}
function mapDialog() {
  modal("New map", '<form class="stack" onsubmit="event.preventDefault();addMap()">' + field("Map title", "mapName", "", true) + '<label>Image up to 8 MiB<input type="file" accept="image/*" required id="image"></label><button class="primary">Add image</button></form>');
}
async function addMap() {
  try {
    let image = await readFile($("image").files[0]);
    if (!image.startsWith("data:image")) throw Error("Use an image.");
    checkpoint();
    mapNo = S.maps.push({ image, key:uid(), name: $("mapName").value, pins: [], lines:[],scale:100,hidden:[] }) - 1;
    sketch=[];mapSpot="";reindex();route();
    save();
    dismiss();
    render();
  } catch (e) {
    alert(e.message);
  }
}
function pinDialog(e) {
  let rect = e.target.getBoundingClientRect();
  let x = 100 * (e.clientX - rect.left) / rect.width, y = 100 * (e.clientY - rect.top) / rect.height;
  modal("Link pin", pickRecord("to") + '<label>Private map note<textarea id="pinNote"></textarea></label>' + btn("Place pin", "addPin(" + x + "," + y + ")", "Place", "primary"));
}
function addPin(x, y) {
  checkpoint();
  let to = +$("to").value, note = $("pinNote").value, m = S.maps[mapNo];
  m.pins.push({ x, y, to, note });
  if (note) S.rows.find((r) => r.id === to).blocks.push(block(m.name + " · pin " + m.pins.length, note));
  reindex();
  dismiss();
  render();
}
function pinInfo(i) {
  let p = S.maps[mapNo].pins[i];
  modal("Map pin " + (i + 1), "<p>" + esc(p.note) + "</p>" + btn("Open record", "dismiss();go(" + Number(p.to) + ")", "link", "primary") + btn("Remove pin", "checkpoint();S.maps[mapNo].pins.splice(" + i + ",1);reindex();dismiss();render()", "close", "warn"));
}
//! Reusable per-period production and delivery model. Preview is pure, posting is explicit.
function shipment(a) {
  const { opening, produced, local, reserve, carrier, road, orders, loss, price, fee } = a;
  const stock = opening + produced;
  const used = Math.min(stock, local);
  const sent = Math.min(Math.max(0, stock - used - reserve), carrier, road, orders);
  const arrived = sent * (1 - loss / 100);
  return { used, sent, arrived, localShort: local - used, closing: stock - used - sent, missing: orders - arrived, margin: arrived * price - fee };
}
const fields = { opening: "Opening stock", produced: "Production", local: "Local demand", reserve: "Protected reserve", carrier: "Carrier limit", road: "Route limit", orders: "Buyer orders", loss: "Transit loss %", price: "Price per arrival", fee: "Cost this period" };
function supply() {
  const a = S.supply || {};
  modal("Supply route", '<p>Model one recurring route. Each post carries closing stock into the next period. The buyer receives the surviving quantity at the end of that period.</p><form class="stack" onsubmit="event.preventDefault();postSupply()"><label>Source' + pickRecord("originPlace") + "</label><label>Destination" + pickRecord("endPlace") + "</label>" + field("Product and unit", "unit", a.unit || "Salt · crates", true) + '<div class="twocol">' + Object.entries(fields).map(([k, v], i) => "<label>" + v + '<input id="s-' + k + '" type="number" step="any" min="0" max="' + (k === "loss" ? 100 : 1e9) + '" value="' + Number(a[k] ?? [5, 24, 9, 5, 12, 10, 14, 10, 5, 18][i]) + '" oninput="previewSupply()" required></label>').join("") + '</div><div id="flow" class="box"></div><button class="primary">Commit period ' + ((a.period || 0) + 1) + "</button></form>" + btn("Clear assumptions for new route", "S.supply=null;save();supply()", "close", "outline"));
  if (a.from) $("originPlace").value = String(a.from);
  if (a.to) $("endPlace").value = String(a.to);
  else if (S.rows.length > 1) $("endPlace").value = String(S.rows.find((x) => x.id !== id).id);
  previewSupply();
}
function previewSupply() {
  const data = Object.fromEntries(Object.keys(fields).map((k) => [k, +$("s-" + k).value]));
  const r = shipment(data), n = (v) => +v.toFixed(2);
  const summary2 = "Sent " + n(r.sent) + " · Arrived " + n(r.arrived) + " · Closing stock " + n(r.closing) + " · Local shortfall " + n(r.localShort) + " · Unmet orders " + n(r.missing) + " · Margin " + n(r.margin);
  $("flow").textContent = summary2;
  return { ...data, summary: summary2, closing: r.closing };
}
function postSupply() {
  let info = previewSupply(), from = +$("originPlace").value, to = +$("endPlace").value, unit = $("unit").value.trim(), prior = S.supply;
  if (from === to || !from || !to) return alert("Select two different records.");
  if (prior && (prior.from !== from || prior.to !== to || prior.unit !== unit)) return alert("Clear the previous route before starting a different supply chain.");
  let seller = S.rows.find((r) => r.id === from), buyer = S.rows.find((r) => r.id === to), period = (prior?.period || 0) + 1;
  checkpoint();
  S.supply = { ...info, opening: info.closing, period, unit, from, to };
  let line = "Period " + period + " · " + unit + " · " + seller.name + " → " + buyer.name + " · " + info.summary;
  S.ledger.push(line);
  for (let r of [seller, buyer]) r.blocks.push(block("Supply route · " + unit, line));
  finish();
  supply();
}
function claims() {
  modal("Knowledge & evidence", '<p>Describe one account of a fact. Keep your own assessment in a separate private block so the story can be revealed without the correction.</p><form class="stack" onsubmit="event.preventDefault();writeClaim()">' + field("Claim heading", "claimHead", "", true) + '<label>What is believed or reported?<textarea required id="said"></textarea></label><div class="twocol"><label>Knowledge<select id="known">' + options(knowledge) + '</select></label><label>DM assessment<select id="truth">' + options(["Unknown", "Accurate", "Mistaken", "Lie", "Disputed", "Partly true"]) + "</select></label></div>" + field("Who knows or believes this?", "whoKnows") + field("Source, witness or location", "whereKnown") + '<label>Actual position, discovery conditions and contradictions<textarea id="correction"></textarea></label><button class="primary">Save both accounts</button></form>');
}
function writeClaim() {
  const h = $("claimHead").value;
  checkpoint();
  rec().blocks.push(block(h, $("said").value, $("known").value), block(h + " · Evidence", "Assessment · " + $("truth").value + "\nHeld by · " + $("whoKnows").value + "\nSource · " + $("whereKnown").value + "\n" + $("correction").value));
  finish();
}
function journal() {
  const k = me?.uid || "offline";
  const entries = V.journals?.[k] || [];
  modal("Personal journal", '<p>Private notes stay on this browser. Only text you type here is saved. This journal is separate from universe backups.</p><form class="stack" onsubmit="event.preventDefault();storeJournal()"><textarea required maxlength="20000" rows="4" id="privateText" placeholder="Something I want to remember…"></textarea><button class="primary">Save private note</button></form>' + entries.map((e, i) => '<div class="box"><small>' + esc(e.date) + '</small><p style="white-space:pre-wrap">' + esc(e.text) + "</p>" + btn("Remove", "deleteJournal(" + i + ")", "close", "warn") + "</div>").join(""));
}
function storeJournal() {
  let k = me?.uid || "offline";
  V.journals ??= {};
  V.journals[k] ??= [];
  V.journals[k].unshift({ date: time(), text: $("privateText").value });
  save();
  journal();
}
function deleteJournal(i) {
  if (confirm("Remove this journal entry?")) {
    V.journals[me?.uid || "offline"].splice(i, 1);
    save();
    journal();
  }
}
