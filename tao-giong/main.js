/* Chạy giọng đọc ngay trong trình duyệt. Cách ghép âm và nghỉ hơi theo kh-tts (MIT, Sethar TyKun). */
const BASE = "https://huggingface.co/sethartykun/kh-tts-bopha/resolve/main/", NAME = "km_KH-bopha-medium.onnx";
const STORE = "tao-giong-1", RUN = "r5", KBPS = 32, PARTS = 3;
const $ = s => document.querySelector(s), show = (s, v = true) => { $(s).hidden = !v; };
let list, keys, part = [], clips = new Map(), busy = false;

const store = () => "caches" in window ? caches.open(STORE).catch(() => null) : null;
const ck = n => new URL("luu/" + n, location.href).href;
async function getC(n) { const c = await store(); const r = c && await c.match(ck(n)); return r ? new Uint8Array(await r.arrayBuffer()) : null; }
async function putC(n, d) { try { const c = await store(); if (c) await c.put(ck(n), new Response(d)); } catch (e) { /* hết chỗ thì thôi, vẫn làm tiếp */ } }
const st = (t, d = "", v) => { $("#st").textContent = t; $("#det").textContent = d; if (v === undefined) $("#pg").removeAttribute("value"); else $("#pg").value = v; };

async function dl(url, label) {
  const r = await fetch(url); if (!r.ok) throw Error("Máy chủ giọng đọc trả lời " + r.status);
  const total = +r.headers.get("content-length") || 0, rd = r.body.getReader(), parts = []; let n = 0;
  for (;;) { const {done, value} = await rd.read(); if (done) break; parts.push(value); n += value.length; st(label, (n / 1e6).toFixed(1) + (total ? " / " + (total / 1e6).toFixed(1) : "") + " MB", total ? n / total : undefined); }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}
