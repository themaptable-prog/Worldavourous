let me = null, live = null, onlineService = false, joining = "", lastLink = "", handoutFilter = "";
const labelFor = (k) => S.people[k] || k;
const availableRoles = ["Player", "Co-DM", "DM", "Host"];
async function api(path, data = {}) {
  const r = await fetch("/api/" + path, { method: "POST", redirect: "error", signal: path === "claim" && typeof globalThis.AbortSignal?.timeout === "function" ? AbortSignal.timeout(15000) : undefined, headers: { "Content-Type": "application/json" }, cache: "no-store", body: JSON.stringify(data) });
  if (!r.headers.get("content-type")?.includes("json")) throw Error("The account service is unavailable on this site.");
  const j = await r.json();
  if (!r.ok) throw Object.assign(Error(j.error || "Service unavailable"), { status: r.status });
  return j;
}
async function identity() {
  try {
    const h = await (await fetch("/api/health", { cache: "no-store" })).json();
    onlineService = !!h.email;
    me = await api("me");
  } catch {
    me = null;
  }
  if (typeof refreshSetupPlay === "function") {
    setupIdentityChecked = true;
    refreshSetupPlay();
  }
}
const approvalKey = "wv-approval-v2";
let approval = null, approvalTimer, sendingLink = false;
function setApproval(value) {
  clearTimeout(approvalTimer);
  approval = value;
  try {
    if (value) sessionStorage.setItem(approvalKey, JSON.stringify(value));
    else sessionStorage.removeItem(approvalKey);
  } catch { /* This tab can keep waiting in memory. */ }
}
function waitingView() {
  return '<p>Open the email link on any device within 10 minutes. Only approve it if the email shows this reference.</p><strong class="acc">' +
    esc(approval.id.slice(0, 8).toUpperCase()) + '</strong><p id="mailStatus" role="status">Waiting for approval… Keep this session open.</p>' +
    btn("Cancel request", "cancelApproval()", "close", "outline");
}
async function requestLink() {
  if (approval || sendingLink || me) return;
  sendingLink = true;
  const email = $("email").value.trim(), invite = joining;
  $("mailStatus").textContent = "Requesting sign-in…";
  try {
    const secret = hex(rng(32)), proof = hex(await crypto.subtle.digest("SHA-256", enc.encode(secret)));
    const { id } = await api("request", { email, proof, flow: "approve" });
    if (!/^[a-f0-9]{64}$/.test(id)) throw Error("Update the account service before signing in.");
    setApproval({ id, secret, until: Date.now() + 600000, invite });
    if ($("mailStatus")) account();
    checkApproval();
  } catch (e) {
    if ($("mailStatus")) $("mailStatus").textContent = e.message;
    else toast(e.message);
  } finally {
    sendingLink = false;
  }
}
function finishApproval(p, message) {
  if (p !== approval) return;
  const inAccount = !!$("mailStatus");
  setApproval(null);
  if (inAccount) {
    if (me) dismiss();
    else account();
  }
  if (me && !live) {
    if (S && !$("grid").classList.contains("portal")) header();
    else if (document.querySelector("#main .welcome")) welcome();
    if (inAccount && p.invite && (!joining || joining === p.invite)) {
      joining = p.invite;
      joinPrompt();
    }
  }
  if ($("playBody")) refreshSetupPlay();
  toast(message);
}
async function cancelApproval() {
  const p = approval;
  if (!p || p.cancelling) return;
  p.cancelling = true;
  try {
    await api("cancel", { id: p.id, secret: p.secret });
    if (approval === p && !p.claimed) finishApproval(p, "Request cancelled");
  } catch {
    p.cancelling = false;
    if (approval === p) finishApproval(p, "Stopped waiting here. The email link will expire automatically.");
  }
}
async function checkApproval() {
  const p = approval;
  if (!p || p.busy || p.cancelling) return;
  clearTimeout(approvalTimer);
  if (Date.now() >= p.until) return finishApproval(p, "Sign-in expired. Request a new email.");
  p.busy = true;
  try {
    if (!p.claimed) {
      try {
        const status = await api("claim", { id: p.id, secret: p.secret });
        if (status.pending) {
          if ($("mailStatus")) $("mailStatus").textContent = "Waiting for approval… Keep this session open.";
          return;
        }
        if (!status.ok) throw Error();
        p.claimed = true;
      } catch (e) {
        // A lost response can still have set the cookie. Check before asking for a new link.
        if (![409, 410].includes(e.status)) throw e;
        p.claimed = true;
      }
    }
    const user = await api("me");
    if (approval !== p) return;
    me = user;
    onlineService = true;
    finishApproval(p, "Signed in");
  } catch (e) {
    if (approval !== p) return;
    if ([400, 401, 403].includes(e.status)) return finishApproval(p, "Sign-in unavailable. Check cookies and request a new email.");
    if ($("mailStatus")) $("mailStatus").textContent = "Reconnecting… Keep this session open.";
  } finally {
    p.busy = false;
    if (approval === p) approvalTimer = setTimeout(checkApproval, 4000);
  }
}
function resumeApproval() {
  if (approval) return;
  try { localStorage.removeItem("wv-pending"); } catch {}
  try {
    const p = JSON.parse(sessionStorage.getItem(approvalKey));
    if (p && !me && /^[a-f0-9]{64}$/.test(p.id) && /^[a-f0-9]{64}$/.test(p.secret) && p.until > Date.now()) {
      approval = p;
      if (!joining) joining = p.invite;
      if ($("mailStatus")) account();
    } else sessionStorage.removeItem(approvalKey);
  } catch {}
  for (const event of ["focus", "pageshow", "online"]) window.addEventListener(event, checkApproval);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) checkApproval(); });
  checkApproval();
}
function account() {
  closeSide();
  let body = me ? "<p>This browser is authorised for 30 days from sign-in. Private profile details are stored on this device.</p>" + field("Local display name", "nickname", V.profiles[me.uid] || "") + btn("Save profile", "V.profiles[me.uid]=$('nickname').value;save();dismiss()", "Person", "primary") + "<h3>Devices</h3>" + me.devices.map((d, i) => '<div class="row between"><div>' + (d.did === me.did ? "This device" : "Device " + esc(d.did.slice(-6))) + "<br><small>Expires " + new Date(d.expires).toLocaleDateString() + "</small></div>" + btn(d.did === me.did ? "Sign out" : "Revoke", "revoke(" + i + ")", "close", "outline") + "</div>").join("") + btn("Delete online account", "eraseAccount()", "close", "warn") : approval ? waitingView() : onlineService ? '<p>Register or sign in. Your email is used for delivery and private account matching. Your browser keeps your universe keys.</p><form class="stack" onsubmit="event.preventDefault();requestLink()"><label>Email address<input required type="email" autocomplete="email" id="email"></label><button class="primary">Email a sign-in link</button></form><p id="mailStatus" role="status"></p>' : "<p>Online services are unavailable here. Open the deployed Cloudflare site with Email Sending enabled for registration, invitations and live rooms. Your local universes continue to work offline.</p>";
  if ($("playBody") && !me) {
    refreshSetupPlay();
    modal("Sign in for live play", body);
    return;
  }
  modal("Account & devices", body + btn("Personal journal", "journal()", "book", "outline") + btn("Open invitation", "pasteLink()", "link", "outline") + btn("Manage universes", "libraryView()", "book", "outline"));
}
function pasteLink() {
  let value = prompt("Paste a Worldavourous invitation from this site.");
  if (!value) return;
  try {
    let url = new URL(value);
    if (url.origin !== location.origin || !/^#join\//.test(url.hash)) throw Error();
    special(url.hash);
  } catch {
    alert("Check that this link belongs to this site.");
  }
}
async function revoke(i) {
  try {
    let d = me.devices[i];
    await api("revoke", { did: d.did });
    if (d.did === me.did){disconnect();if(lockSalt){await lockNow();return}}
    await identity();
    account();
    if (S && !$("playBody")) header();
  } catch (e) {
    alert(e.message);
  }
}
async function eraseAccount() {
  if (prompt("Type DELETE to remove this online account, its devices and this browser’s local profile and personal journal. Universes stay on this device.") !== "DELETE") return;
  try {
    await api("delete", { confirm: "DELETE" });
    delete V.profiles[me.uid];
    if (V.journals) delete V.journals[me.uid];
    save();
    disconnect();
    me = null;
    dismiss();
    if (S && !$("playBody")) header();
    if ($("playBody")) refreshSetupPlay();
    toast("Online account removed");
  } catch (e) {
    alert(e.message);
  }
}
function special(hash) {
  if (/^#verify\/[a-f0-9]{64}$/.test(hash)) {
    toast("This older link has expired. Request a fresh email from Account.");
    return;
  }
  if (/^#join\/[a-f0-9]{32}\/[a-f0-9]{64}\/[a-f0-9]{64}(\/[a-f0-9]{32})?$/.test(hash)) {
    joining = hash;
    joinPrompt();
    return;
  }
  alert("This link is unavailable.");
}
function joinPrompt() {
  if (!me) return account();
  modal("Join a live table", "<p>The host must approve this device. The shared content is kept in memory while connected. Joining ends your current live connection.</p>" + btn("Request admission", "connect(false)", "Person", "primary"));
}
function disconnect(message = "") {
  const l = live;
  if (!l) return;
  live = null;
  if ($("inviteResult")) dismiss();
  clearInterval(l.timer);
  l.ws.close();
  l.keys.secretKey.fill(0);
  lastLink = "";
  handoutFilter = "";
  if (!l.host) {
    dismiss();
    $("main").innerHTML = "";
    if (S) {
      closeSide();
      go(id);
    } else welcome();
  } else if (S) {
    header();
    if (mode === "Run") render();
  }
  if (message) toast(message);
}
function wire(msg) {
  if (live?.ws.readyState === 1) live.ws.send(JSON.stringify(msg));
}
function connect(host = true) {
  if (!me&&!bridgeClient) return account();
  let [, room, token, pub, focus] = joining.split("/");
  disconnect();
  dismiss();
  let ws = bridgeClient||new WebSocket(location.origin.replace(/^http/, "ws") + "/api/live");
  const l = live = { host, ws, keys: nacl.box.keyPair(), room, focus, peers: {}, tokens: {}, inbox: [], receive: [], role: "", poll: [], status: "Connecting…", last: Date.now() };
  const pk = hex(l.keys.publicKey);
  if (!host) {
    l.peers.host = { pub, seq: 0, read: 0 };
    l.status = "Waiting for approval · " + pk.slice(0, 12);
    guestScreen();
  } else go(id, "", term, "Run");
  ws.onopen = () => {
    if (live === l) wire(host ? { op: "host", pub: pk } : { op: "join", room, token, pub: pk });
  };
  ws.onclose = () => {
    if (live === l) disconnect("Room closed, invitation unavailable or sign-in expired.");
  };
  l.timer = setInterval(() => {
    if (Date.now() - l.last > 3e4) return disconnect("Live connection expired");
    wire({ op: "ping" });
  }, 7500);
  ws.onmessage = (e) => {
    if (live !== l) return;
    try {
      let m = JSON.parse(e.data);
      l.last = Date.now();
      if (m.op === "pong") return;
      if (!host) {
        if (m.op === "accepted") {
          l.role = m.role;
          l.status = "Connected";
          guestScreen();
        }
        if (m.op === "box") unpack("host", m.data);
        return;
      }
      if (m.op === "hosting") {
        l.room = m.room;
        l.status = "Hosting";
      }
      if (m.op === "request") {
        const inv = l.tokens[m.token];
        if (!inv || inv.role !== m.role) return wire({ op: "remove", id: m.id });
        l.peers[m.id] = { id: m.id, uid: m.uid, named:inv.named,token:m.token,pub: m.pub, role: m.role, label: inv.label || "Player " + m.uid.slice(0, 6), seq: 0, read: 0, ok: false };
        toast("Admission request · open Run");
      }
      if (m.op === "ready") {
        const p = l.peers[m.id];
        p.ok = true;
        if(p.named)delete l.tokens[p.token];
        S.people[p.uid] = p.label;
        names = Object.keys(S.people);
        person = p.uid;
        save();
        sync(p);if(live.slots)sendBox(p,{type:"slots",slots:live.slots});
      }
      if (m.op === "left") delete l.peers[m.id];
      if (m.op === "box") {
        try {
          unpack(m.id, m.data);
        } catch {
          wire({ op: "remove", id: m.id });
        }
        return;
      }
      header();
      if (mode === "Run") $("main").innerHTML = run();
    } catch {
      disconnect("Room data could not be verified.");
    }
  };
}
document.addEventListener("visibilitychange", () => {
  if (live && Date.now() - live.last > 3e4) disconnect("Room expired while this device was asleep.");
});
window.addEventListener("pagehide", () => disconnect());
function sendBox(p, payload) {
  const l = live;
  if (!l || !p) return;
  const json = JSON.stringify(payload), length = Math.ceil(json.length / 23e3);
  if (length > 1400) {
    wire({ op: "remove", id: p.id });
    toast("Over 30 MiB of material. Reduce releases before reconnecting.");
    return;
  }
  const nonceKey = fromHex(p.pub);
  for (let i = 0; i < length; i++) {
    const nonce = rng(24), bytes = enc.encode(JSON.stringify({ seq: ++p.seq, i, length, chunk: json.slice(i * 23e3, (i + 1) * 23e3) }));
    wire({ op: "box", id: p.id, data: hex(nonce) + b64(nacl.box(bytes, nonce, nonceKey, l.keys.secretKey)) });
  }
}
function unpack(k, data) {
  let p = live.peers[k];
  if (!p) return;
  const plain = nacl.box.open(un64(data.slice(48)), fromHex(data.slice(0, 48)), fromHex(p.pub), live.keys.secretKey);
  if (!plain) throw Error();
  const m = JSON.parse(dec.decode(plain));
  if (m.seq !== ++p.read || m.length > 1400 || m.length < 1 || typeof m.chunk !== "string" || m.chunk.length > 23e3 || live.host && m.length !== 1) throw Error();
  if (!m.i) p.parts = [];
  if (m.i !== p.parts.length || m.i >= m.length) throw Error();
  p.parts.push(m.chunk);
  if (m.i + 1 !== m.length) return;
  const msg = JSON.parse(p.parts.join(""));
  p.parts = [];
  if (!live.host) {
    if (msg.type === "views") {
      live.receive = msg.views;
      live.controls = msg.controls;
      sendBox(p, { type: "ack", rev: msg.rev });
    }
    if(msg.type==="receipt"){toast(msg.text);return}
    if(msg.type==="role"&&availableRoles.includes(msg.role))live.role=msg.role
    if (msg.type === "slots") live.poll = msg.slots;
    guestScreen();
    return;
  }
  if (!p.ok) return;
  if (msg.type === "ack" && msg.rev === p.rev) {
    p.ack = time();
    if ($("ack" + p.id)) $("ack" + p.id).textContent = "Received " + p.ack;
    return;
  }
  if (msg.type === "vote" && ["Yes", "No", "Maybe"].includes(msg.vote)) {
    const d = live.slots?.includes(msg.when)&&S.dates.find((d2) => d2.when === msg.when);
    if (d) {
      d.votes[p.uid] = msg.vote;
      save();
      toast("Availability received");sendBox(p,{type:"receipt",text:"Host recorded "+msg.vote});
    }
  }
  if (msg.type === "note" && typeof msg.text === "string" && msg.text.length <= 1500) {
    live.inbox.unshift({ author: p.label, text: msg.text, role: p.role });
    live.inbox.length = Math.min(100, live.inbox.length);
    toast("New submission in Run");sendBox(p,{type:"receipt",text:"Submitted for review"});
  }
  if (msg.type === "reveal" && p.role === "DM" && latest().some((e) => e.group === msg.group && e.delegate && e.state === "Prepared")) change(msg.group, "Released", p.uid);
  if (msg.type === "end" && p.role === "Host") return disconnect("Session ended by delegated host");
  if (mode === "Run") $("main").innerHTML = run();
}
function sync(p) {
  if (!p.ok) return;
  p.rev = uid();
  p.ack = "";
  sendBox(p, { type: "views", rev: p.rev, views: project(p.uid), controls: p.role === "DM" ? latest().filter((e) => e.state === "Prepared" && e.delegate).map((e) => ({ group: e.group, title: e.title })) : [] });
}
function broadcast() {
  if (live?.host) for (let p of Object.values(live.peers)) sync(p);
}
function sendPoll() {
  if (!live?.host) return alert("Start hosting from Run first.");
  live.slots=S.dates.map(d=>d.when);for (let p of Object.values(live.peers)) if (p.ok) sendBox(p, { type: "slots", slots: S.dates.map((d) => d.when) });
  toast("Available times sent");
}
function inviteDialog() {
  modal("Invite to this session", '<p>Leave the email blank for a reusable player link. Email invitations are bound to one account. Both require your approval and expire within four hours or when you stop hosting.</p><form class="stack" onsubmit="event.preventDefault();invite()">' + field("Private label for this seat, optional", "seat") + '<label>Recipient email, optional<input id="addr" type="email"></label><label>Role<select id="role">' + options(availableRoles) + '</select></label><small>Players send notes. Co-DMs propose content. DMs may trigger designated reveals. A delegated host can end the session. You retain control of the source and admission.</small><button class="primary">Create invitation or send email</button><div id="inviteResult"></div></form>' + btn("Revoke all pending links", "clearInvites()", "close", "warn"));
}
function clearInvites() {
  if (!live?.host) return dismiss();
  wire({ op: "clear" });
  live.tokens = {};
  lastLink = "";
  dismiss();
  toast("Pending links revoked");
}
async function invite() {
  const el = $("inviteResult"),token = hex(rng(32));
  try {
    const email = $("addr").value.trim(), role = $("role").value, hostKey = hex(live.keys.publicKey);
    live.tokens[token] = { role, named:!!email, at:Date.now(), label: $("seat").value.trim() };
    el.textContent = "Preparing…";
    try{await (bridgeClient?bridgeInvite:api)("invite", { room: live.room, token, email, role, hostKey })}
    catch(error){if(live)delete live.tokens[token];throw error}
    if(!live)return
    if(email&&mode==="Run")$("main").innerHTML=run()
    if (email) el.textContent = "Invitation accepted by email service.";
    else {
      lastLink = (bridgeClient?cloudOrigin:location.origin) + "/#join/" + live.room + "/" + token + "/" + hostKey;
      el.innerHTML = '<textarea readonly rows="4">' + lastLink + "</textarea>" + btn("Copy invite", "copyLink(lastLink)", "link", "outline");
      if (mode === "Run") $("main").innerHTML = run();
    }
  } catch (e) {
    el.textContent = e.message;
  }
}
async function copyLink(link) {
  try {
    await navigator.clipboard.writeText(link);
    toast("Link copied");
  } catch {
    prompt("Copy link", link);
  }
}
function hostPanel() {
  if (!live?.host) return '<div class="box row between wrap"><div><h3>Live table</h3><small>Access lasts only while you are connected.</small></div>' + btn(me ? "Start hosting" : "Sign in to host", me ? "connect()" : "account()", "run", "primary") + btn("Join session", "pasteLink()", "link", "outline") + "</div>";
  return '<div class="box stack"><div class="row between wrap"><h3>' + esc(live.status) + "</h3>" + (live.room ? btn("Invite", "inviteDialog()", "plus", "primary") : "") + btn("End room", "disconnect()", "close", "warn") + "</div><small>Compare the displayed device code with each guest before admission. Returning seats regain all active grants for that account.</small>" + Object.values(live.peers).map((p) => "<div><b>" + esc(p.label) + "</b> · " + p.role + " · " + p.pub.slice(0, 12) + '<div class="minirow">' + (p.ok ? '<small id="ack' + p.id + '">' + (p.ack ? "Received " + p.ack : "Waiting for receipt") + "</small>" : btn("Admit", "admitSeat('" + p.id + "')", "Person", "primary")) + (p.ok?btn("Role & access","seatAccess('"+p.id+"')","tune","outline"):"") + btn(p.ok ? "Remove" : "Decline", "wire({op:'remove',id:'" + p.id + "'})", "close", "warn") + "</div></div>").join("") + pendingControls() + live.inbox.map((n, i) => '<div class="box"><small>' + esc(n.author) + " · " + esc(n.role) + "</small><p>" + esc(n.text) + "</p>" + btn("Save to " + esc(rec().name), "acceptNote(" + i + ")", "plus", "outline") + "</div>").join("") + "</div>";
}
function acceptNote(i) {
  let n = live.inbox.splice(i, 1)[0];
  checkpoint();
  rec().blocks.push(block("From " + n.author, n.text));
  reindex();
  render();
}
function guestScreen() {
  let l = live;
  if (!l || l.host) return;
  closePeek();
  $("grid").className = "grid single";
  $("left").innerHTML = $("right").innerHTML = "";
  $("head").innerHTML = brand() + '<div class="end">' + btn("Leave", "disconnect()", "close", "outline") + "</div>";
  let views = l.receive.slice().sort((a, b) => Number(b.ref === l.focus) - Number(a.ref === l.focus));
  $("main").innerHTML = '<div class="sheet"><div class="kicker mint">' + esc(l.status) + "</div><h1>" + (l.role ? esc(l.role) + " · Live table" : "Requesting a seat") + "</h1>" + (l.role ? "<p>Only released material appears here. It leaves the screen when the connection ends.</p>" + btn("Private journal", "journal()", "book", "outline") + btn(l.role === "Player" ? "Send note" : "Propose content", "guestNote()", "edit", "outline") + (l.role === "Host" ? btn("End room for everyone", "guestAction({type:'end'})", "close", "warn") : "") + (l.controls || []).map((c) => btn("Reveal " + esc(c.title), 'guestAction({type:"reveal",group:' + Number(c.group) + "})", "eye", "outline")).join("") + l.poll.map((t, i) => '<div class="box">' + esc(new Date(t).toLocaleString()) + '<div class="minirow">' + ["Yes", "Maybe", "No"].map((v) => btn(v, "guestAction({type:'vote',when:live.poll[" + i + "],vote:'" + v + "'})", "", "outline")).join("") + "</div></div>").join("") + '<input style="margin-top:16px" placeholder="Search shared material" aria-label="Search shared material" oninput="filterGuest(this.value)">' + (guestViews(views) || '<div class="box">Waiting for the first reveal.</div>') : "<p>Read the code above to your host.</p>") + "</div>";
}
function filterGuest(q) {
  document.querySelectorAll(".guest").forEach((e) => e.hidden = !norm(e.textContent).includes(norm(q)));
}
function guestNote() {
  let t = prompt("Short note or proposed change for the host, up to 1,500 characters");
  if (t) {
    sendBox(live.peers.host, { type: "note", text: t.slice(0, 1500) });
    toast("Waiting for host receipt");
  }
}
//! Only this projection crosses the live session boundary. No source IDs, tags or hidden siblings.
function latest() {
  return [...new Map(S.history.map((e) => [e.group, e])).values()];
}
function project(who) {
  return latest().filter((e) => e.state === "Released" && e.who.includes(who)).map((e) => ({
    ref: e.ref,
    title: e.title,
    blocks: e.blocks.map((b) => ({ title: b.title, text: b.text, ...b.asset ? { asset: b.asset } : {} }))
  }));
}
function handouts() {
  return project(person).map((h, i) => ({ ...h, name: h.title, type: "Handout", id: i + 1 }));
}
function renderHandout(b) {
  return '<article class="entry"><h3>' + esc(b.title) + "</h3><p>" + esc(b.text) + "</p>" + attachment(b) + "</article>";
}
function seat() {
  let label = prompt("Name a local preview seat. To share online, admit the actual account in Run.");
  if (!label) return;
  let k = "preview-" + uid();
  S.people[k] = label;
  names = Object.keys(S.people);
  person = k;
  save();
  render();
}
function release(group = null) {
  let e = latest().find((x) => x.group === group), r = e ? S.rows.find((x) => x.id === e.page) : rec();
  reviewId = r?.id;
  if (!r)return toast("This source was removed. Withdraw the snapshot or restore its record.");
  if (!r.blocks.length) return modal("No blocks yet", "<p>Write a block first.</p>" + btn("Add block", "editBlock(-1)", "plus", "primary"));
  if (!names.length) return modal("Choose your audience", "<p>Admit a player in Run or create a local seat for previewing handouts. Preview seats never become live accounts.</p>" + btn("Run a session", "dismiss();go(id,'',term,'Run')", "run", "primary") + btn("New preview seat", "dismiss();seat();if(names.length)release()", "Person", "outline"));
  const recipients = names.map((n, i) => '<label class="choice"><input type="checkbox" value="' + n + '" class="recipient" ' + (e?.who.includes(n) ? "checked" : "") + "><span>" + esc(labelFor(n)) + "<br><small>" + esc(n.slice(0, 6)) + " · " + (Object.values(live?.peers || {}).some((p) => p.ok && p.uid === n) ? "Live" : "Offline or preview") + "</small></span></label>").join("");
  const parts = r.blocks.map((b, i) => {
    let prev = e?.blocks.find((x) => x.id === b.id);
    return '<div class="box"><label class="choice"><input type="checkbox" class="pick" ' + (b.k==="DM only"?"disabled data-private=1":prev ? "checked" : "") + "><span>" + esc(b.title) + " · <b>" + esc(b.k) + '</b></span></label><label>Released heading<input id="heading' + i + '" value="' + esc(prev?.title || b.title) + '"></label><label>Released excerpt · remove anything private<textarea rows="3" id="excerpt' + i + '">' + esc(prev?.text ?? b.text) + "</textarea></label>" + (prev ? btn("Use current source text", "loadCurrent(" + i + ")", "edit", "mini outline") : "") + (b.asset ? attachment(b) + '<label class="check"><input type="checkbox" id="send' + i + '">Send this complete original file including metadata</label>' : "") + "</div>";
  }).join("");
  modal(e ? "Amend release" : "Prepare reveal", field("Released page title", "safeTitle", e?.title || r.name) + '<div class="twocol">' + recipients + '</div><div class="row between"><b>Choose blocks</b>' + btn("Select non-private", 'document.querySelectorAll(".pick").forEach(x=>x.checked=!x.dataset.private);$("reviewed").checked=false;$("grantPreview").textContent="" ' , "", "outline") + "</div>" + '<label class="check warn"><input id="explicitPrivate" type="checkbox" onchange="togglePrivate(this)">Allow individual DM-only blocks for this review</label>'+parts+'<button class="outline" onclick="previewGrant()">Preview exact handout</button><div id="grantPreview"></div><label class="check"><input id="delegate" type="checkbox" ' + (e?.delegate ? "checked" : "") + '>Allow admitted DMs to see this prepared title and trigger this reveal</label><label class="check"><input type="checkbox" id="reviewed">I checked every selected heading, excerpt and attachment for spoilers. Recipients could save copies.</label><p class="warn" id="problem"></p><div class="row wrap">' + (e?.state === "Released" ? "" : btn("Prepare only", "commitRelease(" + group + ",false)", "", "outline")) + btn(e?.state === "Released" ? "Apply changes" : "Reveal now", "commitRelease(" + group + ",true)", "eye", "primary") + "</div>");
}
function loadCurrent(i) {
  let b = S.rows.find((r) => r.id === reviewId).blocks[i];
  $('grantPreview').textContent='';$('reviewed').checked=false
  $("heading" + i).value = b.title;
  $("excerpt" + i).value = b.text;
}
function commitRelease(group, active) {
  let who = [...document.querySelectorAll(".recipient:checked")].map((c) => c.value), title = $("safeTitle").value.trim(), r = S.rows.find((r2) => r2.id === reviewId), blocks = [];
  r.blocks.forEach((b, i) => {
    if (document.querySelectorAll(".pick")[i].checked && (b.k!=="DM only"||$("explicitPrivate").checked)) blocks.push({ id: b.id, title: $("heading" + i).value, text: $("excerpt" + i).value, ...$("send" + i)?.checked ? { asset: b.asset } : {} });
  });
  if (!title || !who.length || !blocks.length || !$("reviewed").checked) {
    $("problem").textContent = "Choose a title, audience and blocks, then confirm your review.";
    return;
  }
  if($("explicitPrivate").checked&&!confirm("Review the private excerpts and attachments before sharing. Continue with this selection?"))return
  let entry = { who, title, blocks, page: r.id, group: group || Date.now(), ref: latest().find((x) => x.group === group)?.ref || uid(), delegate: $("delegate").checked, time: time(), actor: me?.uid || "Local owner", state: active ? "Released" : "Prepared" };
  S.history.push(entry);
  save();
  broadcast();
  dismiss();
  person = who[0];
  go(r.id, "", term, "Run");
}
function change(group, state, actor = me?.uid || "Local owner") {
  const e = latest().find((x) => x.group === group);
  if (!e) return;
  S.history.push({ ...e, state, actor, time: time() });
  save();
  broadcast();
  render();
}
function run() {
  return '<div class="sheet"><div class="row between">' + menu() + '<span class="kicker acc">Session desk</span>' + side() + "</div><h1>" + esc(S.name) + "</h1>" + hostPanel() + sessionPanel() + '<div class="box stack"><h3>' + esc(rec().name) + '</h3><div class="minirow">' + btn("Prepare reveal", "release()", "eye", "primary") + btn("Add preview seat", "seat()", "Person", "outline") + btn("Session poll", "poll()", "History", "outline") + btn("Write session note", "editBlock(-1)", "edit", "outline") + '</div></div><h3 style="margin-top:25px">Releases</h3>' + latest().reverse().map((e) => '<div class="box stack"><div class="row between"><span class="kicker mint">' + e.state + "</span><small>" + esc(e.time) + "</small></div><h3>" + esc(e.title) + "</h3><small>" + e.who.map((n) => esc(labelFor(n))).join(", ") + "</small><p>" + e.blocks.map((b) => esc(b.title)).join(" · ") + '</p><div class="minirow">' + (e.state === "Prepared" ? btn("Reveal", "change(" + e.group + ",'Released')", "eye", "primary") : "") + (e.state !== "Withdrawn" ? btn("Amend", "release(" + e.group + ")", "edit", "outline") + btn("Withdraw", "change(" + e.group + ",'Withdrawn')", "close", "warn") : "") + (lastLink && e.state === "Released" ? btn("Copy player invitation to this page", "copyLink(lastLink+'/" + e.ref + "')", "link", "outline") : "") + "</div></div>").join("") + '<details class="box"><summary>Release history</summary>' + [...S.restoredHistory || [], ...S.history].reverse().map((e) => '<details class="foot"><summary>' + esc(e.time) + " · " + esc(e.state) + " · " + esc(e.title) + "</summary><small>By " + esc(e.actor) + " · For " + e.who.map((k) => esc(labelFor(k)) + " (" + esc(k.slice(0, 6)) + ")").join(", ") + "</small>" + e.blocks.map(renderHandout).join("") + "</details>").join("") + "</details></div>";
}
function player() {
  let rs = handouts(), r = rs.find((x) => x.id === id) || rs[0];
  return '<div class="sheet"><div class="row between">' + menu() + '<span class="kicker mint">Owner preview</span>' + side() + '</div><h1>Player view</h1><p>Check exactly which releases each seat can read.</p><div class="minirow foot">' + names.map((n, i) => btn(esc(labelFor(n)), "person=names[" + i + "];render()", "Person", person === n ? "active" : "outline")).join("") + btn("Preview seat", "seat()", "plus", "outline") + "</div>" + (r ? '<div class="foot"><h2>' + esc(r.title) + "</h2>" + r.blocks.map(renderHandout).join("") + "</div>" : '<div class="box">No visible releases yet.</div>') + "</div>";
}
