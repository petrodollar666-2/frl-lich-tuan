/* Lớp dữ liệu FRL lịch tuần — thay claude.use("db") bằng Google Apps Script web app.
   DÁN URL WEB APP (kết thúc bằng /exec) VÀO DÒNG DƯỚI: */
window.API_URL = "https://script.google.com/macros/s/AKfycbxZGwRlC15igGQqo2cn73dc3k_dRHZgUGtV97nP0q-_d9CAx-4FcyWHORjPF1JQ8aS3/exec";
/* Thử cục bộ không cần Google: mở index.html?mock=1 (dữ liệu lấy từ seed/, mã Lab = 1234, mã chủ = 9999). */

(function () {
  const LS = {
    get(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } },
    set(k, v) { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} }
  };
  const MOCK = /[?&]mock=1/.test(location.search);
  const PATHS = ["week/current", "week/events", "week/events_full", "week/flags"];

  /* ---------- gọi máy chủ ---------- */
  async function mockCall(req) {
    const K = "frl_mock_db";
    let db = null; try { db = JSON.parse(LS.get(K) || "null"); } catch (e) {}
    if (!db) {
      db = {};
      const seed = await (await fetch("seed/seed-all.json")).json();
      for (const p of PATHS) if (seed[p]) db[p] = seed[p];
    }
    const role = req.pin === "9999" ? "owner" : req.pin === "1234" ? "lab" : "";
    let res;
    if (req.action === "all") res = { ok: true, docs: db };
    else if (req.action === "check") res = role ? { ok: true, role } : { ok: false, err: "pin" };
    else if (req.action === "set") {
      if (!role && req.path !== "week/current") res = { ok: false, err: "pin" };
      else { const cur = db[req.path]; if (cur && !req.force && (cur.at || 0) > (req.seen || 0) + 1) res = { ok: false, err: "conflict", at: cur.at }; else { db[req.path] = req.data; res = { ok: true }; } }
    } else if (req.action === "import") {
      if (role !== "owner") res = { ok: false, err: "pin" };
      else { for (const p of PATHS) if (req.docs[p]) db[p] = req.docs[p]; res = { ok: true }; }
    } else res = { ok: false, err: "action" };
    LS.set(K, JSON.stringify(db));
    await new Promise(r => setTimeout(r, 120));
    return res;
  }
  async function call(req) {
    if (MOCK) return mockCall(req);
    if (!/^https:\/\/script\.google\.com\//.test(window.API_URL)) throw new Error("Chưa cấu hình API_URL trong backend.js");
    if (req.action === "all") {
      const r = await fetch(window.API_URL + "?action=all&t=" + Date.now());
      return r.json();
    }
    // text/plain để trình duyệt không gửi preflight CORS
    const r = await fetch(window.API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(req) });
    return r.json();
  }
  window.FRL_CALL = call;

  /* ---------- mã Lab ---------- */
  window.AUTH = {
    ok: () => !!LS.get("frl_pin"),
    pin: () => LS.get("frl_pin"),
    role: () => LS.get("frl_role"),
    name: () => LS.get("frl_name"),
    async login() {
      const pin = prompt("Nhập mã để sửa Lịch tuần quan trọng / Lịch tuần đầy đủ (chỉ cần nhập 1 lần trên máy này).\nLịch làm việc của Lab thì ai cũng sửa được, không cần mã.");
      if (!pin) return;
      let r; try { r = await call({ action: "check", pin: pin.trim() }); } catch (e) { alert("Không kết nối được máy chủ: " + e.message); return; }
      if (!r.ok) { alert("Mã không đúng."); return; }
      const nm = prompt("Tên của bạn (để hiện “cập nhật bởi …”, có thể bỏ trống):", LS.get("frl_name")) || "";
      LS.set("frl_pin", pin.trim()); LS.set("frl_role", r.role); LS.set("frl_name", nm.trim());
      location.reload();
    },
    logout() {
      if (!confirm("Thoát quyền sửa trên máy này? (nên làm khi dùng máy công cộng)")) return;
      ["frl_pin", "frl_role", "frl_name"].forEach(k => LS.set(k, "")); location.reload();
    }
  };

  /* ---------- giả lập API db cũ: doc(path).get/set/onSnapshot ---------- */
  let cache = {}, subs = {}, timer = null, inflight = null;
  const snap = d => ({ exists: !!d, data: () => d, metadata: {} });
  async function pull() {
    if (inflight) return inflight;
    inflight = (async () => {
      const r = await call({ action: "all" });
      if (!r.ok) throw new Error(r.err || "read");
      const docs = r.docs || {};
      for (const p of Object.keys(subs)) {
        const d = docs[p] || null, old = cache[p];
        const changed = old === undefined || (old && old.at) !== (d && d.at) || (!!old !== !!d);
        cache[p] = d;
        if (changed) subs[p].forEach(s => { try { s.cb(snap(d)); } catch (e) { console.error(e); } });
      }
      for (const p of PATHS) if (!(p in subs)) cache[p] = docs[p] || null;
      return docs;
    })();
    try { return await inflight; } finally { inflight = null; }
  }
  function startPoll() {
    if (timer) return;
    timer = setInterval(() => { if (document.visibilityState === "visible") pull().catch(() => {}); }, 30000);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") pull().catch(() => {}); });
  }
  const DB = {
    doc(path) {
      return {
        async get() { const r = await call({ action: "all" }); if (!r.ok) throw new Error(r.err || "read"); return snap((r.docs || {})[path] || null); }, // không báo cho onSnapshot, để SAFE.save so `at` đúng
        async set(obj, opt) {
          const r = await call({ action: "set", path, data: obj, pin: window.AUTH.pin(), seen: (opt && opt.seen) || 0, force: true });
          if (!r.ok) {
            if (r.err === "pin") { LS.set("frl_pin", ""); alert(path === "week/current" ? "Không lưu được — thử lại." : "Cần mã để sửa lịch tuần (hoặc mã đã đổi) — bấm 🔑 để nhập mã."); }
            throw new Error(r.err || "write");
          }
          cache[path] = obj;
        },
        onSnapshot(cb, err) {
          (subs[path] = subs[path] || []).push({ cb, err });
          delete cache[path];
          pull().catch(e => (err && err(e)));
          startPoll();
          return () => { subs[path] = subs[path].filter(s => s.cb !== cb); };
        }
      };
    }
  };
  window.mkDb = () => DB;

  /* ---------- nút trên thanh tab ---------- */
  function newWeekDialog() {
    const M = document.createElement("div"); M.id = "nwm";
    M.innerHTML = '<div class="b"><b>📥 Tuần mới — thay toàn bộ dữ liệu</b>' +
      '<div>Chọn file <code>seed-all.json</code> của tuần mới (hoặc dán nội dung vào ô). Dữ liệu cũ sẽ bị thay; bản cũ vẫn còn trong lịch sử phiên bản của Google Sheet.</div>' +
      '<input type="file" accept=".json,application/json"><textarea placeholder="{ &quot;week/current&quot;: {...}, &quot;week/events&quot;: {...}, ... }"></textarea>' +
      '<div style="display:flex;gap:8px;align-items:center"><button class="btn go">Nạp tuần mới</button><button class="btn ghost cx">Hủy</button><span class="s"></span></div></div>';
    const ta = M.querySelector("textarea"), s = M.querySelector(".s");
    M.querySelector("input").onchange = async e => { const f = e.target.files[0]; if (f) ta.value = await f.text(); };
    M.querySelector(".cx").onclick = () => M.remove();
    M.querySelector(".go").onclick = async () => {
      let docs; try { docs = JSON.parse(ta.value); } catch (e) { s.textContent = "JSON không hợp lệ"; return; }
      const now = Date.now(), out = {};
      for (const p of PATHS) if (docs[p]) out[p] = Object.assign({ at: now }, docs[p], { at: now, by: window.AUTH.name() || null });
      if (!Object.keys(out).length) { s.textContent = "Không thấy mục week/... nào"; return; }
      s.textContent = "Đang nạp…";
      const r = await call({ action: "import", docs: out, pin: window.AUTH.pin() });
      if (!r.ok) { s.textContent = r.err === "pin" ? "Cần mã CHỦ (không phải mã Lab)" : "Lỗi: " + r.err; return; }
      location.reload();
    };
    document.body.appendChild(M);
  }
  document.addEventListener("DOMContentLoaded", () => {
    const b = document.getElementById("pinbtn"), n = document.getElementById("newwk");
    // mã đã lưu có thể là mã cũ: kiểm tra lại với máy chủ mỗi lần mở trang
    if (window.AUTH.ok()) call({ action: "check", pin: window.AUTH.pin() }).then(r => {
      if (r && r.ok === false && r.err === "pin") {
        ["frl_pin", "frl_role"].forEach(k => LS.set(k, ""));
        if (confirm("Mã sửa lịch tuần lưu trên máy này đã cũ (mã đã đổi).\nOK = nhập mã mới ngay · Hủy = chỉ xem")) window.AUTH.login(); else location.reload();
      } else if (r && r.ok && r.role !== window.AUTH.role()) LS.set("frl_role", r.role);
    }).catch(() => {});
    if (window.AUTH.ok()) { b.textContent = "🔓 " + (window.AUTH.name() || "Đang có quyền sửa lịch tuần") + " · Thoát"; b.onclick = window.AUTH.logout; }
    else b.onclick = window.AUTH.login;
    if (window.AUTH.role() === "owner") { n.hidden = false; n.onclick = newWeekDialog; }
    if (MOCK) document.title = "[MOCK] " + document.title;
  });
})();
