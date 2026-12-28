function brand() {
  return '<div class="logo row"><img src="./art/moon-64.png" alt="">Worldavourous</div>';
}
function header() {
  document.body.dataset.t = V.theme;
  $("head").innerHTML = brand() + "<nav>" + ["Build", "Studio", "Atlas", "Workshop", "Run", "Player"].map((k, i) => btn(k, "go(id,'',term,'" + k + "')", ["book", "link", "Place", "work", "run", "eye"][i], mode === k ? "here" : "")).join("") + '</nav><div class="row end"><span class="status" title="Open storage and backups" onclick="libraryView()" id="vaultState">' + (live ? "Live room" : "On device") + "</span>"+ (lockSalt?btn("","lockNow()","lock","outline","Lock local library"):"") + appSettingsLink() + btn("", "appearance()", "palette", "outline", "Appearance") + btn("", "libraryView()", "book", "outline", "Universes & backups") + btn("", "account()", "Person", "outline", "Account & devices") + "</div>";
}
function splash(title, caption) {
  return '<div class="brandCard" style="background-image:linear-gradient(90deg,#04111ae0,transparent 85%),linear-gradient(0deg,#06111d9c,transparent),url(' + covers[themeArt[V.theme]] + ')"><div><h2>' + esc(title) + "</h2><p>" + esc(caption) + "</p></div></div>";
}
function appearance() {
  modal("Appearance", splash("Worldavourous", themeArt[V.theme]) + '<div class="twocol">' + Object.entries(themeArt).map(([t, n]) => btn('<div><img style="width:100%;border-radius:6px" alt="" src="' + covers[n] + '"><br>' + t + " · " + n + "</div>", "theme('" + t + "')", "", t === V.theme ? "active" : "outline")).join("") + "</div>" + btn("Done", "dismiss()", "", "primary"));
}
function theme(t) {
  V.theme = t;
  document.body.dataset.t = t;
  if (S) {
    S.theme = t;
    S.cover = themeArt[t];
    render();
  } else welcome();
  save();
  appearance();
}
function integrations() {
  modal("Connected tools", "<p>These integrations are planned for later development. No external service is connected.</p>" + ["TableVeil · Encounters", "D&D Beyond · Characters", "Wizards · Compendium and rules"].map((v) => '<div class="box"><h3>' + v + "</h3><small>Coming later</small></div>").join(""));
}
function welcome() {
  $("grid").className = "grid single";
  document.body.dataset.t = V.theme;
  $("head").innerHTML = brand() + '<div class="end row">'+ (lockSalt?btn("","lockNow()","lock","outline","Lock local library"):"") + appSettingsLink() + btn("", "appearance()", "palette", "outline", "Appearance") + btn("", "account()", "Person", "outline", "Account") + "</div>";
  $("left").innerHTML = $("right").innerHTML = "";
  $("main").innerHTML = '<div class="welcome stack">' + splash("Your universe", "Write a world, follow its connections and reveal it at the table.") + '<div class="row wrap">' + btn("Create universe", "askWorld()", "plus", "primary") + btn("Open sample world", "newWorld('The Salt Coast',true)", "book", "outline") + btn("Join a session", "pasteLink()", "link", "outline") + '</div><div class="split"><div class="box stack"><h3>Worlds on this device</h3><p>Work offline after the first load. Export encrypted backups before clearing browser data.</p>' + btn("Open or restore", "libraryView()", "book", "outline") + '</div><div class="box stack"><h3>Play together</h3><p>Sign in to host, invite people and join a live table. Local writing needs no account.</p>' + btn(me ? "Manage account" : "Register or sign in", "account()", "Person", "outline") + "</div></div>" + btn("Connected tools", "integrations()", "link", "mint") + "</div>";
}
function route(push = true) {
  if (!S || live && !live.host) return;
  const h = "#/u/" + S.uid + "/" + mode + "/" + id + "/" + encodeURIComponent(mode==="Player"?"":term) + "/" + focusBlock + routeExtra();
  if (h !== location.hash) history[push ? "pushState" : "replaceState"](null, "", h);
}
function restore() {
  if (live && !live.host) return;
  let a = location.hash.split("/");
  if (a[1] === "u" && V.worlds.some((w) => w.uid === a[2])) {
    if (!S || S.uid !== a[2]) pickWorld(a[2], V.active !== a[2]);
    mode = ["Build", "Workshop", "Player", "Atlas", "Run", "Studio"].includes(a[3]) ? a[3] : "Build";
    id = mode === "Player" && Number.isSafeInteger(+a[4]) ? +a[4] : S.rows.some((r) => r.id === +a[4]) ? +a[4] : S.rows[0].id;
    try {
      term = decodeURIComponent(a[5] || "").slice(0, 100);
    } catch {
      term = "";
    }
    focusBlock = /^(b[0-9-]+|top|x[a-f0-9]{32})$/.test(a[6]) ? a[6] : "";
    restoreExtra(a[7]);route(false);
    render();afterRoute();
  } else if (V.active) pickWorld(V.active, false);
  else welcome();
}
async function start() {
  if(relayWindow())return
  const h = location.hash, action = /^#(join|verify)\//.test(h);
  if (action) history.replaceState(null, "", baseURL.pathname);
  await initVault();
  if (action) {
    await identity();
    welcome();
    special(h);
  } else {
    const query=new URLSearchParams(location.search)
    const explicit=query.has("setup")
    const established=V.active||V.worlds.length>0||inApp()||installed()||query.has("home")||h.startsWith("#/u/")
    if(!explicit&&!query.has("home")&&!h&&!isLocal&&localStorage.getItem(localPrefs+".launch")==="local"){
      const online=await statusAt(0)
      if(online?.running){location.replace(endpoint()+"?home");return}
    }
    if(explicit||!established)showSetup()
    else restore()
    identity().then(() => {
      if(!live&&S&&!$("grid").classList.contains("portal"))header();else if(me&&!explicit&&!established)openHome();
    });
  }
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => fault("Offline installation is unavailable in this browser."));
  window.onhashchange = () => {
    if (/^#(join|verify)\//.test(location.hash)) {
      let v = location.hash;
      history.replaceState(null, "", baseURL.pathname);
      special(v);
    } else if(new URLSearchParams(location.search).has("setup"))showSetup();else restore();
  };
}
start().catch((e) => fault("Unable to open local storage. " + e.message));
//! Completing the email in another tab must not overwrite an open editor.
window.addEventListener("storage", async (e) => {
  if (e.key === "wv-pending" && e.newValue === null) {
    await identity();
    if (me && !live) {
      if(S&&!$("grid").classList.contains("portal"))header();
      if ($("mailStatus")) dismiss();
      toast("This browser is signed in");
    }
  }
});
