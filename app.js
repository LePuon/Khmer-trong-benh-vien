{
/* ---------- tiện ích ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const strip = s => String(s ?? "").replace(/\|/g, "");
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, n) => shuffle(a).slice(0, n);
const ymd = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const today = () => ymd(new Date());
const pct = x => Math.round((x || 0) * 100) + "%";
const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>';
const playBtn = (km, label) => `<button class="play" data-say="${esc(strip(km))}" aria-label="${esc(label || "Nghe")}">${ICON}</button>`;
const SKN = {doc:"Đọc chữ", nghe:"Nghe hiểu", tuvung:"Từ vựng", nguphap:"Ngữ pháp", giaotiep:"Phản xạ giao tiếp", viet:"Viết, ghép chữ"};
const SKMODE = {doc:"read", nghe:"listen", tuvung:"mix", nguphap:"order", giaotiep:"reflex", viet:"build"};
const LEVELS = [[0,"Pre-A1","mới bắt đầu"],[12,"A1.1","sơ cấp 1"],[25,"A1.2","sơ cấp 2"],[40,"A2.1","tiền trung cấp 1"],[55,"A2.2","tiền trung cấp 2"],[70,"B1.1","trung cấp 1"],[85,"B1.2","trung cấp 2"]];
let toastT;
function toast(m) { const t = $("#toast"); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 4200); }

/* ---------- dữ liệu người học ---------- */
const KEY = "khmer-hospital-v1";
const blank = () => ({v:1, updated:0, lessons:{}, m:{}, sk:{}, log:[], study:{}, assess:[], settings:{days:[1,3,5], minutes:20, rate:0.85}, started:today()});
let S = blank();
try { const j = JSON.parse(localStorage.getItem(KEY) || "null"); if (j && j.v === 1) S = Object.assign(blank(), j); } catch (e) {}
S.settings = Object.assign(blank().settings, S.settings || {});
const setSync = t => { $("#sync").textContent = t; };
function localSave() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { setSync("Máy không cho lưu tiến độ"); } }
function save() { S.updated = Date.now(); localSave(); }

/* ---------- nội dung ---------- */
let ITEMS = [], IDX = {};
const lessonOf = id => LESSONS.find(l => l.id === id);
const readySet = () => new Set(LESSONS.map(l => l.id));
const lessonNo = id => CUR.findIndex(c => c.id === id) + 1;
function buildIndex() {
  ITEMS = []; IDX = {};
  for (const L of LESSONS) for (const p of L.parts) {
    if (p.kind === "vocab") for (const it of p.items) add({key: it[0], km: it[0], rom: it[1], vn: it[2], vi: it[3], les: L.id, type: /\s/.test(it[1].trim()) ? "p" : "w"});
    if (p.kind === "dialog") for (const ln of p.lines) add({key: strip(ln[1]), km: strip(ln[1]), raw: ln[1], rom: ln[2], vn: "", vi: ln[3], les: L.id, type: "s", spk: ln[0]});
  }
  function add(it) { if (!it.km || IDX[it.key]) return; IDX[it.key] = it; ITEMS.push(it); }
  for (const c of CONS) IDX["c:" + c[0]] = {key: "c:" + c[0], km: c[0], rom: c[1], vn: c[2], vi: "phụ âm nhóm " + c[3], les: "l01", type: "c"};
}
const studied = () => Object.keys(S.lessons).filter(id => S.lessons[id] && Object.keys(S.lessons[id].p || {}).length);
function poolLessons() { const s = studied().filter(id => lessonOf(id)); return s.length ? s : ["l01", "l05"].filter(id => lessonOf(id)); }
const itemsIn = ids => ITEMS.filter(it => ids.includes(it.les));
function pairsIn(ids) {
  const out = [];
  for (const id of ids) { const L = lessonOf(id); if (!L) continue;
    for (const p of L.parts) if (p.kind === "dialog") for (let i = 0; i + 1 < p.lines.length; i++) if (p.lines[i][0] !== p.lines[i + 1][0]) out.push([p.lines[i], p.lines[i + 1]]); }
  return out;
}
function exIn(ids) { const out = []; for (const id of ids) { const L = lessonOf(id); if (L) for (const p of L.parts) if (p.kind === "grammar") for (const e of p.ex || []) out.push(e); } return out; }
const mast = k => (S.m[k] && S.m[k].n) ? S.m[k].s : null;
function weightedPick(items, n) {
  return items.map(it => { const m = mast(it.key); const w = m === null ? 2 : 1 + (1 - m) * 3; return [Math.random() ** (1 / w), it]; }).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
}

/* ---------- ghi nhận kết quả ---------- */
function record(key, skill, ok) {
  if (key) { const m = S.m[key] || (S.m[key] = {s: 0, n: 0}); m.s = ok ? m.s + (1 - m.s) * 0.4 : m.s * 0.5; if (!ok) m.w = (m.w || 0) + 1; m.s = Math.round(m.s * 1000) / 1000; m.n++; m.t = Date.now(); }
  if (skill) { const a = S.sk[skill] || (S.sk[skill] = []); a.push(ok ? 1 : 0); if (a.length > 30) a.splice(0, a.length - 30); }
  S.log.push([Date.now(), skill || "", ok ? 1 : 0]); if (S.log.length > 300) S.log.splice(0, S.log.length - 300);
  if (!S.study[today()]) S.study[today()] = 0.5;
  save();
}
function skillScore(s) { const a = S.sk[s] || []; if (a.length < 5) return null; let t = 0, w = 0; a.forEach((v, i) => { const k = 1 + i / a.length; t += v * k; w += k; }); return t / w; }
function lessonMastery(id) { const ks = ITEMS.filter(i => i.les === id).map(i => mast(i.key)).filter(v => v !== null); return ks.length ? ks.reduce((a, b) => a + b, 0) / ks.length : null; }
function levelInfo() {
  /* mỗi giai đoạn chiếm một phần điểm cố định, nên thêm bài không làm tụt trình độ */
  const W = [4, 8, 8, 8], sum = [0, 0, 0, 0], cnt = [0, 0, 0, 0];
  for (const c of CUR) { cnt[c.st]++; const r = S.lessons[c.id]; if (r && r.done) { const lm = lessonMastery(c.id); sum[c.st] += 0.5 + 0.5 * (lm ?? r.best ?? 0.7); } }
  const score = Math.round(100 * W.reduce((t, w, k) => t + (cnt[k] ? w * sum[k] / cnt[k] : 0), 0) / 28);
  let i = 0; LEVELS.forEach((l, k) => { if (score >= l[0]) i = k; });
  const next = LEVELS[i + 1];
  return {score, code: LEVELS[i][1], name: LEVELS[i][2], next: next ? next[1] : null, need: next ? next[0] - score : 0};
}
function weakItems(n) { return Object.entries(S.m).filter(([k, v]) => v.w > 0 && v.s < 0.6 && IDX[k]).sort((a, b) => a[1].s - b[1].s).slice(0, n).map(([k]) => IDX[k]); }
function onPartDone(L, idx, sc) {
  const r = S.lessons[L.id] || (S.lessons[L.id] = {p: {}, best: 0, done: false});
  r.p[idx] = Math.max(r.p[idx] || 0, Math.round(sc * 100) / 100);
  const vals = L.parts.map((_, i) => r.p[i]);
  if (vals.every(v => v !== undefined)) { const avg = vals.reduce((a, b) => a + b, 0) / vals.length; r.best = Math.max(r.best || 0, Math.round(avg * 100) / 100); if (avg >= 0.7 && !r.done) { r.done = true; r.d = today(); toast("Hoàn thành bài " + lessonNo(L.id) + "!"); } }
  save();
}

