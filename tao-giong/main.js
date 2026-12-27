/* Chạy giọng đọc ngay trong trình duyệt. Cách ghép âm và nghỉ hơi theo kh-tts (MIT, Sethar TyKun). */
import * as ort from "./ort.wasm.min.mjs";
const BASE = "https://huggingface.co/sethartykun/kh-tts-bopha/resolve/main/", NAME = "km_KH-bopha-medium.onnx";
const STORE = "tao-giong-1", RUN = "r2", KBPS = 32;
const $ = s => document.querySelector(s), show = (s, v = true) => { $(s).hidden = !v; };
const SAMPLES = ["អូន", "សុខភាព", "ខ្ញុំក៏ខ្លាចដែរ។", "ដាក់បំពង់", "អូយ! អ៊ំខ្លាំងណាស់!", "ល្អណាស់ អ៊ំយល់ហើយ។"];
ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = new URL("./", location.href).href;
let list, keys, clips = new Map(), busy = false, zipBlob = null;

const store = () => "caches" in window ? caches.open(STORE).catch(() => null) : null;
const ck = n => new URL("luu/" + n, location.href).href;
async function getC(n) { const c = await store(); const r = c && await c.match(ck(n)); return r ? new Uint8Array(await r.arrayBuffer()) : null; }
async function putC(n, d) { try { const c = await store(); if (c) await c.put(ck(n), new Response(d)); } catch (e) { /* hết chỗ thì thôi, vẫn làm tiếp */ } }
const st = (t, d = "", v) => { $("#st").textContent = t; $("#det").textContent = d; if (v === undefined) $("#pg").removeAttribute("value"); else $("#pg").value = v; };
const pause = () => new Promise(r => setTimeout(r, 0));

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
function idsOf(ipa, map) {
  const o = [...map["^"], ...map["_"]];
  if (!map.f) ipa = ipa.replace(/f/g, "hʋ");
  for (const ch of ipa.normalize("NFD")) if (map[ch]) o.push(...map[ch], ...map["_"]);
  o.push(...map["$"]); return BigInt64Array.from(o, BigInt);
}
async function sayIpa(ses, cfg, ipa, letter) {
  const id = idsOf(ipa, cfg.phoneme_id_map), inf = cfg.inference || {};
  const scales = Float32Array.from([inf.noise_scale ?? 0.667, (inf.length_scale ?? 1) * (letter ? 1.2 : 1.05), letter ? 0.6 : 1]);
  const r = await ses.run({input: new ort.Tensor("int64", id, [1, id.length]), input_lengths: new ort.Tensor("int64", BigInt64Array.of(BigInt(id.length)), [1]), scales: new ort.Tensor("float32", scales, [3])});
  const t = r[ses.outputNames[0]], d = Float32Array.from(t.data); t.dispose?.(); return d;
}
function trim(a, sr) {
  let pk = 0; for (const x of a) pk = Math.max(pk, Math.abs(x)); if (!(pk > 0.01)) return null;
  const th = pk * 0.02; let i = 0, j = a.length - 1; while (i < j && Math.abs(a[i]) < th) i++; while (j > i && Math.abs(a[j]) < th) j--;
  return a.slice(Math.max(0, i - sr * 0.03 | 0), Math.min(a.length, j + sr * 0.08 | 0));
}
async function clip(ses, cfg, groups, letter) {
  const sr = cfg.audio.sample_rate, parts = [];
  for (let s = 0; s < groups.length; s++) for (let g = 0; g < groups[s].length; g++) {
    let a = null;
    for (let k = 0; k < 4; k++) { const b = trim(await sayIpa(ses, cfg, groups[s][g], letter), sr); if (!b) continue; a = b; const t = b.length / sr; if (t > 0.18 && (!letter || t < 2)) break; }
    if (!a) throw Error("Giọng đọc không ra tiếng ở một câu");
    parts.push(a); const last = g === groups[s].length - 1;
    if (!last) parts.push(new Float32Array(sr * 0.2 | 0)); else if (s < groups.length - 1) parts.push(new Float32Array(sr * 0.4 | 0));
  }
  const n = parts.reduce((x, p) => x + p.length, 0), tail = sr * 0.12 | 0, all = new Int16Array(n + tail); let pk = 0, o = 0;
  for (const p of parts) for (const x of p) pk = Math.max(pk, Math.abs(x));
  for (const p of parts) for (const x of p) all[o++] = Math.round(x / pk * 0.89 * 32767);
  const enc = new lamejs.Mp3Encoder(1, sr, KBPS), out = [];
  for (let i = 0; i < all.length; i += 1152) { const b = enc.encodeBuffer(all.subarray(i, i + 1152)); if (b.length) out.push(new Uint8Array(b)); }
  const e = enc.flush(); if (e.length) out.push(new Uint8Array(e));
  return new Uint8Array(await new Blob(out).arrayBuffer());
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
    list = await (await fetch("list.json")).json(); keys = Object.keys(list);
    const [m, j] = files || await voice(); if (files) { await putC("json", j); await putC("model", m); }
    const cfg = JSON.parse(new TextDecoder().decode(j)); if (!cfg.phoneme_id_map || !cfg.audio) throw Error("Tệp .json không đúng");
    const lack = [...new Set(keys.flatMap(k => list[k].flat()).join("").normalize("NFD"))].filter(c => c !== "f" && !cfg.phoneme_id_map[c]);
    if (lack.length) throw Error("Giọng này thiếu âm " + lack.join(" "));
    st("Đang mở giọng đọc…"); stage = "model";
    const ses = await ort.InferenceSession.create(m, {executionProviders: ["wasm"]});
    stage = "make"; const t0 = Date.now(); let made = 0;
    for (let i = 0; i < keys.length; i++) {
      const id = RUN + "-" + i; let c = await getC(id);
      if (!c || !c.length) { c = await clip(ses, cfg, list[keys[i]], /^[\u1780-\u17A2][\u17B6-\u17C6]*$/.test(keys[i])); await putC(id, c); made++; }
      clips.set(keys[i], c);
      const left = made > 5 ? Math.ceil((Date.now() - t0) / made * (keys.length - i - 1) / 60000) : 0;
      st("Đang đọc các câu…", (i + 1) + " / " + keys.length + (left ? ", còn khoảng " + left + " phút" : ""), (i + 1) / keys.length); await pause();
    }
    await ses.release?.(); finish();
  } catch (e) {
    console.warn(e); show("#c-run", false); show("#err");
    $("#err").textContent = stage === "voice" ? "Chưa tải được giọng đọc. Bạn có thể thử lại, hoặc tự tải tệp giọng rồi chọn ở dưới. (" + e.message + ")" : "Đang làm thì gặp lỗi. Hãy đóng bớt ứng dụng khác rồi mở lại trang, máy sẽ làm tiếp. (" + e.message + ")";
    if (stage === "voice") show("#c-pick"); else show("#c-go");
  } finally { busy = false; document.removeEventListener("visibilitychange", wl); lock?.release?.().catch(() => {}); }
}
function finish() {
  let o = 0; const idx = {}, parts = [];
  for (const k of keys) { const c = clips.get(k); idx[k] = [o, c.length]; o += c.length; parts.push(c); }
  const all = new Uint8Array(o); let p = 0; for (const c of parts) { all.set(c, p); p += c.length; }
  zipBlob = zip([["giong.mp3", all], ["giong.json", new TextEncoder().encode(JSON.stringify(idx))]]);
  const box = $("#samples"), au = new Audio(); box.textContent = ""; let u = null;
  for (const k of SAMPLES) { const b = document.createElement("button"); b.textContent = k; b.onclick = () => { if (u) URL.revokeObjectURL(u); u = URL.createObjectURL(new Blob([clips.get(k)], {type: "audio/mpeg"})); au.src = u; au.play().catch(e => console.warn(e)); }; box.append(b); }
  show("#c-run", false); show("#c-end"); $("#save").textContent = "Lưu tệp âm thanh (" + (zipBlob.size / 1e6).toFixed(1) + " MB)";
}
$("#go").disabled = false; $("#go").textContent = "Tải giọng và bắt đầu"; $("#go").onclick = () => run(); $("#retry").onclick = () => run(); $("#pick").onclick = () => $("#file").click();
$("#file").onchange = async e => {
  const f = [...e.target.files], j = f.find(x => /\.json/i.test(x.name) || x.size < 1e6), m = f.find(x => x !== j && x.size > 1e6); e.target.value = "";
  if (!j || !m) { show("#err"); $("#err").textContent = "Hãy chọn cùng lúc hai tệp: tệp .onnx (khoảng 64 MB) và tệp .onnx.json."; return; }
  run([new Uint8Array(await m.arrayBuffer()), new Uint8Array(await j.arrayBuffer())]);
};
$("#save").onclick = () => { const u = URL.createObjectURL(zipBlob), a = document.createElement("a"); a.href = u; a.download = "giong-bopha-2.zip"; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
