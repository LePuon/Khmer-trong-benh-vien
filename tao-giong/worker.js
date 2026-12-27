/* Chạy giọng đọc trong luồng riêng để nhiều câu được đọc cùng lúc. */
import * as ort from "./ort.wasm.min.mjs";
ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = new URL("./", location.href).href;
let ses, cfg;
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
async function pcm(ses, cfg, groups, letter) {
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
  return all;
}
onmessage = async ({data: d}) => {
  try {
    if (d.model) { cfg = d.cfg; ses = await ort.InferenceSession.create(d.model, {executionProviders: ["wasm"]}); postMessage({ready: true}); }
    else { const a = await pcm(ses, cfg, d.groups, d.letter); postMessage({i: d.i, a}, [a.buffer]); }
  } catch (e) { postMessage({i: d.i, err: String(e && e.message || e)}); }
};
