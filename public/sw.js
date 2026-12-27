const cache = "worldavourous-2026.12.28.2";
const paths = ["/", "/style.css", "/manifest.webmanifest", "/favicon.ico", "/editor.js", "/vault.js", "/world.js", "/start.js", "/live.js", "/nacl-fast.min.js", ...["Tideglass", "Willowreach", "Sunroad", "Nightfall"].map((n) => "/art/" + n + ".webp"), ...[64, 180, 192, 512].map((n) => "/art/moon-" + n + ".png")];
self.addEventListener("install", (e) => e.waitUntil(caches.open(cache).then((c) => c.addAll(paths))));
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (let k of await caches.keys()) if (k.startsWith("worldavourous-") && k !== cache) await caches.delete(k);
  await clients.claim();
})()));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (u.origin === location.origin && e.request.method === "GET" && paths.includes(u.pathname)) e.respondWith(caches.open(cache).then(async (c) => await c.match(u.pathname) || fetch(e.request)));
});
