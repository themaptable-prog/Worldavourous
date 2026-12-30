const cache = "worldavourous-2026.12.30.1";
const paths = ["/", "/storage.js","/desk.js","/studio.js","/atlas.js","/session.js","/studio.css","/art/cover.png", "/setup.css","/setup.js","/install.js","/style.css", "/manifest.webmanifest", "/favicon.ico", "/editor.js", "/vault.js", "/world.js", "/start.js", "/live.js", "/nacl-fast.min.js", ...["Tideglass", "Willowreach", "Sunroad", "Nightfall"].map((n) => "/art/" + n + ".webp"), ...[64, 180, 192, 512].map((n) => "/art/moon-" + n + ".png")];
const root=new URL(self.registration.scope)
const prefix=cache+"@"+root.pathname
const assets=paths.map(p=>new URL(p.slice(1),root).href)
self.addEventListener("install", (e) => e.waitUntil(caches.open(prefix).then((c) => c.addAll(assets))));
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (let k of await caches.keys()) if (k.startsWith("worldavourous-") && k.endsWith("@"+root.pathname) && k !== prefix || root.pathname==="/"&&k==="worldavourous-2026.12.28.2") await caches.delete(k);
  await clients.claim();
})()));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  u.search=""
  u.hash=""
  if(u.pathname===root.pathname+"index.html")u.pathname=root.pathname
  if (u.origin === location.origin && e.request.method === "GET" && assets.includes(u.href)) e.respondWith(caches.open(prefix).then(async (c) => await c.match(u.href) || fetch(e.request)));
});