/* ---------- âm thanh: giọng Khmer có sẵn trên máy ---------- */
const AU = {v: null, idx: null, parts: [], blob: [], load: [], saved: new Set(), el: null, url: null};
const hasVoice = () => !!(AU.idx || AU.v);
const inPack = t => { const at = AU.idx && AU.idx[strip(t).replace(/＿/g, " ").replace(/\s+/g, " ").trim()]; return at && (AU.blob[at[0]] || navigator.onLine) ? at : null; };
/* máy đọc được câu này không: có trong âm thanh kèm sẵn, hoặc máy có giọng Khmer */
const canSay = t => !!(AU.v || inPack(t));
/* Giọng đọc nằm trong nhiều phần nhỏ. Lấy một phần: có trong máy thì dùng, chưa có thì tải rồi cất vào máy. */
function loadPart(i) {
  return AU.load[i] = AU.load[i] || (async () => {
    const [f, n] = AU.parts[i], box = window.caches ? await caches.open("giong-khmer").catch(() => null) : null;
    const old = box && await box.match(f);
    if (old) { const b = await old.blob(); if (b.size === n) { AU.saved.add(i); return AU.blob[i] = b; } }
    const r = await fetch(f, {cache: "no-store"}); if (!r.ok) throw new Error(f + " " + r.status);
    const b = await r.arrayBuffer();
    if (b.byteLength !== n || (window.crypto && crypto.subtle && !f.includes([...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 16)))) throw new Error(f + " tải chưa đủ");
    AU.blob[i] = new Blob([b], {type: "audio/mpeg"});
    if (box) await box.put(f, new Response(b, {headers: {"content-type": "audio/mpeg"}})).then(() => AU.saved.add(i), () => { AU.full = true; });
    return AU.blob[i];
  })().finally(() => { AU.load[i] = null; });
}
function packState(state) { window.GIONG = {n: AU.saved.size, total: AU.parts.length, state}; dispatchEvent(new CustomEvent("giong", {detail: window.GIONG})); }
/* Tải lần lượt các phần còn thiếu, hai phần một lúc, mỗi phần thử tối đa 4 lần */
async function fillPack() {
  if (AU.busy || !AU.parts.length || !window.caches) return;
  if (!navigator.onLine) return packState("dung");
  AU.busy = true; AU.full = false; packState("tai");
  const todo = AU.parts.map((p, i) => i).filter(i => !AU.saved.has(i));
  const run = async () => {
    for (let i; !AU.full && (i = todo.shift()) !== undefined;) {
      for (let k = 0; k < 4; k++) {
        try { await loadPart(i); break; } catch (e) { if (k < 3) await new Promise(d => setTimeout(d, 1500 * (k + 1))); }
      }
      packState("tai");
    }
  };
  await Promise.all([run(), run()]);
  AU.busy = false; packState(AU.saved.size === AU.parts.length ? "du" : AU.full ? "day" : "dung");
}
async function initPack() {
  try {
    const r = await fetch("giong.json"); if (!r.ok) throw 0;
    const g = await r.json(); AU.parts = g.parts; AU.el = new Audio(); AU.idx = g.idx;
    const box = window.caches && await caches.open("giong-khmer").catch(() => null);
    if (box) await Promise.all(g.parts.map(async (p, i) => { const m = await box.match(p[0]); if (!m) return; const b = await m.blob(); if (b.size === p[1]) { AU.blob[i] = b; AU.saved.add(i); } }));
    audioNote(); if (TAB === "practice") render.practice();
    if (AU.saved.size === AU.parts.length) return packState("du");
    /* cho bài học lưu xong trước rồi mới tải giọng */
    packState(navigator.onLine ? "tai" : "dung");
    if (navigator.serviceWorker) await Promise.race([navigator.serviceWorker.ready, new Promise(d => setTimeout(d, 15000))]);
    fillPack();
    for (const e of ["online", "giong-tiep"]) addEventListener(e, () => { if (AU.saved.size < AU.parts.length) fillPack(); });
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && !AU.full && AU.saved.size < AU.parts.length) fillPack(); });
  } catch (e) { audioNote(); }
}
function playPack(at) {
  if (AU.blob[at[0]]) return playBlob(AU.blob[at[0]], at);
  return new Promise(done => {
    if (AU.stop) AU.stop();
    let live = true; const end = () => { live = false; if (AU.stop === end) AU.stop = null; done(); };
    AU.stop = end;
    loadPart(at[0]).then(b => { if (!live) return; AU.stop = null; playBlob(b, at).then(done); }, () => { if (!live) return; end(); toast("Âm thanh câu này chưa tải được. Kiểm tra mạng rồi thử lại."); });
  });
}
function playBlob(buf, at) {
  return new Promise(done => {
    const el = AU.el; if (AU.stop) AU.stop();
    if (AU.url) URL.revokeObjectURL(AU.url);
    AU.url = URL.createObjectURL(buf.slice(at[1], at[1] + at[2], "audio/mpeg"));
    const end = () => { clearTimeout(t); el.onended = el.onerror = null; if (AU.stop === end) AU.stop = null; done(); }, t = setTimeout(end, 30000);
    AU.stop = end; el.onended = end; el.onerror = () => { end(); toast("Chưa phát được âm thanh. Hãy đọc theo phiên âm."); };
    el.src = AU.url; el.defaultPlaybackRate = el.playbackRate = ({"0.7": 0.75, "0.85": 0.9, "1": 1})[S.settings.rate] || 0.9; el.preservesPitch = true;
    el.play().catch(e => { if (AU.stop !== end) return; end(); if (e.name === "NotAllowedError") toast("Bấm nút loa để nghe."); });
  });
}
function initAudio() {
  if (!("speechSynthesis" in window)) { audioNote(); return; }
  const f = () => {
    try { const vs = speechSynthesis.getVoices().filter(v => /^(km|khm)([-_]|$)/i.test(v.lang)); AU.v = vs.find(v => v.localService) || vs[0] || null; } catch (e) {}
    audioNote(); if (TAB === "practice") render.practice();
  };
  f(); try { speechSynthesis.addEventListener("voiceschanged", f); } catch (e) {}
}
function say(text) {
  text = strip(text).replace(/＿/g, " ");
  if (!text) return Promise.resolve();
  const at = inPack(text);
  if (at && !(S.settings.voice === "may" && AU.v)) return playPack(at);
  if (AU.stop) { AU.el.pause(); AU.stop(); }
  if (!AU.v) { toast(AU.idx ? "Câu này chưa có âm thanh trên máy này. Hãy đọc theo phiên âm." : "Máy này chưa có giọng đọc tiếng Khmer. Hãy đọc theo phiên âm, hoặc xem mục Âm thanh ở Trang chính."); return Promise.resolve(); }
  return new Promise(done => {
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      AU.u = u; u.voice = AU.v; u.lang = AU.v.lang; u.rate = +S.settings.rate || 0.85;
      const t = setTimeout(done, 20000), end = () => { clearTimeout(t); done(); };
      u.onend = end;
      u.onerror = e => { end(); if (e.error !== "canceled" && e.error !== "interrupted") toast(AU.v.localService ? "Chưa phát được âm thanh. Hãy đọc theo phiên âm." : "Giọng đọc này cần có mạng. Hãy đọc theo phiên âm."); };
      speechSynthesis.speak(u);
    } catch (e) { done(); }
  });
}
function audioNote() {
  const el = $("#a-status"); if (!el) return;
  $("#a-pick").hidden = !(AU.idx && AU.v); $("#a-mode").value = S.settings.voice === "may" ? "may" : "kem";
  if (AU.idx && !(S.settings.voice === "may" && AU.v)) { el.textContent = "Đang dùng giọng Khmer kèm sẵn cho các bài đến A2. " + (AU.v ? "Các bài B1 đọc bằng giọng Khmer của máy (" + AU.v.name + ")" + (AU.v.localService ? "." : ", cần có mạng lúc nghe.") : "Máy này chưa có giọng Khmer, nên các bài B1 hãy đọc theo phiên âm."); return; }
  el.textContent = AU.v ? "Máy có giọng Khmer (" + AU.v.name + ")." + (AU.v.localService ? "" : " Giọng này cần có mạng lúc nghe.") : "Máy này chưa có giọng đọc tiếng Khmer.";
}
/* Máy không có giọng Khmer: câu hỏi nghe đổi sang đọc phiên âm */
function noVoiceQ(q) {
  if (!q.audio || canSay(q.audio) || !q.fb) return q;
  if (q.type === "shadow") return Object.assign({}, q, {silent: true});
  if (!q.listen) return q;
  return q.type === "mcq" ? Object.assign({}, q, {listen: false, p: "Đọc phiên âm và chọn nghĩa đúng", rom: q.fb.rom, audio: null, skill: "tuvung"}) : Object.assign({}, q, {listen: false, skill: "viet"});
}
document.addEventListener("click", e => { const b = e.target.closest("[data-say]"); if (b) { e.stopPropagation(); say(b.dataset.say); } }, true);

