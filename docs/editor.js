const $ = (id2) => document.getElementById(id2), esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]), paths = {
  book: "M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21",
  Town: "M3 21V7L7 3L11 7V21M11 12H21V21H3M16 12V6L19 3L22 6V12M6 10H8M6 14H8M15 21V17H18V21",
  Person: "M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7M4 21V19Q4 14 12 14T20 19V21",
  Faction: "M4 22V3Q8 1 12 3T20 3V14Q16 16 12 14T4 14",
  Place: "M19 10Q19 15 12 22Q5 15 5 10A7 7 0 1 1 19 10M15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10",
  Trade: "M4 7H21L16 2M20 17H3L8 22",
  History: "M3 5V10H8M3 10A9 9 0 1 1 4 17M12 7V12L16 14",
  Magic: "M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5ZM3 2V6M1 4H5",
  Rule: "M12 3V21M6 21H18M3 7H21M6 7L2 15Q6 19 10 15ZM18 7L14 15Q18 19 22 15Z",
  Story: "M5 21V16Q5 12 10 12H14Q19 12 19 7V3M15 7L19 3L23 7M5 16V3M1 7L5 3L9 7",
  search: "M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10M15 15L21 21",
  plus: "M12 5V19M5 12H19",
  edit: "M4 16L17 3L21 7L8 20L3 21ZM14 6L18 10",
  close: "M5 5L19 19M5 19L19 5",
  tune: "M3 6H8M12 6H21M3 18H12M16 18H21M8 4H12V8H8ZM12 16H16V20H12Z",
  eye: "M2 12Q12 -3 22 12Q12 27 2 12ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12",
  link: "M10 14L14 10M7 12L4 15A4 4 0 0 0 10 21L14 17M17 12L20 9A4 4 0 0 0 14 3L10 7",
  panel: "M3 4H21V20H3ZM14 4V20M17 8H18M17 12H18",
  menu: "M3 6H21M3 12H21M3 18H21",
  pic: "M3 4H21V20H3ZM3 17L10 10L15 15L18 12L21 15M15 8H16",
  palette: "M12 2A10 10 0 1 0 12 22Q15 22 14 19Q12 15 16 15H19Q22 15 22 11Q21 3 12 2ZM7 10H8M11 6H12M16 8H17M7 15H8",
  run: "M6 3V21L21 12Z",
  work: "M3 19L14 8L16 10L5 21ZM12 6L16 2L22 8L18 12ZM3 3L8 5L10 8L8 10L5 8ZM14 16L19 21L21 19L16 14",
  arrow: "M4 12H20M14 6L20 12L14 18",
  back: "M20 12H4M10 6L4 12L10 18",
  lock: "M5 10H19V21H5ZM8 10V7A4 4 0 1 1 16 7V10",
  down: "M12 3V16M6 10L12 16L18 10M3 17V21H21V17"
};
const icon = (k, n = 17) => k ? '<svg aria-hidden="true" width="' + n + '" height="' + n + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="' + (paths[k] || paths.book) + '"/></svg>' : "";
const btn = (label, action, ic = "", cls = "", tip = "") => '<button type="button" class="' + cls + '" onclick="' + esc(action) + '" ' + (tip ? 'title="' + esc(tip) + '" aria-label="' + esc(tip) + '"' : "") + ">" + icon(ic) + label + "</button>";
const options = (arr, v) => arr.map((x) => "<option " + (x === v ? "selected" : "") + ">" + esc(x) + "</option>").join("");
const types = ["Town", "Place", "Person", "Faction", "Trade", "History", "Story", "Magic", "Rule", "Nation", "Region", "Guild", "Family", "Item", "Creature", "Faith", "Session", "Plan", "Service", "Custom"], knowledge = ["Public", "Common belief", "Mistaken belief", "Known to some", "Known to few", "Self only", "Unknown", "No living witness", "Written source", "Oral account", "DM only"];
let names = [];
const seed = [
  ["Greyhaven", "Town", "Salt Coast · Port town · 1,152 residents", "coast, salt, port", [
    ["The harbour", "Greyhaven sits where the Salt Road meets the sea. At low tide, the stone arches of the old bridge are high enough for Mara Vale to sail a salt barge beneath them.", "Public"],
    ["Trade & influence", "The Lantern Guild controls the salt stores on the eastern quay. Each week, ten units leave for Highmere along the Salt Road. The guild charges a second toll after dusk.", "Known to some"],
    ["The missing page", "Mara Vale keeps the original toll register under the floor of the Tidehouse. The Lantern Guild has been paying her to record empty barges as full.", "DM only"],
    ["If the party stays away", "By the next spring tide, the guild plans to buy the Tidehouse. Who would still have access to the register?", "DM only"]
  ]],
  ["Highmere", "Town", "Inland market · 64 km upriver", "trade, inland", [
    ["Winter stores", "Highmere buys salt from Greyhaven to cure its winter catch. Fourteen units are needed every week.", "Public"],
    ["Contingency", "Which other route could supply the missing salt if the Salt Road closes?", "DM only"]
  ]],
  ["Salt Road", "Place", "Trade route · 64 km", "coast, salt, trade", [
    ["The crossing", "The Salt Road leads from Greyhaven to Highmere. The bridge is impassable to carts during the highest tides.", "Public"],
    ["Road rights", "The Lantern Guild can waive the toll for a carrier travelling under a white pennant.", "Known to few"]
  ]],
  ["Tidehouse", "Place", "Eastern quay · Customs office", "port, coast", [
    ["Previous purpose", "Before the bridge opened, the Tidehouse served as the ferry station at Greyhaven.", "Written source"],
    ["Current purpose", "Mara Vale signs the toll register here at dusk. Salt shipments have their own ledger.", "Known to some"]
  ]],
  ["Mara Vale", "Person", "Barge captain · Greyhaven", "port, salt", [
    ["In public", "Mara Vale pilots the last salt barge through Greyhaven at low tide. She grew up in Highmere.", "Public"],
    ["What she wants", "Mara wants the ferry rights restored to her family. Which promise to the Lantern Guild is harder to break?", "Self only"]
  ]],
  ["Lantern Guild", "Faction", "Merchant charter · Salt Coast", "trade, port", [
    ["Authority", "The Lantern Guild maintains the bridge at Greyhaven and collects the toll on the Salt Road.", "Public"],
    ["Under pressure", "Highmere has challenged the guild’s claim to the salt stores. Who would profit from a delayed shipment?", "DM only"]
  ]],
  ["Salt", "Trade", "Commodity · Crates per week", "salt, trade", [
    ["Supply", "Greyhaven produces 24 units of salt each week. Nine stay in town. The Salt Road can carry ten.", "Written source"],
    ["Demand", "Highmere needs fourteen units of salt each week. Mara Vale can carry twelve.", "Known to some"]
  ]],
  ["Bridge opening", "History", "Year 312 · First spring tide", "coast, port", [
    ["The inscription", "The bridge at Greyhaven opened on the first spring tide. The Lantern Guild paid for the final arch.", "Written source"],
    ["A different account", "Ferry workers say that their wages paid for the stone. Where is the original register?", "Oral account"]
  ]],
  ["The second toll", "Story", "Open thread · Next spring tide", "port, trade", [
    ["What the sailors say", "The second toll pays for lamps on the Salt Road.", "Mistaken belief"],
    ["If the party intervenes", "If the party shows the register to Highmere, who can protect Mara Vale from the Lantern Guild?", "DM only"],
    ["If they leave", "The Tidehouse changes hands at the next spring tide. Which witnesses can still be reached?", "DM only"]
  ]],
  ["Tidebinding", "Magic", "Coastal tradition · Boundaries", "coast, salt", [
    ["Cost and limits", "A closed ring of salt holds the tide outside a doorway until dawn. One broken grain ends the binding.", "Known to few"],
    ["Evidence", "A ring of salt lies beneath the eastern arch of the bridge at Greyhaven.", "DM only"]
  ]],
  ["Crossing at dusk", "Rule", "Homebrew · Travel", "coast, travel", [
    ["Travel rule", "Crossing the Salt Road at dusk costs one extra hour unless the party travels under a white pennant.", "Public"],
    ["Test next session", "Does the extra hour create a meaningful choice when players can wait for low tide?", "DM only"]
  ]]
];
function fresh() {
  let rows = seed.map(([name, type, desc, tags, blocks], i) => ({ id: i + 1, name, type, desc, tags: tags.split(", "), blocks: blocks.map(([title, text, k], j) => ({ title, text, k, id: "b" + i + "-" + j })) }));
  return { rows, first: {}, theme: "Dark", cover: "Tideglass", weights: [40, 10, 3], history: [], work: [320, 90, 4, 80, 64, 4, 8, 24, 9, 12, 10, 14, 10] };
}
let S, durable = true;
let id = 1, mode = "Build", term = "salt", kind = "All types", tag = "All tags", min = 1, query = "", person = "Iris", focusBlock = "", index, hideTimer, noticeTimer, reviewId = null;
const rec = () => S.rows.find((x) => x.id === id) || S.rows[0], time = () => (new Date()).toLocaleString("en-AU", { dateStyle: "medium", timeStyle: "short" }), norm = (s) => s.normalize("NFC").toLowerCase(), tokens = (s) => [...s.matchAll(/[\p{L}\p{N}][\p{L}\p{M}\p{N}’'-]*/gu)];
//! Word positions remain in memory. First use is part of the encrypted universe.
//! For a scope change rebuild all contributions. Normal paragraph edits replace one record.
let sourceCache=new Map();
let namedTokens = new Set(), contributions = new Map(), phrases = new Map();
function contribute(r) {
  const words = contributions.get(r.id) || new Set();
  for (let q of words) {
    let list2 = index.get(q);
    list2?.delete(r.id);
    if (!list2?.size) index.delete(q);
  }
  words.clear();
  const currentSources=sourceParts(r);sourceCache.set(r.id,currentSources);for(let b of currentSources){
    let place2 = function(q, at) {
      trackSource(q,r,b);if (!Object.hasOwn(S.first, q)) Object.defineProperty(S.first, q, { value: [r.id, b.id, r.name, indexDate], enumerable: true, configurable: true });
      if (!index.has(q)) index.set(q, new Map());
      let m = index.get(q);
      if (!m.has(r.id)) m.set(r.id, { r, n: 0, bs: new Map(), positions: [] });
      let x = m.get(r.id);
      x.n++;
      x.bs.set(b.id, (x.bs.get(b.id) || 0) + 1);
      x.positions.push([b.id, at]);
      words.add(q);
    };
    var place = place2;
    let line = (b.title ? b.title + " " : "") + b.text, items = tokens(line);
    for (let i = 0; i < items.length; i++) {
      let a = items[i], q = norm(a[0]);
      place2(q, a.index);
      for (let phrase of phrases.get(q) || []) {
        let last = items[i + phrase.size - 1];
        if (last && norm(line.slice(a.index, last.index + last[0].length)) === phrase.text) place2(phrase.text, a.index);
      }
    }
  }
  contributions.set(r.id, words);
}
let indexDate = "";
function reindex(initial = false, write = true) {
  index = new Map();
  phrases.clear();sourceCache.clear();
  contributions.clear();
  namedTokens.clear();
  indexDate = initial ? "Sample · 12 Mar 2026" : time();
  const known = new Set();
  for (let r of S.rows) for (let name of [r.name, ...r.aliases || []]) {
    let words = tokens(name).map((m) => norm(m[0]));
    for (let q of words) namedTokens.add(q);
    const text = norm(name);
    if (words.length < 2 || known.has(text)) continue;
    known.add(text);
    if (!phrases.has(words[0])) phrases.set(words[0], []);
    phrases.get(words[0]).push({ text, size: words.length });
  }
  for (let r of S.rows) contribute(r);
  if (write) save();
}
function refreshRecord(r) {
  indexDate = time();
  contribute(r);
  save();
}
function matches(q) {
  let [title, shared, freq] = S.weights;
  return [...index.get(q)?.values() || []].map((x) => {
    let exact = norm(x.r.name) === q || x.r.aliases?.includes(q) || false, related = x.r.tags.some((t) => rec().tags.includes(t)), score = exact * title + related * shared + Math.min(5, x.n) * freq;
    const reasons=bonus(q,x.r);return {...x,score:score+reasons.reduce((a,b)=>a+b[1],0),exact,related,reasons};
  }).sort((a, b) => b.score - a.score || a.r.name.localeCompare(b.r.name));
}
function toast(t) {
  clearTimeout(noticeTimer);
  $("notice").textContent = t;
  $("notice").hidden = false;
  noticeTimer = setTimeout(() => $("notice").hidden = true, 2900);
}
function closePeek() {
  $("peek").hidden = true;
}
function closeSide() {
  if (live && !live.host || !S || $("grid").classList.contains("portal")) return;
  $("grid").className = "grid";
}
function drawer(k) {
  closePeek();
  $("grid").className = "grid open" + k;
}
function go(i, b = "", q = term, m = "Build", offset=-1) {
  if (live && !live.host) return;
  atOffset=offset
  if(m==="Build"&&id!==i){S.recent=[id,...S.recent.filter(k=>k!==id)].slice(0,6)}
  mode = m;
  id = m === "Player" || S.rows.some((x) => x.id === i) ? i : S.rows[0].id;
  focusBlock = b;
  term = q;
  query = "";
  closeSide();
  closePeek();
  route();
  render();
}
function nav() {
  let player2 = mode === "Player";
  $("left").innerHTML = '<div class="world row between"><div><div class="kicker">' + (player2 ? "Player preview" : "Universe") + '</div><button class="book" onclick="libraryView()">' + esc(S.name) + " ▾</button></div>" + btn("", "closeSide()", "close", "mobile left", "Close menu") + "</div>" + (player2 ? '<div class="sub">Only released handouts are listed in this rehearsal.</div>' : '<div class="search">' + icon("search") + '<input aria-label="Search the universe" id="query" placeholder="Find anything…" oninput="query=this.value;list()" value="' + esc(query) + '"><small>/</small></div>') + '<div id="list"></div><div class="foot stack">' + (player2 ? "" : btn("New record", "editRecord(true)", "plus", "outline")) + btn("Universes & backups", "libraryView()", "book", "record") + btn("Account & devices", "account()", "Person", "record") + btn("Setup & downloads", "openSetup()", "tune", "record") + btn("Connected tools", "integrations()", "link", "record") + "<small>Worldavourous · v2026.12.29.1</small></div>";
  list();
}
function list() {
  let rs = mode === "Player" ? handouts() : !query ? S.rows : S.rows.filter((r) => norm([r.name, r.type, r.desc, ...r.aliases || [], ...r.tags, ...sourceCache.get(r.id).map(lineOf)].join(" ")).includes(norm(query)));
  let str = "";
  for (let [group, t] of [["Atlas", ["Town", "Place", "Nation", "Region"]], ["People & powers", ["Person", "Faction", "Guild", "Family"]], ["World & story", ["Trade", "History", "Story", "Session", "Plan", "Item", "Service", "Creature", "Custom"]], ["Laws & magic", ["Magic", "Rule", "Faith"]], ["Handouts", ["Handout"]]]) {
    let items = rs.filter((r) => t.includes(r.type));
    if (items.length) str += '<div class="kicker section row between">' + group + "<span>" + items.length + "</span></div>" + items.map((r) => btn(esc(r.name), mode === "Player" ? "go(" + r.id + ",'',term,'Player')" : "go(" + r.id + ")", r.type, "record " + (r.id === id ? "active" : ""))).join("");
  }
  let q = norm(query.trim());
  if (index.has(q) && mode !== "Player") str = btn("Inspect “" + esc(q) + "”", "inspect(query.trim())", "panel", "record acc") + str;
  $("list").innerHTML = str || '<p class="sub">No results here.</p>';
}
function paint(str){return paintWords(str)}
const menu = () => btn("", 'drawer("L")', "menu", "mobile left", "Open records"), side = () => btn("", 'drawer("R")', "panel", "mobile", "Open inspector");
function hero(title, kicker, desc, preview = false) {
  return '<div class="hero ' + (preview ? "preview" : "") + '" style="background-image:linear-gradient(90deg,#03131bc4,transparent 83%),linear-gradient(0deg,#07101594,transparent 74%),url(' + covers[S.cover] + ')"><div><div class="kicker">' + esc(kicker) + "</div><h1>" + esc(title) + "</h1><p>" + esc(desc) + "</p></div>" + (preview ? "" : btn("", "appearance()", "pic", "", "Change cover")) + "</div>";
}
function build() {
  let r = rec();
  return '<div class="row crumb">' + menu() + '<span class="long">' + esc(S.name) + '　/</span> <span class="grow">' + esc(r.type) + "</span>" + btn("Copy path", "copyPath()", "link", "", "Copy private device path") + btn("Edit", "editRecord(false)", "edit", "outline") + side() + "</div>" + hero(r.name, r.type + "   /   " + S.name, r.desc) + '<div class="paper"><div class="row wrap tools">' + r.tags.map((t) => '<span class="tag"># ' + esc(t) + "</span>").join("") + '<span class="grow"></span>' + btn("Prepare reveal", "release()", "eye", "primary") + "</div>" + recordTools(r) + profileSummary(r) + focusPassage(r) + r.blocks.map((b, i) => '<article class="entry" id="' + b.id + '"><div class="row between wrap"><h3>' + esc(b.title) + '</h3><div class="row"><span class="sub ' + (b.k === "DM only" ? "warn" : "") + '">' + icon(b.k === "DM only" ? "lock" : "book", 14) + " " + esc(b.k) + "</span>" + btn("", "editBlock(" + i + ")", "edit", "tiny", "Edit " + b.title) + "</div></div><p>" + paint(b.text) + "</p>" + attachment(b) + "</article>").join("") + btn("Add a block", "editBlock(-1)", "plus", "plus") + '<p class="sub" style="margin-top:16px">Hover any word to check its references. Click to keep it in the inspector. Knowledge labels describe the fiction. Only a release changes the player preview.</p></div>';
}
function render() {
  if (!S.rows.length) {
    welcome();
    return;
  }
  header();refreshSaveState();
  nav();
  $("main").innerHTML = mode === "Build" ? build() : mode === "Workshop" ? workshop() : mode === "Run" ? run() : mode === "Studio" ? studioPage() : mode === "Atlas" ? atlasPage() : player();
  $("main").scrollTop = 0;
  if (mode === "Workshop") calc();
  if(mode==="Atlas"&&$("baseMap")&&sketch.length)updateDraft();
  inspector();
  if (mode === "Build" && focusBlock) {
    let el = $("passage")||$(focusBlock);
    if (el) {
      el.scrollIntoView({ block: "center" });
      el.classList.add("focus");
    }
  }
}
function inspect(q) {
  term = norm(q);atOffset=-1;focusBlock="";S.trail=[term,...S.trail.filter(v=>v!==term)].slice(0,16);save()
  closePeek();
  if (mode === "Player") {
    mode = "Build";
    render();
  }
  route();
  inspector();
  document.querySelectorAll(".word").forEach((w) => w.classList.toggle("chosen", norm(w.textContent) === term));
  if (innerWidth <= 720) drawer("R");
  else closeSide();
}
function clip(b, q) {
  let t = (b.title ? b.title + " · " : "") + b.text;
  let x = Math.max(0, norm(t).indexOf(q)), start = Math.max(0, x - 30);
  return (start ? "…" : "") + esc(t.slice(start, x)) + "<em>" + esc(t.slice(x, x + q.length)) + "</em>" + esc(t.slice(x + q.length, x + q.length + 42)) + (x + q.length + 42 < t.length ? "…" : "");
}
function inspector() {
  let root = $("right");
  root.scrollTop = 0;
  if (mode === "Player") {
    root.innerHTML = '<div class="row between"><div class="kicker">Player preview</div>' + btn("", "closeSide()", "close", "mobile", "Close") + '</div><p style="margin-top:18px">This is your local preview. Only admitted devices receive live releases.</p><div class="foot sub">Released headings, excerpts and selected files are visible here.</div>';
    return;
  }
  let all = matches(term), results = all.filter((x) => (kind === "All types" || x.r.type === kind) && (tag === "All tags" || x.r.tags.includes(tag)) && x.n >= min), first = Object.hasOwn(S.first, term) ? S.first[term] : null;
  let relatedPhrases = (phrases.get(term) || []).filter((a) => index.has(a.text)).slice(0, 4);
  let total = results.reduce((a, x) => a + x.n, 0);
  root.innerHTML = '<div class="row between sidehead"><div class="kicker row">' + icon("panel") + 'Reference desk</div><div class="row">' + btn("", "rank()", "tune", "outline", "Adjust ranking") + btn("", "closeSide()", "close", "mobile", "Close desk") + '</div></div><div class="term book">' + esc(term) + '</div><div class="sub">' + total + " mention" + (total === 1 ? "" : "s") + " across " + results.length + " record" + (results.length === 1 ? "" : "s") + "</div>" + (relatedPhrases.length ? '<div class="minirow">' + relatedPhrases.map((a) => btn(esc(a.text), "inspect(" + JSON.stringify(a.text) + ")", "link", "mini active")).join("") + "</div>" : "") + trail()+provenance(first,all)+'<div class="filters"><select aria-label="Filter by type" onchange="kind=this.value;route();inspector()">' + options(["All types", ...types], kind) + '</select><select aria-label="Filter by tag" onchange="tag=this.value;route();inspector()">' + options(["All tags", ...new Set(S.rows.flatMap((r) => r.tags))], tag) + '</select></div><div class="row between" style="margin-top:10px"><small>Ranked results</small>' + btn(min === 1 ? "Any count" : "2+ mentions", "min=min===1?2:1;route();inspector()", "", "mini " + (min === 2 ? "active" : "outline")) + '</div><div class="matches">' + results.map(({ r, n, bs, score, exact, related,positions,reasons }) => {
    let bid = [...bs.keys()][0], b = sourceCache.get(r.id).find((u) => u.id === bid) || { text: r.name + " " + r.desc + " " + (r.aliases || []).join(" ") };
    return '<div class="match">' + btn('<span class="sign">' + icon(r.type, 16) + "</span><strong>" + esc(r.name) + '</strong><span class="number">' + n + " ×</span>", "go(" + r.id + ",'" + bid + "')") + "<p>" + clip(b, term) + '</p><div class="score"><span>' + esc(r.type) + reasons.map(a=>" · "+a[0]).join("") + (exact ? " · Exact" : "") + (related ? " · Shared tag" : "") + "</span><span>" + score + ' pts</span></div><details ontoggle="openHits(this,'+r.id+')"><summary class="sub">View matches</summary>' + "</details></div>";
  }).join("") + (results.length ? "" : '<p class="sub">No matching records. Try another term or filter.</p>') + "</div>";
}
function peek(w) {
  let q = norm(w.textContent), rows = matches(q);
  if (!rows.length) return;
  clearTimeout(hideTimer);
  let p = $("peek");
  p.innerHTML = '<div class="row between"><strong>' + esc(q) + "</strong><small>" + rows.length + " records</small></div>" + rows.slice(0, 3).map((x) => btn(esc(x.r.name) + '<span class="number">' + x.n + " ×</span>", "go(" + x.r.id + ",'" + [...x.bs.keys()][0] + "'," + JSON.stringify(q) + ")", x.r.type, "record")).join("") + btn("Show all in desk", "inspect(" + JSON.stringify(q) + ")", "panel", "outline");
  p.hidden = false;
  let r = w.getBoundingClientRect();
  p.style.left = Math.max(6, Math.min(innerWidth - p.offsetWidth - 8, r.left - 6)) + "px";
  p.style.top = Math.max(5, r.bottom + p.offsetHeight + 10 < innerHeight ? r.bottom + 4 : r.top - p.offsetHeight - 4) + "px";
}
$("main").onmouseover = (e) => {
  if (e.target.matches(".word") && matchMedia("(hover:hover)").matches) peek(e.target);
};
$("main").onfocusin = (e) => {
  if (e.target.matches(".word")) peek(e.target);
};
$("main").onmouseout = (e) => {
  if (e.target.matches(".word")) hideTimer = setTimeout(closePeek, 220);
};
$("main").onclick = (e) => {
  if (e.target.matches(".word")) inspect(e.target.textContent);
};
$("main").onscroll = closePeek;
for(const el of [$("right"),$("main")])el.addEventListener("scroll",()=>{if(S&&mode!=="Player")lastScroll.set(location.hash,[$("main").scrollTop,$("right").scrollTop])})
$("peek").onmouseenter = () => clearTimeout(hideTimer);
$("peek").onmouseleave = closePeek;
function modal(title, body, wide = false) {
  closePeek();
  let m = $("modal");
  m.className = wide ? "wide" : "";
  m.innerHTML = '<div class="modalhead row between"><h2>' + esc(title) + "</h2>" + btn("", "dismiss()", "close", "outline", "Close dialog") + '</div><div class="modalbody stack">' + body + "</div>";
  if (!m.open) m.showModal();
  m.scrollTop = 0;
}
function dismiss() {
  $("modal").close();
  $("modal").innerHTML = "";
}
function rank() {
  modal("Reference ranking", "<p>Adjust the weights for this universe. Higher scores appear first. Frequency counts up to five mentions.</p>" + ["Exact record title", "Shares a tag with this page", "Per mention"].map((t, i) => "<label>" + t + ' <b class="acc" id="v' + i + '">' + S.weights[i] + '</b><input type="range" min="0" max="60" value="' + S.weights[i] + '" oninput="S.weights[' + i + "]=+this.value;$('v" + i + `').textContent=this.value;rankPreview()"></label>`).join("") + '<div id="ranking"></div>' + btn("Reset defaults", "S.weights=[40,10,3];rank()", "", "outline") + btn("Done", "dismiss()", "", "primary"));
  rankPreview();
}
function rankPreview() {
  save();
  inspector();
  $("ranking").innerHTML = '<div class="kicker">Top matches · ' + esc(term) + "</div>" + matches(term).slice(0, 4).map((x) => '<div class="row between">' + esc(x.r.name) + '<span class="acc">' + x.score + " pts</span></div>").join("");
}
async function copyPath() {
  try {
    await navigator.clipboard.writeText(location.href);
    toast("Private path copied · this device only");
  } catch {
    modal("Private path", '<p>Use this path on this device. Invite players from Run.</p><input readonly value="' + esc(location.hash) + '">');
  }
}
function field(label, key, value = "", required = false) {
  return "<label>" + label + '<input id="' + key + '" value="' + esc(value) + '" ' + (required ? "required" : "") + ' maxlength="180"></label>';
}
function editRecord(add) {
  let r = add ? {} : rec();
  modal(add ? "New record" : "Edit record", '<form class="stack" onsubmit="event.preventDefault();writeRecord(' + add + ')">' + field("Name", "nameField", r.name, true) + '<label>Category<select id="typeField">' + options(types, r.type) + "</select></label>" + field("Short description", "descField", r.desc) + field("Tags, separated by commas", "tagsField", r.tags?.join(", ")) + field("Aliases, separated by commas", "aliases", (r.aliases || []).join(", ")) + '<button class="primary">Save record</button></form>');
}
function removeBlock(i) {
  if (!confirm("Remove the block from the source? Existing releases remain until withdrawn in Run.")) return;
  checkpoint();
  rec().blocks.splice(i, 1);
  finish();
}
function writeRecord(add) {
  let name = $("nameField").value.trim();
  if (!name) return;
  checkpoint();
  let r = add ? { id: S.next++, blocks: [], created: time() } : rec();
  const previous=r.name;Object.assign(r, { name, aliases: $("aliases").value.split(",").map((x) => norm(x.trim())).filter(Boolean), type: $("typeField").value, desc: $("descField").value, tags: [...new Set($("tagsField").value.split(",").map((s) => s.trim()).filter(Boolean))] });
  if(previous&&previous!==name&&!r.aliases.includes(norm(previous))&&confirm("Keep the old name as an alias?"))r.aliases.push(norm(previous));
  if (add) S.rows.push(r);
  reindex();
  dismiss();
  go(r.id, "", norm(tokens(name)[0]?.[0] || "salt"));
  if (add) guidedStart();
}
function editBlock(i) {
  let b = rec().blocks[i] || {};
  modal(i < 0 ? "Add a block" : "Edit block", '<form class="stack" onsubmit="event.preventDefault();saveBlock(' + i + ')">' + field("Heading", "blockTitle", b.title, true) + '<label>Knowledge<select id="kn">' + options(knowledge, b.k || "DM only") + '</select></label><label>Text<textarea id="prose" required rows="6" oninput="draftMatches()">' + esc(b.text) + '</textarea></label><small id="draft"></small><label>Attach an image, audio or video file · up to 8 MiB<input type="file" id="attach" accept="image/*,audio/*,video/*"></label>' + (b.asset ? '<label class="row"><input id="detach" type="checkbox">Remove attachment</label>' : "") + '<small>Saving updates the index. Previous releases stay as approved until you amend them.</small><button class="primary">Save & index</button>' + (i >= 0 ? btn("Remove block", "removeBlock(" + i + ")", "close", "warn") : "") + "</form>");
  draftMatches();
}
function draftMatches() {
  let q = new Set(tokens($("prose").value).map((a) => norm(a[0])));
  $("draft").textContent = q.size + " distinct words · " + [...q].filter((w) => !index.has(w)).length + " new · " + S.rows.filter((r) => [r.name, ...r.aliases || []].some((n) => norm($("prose").value).includes(norm(n)))).map((r) => r.name).join(", ");
}
function writeBlock(i, asset) {
  checkpoint();
  let b = rec().blocks[i] || { id: "b" + Date.now(), created: time() };
  if (asset) b.asset = asset;
  if ($("detach")?.checked) delete b.asset;
  Object.assign(b, { title: $("blockTitle").value, k: $("kn").value, text: $("prose").value });
  if (i < 0) rec().blocks.push(b);
  refreshRecord(rec());
  dismiss();
  go(id, b.id);
  toast("Block indexed locally");
}
const labels = ["Dwellings", "Occupancy (%)", "People per home", "Visitors", "Distance (km)", "Speed (km/h)", "Travel hours per day", "Produced", "Local use", "Merchant capacity", "Route capacity", "Buyer demand", "Transit loss (%)"];
function workshop() {
  S.work=[...(rec().model||S.work)];let nums = (a, b) => '<div class="twocol">' + labels.slice(a, b).map((l, j) => "<label>" + l + '<input type="number" id="w' + (a + j) + '" min="' + ([5, 6].includes(a + j) ? 1 : 0) + '" max="' + ([1, 12].includes(a + j) ? 100 : a + j === 6 ? 24 : 1e6) + '" value="' + S.work[a + j] + '" oninput="calc()"></label>').join("") + "</div>";
  return '<div class="sheet"><div class="row between">' + menu() + '<span class="kicker acc">Settlement workshop</span>' + side() + '</div><h1 style="margin:12px 0">Workshop</h1>' + workTools() + '<h3 style="margin:24px 0 10px">A town in motion</h3><p>Change the assumptions to explore pressure on a settlement. Save a planning block to the selected record when ready.</p><div class="box stack"><h3>Homes & travel</h3>' + nums(0, 7) + '<div class="units" id="population"></div></div><div class="box stack"><h3>Trade ledger</h3><p class="sub">Units per week · assumes no initial surplus</p>'+field("Product or service","productName",rec().productName||"Goods").replace("<input",`<input oninput="rec().productName=this.value;calc()"`)+'<p></p>' + nums(7, 13) + '<div class="units" id="trade"></div><p id="pressure"></p></div><div class="box stack"><h3>Questions for the author</h3><p>Which guild can change the route limit? Who records the toll? Where would a traveller stay if the last crossing closes? What could make a witness keep quiet?</p><label>If the party intervenes<textarea id="yes" rows="2" oninput="S.yes=this.value;save()">' + esc(S.yes || "") + '</textarea></label><label>If they stay away<textarea id="no" rows="2" oninput="S.no=this.value;save()">' + esc(S.no || "") + '</textarea></label><label>Save a DM planning block to<select id="target">' + S.rows.map((r) => '<option value="' + r.id + '" ' + (id === r.id ? "selected" : "") + ">" + esc(r.name) + "</option>").join("") + "</select></label>" + btn("Add planning block", "plan()", "plus", "primary") + "</div></div>";
}
let summary = "";
function calc() {
  let values = labels.map((_, i) => $("w" + i));
  if (values.some((e) => e.value === "" || !e.validity.valid)) {
    summary = "";
    $("population").textContent = "Check input ranges.";
    $("trade").textContent = "";
    $("pressure").textContent = "";
    return;
  }
  S.work = values.map((e) => +e.value);rec().model=[...S.work];
  save();
  let [h, o, p, v, d, s, t, a, u, m, c, b, l] = S.work, homes = Math.round(h * o / 100), pop = Math.round(homes * p), days = Math.ceil(d / s / t), out = Math.min(Math.max(0, a - u), m, c, b), received = +(out * (1 - l / 100)).toFixed(2), short = +(b - received).toFixed(2);
  function stats(arr) {
    return arr.map(([n, t2]) => '<div><div class="readout">' + n + "</div><small>" + t2 + "</small></div>").join("");
  }
  $("population").innerHTML = stats([[pop, "residents"], [pop + v, "people today"], [days, "travel days"]]);
  $("trade").innerHTML = stats([[out, "sent"], [received, "arrived"], [short, "shortfall"]]);
  $("pressure").textContent = (u > a ? "Local use exceeds production. " : "") + (short ? "Who can cover the shortfall of " + short + " units? What might they ask in return?" : "Demand is covered. Where is the surplus stored?");
  summary = homes + " occupied homes, " + pop + " residents and " + v + " visitors. Travel takes " + days + " days over " + d + " km. Weekly " + (rec().productName||"goods") + " trade sends " + out + " units, delivers " + received + " and leaves " + short + " unmet. " + $("pressure").textContent;
}
function plan() {
  if (!summary) {
    toast("Check workshop inputs first");
    return;
  }
  let r = S.rows.find((x) => x.id === +$("target").value), b = { id: "b" + Date.now(), title: "Settlement plan", k: "DM only", text: summary + "\nIf the party intervenes — " + ($("yes").value || "Undecided") + "\nIf they stay away — " + ($("no").value || "Undecided"), created: time() };
  checkpoint();
  r.blocks.push(b);
  S.yes = S.no = "";
  reindex();
  go(r.id, b.id, "settlement");
}
document.addEventListener("keydown", (e) => {
  if ($("modal").open || !S) return;
  if (e.key === "Escape") {
    closeSide();
    closePeek();
  }
  if (e.key === "/" && !e.target.matches("input,textarea,select") && $("query")) {
    e.preventDefault();
    if (innerWidth <= 940) drawer("L");
    $("query").focus();
  }
  if (e.key === "Enter" && e.target.matches(".word")) inspect(e.target.textContent);
  if (e.key === "Enter" && e.target.id === "query" && index.has(norm(query.trim()))) inspect(query.trim());
});
document.addEventListener("click", (e) => {
  if (e.target.closest("main") && !e.target.closest("button,.word")) {
    closeSide();
    closePeek();
  }
});
document.addEventListener("focusin", (e) => {
  if (!e.target.closest("#peek,.word")) closePeek();
});
