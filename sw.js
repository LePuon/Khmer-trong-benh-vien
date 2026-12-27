/* Lưu bài học vào máy để dùng khi không có mạng. Danh sách tệp kèm mã kiểm tra do bước đóng gói tạo ra.
   Giọng đọc chia thành nhiều phần nhỏ, trang tự tải và lưu riêng (xem app.js), nên thiếu giọng vẫn học được. */
const VERSION = "54c838ec64", PREFIX = "tieng-khmer-", CACHE = PREFIX + VERSION, VOICE = "giong-khmer";
const FILES = {"index.html": "e649b1e04130aaad", "app.js": "363490ae8c05e3b8", "data.js": "24c302dbf54803bb", "font-bvp-latin-400.woff2": "c031bd00a5ee0ea0", "font-bvp-latin-500.woff2": "999e2176edd43713", "font-bvp-latin-700.woff2": "3147ee83edbcaaaf", "font-bvp-latin-800.woff2": "33c7e807fc375206", "font-bvp-latin-ext-400.woff2": "52c25e1d12a9b46f", "font-bvp-latin-ext-500.woff2": "795b6fc2c3d3b9aa", "font-bvp-latin-ext-700.woff2": "9df7474a72514642", "font-bvp-latin-ext-800.woff2": "e4e1da11eb18dc8d", "font-bvp-vietnamese-400.woff2": "4f87b81e5b91569f", "font-bvp-vietnamese-500.woff2": "5b840aac62734c85", "font-bvp-vietnamese-700.woff2": "7e607bff9046f811", "font-bvp-vietnamese-800.woff2": "de9302b062bddd68", "font-km-khmer-400.woff2": "cc2f58b2db4db7ac", "font-km-khmer-600.woff2": "6ab931876f1dd81e", "font-km-latin-400.woff2": "3a4dceb59b3d1e1b", "font-km-latin-600.woff2": "7e1bc8f6a50753ba", "fonts.css": "01e13c9b7a1ed472", "giong.json": "636f748181c23671", "icon-180.png": "ab397527a37876d8", "icon-192.png": "4053e90b00335d0c", "icon-512.png": "15d8bc89dfa80c48", "icon-maskable.png": "f5ef5319e38b3520", "manifest.webmanifest": "8dc03b32c8d93e94", "offline.js": "7ebc15e587bb7e01"};
const NAMES = Object.keys(FILES);
/* đọc bằng arrayBuffer: có trình duyệt báo lỗi khi gọi blob() với tệp trên 15 MB */
const sum = async b => [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 16);
const keep = async (c, f, r, b) => { await c.put(f, new Response(b, {headers: {"content-type": r.headers.get("content-type") || "application/octet-stream"}})); };
/* Tệp nào không đổi thì chép từ bản đã lưu, chỉ tải tệp mới. Mất mạng giữa chừng thì lần sau tải tiếp phần còn thiếu. */
async function get(c, olds, f) {
  for (const o of olds) {
    const r = await o.match(f); if (!r) continue;
    const b = await r.arrayBuffer();
    if (await sum(b) === FILES[f]) { if (o !== c) await keep(c, f, r, b); return; }
  }
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(f + "?v=" + FILES[f] + (i ? "." + i : ""), {cache: "no-store"});
      if (!r.ok) throw new Error(f + " " + r.status);
      const b = await r.arrayBuffer();
      if (await sum(b) !== FILES[f]) throw new Error(f + " chưa đúng bản");
      await keep(c, f, r, b); return;
    } catch (e) { if (i >= 4) throw e; await new Promise(d => setTimeout(d, 1500 * (i + 1))); }
  }
}
const parts = async c => { const r = await c.match("giong.json"); return r ? (await r.json()).parts : []; };
/* Bản trước lưu giọng thành một tệp lớn: cắt ra dùng lại, khỏi tải lần nữa */
async function reuse(c, olds) {
  for (const o of olds) {
    const r = await o.match("giong.mp3"); if (!r) continue;
    const all = await r.arrayBuffer(), v = await caches.open(VOICE); let at = 0;
    for (const [f, n] of await parts(c)) {
      const b = all.slice(at, at += n);
      if (b.byteLength === n && f.includes(await sum(b)) && !await v.match(f)) await v.put(f, new Response(b, {headers: {"content-type": "audio/mpeg"}}));
    }
    return;
  }
}
self.addEventListener("install", e => e.waitUntil((async () => {
  const c = await caches.open(CACHE), olds = [c];
  for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE) olds.push(await caches.open(k));
  const res = await Promise.allSettled(NAMES.map(f => get(c, olds, f)));
  const bad = res.find(r => r.status === "rejected"); if (bad) throw bad.reason;
  await reuse(c, olds).catch(() => {});
  await self.skipWaiting();
})()));
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE) await caches.delete(k);
  try {
    const want = new Set((await parts(await caches.open(CACHE))).map(p => p[0])), v = await caches.open(VOICE);
    for (const q of await v.keys()) if (!want.has(q.url.split("/").pop())) await v.delete(q);
  } catch (err) {}
  await self.clients.claim();
})()));
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || !r.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = (r.url.split(/[?#]/)[0] === self.registration.scope && await c.match("index.html")) || await c.match(r, {ignoreSearch: true});
    if (hit) return hit;
    try { return await fetch(r); }
    catch (err) { return r.mode === "navigate" ? (await c.match("index.html")) || Response.error() : Response.error(); }
  })());
});
self.addEventListener("message", e => { if (e.data === "check" && e.source) e.waitUntil((async () => { const c = await caches.open(CACHE); let n = 0; for (const f of NAMES) if (await c.match(f)) n++; e.source.postMessage({ready: n === NAMES.length, n, total: NAMES.length}); })()); });