/* ---------- tạo câu hỏi ---------- */
const ini = c => c[1] === "â" ? "ʼ" : c[1].replace(/[âô]$/, "");
const units = km => { const out = [], a = Array.from(strip(km).replace(/[\s។?!,.៖]/g, "")); for (let i = 0; i < a.length; i++) { if (a[i] === "\u17D2" && a[i + 1]) { out.push(a[i] + a[i + 1]); i++; } else out.push(a[i]); } return out; };
const isMark = u => { const n = u.codePointAt(0); return (n >= 0x17B4 && n <= 0x17D3) || n === 0x17DD; };
const showU = u => isMark(u) ? "\u25CC" + u : u;
function distinct(correct, cands, n) { const out = [], seen = new Set([correct]); for (const c of shuffle(cands)) { if (!seen.has(c)) { seen.add(c); out.push(c); } if (out.length >= n) break; } return out; }
function mcq(o, correct, wrongs) { const opts = shuffle([correct, ...wrongs]); return Object.assign(o, {type: "mcq", opts, a: opts.indexOf(correct)}); }
const poolOf = (it, pool) => { const same = pool.filter(x => x.type === it.type && x.key !== it.key); return same.length >= 3 ? same : ITEMS.filter(x => x.key !== it.key && (it.type === "s" ? x.type === "s" : x.type !== "s")); };
const qKm2Vi = (it, pool) => mcq({p: "Câu này nghĩa là gì?", km: it.km, audio: it.km, skill: "tuvung", key: it.key, fb: it}, it.vi, distinct(it.vi, poolOf(it, pool).map(x => x.vi), 3));
const qVi2Km = (it, pool, skill) => mcq({p: "Chọn tiếng Khmer cho: “" + it.vi + "”", optKm: true, skill: skill || "tuvung", key: it.key, fb: it}, it.km, distinct(it.km, poolOf(it, pool).map(x => x.km), 3));
const qListen = (it, pool) => mcq({p: "Nghe và chọn nghĩa đúng", listen: true, audio: it.km, skill: "nghe", key: it.key, fb: it}, it.vi, distinct(it.vi, poolOf(it, pool).map(x => x.vi), 3));
const qReadWord = (it, pool) => mcq({p: "Từ này đọc là gì?", km: it.km, skill: "doc", key: it.key, fb: it}, it.rom, distinct(it.rom, poolOf(it, pool).map(x => x.rom), 3));
function qReply(pair, pairs) {
  const [a, b] = pair, item = IDX[strip(b[1])];
  return mcq({p: (SPK[a[0]] || a[0]) + " nói câu này. Câu đáp phù hợp là?", km: strip(a[1]), audio: a[1], sub: a[2], optKm: true, skill: "giaotiep", key: item ? item.key : null, fb: item, explain: "Nghĩa câu hỏi: " + a[3]},
    strip(b[1]), distinct(strip(b[1]), pairs.filter(p => p !== pair).map(p => strip(p[1][1])), 3));
}
function qOrder(tokens, vi, key) { const t = tokens.map(x => x.replace(/[។?!]/g, "").trim()).filter(Boolean); if (t.length < 2) return null; return {type: "order", tokens: t, vi, skill: "nguphap", key: key || null, fb: IDX[key] || null}; }
const tokensOf = raw => strip(raw.replace(/\s+/g, "|")).length ? raw.split(/[|\s]+/).filter(Boolean) : [];
function qFromEx(e) {
  if (e[0] === "o") return qOrder(e[1].split("|"), e[2], null);
  if (e[0] === "f") { const opts = e[2].slice(), right = opts[e[3]]; return {type: "mcq", p: "Điền vào chỗ trống", km: e[1], sub: e[4], optKm: true, opts: shuffle(opts), a: -1, right, skill: "nguphap", key: null, explain: e[1].replace("＿", right) + " · " + e[4]}; }
  return null;
}
function qLetter() { const c = CONS[Math.random() * CONS.length | 0]; return mcq({p: "Phụ âm này đọc là gì?", km: c[0], audio: c[0], skill: "doc", key: "c:" + c[0], explain: c[0] + " đọc " + c[1] + " (kiểu Việt: " + c[2] + "), nhóm " + c[3] + "."}, c[1], distinct(c[1], CONS.map(x => x[1]), 3)); }
function qGroup() { const c = CONS[Math.random() * CONS.length | 0]; return mcq({p: "Phụ âm này thuộc nhóm nào?", km: c[0], audio: c[0], skill: "doc", key: "c:" + c[0], explain: c[0] + " (" + c[1] + ") thuộc nhóm " + c[3] + "."}, "Nhóm " + c[3], ["Nhóm " + (c[3] === "A" ? "O" : "A")]); }
function qVowel() {
  const c = CONS[Math.random() * CONS.length | 0], v = VOW[Math.random() * VOW.length | 0];
  const rd = g => ini(c) + (g === "A" ? v[1] : v[2]);
  const right = rd(c[3]), other = rd(c[3] === "A" ? "O" : "A");
  const wr = distinct(right, [other, ...VOW.map(x => ini(c) + (c[3] === "A" ? x[1] : x[2]))], 3);
  return mcq({p: "Ghép vần này đọc là gì?", km: c[0] + v[0], audio: c[0] + v[0], skill: "doc", key: "c:" + c[0], explain: c[0] + " nhóm " + c[3] + ", nên " + showU(v[0]) + " đọc là “" + (c[3] === "A" ? v[1] : v[2]) + "”."}, right, wr);
}
function qDigit() { const n = 1 + Math.random() * 99 | 0, s = String(n); const km = Array.from(s).map(d => DIGITS[+d]).join(""); return mcq({p: "Chữ số này là số mấy?", km, skill: "doc", key: null}, s, distinct(s, Array.from({length: 12}, () => String(1 + Math.random() * 99 | 0)).concat([s.split("").reverse().join("")]), 3)); }
function qBuild(it, listen) {
  const u = units(it.km); if (u.length < 2 || u.length > 10) return null;
  const extra = distinct("", ITEMS.flatMap(x => units(x.km)).filter(x => !u.includes(x)), 2);
  return {type: "build", target: u.join(""), tiles: shuffle([...u, ...extra]), vi: it.vi, rom: it.rom, listen: !!listen, audio: it.km, skill: listen ? "nghe" : "viet", key: it.key, fb: it};
}
const qShadow = it => ({type: "shadow", km: it.km, rom: it.rom, vi: it.vi, audio: it.km, skill: "giaotiep", key: it.key, fb: it});

function partQuiz(L, p) {
  const pool = ITEMS.filter(i => i.les === L.id), all = ITEMS;
  const qs = [];
  if (p.kind === "dialog") {
    const its = p.lines.map(l => IDX[strip(l[1])]).filter(Boolean);
    pick(its, 2).forEach(it => qs.push(qKm2Vi(it, all)));
    pick(its, 1).forEach(it => qs.push(qVi2Km(it, all, "giaotiep")));
    const prs = []; for (let i = 0; i + 1 < p.lines.length; i++) if (p.lines[i][0] !== p.lines[i + 1][0]) prs.push([p.lines[i], p.lines[i + 1]]);
    if (prs.length) qs.push(qReply(pick(prs, 1)[0], pairsIn(LESSONS.map(l => l.id))));
    const long = p.lines.filter(l => tokensOf(l[1]).length >= 3);
    if (long.length) { const l = pick(long, 1)[0]; qs.push(qOrder(tokensOf(l[1]), l[3], strip(l[1]))); }
  } else if (p.kind === "vocab") {
    const its = p.items.map(r => IDX[r[0]]).filter(Boolean), sel = pick(its, 6);
    sel.forEach((it, i) => qs.push(i < 2 ? qKm2Vi(it, all) : i < 4 ? qVi2Km(it, all) : i < 5 ? qListen(it, all) : (qBuild(it) || qReadWord(it, all))));
  } else if (p.kind === "grammar") {
    (p.ex || []).forEach(e => { const q = qFromEx(e); if (q) qs.push(q); });
    if (!qs.length) for (let i = 0; i < 6; i++) qs.push(qVowel());
  } else if (p.kind === "letters") { for (let i = 0; i < 4; i++) qs.push(qLetter()); qs.push(qGroup(), qGroup()); }
  else if (p.kind === "note") { for (let i = 0; i < 5; i++) qs.push(qGroup()); }
  else if (p.kind === "vowels") { for (let i = 0; i < 6; i++) qs.push(qVowel()); }
  else if (p.kind === "digits") { for (let i = 0; i < 5; i++) qs.push(qDigit()); }
  return qs.filter(Boolean);
}