async function voice() {
  let m = await getC("model"), j = await getC("json");
  if (m && j) return [m, j];
  j = await dl(BASE + NAME + ".json", "Đang tải giọng đọc…"); m = await dl(BASE + NAME, "Đang tải giọng đọc…");
  await putC("json", j); await putC("model", m); return [m, j];
}
function mp3(all, sr) {
  const enc = new lamejs.Mp3Encoder(1, sr, KBPS), out = [];
  for (let i = 0; i < all.length; i += 1152) { const b = enc.encodeBuffer(all.subarray(i, i + 1152)); if (b.length) out.push(new Uint8Array(b)); }
  const e = enc.flush(); if (e.length) out.push(new Uint8Array(e));
  let n = 0, o = 0; for (const x of out) n += x.length; const r = new Uint8Array(n); for (const x of out) { r.set(x, o); o += x.length; } return r;
}
/* giải nén lại từng câu để chắc là có tiếng: tần số 22.050 mà nén dưới 32 kbps thì bộ nén cho ra câu im lặng */
const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
async function loud(c, a, sr) {
  const d = (await new OAC(1, 1, sr).decodeAudioData(c.slice().buffer)).getChannelData(0), h = a.length >> 1;
  const rms = (x, i, j, k) => { let t = 0; for (let n = i; n < j; n++) { const v = (x[n] || 0) * k; t += v * v; } return Math.sqrt(t / (j - i)); };
  for (const [i, j] of [[0, h], [h, a.length]]) { const w = rms(a, i, j, 1 / 32768); if (w > 0.01 && rms(d, i, j, 1) < w * 0.3) throw Error("Tệp âm thanh không có tiếng"); }
}
/* dọn các câu của lần chạy trước */
async function tidy() { const c = await store(); if (c) for (const q of await c.keys()) if (/\/luu\/r\d+-/.test(q.url) && !q.url.includes("/luu/" + RUN + "-")) await c.delete(q); }
/* mỗi người thợ là một luồng có giọng đọc riêng; mỗi lần nhận một câu */
function worker(m, cfg) {
  const w = new Worker("worker.js", {type: "module"}); let cb = null;
  w.onmessage = ({data}) => { const c = cb; cb = null; if (c) data.err ? c[1](Error(data.err)) : c[0](data); };
  w.onerror = e => { const c = cb; cb = null; if (c) c[1](Error(e.message || "Không mở được luồng đọc")); };
  const ask = d => new Promise((a, b) => { cb = [a, b]; w.postMessage(d); });
  return {ask, end: () => w.terminate(), open: () => ask({model: m, cfg})};
}
/* gói zip không nén */
const CRC = Uint32Array.from({length: 256}, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = d => { let c = ~0; for (const x of d) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
function zip(files) {
  const body = [], cen = []; let off = 0;
  for (const [name, d] of files) {
    const nm = new TextEncoder().encode(name), h = (sig, extra) => { const b = new DataView(new ArrayBuffer(extra ? 46 : 30)); let p = 0; const w2 = v => { b.setUint16(p, v, true); p += 2; }, w4 = v => { b.setUint32(p, v, true); p += 4; };
      w4(sig); if (extra) w2(20); w2(20); w2(0); w2(0); w2(0); w2(0x5D9A); w4(crc(d)); w4(d.length); w4(d.length); w2(nm.length); w2(0); if (extra) { w2(0); w2(0); w2(0); w4(0); w4(off); } return b.buffer; };
    cen.push(h(0x02014b50, true), nm); body.push(h(0x04034b50, false), nm, d); off += 30 + nm.length + d.length;
  }
  const cl = files.reduce((n, [x]) => n + 46 + x.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cl, true); e.setUint32(16, off, true);
  return new Blob([...body, ...cen, e.buffer], {type: "application/zip"});
}
async function run(files) {
  if (busy) return; busy = true; show("#err", false); show("#c-go", false); show("#c-pick", false); show("#c-run"); st("Đang chuẩn bị…");
  let lock = null, stage = "voice"; const wl = async () => { try { if (document.visibilityState === "visible") lock = await navigator.wakeLock?.request("screen"); } catch (e) { /* không bắt buộc */ } };
  await wl(); document.addEventListener("visibilitychange", wl);
  try {
    await tidy().catch(() => {}); list = await (await fetch("list.json")).json(); keys = Object.keys(list);
    const [m, j] = files || await voice(); if (files) { await putC("json", j); await putC("model", m); }
    const cfg = JSON.parse(new TextDecoder().decode(j)); if (!cfg.phoneme_id_map || !cfg.audio) throw Error("Tệp .json không đúng");
    const lack = [...new Set(keys.flatMap(k => list[k].flat()).join("").normalize("NFD"))].filter(c => c !== "f" && !cfg.phoneme_id_map[c]);
    if (lack.length) throw Error("Giọng này thiếu âm " + lack.join(" "));
    /* chia danh sách thành các phần dài gần bằng nhau */
    const len = keys.map(k => list[k].flat().join("").length), sum = len.reduce((x, y) => x + y, 0); part = []; let acc = 0;
    keys.forEach((k, i) => { part[i] = Math.min(PARTS - 1, Math.floor(acc / sum * PARTS)); acc += len[i]; });
    const todo = []; let gone = 0;
    for (let i = 0; i < keys.length; i++) { if (clips.has(keys[i])) { gone += len[i]; continue; } const c = await getC(RUN + "-" + i); if (c && c.length) { clips.set(keys[i], c); early(keys[i]); gone += len[i]; } else todo.push(i); }
    for (let p = 0; p < PARTS; p++) partDone(p);
    if (todo.length) {
      st("Đang mở giọng đọc…"); stage = "model";
      const mem = navigator.deviceMemory || 8, want = Math.max(1, Math.min(4, mem <= 4 ? 2 : 4, Math.floor((navigator.hardwareConcurrency || 2) / 2))), team = [];
      try {
        for (let n = 0; n < want; n++) { const w = worker(m, cfg); try { await w.open(); team.push(w); } catch (e) { w.end(); if (!team.length) throw e; break; } }
        stage = "make"; const t0 = Date.now(); let made = 0, at = 0, stop = null;
        const tell = () => { const left = made > 400 ? Math.ceil((Date.now() - t0) / made * (sum - gone) / 60000) : 0; st("Đang đọc các câu…", clips.size + " / " + keys.length + (left ? ", còn khoảng " + left + " phút" : ""), gone / sum); };
        tell();
        await Promise.all(team.map(async w => {
          while (at < todo.length && !stop) {
            const i = todo[at++], k = keys[i];
            try { const r = await w.ask({i, groups: list[k], letter: /^[\u1780-\u17A2][\u17B6-\u17C6]*$/.test(k)}), c = mp3(r.a, cfg.audio.sample_rate); await loud(c, r.a, cfg.audio.sample_rate); await putC(RUN + "-" + i, c); clips.set(k, c); early(k); made += len[i]; gone += len[i]; tell(); partDone(part[i]); }
            catch (e) { stop = e; }
          }
        }));
        if (stop) throw stop;
      } finally { team.forEach(w => w.end()); }
    }
    show("#c-run", false); $("#done").textContent = "Đã xong";
  } catch (e) {
    console.warn(e); show("#c-run", false); show("#err");
    $("#err").textContent = stage === "voice" ? "Chưa tải được giọng đọc. Bạn có thể thử lại, hoặc tự tải tệp giọng rồi chọn ở dưới. (" + e.message + ")" : "Đang làm thì gặp lỗi. Hãy đóng bớt ứng dụng khác rồi mở lại trang, máy sẽ làm tiếp. (" + e.message + ")";
    if (stage === "voice") show("#c-pick"); else show("#c-go");
  } finally { busy = false; document.removeEventListener("visibilitychange", wl); lock?.release?.().catch(() => {}); }
}
function pack(p) {
  let o = 0; const idx = {}, parts = [];
  keys.forEach((k, i) => { if (part[i] !== p) return; const c = clips.get(k); idx[k] = [o, c.length]; o += c.length; parts.push(c); });
  const all = new Uint8Array(o); let q = 0; for (const c of parts) { all.set(c, q); q += c.length; }
  return zip([["giong.mp3", all], ["giong.json", new TextEncoder().encode(JSON.stringify(idx))]]);
}
/* vài câu đầu tiên: cho nghe thử ngay trong lúc máy chạy */
function early(k) {
  const box = $("#early"); if (k.length < 12 || k.length > 45 || box.children.length > 2) return;
  const b = document.createElement("button"); b.textContent = k; b.onclick = () => play(clips.get(k)); box.append(b); show("#c-early");
}
/* phần nào đủ câu thì hiện nút lưu ngay, các phần khác vẫn đọc tiếp */
function partDone(p) {
  if ($("#p" + p)) return; let n = 0; for (let i = 0; i < keys.length; i++) if (part[i] === p) { const c = clips.get(keys[i]); if (!c) return; n += c.length; }
  const b = document.createElement("button"); b.id = "p" + p; b.textContent = "Lưu tệp " + (p + 1) + " (" + (n / 1e6).toFixed(1) + " MB)";
  b.onclick = () => { const u = URL.createObjectURL(pack(p)), a = document.createElement("a"); a.href = u; a.download = "giong-bopha-b1-moi-" + (p + 1) + ".zip"; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
  const box = $("#files"); box.insertBefore(b, [...box.children].find(x => x.id > b.id) || null);
  const sm = $("#samples"); let k = 0; keys.forEach((t, i) => { if (part[i] !== p || k > 2 || t.length < 20 || t.length > 45) return; k++; const s = document.createElement("button"); s.textContent = t; s.onclick = () => play(clips.get(t)); sm.append(s); });
  show("#c-end");
}
const au = new Audio(); let url = null;
function play(c) { if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(new Blob([c], {type: "audio/mpeg"})); au.src = url; au.play().catch(e => console.warn(e)); }
$("#go").disabled = false; $("#go").textContent = "Tải giọng và bắt đầu"; $("#go").onclick = () => run(); $("#retry").onclick = () => run(); $("#pick").onclick = () => $("#file").click();
$("#file").onchange = async e => {
  const f = [...e.target.files], j = f.find(x => /\.json/i.test(x.name) || x.size < 1e6), m = f.find(x => x !== j && x.size > 1e6); e.target.value = "";
  if (!j || !m) { show("#err"); $("#err").textContent = "Hãy chọn cùng lúc hai tệp: tệp .onnx (khoảng 64 MB) và tệp .onnx.json."; return; }
  run([new Uint8Array(await m.arrayBuffer()), new Uint8Array(await j.arrayBuffer())]);
};
