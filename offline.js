{
/* Cài vào máy và báo khi đã dùng được không cần mạng */
const $ = s => document.querySelector(s), sync = t => { $("#sync").textContent = t; };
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

async function boot() {
  if (!("serviceWorker" in navigator)) { sync("Trình duyệt này không hỗ trợ dùng offline"); return; }
  navigator.serviceWorker.addEventListener("message", e => { if (e.data && "ready" in e.data) sync(e.data.ready ? "Đã dùng được offline" : "Chưa tải đủ để dùng offline"); });
  try {
    const had = !!navigator.serviceWorker.controller;
    if (had) navigator.serviceWorker.controller.postMessage("check");
    navigator.serviceWorker.register("sw.js", {scope: "./", updateViaCache: "none"}).catch(() => { if (!had) sync("Chưa tải được để dùng offline"); });
    const reg = await navigator.serviceWorker.ready;
    if (reg.active) reg.active.postMessage("check");
  } catch (e) { sync("Chưa tải được để dùng offline"); }
}
boot();
if (inApp && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