/* ---------- chạy bài tập ---------- */
function fbHtml(q) {
  let h = "";
  if (q.fb) h += `<div class="row"><span class="k km">${esc(q.fb.km)}</span>${playBtn(q.fb.km)}</div><div>${esc(q.fb.rom)}${q.fb.vn ? " · " + esc(q.fb.vn) : ""}</div><div>${esc(q.fb.vi)}</div>`;
  if (q.explain) h += `<div class="small" style="margin-top:4px">${esc(q.explain)}</div>`;
  return h;
}
function runQuiz(box, qs, o) {
  o = o || {}; qs = qs.filter(Boolean);
  let i = 0, ok = 0, tm = null; const res = [];
  if (!qs.length) { box.innerHTML = '<div class="quiz">Chưa đủ nội dung cho dạng bài này. Hãy học thêm một bài rồi quay lại.</div>'; return; }
  function show() {
    clearInterval(tm);
    if (i >= qs.length) {
      const sc = ok / qs.length;
      box.innerHTML = `<div class="quiz qdone"><b>${pct(sc)}</b><p>${ok}/${qs.length} câu đúng${o.doneMsg ? ". " + esc(o.doneMsg(sc)) : ""}</p><div class="row" style="justify-content:center" id="qd-btns"></div></div>`;
      if (o.onDone) o.onDone(sc, res, box.querySelector("#qd-btns"));
      return;
    }
    const q = noVoiceQ(qs[i]);
    box.innerHTML = `<div class="quiz"><div class="qtop"><span>Câu ${i + 1}/${qs.length}</span><span>${esc(SKN[q.skill] || "")}</span></div>${o.timed ? '<div class="timer"><i></i></div>' : ""}<div class="qb"></div></div>`;
    const qb = box.querySelector(".qb"); let done = false;
    const finish = good => {
      if (done) return; done = true; clearInterval(tm);
      if (good) ok++;
      res.push({skill: q.skill, ok: good, key: q.key});
      record(q.key, q.skill, good);
      qb.querySelectorAll(".opts button,.tiles button,.lock").forEach(b => b.disabled = true);
      if (q._mark) q._mark();
      const fb = document.createElement("div"); fb.className = "fb " + (good ? "ok" : "no");
      fb.innerHTML = (good ? "<b>Đúng rồi.</b>" : "<b>Chưa đúng.</b>") + (q.type === "order" && !good ? `<div class="km k">${esc(q.tokens.join(" "))}</div><div>${esc(q.vi)}</div>` : "") + fbHtml(q);
      const nb = document.createElement("button"); nb.className = "blue"; nb.style.marginTop = "10px"; nb.textContent = i + 1 < qs.length ? "Câu tiếp" : "Xem kết quả";
      nb.onclick = () => { i++; show(); }; fb.append(nb); qb.append(fb); nb.focus();
    };
    R[q.type](qb, q, finish);
    if (o.timed) { const bar = box.querySelector(".timer i"), T = o.timed * 1000, st = Date.now(); tm = setInterval(() => { const r = 1 - (Date.now() - st) / T; bar.style.width = Math.max(0, r * 100) + "%"; if (r <= 0) finish(false); }, 100); }
    if (q.listen || (o.autoplay && canSay(q.audio))) setTimeout(() => say(q.audio), 200);
  }
  show();
}
const R = {
  mcq(qb, q, finish) {
    const top = q.listen ? `<div class="qk"><button class="blue" data-say="${esc(strip(q.audio))}">${ICON} Nghe</button></div>`
      : q.rom ? `<div class="qk">${esc(q.rom)}</div>` : q.km ? `<div class="qk km">${esc(q.km)}${q.audio ? playBtn(q.audio) : ""}</div>` : "";
    qb.innerHTML = `<div class="qp">${esc(q.p)}</div>${top}${q.sub ? `<div class="muted" style="margin:-6px 0 10px">${esc(q.sub)}</div>` : ""}<div class="opts">${q.opts.map((t, k) => `<button data-k="${k}" class="${q.optKm ? "km" : ""}">${esc(t)}</button>`).join("")}</div>`;
    const right = q.a >= 0 ? q.a : q.opts.indexOf(q.right);
    q._mark = () => { const b = qb.querySelector(`.opts [data-k="${right}"]`); if (b) b.classList.add("right"); };
    qb.querySelectorAll(".opts button").forEach(b => b.onclick = () => { const k = +b.dataset.k; if (k !== right) b.classList.add("wrong"); finish(k === right); });
  },
  order(qb, q, finish) {
    let bank = shuffle(q.tokens.map((t, k) => ({t, k}))); if (bank.length > 1 && bank.every((x, k) => x.k === k)) bank.reverse();
    const ans = [];
    qb.innerHTML = `<div class="qp">Sắp xếp thành câu: “${esc(q.vi)}”</div><div class="tiles ans km" aria-label="Câu của bạn"></div><div class="tiles bank km"></div><div class="row" style="margin-top:10px"><button class="lock chk blue" disabled>Kiểm tra</button></div>`;
    const A = qb.querySelector(".ans"), B = qb.querySelector(".bank"), C = qb.querySelector(".chk");
    const draw = () => {
      A.innerHTML = ans.map((x, k) => `<button data-a="${k}">${esc(x.t)}</button>`).join("");
      B.innerHTML = bank.map((x, k) => `<button data-b="${k}">${esc(x.t)}</button>`).join("");
      C.disabled = bank.length > 0;
      A.querySelectorAll("button").forEach(b => b.onclick = () => { bank.push(ans.splice(+b.dataset.a, 1)[0]); draw(); });
      B.querySelectorAll("button").forEach(b => b.onclick = () => { ans.push(bank.splice(+b.dataset.b, 1)[0]); draw(); });
    };
    draw();
    C.onclick = () => finish(ans.map(x => x.t).join("|") === q.tokens.join("|"));
  },
  build(qb, q, finish) {
    let bank = q.tiles.map((t, k) => ({t, k})); const ans = [];
    qb.innerHTML = `<div class="qp">${q.listen ? "Nghe rồi ghép lại chữ Khmer" : "Ghép chữ Khmer cho: “" + esc(q.vi) + "”"}</div>${q.listen ? `<div class="qk"><button class="blue" data-say="${esc(strip(q.audio))}">${ICON} Nghe</button></div>` : `<div class="muted">Phiên âm: ${esc(q.rom)}</div>`}<div class="built km" aria-live="polite"></div><div class="tiles bank km"></div><div class="row" style="margin-top:10px"><button class="lock back">Xóa lùi</button><button class="lock chk blue" disabled>Kiểm tra</button></div><p class="note">Gõ phụ âm trước, rồi chân phụ âm, rồi nguyên âm, kể cả nguyên âm đứng bên trái. Có 2 nét thừa.</p>`;
    const W = qb.querySelector(".built"), B = qb.querySelector(".bank"), C = qb.querySelector(".chk");
    const draw = () => {
      W.textContent = ans.map(x => x.t).join("");
      B.innerHTML = bank.map((x, k) => `<button data-b="${k}">${esc(showU(x.t))}</button>`).join("");
      C.disabled = !ans.length;
      B.querySelectorAll("button").forEach(b => b.onclick = () => { ans.push(bank.splice(+b.dataset.b, 1)[0]); draw(); });
    };
    qb.querySelector(".back").onclick = () => { if (ans.length) { bank.push(ans.pop()); draw(); } };
    draw();
    C.onclick = () => finish(ans.map(x => x.t).join("") === q.target);
  },
  shadow(qb, q, finish) {
    qb.innerHTML = `<div class="qp">${q.silent ? "Đọc to theo phiên âm 2–3 lần" : "Nghe mẫu rồi nói to theo 2–3 lần"}</div><div class="qk km">${esc(q.km)}${q.silent ? "" : `<button class="blue" data-say="${esc(q.audio)}">${ICON} Nghe mẫu</button>`}</div><div>${esc(q.rom)}</div><div class="muted">${esc(q.vi)}</div><div class="opts" style="margin-top:12px"><button data-k="1">Mình nói trôi chảy</button><button data-k="0">Chưa trôi chảy</button></div>`;
    q._mark = () => {};
    qb.querySelectorAll(".opts button").forEach(b => b.onclick = () => finish(b.dataset.k === "1"));
  }
};

/* ---------- điều hướng ---------- */
const TABS = ["home", "lessons", "practice", "library"];
let TAB = "home", CURL = null, PART = 0;
function go(tab) {
  TAB = TABS.includes(tab) ? tab : "home";
  for (const t of TABS) $("#v-" + t).hidden = t !== TAB;
  document.querySelectorAll("nav button").forEach(b => b.setAttribute("aria-current", b.dataset.tab === TAB));
  if (location.hash !== "#" + TAB) history.replaceState(null, "", "#" + TAB);
  render[TAB](); window.scrollTo(0, 0);
}
document.querySelectorAll("nav button").forEach(b => b.onclick = () => go(b.dataset.tab));
addEventListener("hashchange", () => { const h = location.hash.slice(1); if (h !== TAB) go(h); });
function renderAll() { render[TAB](); }
function openLesson(id, part) { CURL = lessonOf(id) || null; PART = part || 0; go("lessons"); }
function nextLesson() { const rs = readySet(); return CUR.find(c => rs.has(c.id) && !(S.lessons[c.id] && S.lessons[c.id].done)) || null; }

