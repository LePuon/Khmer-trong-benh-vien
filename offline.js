{
/* Cài vào máy và báo khi đã dùng được không cần mạng */
const $ = s => document.querySelector(s);
/* dòng trạng thái; có việc để làm thì chạm vào được */
const sync = (t, act) => { const e = $("#sync"); e.textContent = t; e.onclick = act || null; e.style.textDecoration = act ? "underline" : ""; e.style.cursor = act ? "pointer" : ""; act ? (e.setAttribute("role", "button"), e.tabIndex = 0) : (e.removeAttribute("role"), e.removeAttribute("tabindex")); e.onkeydown = act ? k => { if (k.key === "Enter") act(); } : null; };
/* core: bài học đã lưu trong máy; voice: các phần giọng đọc, do app.js báo sang */
let core = false, voice = window.GIONG || null;
function show() {
  if (!core || $("#new-v")) return;
  if (!voice || voice.n >= voice.total) return sync("Đã dùng được offline");
  const k = voice.n + "/" + voice.total;
  if (voice.state === "tai") return sync("Bài học đã dùng được offline, đang tải giọng đọc " + k);
  sync("Bài học đã dùng được offline. " + (voice.state === "day" ? "Máy thiếu chỗ để lưu giọng đọc (" : "Giọng đọc mới tải ") + k + (voice.state === "day" ? ")" : "") + ". Chạm để tải tiếp", () => dispatchEvent(new Event("giong-tiep")));
}
addEventListener("giong", e => { voice = e.detail; show(); });
const lost = () => sync("Chưa lưu được bài học vào máy. Kiểm tra mạng rồi chạm để thử lại", () => location.reload());
const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), android = /Android/.test(ua);
const inApp = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
let ask = null;

function card() {
  if (inApp) { $("#i-card").hidden = true; return; }
  $("#i-card").hidden = false; $("#i-btn").hidden = !ask;
  $("#i-body").innerHTML = ios ? "<ol><li>Mở trang này bằng Safari, chạm nút Chia sẻ, chọn <b>Thêm vào MH chính</b> (Add to Home Screen). Nếu có mục <b>Mở dưới dạng ứng dụng web</b> thì để bật.</li><li>Mở biểu tượng vừa thêm <b>một lần khi còn mạng</b>, chờ dòng “Đã dùng được offline”.</li><li>Từ đó luôn học trong biểu tượng này. Tiến độ trong Safari không chuyển sang.</li></ol>"
    : ask ? "<p>Bấm nút dưới đây, rồi mở biểu tượng mới trên màn hình. Lần sau không cần mạng.</p>"
    : android ? "<ol><li>Mở trang này bằng Chrome, chạm menu ⋮, chọn <b>Thêm vào màn hình chính</b> hoặc <b>Cài đặt ứng dụng</b>.</li><li>Chờ dòng “Đã dùng được offline” rồi hãy tắt mạng.</li></ol>"
    : "<ol><li>Mở trang này bằng Chrome hoặc Edge, bấm biểu tượng cài đặt ở cuối thanh địa chỉ.</li><li>Chờ dòng “Đã dùng được offline” rồi hãy tắt mạng.</li></ol>";
}
addEventListener("beforeinstallprompt", e => { e.preventDefault(); ask = e; card(); });
addEventListener("appinstalled", () => { ask = null; $("#i-card").hidden = true; });
$("#i-btn").onclick = async () => { if (!ask) return; const a = ask; ask = null; a.prompt(); await a.userChoice.catch(() => {}); card(); };
card();

function newVersion() {
  if ($("#new-v")) return;
  const d = document.createElement("div"); d.id = "new-v"; d.setAttribute("role", "status");
  d.style.cssText = "position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:60;display:flex;gap:12px;align-items:center;justify-content:space-between;max-width:520px;margin:0 auto;padding:12px 14px;border-radius:14px;background:#111a3f;color:#fff;box-shadow:0 6px 24px rgba(0,0,0,.3)";
  const t = document.createElement("span"); t.textContent = "Đã có bản mới.";
  const b = document.createElement("button"); b.className = "blue"; b.textContent = "Mở bản mới"; b.onclick = () => location.reload();
  d.append(t, b); document.body.append(d); sync("Đã có bản mới");
}

async function boot() {
  if (!("serviceWorker" in navigator)) { sync("Trình duyệt này không hỗ trợ dùng offline"); return; }
  navigator.serviceWorker.addEventListener("message", e => { if (e.data && "ready" in e.data) { core = e.data.ready; core ? show() : lost(); } });
  try {
    const had = !!navigator.serviceWorker.controller;
    if (had) navigator.serviceWorker.controller.postMessage("check");
    /* đã có bản cũ: báo khi đang tải và khi bản mới sẵn sàng */
    if (had) navigator.serviceWorker.addEventListener("controllerchange", newVersion);
    navigator.serviceWorker.register("sw.js", {scope: "./", updateViaCache: "none"}).then(g => {
      const watch = () => { const w = g.installing; if (!w) return; if (had) sync("Đang tải bản mới…"); w.addEventListener("statechange", () => { if (w.state === "redundant" && !$("#new-v")) { if (had) show(); else if (!core) lost(); } }); };
      watch(); g.addEventListener("updatefound", watch);
      let last = Date.now();
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && Date.now() - last > 6e5) { last = Date.now(); g.update().catch(() => {}); } });
    }).catch(() => { if (!had) lost(); });
    const reg = await navigator.serviceWorker.ready;
    if (reg.active) reg.active.postMessage("check");
  } catch (e) { lost(); }
}
boot();
if (inApp && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
