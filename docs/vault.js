const enc = new TextEncoder(), dec = new TextDecoder(), rng = (n) => crypto.getRandomValues(new Uint8Array(n));
const hex = (b) => Array.from(new Uint8Array(b), (v) => v.toString(16).padStart(2, "0")).join("");
const fromHex = (s) => new Uint8Array(s.match(/../g).map((v) => parseInt(v, 16)));
function b64(b) {
  let s = "";
  for (let i = 0; i < b.length; i += 16384) s += String.fromCharCode(...b.subarray(i, i + 16384));
  return btoa(s);
}
const un64 = (s) => Uint8Array.from(atob(s), (x) => x.charCodeAt(0));
const themeArt = { Dark: "Tideglass", Light: "Willowreach", Parchment: "Sunroad", Celestial: "Nightfall" };
const covers = Object.fromEntries(Object.values(themeArt).map((n) => [n, "./art/" + n + ".webp"]));
const uid = () => hex(rng(16));
let db, deviceKey, V, revision = 0, queue = Promise.resolve(), saving = false, failed = false, dirty = 0;
function dbRequest(x) {
  return new Promise((ok, no) => {
    x.onsuccess = () => ok(x.result);
    x.onerror = () => no(x.error);
  });
}
//! Keep one copy of identical media across undo revisions and released snapshots.
function packVault(state) {
  const files = [], refs = new Map();
  const body = JSON.stringify(state, (key, x) => {
    if ((key === "asset" || key === "image") && typeof x === "string" && x.startsWith("data:")) {
      if (!refs.has(x)) {
        refs.set(x, files.length);
        files.push(x);
      }
      return refs.get(x);
    }
    return x;
  });
  return JSON.stringify({ files, body });
}
function unpackVault(v) {
  return v.body ? JSON.parse(v.body, (key, x) => (key === "asset" || key === "image") && Number.isSafeInteger(x) ? v.files[x] : x) : v;
}
async function initVault() {
  if (!isSecureContext || !crypto.subtle) throw Error("Open through HTTPS or the local launcher, not as a file.");
  const open = indexedDB.open("worldavourous-1"+(baseURL.pathname==="/"?"":baseURL.pathname), 1);
  open.onupgradeneeded = () => open.result.createObjectStore("local");
  db = await dbRequest(open);
  if(typeof BroadcastChannel!=="undefined"){
    lockChannel=new BroadcastChannel("wvlock-"+baseURL.pathname)
    lockChannel.onmessage=async()=>{await queue;if(!failed)reloadLocked()}
  }
  const candidate=await crypto.subtle.generateKey({name:"AES-GCM",length:256},false,["encrypt","decrypt"])
  const tx=db.transaction("local","readwrite"),store=tx.objectStore("local")
  const [salt,key,item]=await Promise.all(["salt","key","worlds"].map(k=>dbRequest(store.get(k))))
  lockSalt=salt||null
  if(salt)V=await unlockLibrary(item)
  else{
    if(!key&&item)throw Error("Device key unavailable. Restore an encrypted export in another browser profile.")
    deviceKey=key||candidate
    if(!key)store.put(deviceKey,"key")
    V=item?unpackVault(await decrypt(item,deviceKey)):{worlds:[],active:null,theme:"Dark",profiles:{}}
  }
  revision = item?.revision || 0;
}
async function encrypt(data, key) {
  const iv = rng(12);
  return { iv, bytes: await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(data)) };
}
async function decrypt(item, key) {
  return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: item.iv }, key, item.bytes)));
}
function fault(t) {
  $("fault").hidden = false;
  $("fault").textContent = t;
}
function save() {
  if (!V || failed) return;
  dirty++;
  if (saving) return queue;
  saving = true;refreshSaveState();
  queue = (async () => {
    try {
      while (dirty) {
        dirty = 0;
        const data = await encrypt(packVault(V), deviceKey);
        await new Promise((ok, no) => {
          const tx = db.transaction("local", "readwrite"), store = tx.objectStore("local"), get = store.get("worlds");
          tx.oncomplete = () => {
            revision++;lastStoreTime=Date.now();
            ok();
          };
          tx.onabort = () => no(Error("Another tab saved, or storage is full. Export a backup before reloading."));
          get.onsuccess = () => {
            if ((get.result?.revision || 0) !== revision) {
              tx.abort();
              return;
            }
            store.put({ ...data, revision: revision + 1 }, "worlds");
          };
        });
      }
    } catch (e) {
      failed = true;
      fault("Changes are in memory only. " + e.message);$("fault").append(Object.assign(document.createElement("button"),{textContent:"Export recovery copy",onclick:libraryView}));
    } finally {
      saving = false;refreshSaveState();
    }
  })();
  return queue;
}
window.addEventListener("beforeunload", (e) => {
  if (saving || failed) {
    e.preventDefault();
    e.returnValue = "";
  }
});
function newWorld(name, sample = false) {
  const w = fresh();
  Object.assign(w, { uid: uid(), name, theme: V.theme, cover: themeArt[V.theme], people: sample ? { Iris: "Iris", Rowan: "Rowan" } : {}, maps: [], ledger: [], history: [], archive: [], links: [], events: [], next: sample ? 12 : 2, dates: [], first: {} });
  if (!sample) w.rows = [{ id: 1, name, type: "Region", tags: [], desc: "Universe overview", blocks: [], created: time() }];
  V.worlds.push(w);
  pickWorld(w.uid);
  save();
}
function pickWorld(code, write = true) {
  if (live) disconnect();
  S = V.worlds.find((w) => w.uid === code);
  if (!S) return;
  const migrated=!S.facts;initCampaign();
  V.active = code;
  names = Object.keys(S.people);
  person = names[0] || "";
  S.theme = V.theme;
  S.cover = themeArt[V.theme];
  id = S.rows[0].id;
  term = S.name === "The Salt Coast" ? "salt" : norm(tokens(S.name)[0]?.[0] || "world");
  mode = "Build";
  focusBlock = "";
  query = "";
  kind = "All types";
  tag = "All tags";
  min = 1;
  dismiss();
  $("grid").className="grid";
  closeSide();
  reindex(S.name === "The Salt Coast" && !Object.keys(S.first).length, write||migrated);
  render();
  route(false);
}
function checkpoint() {
  const { rows, links, ledger, events, maps, next, dates, supply, facts, routes, stock, transactions, calendar, scene, recaps, assets, agenda, identities } = S;
  S.archive.unshift(structuredClone({ rows, links, ledger, events, maps, next, dates, supply, facts, routes, stock, transactions, calendar, scene, recaps, assets, agenda, identities, when: time() }));
  S.archive.length = Math.min(8, S.archive.length);
}
function undo() {
  if (!S.archive.length || !confirm("Restore the last content revision? Releases are kept separately.")) return;
  const v = S.archive.shift();
  Object.assign(S, { ...v, next: Math.max(S.next, v.next) });initCampaign();
  reindex();
  dismiss();
  go(S.rows[0].id);
}
function askWorld() {
  modal("Create universe", `<form class="stack" onsubmit="event.preventDefault();if($('worldName').value.trim())newWorld($('worldName').value.trim())">` + field("Universe name", "worldName", "", true) + '<button class="primary">Create on this device</button></form>');
}
function libraryView() {
  closeSide();
  modal("Universes & backups", storageTools()+'<p>Worlds stay in this browser. An encrypted backup protects against clearing storage or losing your device.</p><div class="row wrap">' + btn("New universe", "askWorld()", "plus", "primary") + btn("Restore backup", "backupDialog(true)", "down", "outline") + btn("Sample coast", "newWorld('The Salt Coast',true)", "book", "outline") + "</div>" + V.worlds.map((w, i) => '<div class="box row between wrap"><div><h3>' + esc(w.name) + "</h3><small>" + w.rows.length + " records · " + w.history.length + " release events</small></div>" + btn(w === S ? "Current" : "Open", "pickWorld(V.worlds[" + i + "].uid)", "arrow", w === S ? "active" : "outline") + "</div>").join("") + (S ? '<div class="foot stack"><h3>' + esc(S.name) + '</h3><div class="minirow">' + btn("Export encrypted backup", "backupDialog(false)", "down", "primary") + btn("Duplicate", "duplicateWorld()", "book", "outline") + btn("Rename", "renameWorld()", "edit", "outline") + (S.archive.length ? btn("Undo last content change", "undo()", "back", "outline") : "") + btn("Delete universe", "deleteWorld()", "close", "warn") + "</div></div>" : "") + '<small id="capacity">Checking browser storage…</small>' + btn("Request persistent storage", "persist()", "lock", "outline"));
  capacity();
}
async function capacity() {
  const t = $("capacity"), r = await navigator.storage?.estimate?.();
  if (t) t.textContent = r ? Math.round(r.usage / 1048576) + " MiB used on this site · " + Math.round(r.quota / 1048576) + " MiB browser quota · " + (await navigator.storage.persisted?.() ? "persistent storage" : "best effort storage") : "Storage estimate unavailable";
}
async function persist() {
  alert(await navigator.storage?.persist?.() ? "Persistent storage enabled. Keep backups too." : "Browser declined or does not support persistence. Keep backups.");
  capacity();
}
function renameWorld() {
  let n = prompt("New universe name", S.name)?.trim();
  if (n) {
    S.name = n.slice(0, 120);
    save();
    dismiss();
    render();
  }
}
function duplicateWorld() {
  let w = structuredClone(S);
  w.uid = uid();
  w.name += " · Branch";
  w.history = [];
  w.people = {};
  V.worlds.push(w);
  pickWorld(w.uid);
}
function deleteWorld() {
  if (prompt("This removes the local universe and its history. Type DELETE to continue.") !== "DELETE") return;
  disconnect();
  V.worlds = V.worlds.filter((w) => w !== S);
  S = null;
  V.active = null;
  save();
  dismiss();
  welcome();
}
function backupDialog(read) {
  modal(read ? "Restore as a new universe" : "Encrypted universe backup", "<p>" + (read ? "Select a Worldavourous backup and enter the password used to create it. Restored releases stay archived." : "Includes media, notes and private history. Save the password separately. A lost password cannot be recovered.") + '</p><form class="stack" onsubmit="event.preventDefault();backup(' + read + ')">' + (read ? '<input id="backupFile" type="file" accept=".wvault" required>' : "") + '<label>Backup password · at least 12 characters<input type="password" id="pass" minlength="12" required></label>' + (read ? "" : '<label>Repeat password<input id="repeat" type="password" required></label>') + '<button class="primary">' + (read ? "Restore copy" : "Download backup") + '</button><div id="result" class="warn"></div></form>');
}
async function passwordKey(pass, salt) {
  let p = await crypto.subtle.importKey("raw", enc.encode(pass), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 6e5 }, p, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
async function backup(read) {
  const log = $("result"), pass = $("pass").value;
  log.textContent = "Working…";
  try {
    if (read) {
      const item = JSON.parse(await $("backupFile").files[0].text());
      if (item.format !== "WV1") throw Error();
      const w = unpackVault(await decrypt({ bytes: un64(item.data), iv: un64(item.iv) }, await passwordKey(pass, un64(item.salt))));
      validateWorld(w);
      w.uid = uid();
      w.name += " · Restored";
      w.people = {};
      w.restoredHistory = [...w.restoredHistory || [], ...w.history];
      w.history = [];
      V.worlds.push(w);
      pickWorld(w.uid);
      toast("Restored as a new universe");
    } else {
      if (pass !== $("repeat").value) {
        log.textContent = "Passwords differ.";
        return;
      }
      const salt = rng(16), out = await encrypt(packVault(S), await passwordKey(pass, salt));
      const a = document.createElement("a");
      a.download = "Worldavourous-" + (new Date()).toISOString().slice(0, 10) + ".wvault";
      a.href = URL.createObjectURL(new Blob([JSON.stringify({ format: "WV1", salt: b64(salt), iv: b64(out.iv), data: b64(new Uint8Array(out.bytes)) })]));
      a.click();S.backupAt=time();save();
      setTimeout(() => URL.revokeObjectURL(a.href), 4e3);
      dismiss();
    }
  } catch {
    log.textContent = "Could not complete the backup operation. Check the file and password.";
  }
}
function validateWorld(w) {
  function visit(v, k) {
    if (["__proto__"].includes(k)) throw Error();
    if (v && typeof v === "object") for (let [key, value] of Object.entries(v)) visit(value, key);
  }
  visit(w, "");
  if (!Array.isArray(w.rows) || !w.rows.length || typeof w.name !== "string" || !Number.isSafeInteger(w.next)) throw Error();
  for (let r of w.rows) {
    if (!Number.isSafeInteger(r.id) || !types.includes(r.type) || typeof r.name !== "string" || !Array.isArray(r.tags)) throw Error();
    for (let b of r.blocks) if (!/^b[0-9-]+$/.test(b.id) || typeof b.text !== "string" || b.asset && !safeAsset(b.asset)) throw Error();
  }
  for (let m of w.maps) if (!safeAsset(m.image)) throw Error();
  w.archive = [];
  for (const [word, record] of Object.entries(w.first || {})) {
    if (!Number.isSafeInteger(record[0]) || !/^(top|b[0-9-]+|x[a-f0-9]{32})$/.test(record[1])) throw Error();
  }
  if (!w.weights.every((n) => Number.isFinite(n))) throw Error();
  for (const l of w.links) if (!Number.isSafeInteger(l.a) || !Number.isSafeInteger(l.b)) throw Error();
  for (const m of w.maps) for (const p of m.pins) if (!Number.isSafeInteger(p.to)) throw Error();
  validateCampaign(w);w.work = w.work.map(Number);
}
