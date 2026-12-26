/* Lưu toàn bộ trang vào máy để dùng khi không có mạng. Đổi nội dung thì phải đổi VERSION. */
const VERSION = "6c3badf9c4", PREFIX = "tieng-khmer-", CACHE = PREFIX + VERSION;
const FILES = ["./", "index.html", "app.js", "data.js", "font-bvp-latin-400.woff2", "font-bvp-latin-500.woff2", "font-bvp-latin-700.woff2", "font-bvp-latin-800.woff2", "font-bvp-latin-ext-400.woff2", "font-bvp-latin-ext-500.woff2", "font-bvp-latin-ext-700.woff2", "font-bvp-latin-ext-800.woff2", "font-bvp-vietnamese-400.woff2", "font-bvp-vietnamese-500.woff2", "font-bvp-vietnamese-700.woff2", "font-bvp-vietnamese-800.woff2", "font-km-khmer-400.woff2", "font-km-khmer-600.woff2", "font-km-latin-400.woff2", "font-km-latin-600.woff2", "fonts.css", "giong.json", "giong.mp3", "icon-180.png", "icon-192.png", "icon-512.png", "icon-maskable.png", "manifest.webmanifest", "offline.js"];
self.addEventListener("install", e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await c.addAll(FILES.map(f => new Request(f, {cache: "reload"})));
  await self.skipWaiting();
})()));
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || !r.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(r, {ignoreSearch: true});
    if (hit) return hit;
    try { return await fetch(r); }
    catch (err) { return r.mode === "navigate" ? (await c.match("index.html")) || Response.error() : Response.error(); }
  })());
});
self.addEventListener("message", e => { if (e.data === "check" && e.source) e.waitUntil((async () => { const c = await caches.open(CACHE); let n = 0; for (const f of FILES) if (await c.match(f)) n++; e.source.postMessage({ready: n === FILES.length, n, total: FILES.length}); })()); });