/* ---------- Trang chính ---------- */
function weekMinutes() { let t = 0; const d = new Date(); for (let k = 0; k < 7; k++) { t += S.study[ymd(d)] || 0; d.setDate(d.getDate() - 1); } return t; }
function streak() { const d = new Date(); if (!S.study[ymd(d)]) d.setDate(d.getDate() - 1); let n = 0; while (S.study[ymd(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
const render = {};
render.home = () => {
  const lv = levelInfo(), done = CUR.filter(c => S.lessons[c.id] && S.lessons[c.id].done).length, nl = nextLesson();
  $("#h-level").textContent = "Trình độ " + lv.code + " · " + lv.name;
  $("#h-sub").textContent = lv.next ? "Điểm trình độ " + lv.score + "/100. Còn khoảng " + lv.need + " điểm nữa để lên " + lv.next + ". " + (nl ? "Bài tiếp theo: " + nl.t + "." : "") : "Bạn đã đạt mức cao nhất.";
  const r = 52, C = 2 * Math.PI * r, f = lv.score / 100;
  $("#h-ring").innerHTML = `<circle cx="60" cy="60" r="${r}" fill="none" stroke="rgba(255,255,255,.2)" stroke-width="12"/><circle cx="60" cy="60" r="${r}" fill="none" stroke="#ff4d63" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C * f} ${C}" transform="rotate(-90 60 60)"/><text x="60" y="58" text-anchor="middle" font-size="30">${lv.score}</text><text x="60" y="80" text-anchor="middle" font-size="12" font-weight="500">/ 100</text>`;
  $("#h-go").textContent = nl ? "Học tiếp: Bài " + lessonNo(nl.id) : "Ôn tập";
  const learned = Object.values(S.m).filter(m => m.n && m.s >= 0.8).length;
  $("#h-stats").innerHTML = [[done + "/" + LESSONS.length, "bài đã xong"], [Math.round(weekMinutes()) + "", "phút trong 7 ngày"], [streak() + "", "ngày liên tiếp"]].map(s => `<div class="stat"><b>${esc(s[0])}</b><span>${esc(s[1])}</span></div>`).join("") + "";
  const ws = ITEMS.filter(i => i.type === "w" && i.les !== "l03"), seed = +today().replace(/-/g, "") % Math.max(1, ws.length), wd = ws[seed];
  $("#h-wod").innerHTML = wd ? `<small>Từ của hôm nay</small><div class="big km">${esc(wd.km)}</div><div class="row" style="justify-content:center">${playBtn(wd.km)}<b>${esc(wd.rom)}</b><span>· ${esc(wd.vn)}</span></div><p style="margin:.4em 0 0">${esc(wd.vi)}</p><small>${learned} mục đã thuộc</small>` : "";
  // đánh giá
  const last = S.assess[S.assess.length - 1];
  $("#e-sub").textContent = last ? "Lần đánh giá gần nhất: " + last.d + ", đạt " + pct(last.sc) + ". Kỹ năng bên dưới cập nhật sau mỗi câu bạn làm." : "Chưa có bài đánh giá tuần. Kỹ năng bên dưới cập nhật sau mỗi câu bạn làm.";
  const sc = Object.keys(SKN).map(s => [s, skillScore(s)]);
  $("#e-bars").innerHTML = sc.map(([s, v]) => `<div class="bar ${v !== null && v < 0.6 ? "lo" : ""}"><span>${esc(SKN[s])}</span><div class="t"><i style="width:${v === null ? 0 : Math.round(v * 100)}%"></i></div><em>${v === null ? "–" : pct(v)}</em></div>`).join("");
  const known = sc.filter(x => x[1] !== null).sort((a, b) => b[1] - a[1]);
  const strong = known.filter(x => x[1] >= 0.75).slice(0, 2), weak = known.filter(x => x[1] < 0.7).slice(-2).reverse();
  $("#e-sw").innerHTML = known.length < 2 ? '<p class="muted">Làm thêm bài tập để có đủ dữ liệu (ít nhất 5 câu mỗi kỹ năng).</p>' :
    `<p><b>Mạnh:</b> ${strong.length ? strong.map(x => `<span class="tag ok">${esc(SKN[x[0]])} ${pct(x[1])}</span>`).join(" ") : "chưa có kỹ năng nào trên 75%"}</p><p><b>Cần cải thiện:</b> ${weak.length ? weak.map(x => `<span class="tag bad">${esc(SKN[x[0]])} ${pct(x[1])}</span> <button class="sm" data-mode="${SKMODE[x[0]]}">Luyện ngay</button>`).join(" ") : "không có kỹ năng nào dưới 70%"}</p>`;
  const w = weakItems(14);
  $("#e-weak").innerHTML = w.length ? w.map(it => `<span class="tag bad"><span class="km">${esc(it.km)}</span> ${esc(it.vi)}</span>`).join("") : '<span class="muted">Chưa có mục nào bị sai nhiều.</span>';
  const H = S.assess.slice(-10);
  $("#e-hist").innerHTML = H.length ? `<div class="hist">${H.map(a => `<div style="height:${Math.max(6, a.sc * 100)}%" title="${esc(a.d)}"><span>${pct(a.sc)}</span></div>`).join("")}</div><p class="note">${H.map(a => esc(a.d.slice(5)) + " · " + esc(a.lv)).join(" | ")}</p>` : '<p class="muted">Làm bài đánh giá tuần (16 câu, khoảng 8 phút) sau khi học xong ít nhất một bài.</p>';
  const wk = known.length && known[known.length - 1][1] < 0.8 ? known[known.length - 1][0] : null, rs = readySet();
  const up = CUR.filter(c => rs.has(c.id) && !(S.lessons[c.id] && S.lessons[c.id].done)).slice(0, 2);
  let nx = "<ul>";
  nx += `<li><b>Bài mới:</b> ${up.length ? up.map(c => "Bài " + lessonNo(c.id) + " · " + esc(c.t)).join("; ") : "đã học hết các bài trong bản này. Ôn tiếp ở Luyện tập và Thư viện."}</li>`;
  nx += `<li><b>Ôn lại:</b> ${w.length ? w.length + " mục hay sai, ôn bằng thẻ ở Thư viện" : "chưa có mục cần ôn"}</li>`;
  if (wk) nx += `<li><b>Kỹ năng cần tập:</b> ${esc(SKN[wk])}</li>`;
  $("#e-next").innerHTML = nx + "</ul>";
  // lộ trình
  $("#path").innerHTML = STAGES.map((g, k) => !CUR.some(c => c.st === k && rs.has(c.id)) ? "" : `<div class="stage"><h3>${esc(g.n)}: ${esc(g.t)} <span>${CUR.filter(c => c.st === k && rs.has(c.id)).length} bài</span></h3>${CUR.filter(c => c.st === k && rs.has(c.id)).map(c => lessonRow(c, rs)).join("")}</div>`).join("");
  // lịch
  $("#s-days").innerHTML = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((n, k) => { const d = (k + 1) % 7; return `<button data-day="${d}" aria-pressed="${S.settings.days.includes(d)}">${n}</button>`; }).join("");
  $("#s-min").value = String(S.settings.minutes);
  drawWeek();
  $("#a-rate").value = String(S.settings.rate);
  audioNote();
};
function lessonRow(c, rs) {
  const r = S.lessons[c.id], ready = rs.has(c.id), n = lessonNo(c.id);
  const st = r && r.done ? "Đã xong · " + pct(r.best) : r ? "Đang học" : "Sẵn sàng";
  return `<div class="lrow ${r && r.done ? "done" : ""} ${ready ? "" : "plan"}"><span class="n">${n}</span><span>${esc(c.t)}<small>${esc(c.lv)} · ${st}</small></span>${ready ? `<button class="sm" data-open="${esc(c.id)}">${r ? "Mở" : "Học"}</button>` : ""}</div>`;
}
function drawWeek() {
  const now = new Date(), mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const days = [...Array(7)].map((_, k) => { const d = new Date(mon); d.setDate(mon.getDate() + k); return d; });
  const chosen = days.filter(d => S.settings.days.includes(d.getDay()));
  const rs = readySet(), queue = CUR.filter(c => rs.has(c.id) && !(S.lessons[c.id] && S.lessons[c.id].done));
  const plan = {}; let li = 0;
  chosen.forEach((d, k) => {
    const last = k === chosen.length - 1 && chosen.length > 1;
    plan[ymd(d)] = last ? "Đánh giá tuần và ôn thẻ" : k % 2 === 0 ? (queue[li] ? "Bài mới: Bài " + lessonNo(queue[li++].id) : "Ôn bài cũ và luyện tập") : "Luyện phản xạ và ôn thẻ";
  });
  const td = today();
  $("#week").innerHTML = days.map(d => {
    const k = ymd(d), on = !!plan[k], m = S.study[k] || 0, past = k < td && k >= S.started;
    const cls = ["day", on ? "on" : "", k === td ? "today" : "", m >= 1 ? "did" : on && past ? "miss" : ""].join(" ");
    return `<div class="${cls}"><b>${["CN","T2","T3","T4","T5","T6","T7"][d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}</b>${on ? esc(plan[k]) + `<div class="muted">${S.settings.minutes} phút</div>` : '<span class="muted">Nghỉ</span>'}${m >= 1 ? `<div>Đã học ${Math.round(m)} phút</div>` : on && past ? "<div>Chưa học</div>" : ""}</div>`;
  }).join("");
}
$("#s-days").addEventListener("click", e => { const b = e.target.closest("[data-day]"); if (!b) return; const d = +b.dataset.day, a = S.settings.days; const i = a.indexOf(d); if (i >= 0) { if (a.length > 1) a.splice(i, 1); } else a.push(d); save(); render.home(); });
$("#s-min").onchange = e => { S.settings.minutes = +e.target.value; save(); drawWeek(); };
$("#a-rate").onchange = e => { S.settings.rate = +e.target.value; save(); };
$("#a-mode").onchange = e => { S.settings.voice = e.target.value; save(); audioNote(); };
$("#a-test").onclick = () => say("សួស្តី ខ្ញុំជាគ្រូពេទ្យ");
$("#h-go").onclick = () => { const n = nextLesson(); if (n) openLesson(n.id); else go("practice"); };
$("#h-test").onclick = () => startAssessment();
/* sao lưu tiến độ */
$("#b-out").onclick = async () => {
  const name = "tien-do-tieng-khmer-" + today() + ".txt", body = JSON.stringify(S);
  const phone = matchMedia("(pointer:coarse)").matches;
  if (phone && navigator.canShare) {
    try { const f = new File([body], name, {type: "text/plain"}); if (navigator.canShare({files: [f]})) { await navigator.share({files: [f]}); return; } }
    catch (e) { if (e && e.name === "AbortError") return; }
  }
  const u = URL.createObjectURL(new Blob([body], {type: "text/plain"})), l = document.createElement("a");
  l.href = u; l.download = name; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000);
  toast("Đã lưu tệp " + name + ".");
};
$("#b-in").onclick = () => $("#b-file").click();
$("#b-file").onchange = async e => {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  try { const n = readBackup(await f.text()); if (Object.keys(S.m).length && !confirm("Thay tiến độ đang có trên máy này bằng tiến độ trong tệp?")) return; S = n; save(); render.home(); toast("Đã khôi phục tiến độ."); }
  catch (er) { toast("Tệp này không phải tệp sao lưu tiến độ của trang."); }
};
function readBackup(t) {
  const j = JSON.parse(t), o = v => v && typeof v === "object" && !Array.isArray(v) ? v : {}, a = v => Array.isArray(v) ? v : [], n = v => Number.isFinite(+v) ? +v : 0, day = /^\d{4}-\d\d-\d\d$/;
  if (!j || j.v !== 1 || !j.lessons || !j.m) throw 0;
  const r = blank();
  for (const [k, v] of Object.entries(o(j.lessons))) if (lessonOf(k)) { r.lessons[k] = {p: {}, best: n(o(v).best), done: !!o(v).done}; if (day.test(o(v).d)) r.lessons[k].d = v.d; for (const [x, y] of Object.entries(o(o(v).p))) if (/^\d+$/.test(x)) r.lessons[k].p[x] = n(y); }
  for (const [k, v] of Object.entries(o(j.m))) if (IDX[k]) { r.m[k] = {s: n(o(v).s), n: n(o(v).n)}; if (o(v).w) r.m[k].w = n(v.w); if (o(v).t) r.m[k].t = n(v.t); }
  for (const k of Object.keys(SKN)) if (o(j.sk)[k]) r.sk[k] = a(j.sk[k]).slice(-30).map(x => x ? 1 : 0);
  r.log = a(j.log).slice(-300).map(x => [n(a(x)[0]), SKN[a(x)[1]] ? x[1] : "", a(x)[2] ? 1 : 0]);
  for (const [k, v] of Object.entries(o(j.study))) if (day.test(k)) r.study[k] = n(v);
  r.assess = a(j.assess).slice(-26).filter(x => day.test(o(x).d)).map(x => ({d: x.d, sc: n(x.sc), lv: String(x.lv || "").slice(0, 8), pts: n(x.pts), sk: {}, weak: a(x.weak).filter(k => IDX[k])}));
  const g = o(j.settings), days = a(g.days).map(n).filter(d => d >= 0 && d < 7);
  r.settings = {days: days.length ? days : [1, 3, 5], minutes: [10, 15, 20, 30, 45].includes(+g.minutes) ? +g.minutes : 20, rate: [0.7, 0.85, 1].includes(+g.rate) ? +g.rate : 0.85, voice: g.voice === "may" ? "may" : "kem"};
  if (day.test(j.started)) r.started = j.started;
  return r;
}
document.addEventListener("click", e => {
  const o = e.target.closest("[data-open]"); if (o) { openLesson(o.dataset.open); return; }
  const m = e.target.closest("[data-mode]"); if (m) { go("practice"); startMode(m.dataset.mode); }
});
/* ---------- Đánh giá tuần ---------- */
function startAssessment() {
  const ids = studied().filter(id => lessonOf(id));
  if (!ids.length) { toast("Hãy học xong ít nhất một phần của Bài 1 trước khi đánh giá."); return; }
  const its = itemsIn(ids), all = ITEMS, w = weightedPick(its, 40);
  const words = w.filter(i => i.type !== "s"), sents = w.filter(i => i.type === "s");
  const qs = [];
  for (let k = 0; k < 3; k++) qs.push(k === 0 || !words.length ? qVowel() : qReadWord(words[k % words.length], all));
  w.slice(0, 3).forEach(it => qs.push(qListen(it, all)));
  words.slice(3, 6).forEach(it => qs.push(qVi2Km(it, all)));
  pick(exIn(ids), 3).forEach(e => qs.push(qFromEx(e)));
  const prs = pairsIn(ids); pick(prs, 2).forEach(p => qs.push(qReply(p, pairsIn(LESSONS.map(l => l.id)))));
  sents.slice(0, 3 - Math.min(2, prs.length)).forEach(it => qs.push(qVi2Km(it, all, "giaotiep")));
  const b = words.map(it => qBuild(it)).find(Boolean); if (b) qs.push(b);
  while (qs.filter(Boolean).length < 16 && words.length) qs.push(qKm2Vi(pick(words, 1)[0], all));
  go("practice");
  $("#p-run").scrollIntoView({block: "start"});
  runQuiz($("#p-run"), qs.filter(Boolean).slice(0, 16), {
    onDone(sc, res, btns) {
      const sk = {}; for (const r of res) { const s = sk[r.skill] || (sk[r.skill] = [0, 0]); s[0] += r.ok ? 1 : 0; s[1]++; }
      const lv = levelInfo();
      S.assess.push({d: today(), sc: Math.round(sc * 100) / 100, lv: lv.code, pts: lv.score, sk: Object.fromEntries(Object.entries(sk).map(([k, v]) => [k, Math.round(v[0] / v[1] * 100) / 100])), weak: weakItems(8).map(i => i.key)});
      if (S.assess.length > 26) S.assess.splice(0, S.assess.length - 26);
      save();
      btns.innerHTML = '<button class="blue" data-tabgo="home">Xem đánh giá ở Trang chính</button>';
    }
  });
  $("#p-pool").textContent = "Bài đánh giá tuần: 16 câu trộn các kỹ năng, lấy từ các bài bạn đã học, ưu tiên mục hay sai.";
}
document.addEventListener("click", e => { const t = e.target.closest("[data-tabgo]"); if (t) go(t.dataset.tabgo); });

/* ---------- Bài học ---------- */
render.lessons = () => {
  const v = $("#v-lessons");
  if (!CURL) {
    const rs = readySet();
    v.innerHTML = `<section class="band"><div class="wrap"><h2>Bài học</h2><p class="muted">Mỗi bài gồm hội thoại, từ vựng, ngữ pháp; sau mỗi phần có bài tập. Đạt từ 70% trung bình là hoàn thành bài.</p>${STAGES.map((g, k) => !CUR.some(c => c.st === k && rs.has(c.id)) ? "" : `<div class="stage"><h3>${esc(g.n)}: ${esc(g.t)} <span>${CUR.filter(c => c.st === k && rs.has(c.id)).length} bài</span></h3>${CUR.filter(c => c.st === k && rs.has(c.id)).map(c => lessonRow(c, rs)).join("")}</div>`).join("")}</div></section>`;
    return;
  }
  const L = CURL, r = S.lessons[L.id] || {p: {}}, p = L.parts[PART];
  const steps = L.parts.map((x, k) => `<button data-part="${k}" aria-current="${k === PART}" class="${r.p && r.p[k] !== undefined ? "ok" : ""}">${k + 1}. ${esc(x.title || x.kind)}</button>`).join("");
  v.innerHTML = `<div class="lessonhead"><div class="wrap"><button class="sm ghost" id="l-back" style="color:#fff;border-color:rgba(255,255,255,.5)">‹ Danh sách bài</button><h2 style="margin-top:12px">Bài ${lessonNo(L.id)} · ${esc(L.t)}</h2><p>${esc(L.lv)} · ${esc(L.goal || "")}</p><div class="steps">${steps}</div></div></div>
  <section class="band"><div class="wrap"><h3>${esc(p.title || "")}</h3><div id="l-body"></div>
  <div class="row" style="margin-top:18px"><button class="pri" id="l-quiz">Làm bài tập phần này${r.p && r.p[PART] !== undefined ? " (đã đạt " + pct(r.p[PART]) + ")" : ""}</button></div><div id="l-q"></div></div></section>`;
  $("#l-back").onclick = () => { CURL = null; render.lessons(); window.scrollTo(0, 0); };
  v.querySelectorAll("[data-part]").forEach(b => b.onclick = () => { PART = +b.dataset.part; render.lessons(); });
  $("#l-body").innerHTML = partHtml(p);
  bindPart(p);
  $("#l-quiz").onclick = () => {
    const box = $("#l-q");
    runQuiz(box, partQuiz(L, p), {onDone(sc, res, btns) {
      onPartDone(L, PART, sc);
      const last = PART >= L.parts.length - 1, rr = S.lessons[L.id];
      btns.innerHTML = (sc < 0.7 ? '<button id="qd-re">Làm lại</button>' : "") + (last ? `<button class="blue" data-tabgo="home">${rr.done ? "Xong bài. Về Trang chính" : "Về Trang chính"}</button>` : '<button class="blue" id="qd-next">Phần tiếp theo</button>');
      const re = btns.querySelector("#qd-re"); if (re) re.onclick = () => $("#l-quiz").click();
      const nx = btns.querySelector("#qd-next"); if (nx) nx.onclick = () => { PART++; render.lessons(); window.scrollTo(0, 0); };
      v.querySelectorAll("[data-part]").forEach(b => { if (rr.p[+b.dataset.part] !== undefined) b.classList.add("ok"); });
    }});
    box.scrollIntoView({block: "start", behavior: "smooth"});
  };
};
function partHtml(p) {
  if (p.kind === "dialog") return `<div class="row" style="margin-bottom:12px"><button class="blue" id="d-all">${ICON} Nghe cả đoạn</button><button id="d-hide">Ẩn nghĩa tiếng Việt</button></div><div class="dl">${p.lines.map(l => `<div class="ln ${esc(l[0])}"><span class="who">${esc(SPK[l[0]] || l[0])}</span><div><div class="k km">${esc(strip(l[1]))}</div><div class="r">${esc(l[2])}</div><div class="v">${esc(l[3])}</div></div>${playBtn(l[1])}</div>`).join("")}</div>`;
  if (p.kind === "vocab") return `<div class="vgrid">${p.items.map(i => `<div class="vc"><span class="k km">${esc(i[0])}</span>${playBtn(i[0])}<span class="r">${esc(i[1])} · ${esc(i[2])}</span><span class="v">${esc(i[3])}</span></div>`).join("")}</div>`;
  if (p.kind === "grammar") return (p.points || []).map(g => `<div class="gp"><b>${esc(g.t)}</b><div>${esc(g.d)}</div>${(g.ex || []).map(x => `<div class="ex"><span class="k km">${esc(x[0])}</span>${playBtn(x[0])}<span class="muted">${esc(x[1])}</span><span>${esc(x[2])}</span></div>`).join("")}</div>`).join("");
  if (p.kind === "letters") return `<p>${esc(p.d)}</p><div class="legend"><span><b class="A">Màu xanh</b>: nhóm A (âm â)</span><span><b class="O">Màu đỏ</b>: nhóm O (âm ô)</span></div><div class="cgrid">${CONS.map(c => `<button class="cg ${c[3]}" data-say="${c[0]}" data-tr="${c[0]}" aria-label="${esc(c[1])}"><span class="k km">${c[0]}</span><small>${esc(c[1])}</small><small class="muted">${esc(c[2])}</small></button>`).join("")}</div><div class="row" style="margin-top:12px"><button id="tr-open">Tập viết chữ vừa chọn</button><span class="muted small" id="tr-sel">Chưa chọn chữ</span></div>`;
  if (p.kind === "vowels") return `<p>${esc(p.d)}</p><div class="scroll"><table><thead><tr><th>Dấu</th><th>Với nhóm A</th><th>Với nhóm O</th><th>Ví dụ</th></tr></thead><tbody>${VOW.map(v => `<tr><td class="km k">${esc(showU(v[0]))}</td><td>${esc(v[1])} <span class="muted">(${esc(v[3])})</span></td><td>${esc(v[2])} <span class="muted">(${esc(v[4])})</span></td><td><span class="row"><span class="km k">ក${v[0]}</span>${playBtn("ក" + v[0])}<span class="km k">គ${v[0]}</span>${playBtn("គ" + v[0])}</span></td></tr>`).join("")}</tbody></table></div>`;
  if (p.kind === "digits") return `<p>${esc(p.d)}</p><div class="cgrid">${DIGITS.map((d, k) => `<div class="cg"><span class="k km">${d}</span><small>${k}</small></div>`).join("")}</div>`;
  if (p.kind === "note") return (p.d || []).map(x => `<p>${esc(x)}</p>`).join("");
  return "";
}
let TRL = null;
function bindPart(p) {
  if (p.kind === "dialog") {
    $("#d-all").onclick = async e => { const btn = e.currentTarget; if (!p.lines.some(l => canSay(l[1]))) { say(p.lines[0][1]); return; } for (const l of p.lines) { if (!l[1] || !document.body.contains(btn)) return; if (!canSay(l[1])) continue; await say(l[1]); await new Promise(r => setTimeout(r, 350)); } };
    $("#d-hide").onclick = e => { const d = $("#l-body"); d.classList.toggle("hidevi"); e.target.textContent = d.classList.contains("hidevi") ? "Hiện nghĩa tiếng Việt" : "Ẩn nghĩa tiếng Việt"; };
  }
  if (p.kind === "letters") {
    $("#l-body").addEventListener("click", e => { const b = e.target.closest("[data-tr]"); if (b) { TRL = b.dataset.tr; $("#tr-sel").textContent = "Đã chọn: " + TRL; } });
    $("#tr-open").onclick = () => openTrace(TRL);
  }
}

/* ---------- Luyện tập ---------- */
const MODES = [
  ["mix", "Trộn tổng hợp", "12 câu nhiều dạng, ưu tiên mục bạn hay sai"],
  ["reflex", "Phản xạ 8 giây", "Thấy tiếng Việt, chọn câu Khmer thật nhanh"],
  ["reply", "Đáp lời bệnh nhân", "Nghe một câu trong hội thoại, chọn câu đáp hợp"],
  ["listen", "Nghe hiểu", "Chỉ nghe, không nhìn chữ, chọn nghĩa"],
  ["dict", "Nghe và ghép chữ", "Nghe rồi ghép lại chữ Khmer"],
  ["shadow", "Nói theo", "Nghe mẫu, nói to theo rồi tự chấm"],
  ["order", "Sắp xếp câu", "Ghép từ thành câu đúng trật tự"],
  ["read", "Đọc chữ", "Đọc phụ âm, ghép vần, đọc từ"],
  ["build", "Ghép chữ (viết)", "Ghép chữ Khmer từ từng nét"],
  ["trace", "Tập viết tay", "Viết theo nét mờ, không chấm điểm"]
];
/* tên bài tập khi máy không có giọng Khmer */
const MUTE = {
  reply: ["", "Đáp lời bệnh nhân", "Đọc một câu trong hội thoại, chọn câu đáp hợp"],
  listen: ["", "Hiểu qua phiên âm", "Không nhìn chữ Khmer, đọc phiên âm rồi chọn nghĩa"],
  dict: ["", "Phiên âm sang chữ", "Đọc phiên âm rồi ghép lại chữ Khmer"],
  shadow: ["", "Đọc to", "Đọc to theo phiên âm rồi tự chấm"]
};
render.practice = () => {
  const ids = poolLessons(), s = studied();
  $("#p-pool").textContent = s.length ? "Câu hỏi lấy từ " + ids.length + " bài bạn đã học, ưu tiên mục hay sai." : "Bạn chưa học bài nào, nên câu hỏi tạm lấy từ Bài 1 và Bài 5.";
  $("#modes").innerHTML = MODES.map(m => { const t = !hasVoice() && MUTE[m[0]] || m; return `<button class="mode" data-mode="${m[0]}"><b>${esc(t[1])}</b><span>${esc(t[2])}</span></button>`; }).join("");
};
function startMode(mode) {
  const ids = poolLessons(), its = itemsIn(ids), all = ITEMS, box = $("#p-run");
  const words = its.filter(i => i.type !== "s"), sents = its.filter(i => i.type === "s");
  let qs = [], o = {};
  if (mode === "trace") { openTrace(null); return; }
  if (mode === "mix") {
    const w = weightedPick(its, 12);
    qs = w.map((it, k) => [qKm2Vi, qVi2Km, qListen, qReadWord][k % 4](it, all));
    pick(exIn(ids), 2).forEach(e => qs.splice(Math.random() * qs.length | 0, 0, qFromEx(e)));
    qs = qs.slice(0, 12);
  }
  if (mode === "reflex") { qs = weightedPick(sents.length >= 4 ? sents.concat(words.filter(w => w.type === "p")) : its, 10).map(it => qVi2Km(it, all, "giaotiep")); o.timed = 8; }
  if (mode === "reply") { const prs = pairsIn(ids), allp = pairsIn(LESSONS.map(l => l.id)); qs = pick(prs, 8).map(p => qReply(p, allp)); o.autoplay = true; }
  if (mode === "listen") qs = weightedPick(its, 10).map(it => qListen(it, all));
  if (mode === "dict") qs = weightedPick(words, 14).map(it => qBuild(it, true)).filter(Boolean).slice(0, 6);
  if (mode === "shadow") qs = weightedPick(sents.length ? sents : words, 8).map(qShadow);
  if (mode === "order") { qs = pick(exIn(ids).filter(e => e[0] === "o"), 3).map(qFromEx); sents.filter(s => tokensOf(s.raw).length >= 3).slice(0).sort(() => Math.random() - .5).slice(0, 4).forEach(s => qs.push(qOrder(tokensOf(s.raw), s.vi, s.key))); }
  if (mode === "read") { for (let k = 0; k < 4; k++) qs.push(k % 2 ? qVowel() : qLetter()); weightedPick(words, 6).forEach(it => qs.push(qReadWord(it, all))); qs.push(qDigit()); }
  if (mode === "build") qs = weightedPick(words, 14).map(it => qBuild(it)).filter(Boolean).slice(0, 6);
  runQuiz(box, qs, Object.assign(o, {onDone(sc, res, btns) { btns.innerHTML = `<button class="blue" data-mode="${mode}">Làm lượt mới</button><button data-tabgo="home">Xem đánh giá</button>`; }}));
  box.scrollIntoView({block: "start", behavior: "smooth"});
}

/* ---------- Thư viện ---------- */
let FC = 0, FLIST = [];
function libFilter() {
  const t = $("#f-type").value, les = $("#f-les").value, q = $("#f-q").value.trim().toLowerCase(), wk = $("#f-weak").checked, ln = $("#f-learned").checked;
  const st = studied();
  return ITEMS.filter(it => (!t || it.type === t) && (!les || it.les === les) && (!ln || !st.length || st.includes(it.les)) && (!wk || (S.m[it.key] && S.m[it.key].w > 0 && S.m[it.key].s < 0.6)) && (!q || (it.vi + " " + it.km + " " + it.rom).toLowerCase().includes(q)));
}
render.library = () => {
  const sel = $("#f-les"), cur = sel.value;
  sel.innerHTML = '<option value="">Mọi bài</option>' + LESSONS.map(l => `<option value="${esc(l.id)}">Bài ${lessonNo(l.id)} · ${esc(l.t)}</option>`).join("");
  sel.value = cur; drawLib();
};
function drawLib() {
  FLIST = libFilter(); if (FC >= FLIST.length) FC = 0;
  const st = studied(), it = FLIST[FC];
  $("#fc").innerHTML = it ? `<div class="fc" id="fcc"><div class="fci" tabindex="0" role="button" aria-label="Lật thẻ"><div class="fcf"><span class="k km">${esc(it.km)}</span><small>Chạm để lật</small></div><div class="fcf back"><span class="k km" style="font-size:32px">${esc(it.km)}</span><b>${esc(it.rom)}</b><span>${esc(it.vn)}</span><span style="font-size:20px;margin-top:6px">${esc(it.vi)}</span><small class="muted">Bài ${lessonNo(it.les)}</small></div></div></div>
    <div class="fcbar"><button id="fc-prev">‹ Trước</button><button class="blue" id="fc-say">${ICON} Nghe</button><button id="fc-next">Sau ›</button></div>
    <div class="fcbar"><button id="fc-no">Chưa nhớ</button><button class="pri" id="fc-yes">Nhớ rồi</button><button id="fc-mix">Trộn thẻ</button></div><p class="note" style="text-align:center">Thẻ ${FC + 1}/${FLIST.length}${!st.length ? ". Bạn chưa học bài nào nên đang hiện mọi thẻ." : ""}</p>`
    : '<p class="muted">Không có thẻ nào khớp bộ lọc.</p>';
  if (it) {
    const card = $("#fcc"), flip = () => card.classList.toggle("flip");
    card.querySelector(".fci").onclick = flip; card.querySelector(".fci").onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } };
    $("#fc-prev").onclick = () => { FC = (FC - 1 + FLIST.length) % FLIST.length; drawLib(); };
    $("#fc-next").onclick = () => { FC = (FC + 1) % FLIST.length; drawLib(); };
    $("#fc-say").onclick = () => say(it.km);
    $("#fc-no").onclick = () => { record(it.key, "tuvung", false); FC = (FC + 1) % FLIST.length; drawLib(); };
    $("#fc-yes").onclick = () => { record(it.key, "tuvung", true); FC = (FC + 1) % FLIST.length; drawLib(); };
    $("#fc-mix").onclick = () => { FC = Math.random() * FLIST.length | 0; drawLib(); };
  }
  $("#lib").innerHTML = FLIST.slice(0, 300).map((x, k) => { const m = mast(x.key); const c = m === null ? "" : m < 0.4 ? "m1" : m < 0.8 ? "m2" : "m3"; return `<div class="li"><span class="dot ${c}" title="${m === null ? "Chưa luyện" : "Mức nhớ " + pct(m)}"></span><span><span class="k km">${esc(x.km)}</span><br><span class="muted small">${esc(x.rom)}${x.vn ? " · " + esc(x.vn) : ""}</span></span><span class="vi">${esc(x.vi)}</span>${playBtn(x.km)}</div>`; }).join("") + (FLIST.length > 300 ? `<p class="note">Đang hiện 300/${FLIST.length} mục. Dùng bộ lọc để thu hẹp.</p>` : "");
}
["#f-type", "#f-les", "#f-weak", "#f-learned"].forEach(s => $(s).onchange = () => { FC = 0; drawLib(); });
$("#f-q").oninput = () => { FC = 0; drawLib(); };
addEventListener("keydown", e => { if (TAB !== "library" || e.target.matches("input,select,textarea") || !FLIST.length) return; if (e.key === "ArrowRight") { FC = (FC + 1) % FLIST.length; drawLib(); } if (e.key === "ArrowLeft") { FC = (FC - 1 + FLIST.length) % FLIST.length; drawLib(); } });

/* ---------- Tập viết tay ---------- */
const cv = $("#cv"), ctx = cv.getContext("2d");
let TCH = null, drawing = false;
function paintGuide() {
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = getComputedStyle(document.body).color; ctx.globalAlpha = 0.14;
  ctx.font = '420px "Kantumruy Pro","Noto Sans Khmer",sans-serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(TCH, cv.width / 2, cv.height / 2 + 20); ctx.globalAlpha = 1;
  ctx.strokeStyle = "#e00025"; ctx.lineWidth = 16; ctx.lineCap = "round"; ctx.lineJoin = "round";
}
function openTrace(ch) { TCH = ch || CONS[Math.random() * CONS.length | 0][0]; $("#trace").hidden = false; paintGuide(); }
const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
cv.onpointerdown = e => { drawing = true; cv.setPointerCapture(e.pointerId); const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(x, y); };
cv.onpointermove = e => { if (!drawing) return; const [x, y] = pos(e); ctx.lineTo(x, y); ctx.stroke(); };
cv.onpointerup = cv.onpointercancel = () => { drawing = false; };
$("#t-clear").onclick = paintGuide;
$("#t-play").onclick = () => say(TCH);
$("#t-next").onclick = () => openTrace(null);
$("#t-close").onclick = () => { $("#trace").hidden = true; };

/* ---------- thời gian học ---------- */
let lastAct = Date.now(), tick = 0;
["pointerdown", "keydown"].forEach(x => addEventListener(x, () => { lastAct = Date.now(); }, true));
setInterval(() => {
  if (document.visibilityState !== "visible" || Date.now() - lastAct > 120000) return;
  const k = today(); S.study[k] = Math.round(((S.study[k] || 0) + 0.5) * 10) / 10;
  if (++tick % 4 === 0) {
    const cut = new Date(); cut.setDate(cut.getDate() - 150); const ck = ymd(cut);
    for (const d of Object.keys(S.study)) if (d < ck) delete S.study[d];
    save(); if (TAB === "home") { drawWeek(); }
  }
}, 30000);

/* ---------- khởi động ---------- */
buildIndex(); initAudio(); initPack();
{ const h = location.hash.slice(1); go(TABS.includes(h) ? h : "home"); }
}
