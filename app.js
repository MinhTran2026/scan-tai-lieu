// Scan Tài Liệu – bản web thử, một link cho cả iPhone và Android. Mọi xử lý nằm trên máy, không gửi ảnh đi đâu.
"use strict";
/* một link cho cả hai loại máy: Android có nút Cài đặt, iPhone thêm vào màn hình chính bằng nút Chia sẻ */
const AND = /Android/i.test(navigator.userAgent), TRONG = /Zalo|FBAN|FBAV|Messenger|Instagram|; wv\)/i.test(navigator.userAgent), MAY = AND ? "điện thoại" : "iPhone";
let inst = null;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); inst = e; if (docs && view === "home" && !running && document.activeElement !== $("#tim")) draw(); });
addEventListener("appinstalled", () => { inst = null; if (docs && view === "home" && !running) draw(); });
const moi = () => { const t = TRONG ? `Bạn đang mở link bên trong app khác. Bấm dấu ⋯ hoặc ⋮ ở góc màn hình, chọn mở bằng ${AND ? "Chrome" : "Safari"}, rồi cài từ đó.` : !AND ? "Trong Safari: bấm nút Chia sẻ → Thêm vào MH chính, rồi mở app từ đó. Tài liệu scan ở Safari không tự chuyển sang app." : inst ? "Mở nhanh như app, không cần tệp APK." : "Trong Chrome: bấm ⋮ ở góc trên → Cài đặt ứng dụng hoặc Thêm vào màn hình chính.";
  return `<div class="card"><div><b>${TRONG ? "Mở bằng trình duyệt để cài" : "Cài lên màn hình chính"}</b><span class="sub">${t}</span>${inst && !TRONG ? `<div class="chips" style="padding:8px 0 0">${chip("cai", "Cài đặt", true)}</div>` : ""}</div></div>`; };
const VER = "0.6.4w", STAMP = "Tạo bằng app Scan Tài Liệu", MAXSRC = 3600, MAX = 3000, NGAY = 86400000;
/* chỉ ở bản thử: cuối trang ghi thêm bản quét, bản xuất, loại máy, giờ xuất để dò lỗi. Bỏ khi phát hành */
const THU = true;
let may = (() => { const u = navigator.userAgent, a = /Android ([\d.]+); ([^;)]+)/.exec(u), i = /Version\/([\d.]+)/.exec(u) || /OS (\d+[_\d]*) like Mac/.exec(u); return a ? "Android " + a[1] + (a[2].trim() === "K" ? "" : " " + a[2].replace(/ Build.*/, "").trim()) : /iPhone|iPad|Macintosh/.test(u) ? ((/iPad/.test(u) || /Macintosh/.test(u) && navigator.maxTouchPoints > 1) && Math.min(screen.width, screen.height) >= 600 ? "iPad" : /iPhone|iPad/.test(u) || navigator.maxTouchPoints > 1 ? "iPhone" : "Mac") + (i ? " " + i[1].replace(/_/g, ".") : "") : AND ? "Android" : "máy tính"; })();
/* máy Apple mà không đọc được số phiên bản thì không đoán loại máy */
if (/^(iPhone|iPad)$/.test(may)) may = "iPhone (iPad)";
/* Chrome Android giấu tên máy trong userAgent, phải hỏi riêng */
if (AND && navigator.userAgentData && navigator.userAgentData.getHighEntropyValues) navigator.userAgentData.getHighEntropyValues(["model", "platformVersion"]).then((h) => { if (h.model) may = `Android ${(h.platformVersion || "").split(".")[0]} ${h.model}`.replace(/ +/g, " "); }).catch(() => {});
const dau = () => { const t = new Date(); return `bản thử ${VER} · Quét bằng ${may.split(" ").slice(0, 2).join(" ")} · Xuất ${two(t.getDate())}/${two(t.getMonth() + 1)}/${t.getFullYear()} ${two(t.getHours())}h${two(t.getMinutes())}`; };
/* ghi ẩn trong PDF: thêm bản đã xử lý từng trang và tên máy đầy đủ */
const dauAn = () => `${dau()} · trang làm bằng ${[...new Set(cur.pages.map((p) => p.v || "bản cũ"))].join(", ")} · ${may}`;
const MODES = [["xoabong", "Xoá bóng"], ["goc", "Ảnh gốc"], ["xam", "Xám"], ["dentrang", "Đen trắng"]], SIZES = [[0, "Rõ nhất"], [5120, "Dưới 5 MB"], [2048, "Dưới 2 MB"], [1024, "Dưới 1 MB"]];
const LEVELS = [[3000, .75], [2600, .7], [2300, .66], [2000, .62], [1750, .58], [1500, .52], [1300, .46], [1100, .4], [900, .35]];
const $ = (q) => document.querySelector(q), two = (n) => String(n).padStart(2, "0"), day = (t) => { const d = new Date(t); return `${two(d.getDate())}-${two(d.getMonth() + 1)}-${d.getFullYear()}`; };
const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D"), fileName = (s) => plain(s).replace(/[^A-Za-z0-9-]+/g, "_").replace(/^_+|_+$/g, "") || "Scan", mb = (n) => n < 1048576 ? Math.max(1, Math.round(n / 1024)) + " KB" : (n / 1048576).toFixed(1).replace(".", ",") + " MB";
let docs = [], view = "home", cur = null, sel = 0, find = "", out = { kind: "pdf", kb: 0, to: true }, pro = localStorage.getItem("pro") === "1", ready = null;

// ---------- lưu trên máy (IndexedDB): bảng doc giữ danh sách, bảng anh giữ ảnh ----------
const db = new Promise((ok, no) => { const r = indexedDB.open("scan", 1); r.onupgradeneeded = () => { r.result.createObjectStore("doc", { keyPath: "id" }); r.result.createObjectStore("anh"); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (st, mode, f) => { const d = await db; return new Promise((ok, no) => { const t = d.transaction(st, mode), r = f(t.objectStore(st)); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error || new Error("Máy không đủ chỗ lưu")); }); };
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
/* cất dạng ArrayBuffer: Safari từng làm hỏng Blob trong IndexedDB */
const putImg = async (blob) => { const k = newId(), b = await blob.arrayBuffer(); await tx("anh", "readwrite", (s) => s.put(b, k)); return k; };
const getImg = async (k) => { const b = await tx("anh", "readonly", (s) => s.get(k)); if (!b) throw new Error("Không tìm thấy ảnh trang"); return new Blob([b], { type: "image/jpeg" }); };
const delImg = async (ks) => { ks = ks.filter(Boolean); for (const k of ks) { if (urls[k]) { URL.revokeObjectURL(urls[k]); delete urls[k]; } } if (ks.length) await tx("anh", "readwrite", (s) => { ks.forEach((k) => s.delete(k)); }); };
const saveDoc = async (d) => { await tx("doc", "readwrite", (s) => s.put(d)); const i = docs.findIndex((x) => x.id === d.id); if (i < 0) docs.unshift(d); else docs[i] = d; if (cur && cur.id === d.id) cur = d; };
const urls = {}, url = async (k) => urls[k] || (urls[k] = URL.createObjectURL(await getImg(k)));
const filesOf = (ps) => [...new Set(ps.flatMap((p) => [p.src, p.out, p.nen, ...(p.parts || [])].filter(Boolean)))];

// ---------- xử lý ảnh trong worker ----------
let W, seq = 0; const wait = {};
const job = (cmd, m, tr = []) => new Promise((ok, no) => {
  if (!W) { W = new Worker("worker.js?v=29"); W.onmessage = (e) => { const p = wait[e.data.id]; delete wait[e.data.id]; e.data.err ? p.no(new Error(e.data.err)) : p.ok(e.data.r); }; W.onerror = (e) => { W = null; for (const k in wait) { wait[k].no(new Error("Máy hết bộ nhớ hoặc không chạy được bộ lọc: " + (e.message || ""))); delete wait[k]; } }; }
  const id = ++seq; wait[id] = { ok, no }; W.postMessage({ id, cmd, m }, tr);
});
const load = (blob) => new Promise((ok, no) => { const u = URL.createObjectURL(blob), i = new Image(); i.onload = () => { ok(i); setTimeout(() => URL.revokeObjectURL(u), 3000); }; i.onerror = () => { URL.revokeObjectURL(u); no(new Error("Không đọc được ảnh này")); }; i.src = u; });
/** vẽ ảnh lên canvas, thu về tối đa max điểm cạnh dài, xoay rot độ */
function paint(i, max, rot = 0) { const w0 = i.naturalWidth || i.width, h0 = i.naturalHeight || i.height, s = Math.min(1, max / Math.max(w0, h0)), w = Math.round(w0 * s), h = Math.round(h0 * s), c = document.createElement("canvas"), t = rot % 180 !== 0; c.width = t ? h : w; c.height = t ? w : h; const g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.translate(c.width / 2, c.height / 2); g.rotate(rot * Math.PI / 180); g.drawImage(i, -w / 2, -h / 2, w, h); return c; }
const data = (c) => { const d = c.getContext("2d").getImageData(0, 0, c.width, c.height), r = { buf: d.data.buffer, w: c.width, h: c.height }; c.width = c.height = 1; return r; };
const toJpeg = (c, q) => new Promise((ok, no) => c.toBlob((b) => { c.width = c.height = 1; b ? ok(b) : no(new Error("Không ghi được ảnh")); }, "image/jpeg", q));
const jpegOf = (r, q = .88) => { const c = document.createElement("canvas"); c.width = r.w; c.height = r.h; c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(r.buf), r.w, r.h), 0, 0); return toJpeg(c, q); };
async function render(src, mode, rot, flat) { const i = await load(await getImg(src)); if (mode === "goc" && !flat) return toJpeg(paint(i, MAX, rot), .88); const m = data(paint(i, MAX, rot)); return jpegOf(await job("loc", { ...m, mode, flat }, [m.buf])); }
async function makeCard(parts) { const sides = []; for (const k of parts) sides.push(data(paint(await load(await getImg(k)), 2200))); return jpegOf(await job("the", { sides }, sides.map((s) => s.buf)), .9); }

// ---------- hộp thoại ----------
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const ask = (t, p, no, yes) => new Promise((ok) => { $("#lop").innerHTML = `<div class="hop"><b>${esc(t)}</b><p>${esc(p)}</p><div class="nut">${no ? `<button data-k="0">${esc(no)}</button>` : ""}<button class="c" data-k="1">${esc(yes || "Đã hiểu")}</button></div></div>`; $("#lop").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; $("#lop").onclick = null; $("#lop").innerHTML = ""; ok(b.dataset.k === "1"); }; });
const busy = (t) => { $("#lop").onclick = null; $("#lop").innerHTML = t ? `<div class="hop ban"><i></i>${esc(t)}</div>` : ""; };
let running = false;
async function run(t, f) { if (running) return; running = true; if (t) busy(t); try { await f(); } catch (e) { busy(""); await ask("Chưa làm được", e && e.message || String(e)); } finally { busy(""); running = false; draw(); } }

// ---------- chụp → chỉnh mép → thành trang ----------
let job1 = null; // {files, into, card: null | [mặt trước], img, quad, cv}
const pick = (many) => { const i = $(many ? "#chon" : "#chup"); i.value = ""; i.click(); };
function startScan(o, many) { job1 = { files: [], added: 0, ...o }; many ? pick(true) : openCam(); }

// ---------- máy ảnh trong app: khung xanh bám theo tờ giấy ----------
let cam = null, live = null, camErr = "", torch = false;
function closeCam() { if (cam) cam.getTracks().forEach((t) => t.stop()); cam = null; live = null; torch = false; }
async function openCam() {
  camErr = ""; live = null; view = "cam"; draw(); const j = job1;
  try {
    if (!cam || cam.getVideoTracks()[0].readyState !== "live") { const M = navigator.mediaDevices; if (!M || !M.getUserMedia) throw new Error("no"); const s = await M.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 3840 }, height: { ideal: 2160 } } }); if (view !== "cam" || job1 !== j) { s.getTracks().forEach((t) => t.stop()); return; } cam = s; }
  } catch (e) { if (view !== "cam") return; camErr = e.name === "NotAllowedError" ? `Bạn chưa cho phép dùng máy ảnh. Vào Cài đặt → ${AND ? "Ứng dụng → Chrome → Quyền → Máy ảnh" : "Safari → Camera"} → Cho phép, rồi mở lại app. Hoặc bấm nút dưới để dùng máy ảnh của ${MAY}.` : `Không mở được máy ảnh trong app. Bạn bấm nút dưới để dùng máy ảnh của ${MAY}.`; }
  draw(); if (cam) watch(cam);
}
/** nhìn liên tục qua máy ảnh để tìm mép giấy, khung được làm mượt cho đỡ rung */
async function watch(s) {
  let miss = 0; const c = document.createElement("canvas");
  while (cam === s && view === "cam") {
    const v = $("#vid"); let q = null;
    if (v && v.videoWidth && !running && !document.hidden) {
      if (job1.ky) { frame(); await new Promise((ok) => setTimeout(ok, 250)); continue; }
      const k = 340 / Math.max(v.videoWidth, v.videoHeight); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k); const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(v, 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height);
      try { q = (await job("tim", { buf: d.data.buffer, w: c.width, h: c.height, card: !!job1.card }, [d.data.buffer])).quad; } catch (e) { q = null; }
      if (cam !== s || view !== "cam") return;
      if (q) { miss = 0; const near = live && q.every((p, i) => Math.hypot(p[0] - live[i][0], p[1] - live[i][1]) < .06); live = near ? q.map((p, i) => [(p[0] + live[i][0]) / 2, (p[1] + live[i][1]) / 2]) : q; } else if (++miss > 3) live = null;
      frame();
    }
    await new Promise((ok) => setTimeout(ok, 70));
  }
}
function frame() {
  const v = $("#vid"), o = $("#khung"); if (!v || !o) return; const r = o.getBoundingClientRect(), dpr = Math.min(3, devicePixelRatio || 1); o.width = r.width * dpr; o.height = r.height * dpr; const g = o.getContext("2d"); g.scale(dpr, dpr);
  const k = Math.min(r.width / v.videoWidth, r.height / v.videoHeight), w = v.videoWidth * k, h = v.videoHeight * k, x = (r.width - w) / 2, y = (r.height - h) / 2;
  if (live) { g.beginPath(); live.forEach((p, i) => g[i ? "lineTo" : "moveTo"](x + p[0] * w, y + p[1] * h)); g.closePath(); g.fillStyle = "#2dd4bf38"; g.fill(); g.strokeStyle = "#2dd4bf"; g.lineWidth = 3.5; g.lineJoin = "round"; g.stroke(); }
  if (job1.ky) { const [a, , b] = KHUNGKY, r0 = [x + a[0] * w, y + a[1] * h, (b[0] - a[0]) * w, (b[1] - a[1]) * h]; g.beginPath(); g.rect(0, 0, r.width, r.height); g.rect(...r0); g.fillStyle = "#0006"; g.fill("evenodd"); g.setLineDash([10, 7]); g.strokeStyle = "#2dd4bf"; g.lineWidth = 3; g.strokeRect(...r0); }
  const t = $("#nhac"); if (t) t.textContent = job1.ky ? "Đưa chữ ký vào khung, giấy trắng là đẹp nhất" : live ? "Đã thấy mép, bấm nút tròn để chụp" : job1.card ? "Đưa thẻ vào giữa khung hình" : "Đưa cả tờ giấy vào khung hình";
}
/** độ nét: mép chữ dốc hay thoải, đo riêng ngang và dọc rồi lấy chiều kém hơn (rung tay chỉ làm nhoè một chiều) */
function crisp(c, q) {
  const S = Math.min(700, c.width, c.height), cx = q ? (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4 : .5, cy = q ? (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4 : .5, H = [0, 1, 2, 3].map(() => new Uint32Array(256)); let n = 0;
  for (const o of [-.16, .16]) {
    const x = Math.max(0, Math.min(c.width - S, Math.round(cx * c.width - S / 2))), y = Math.max(0, Math.min(c.height - S, Math.round((cy + o) * c.height - S / 2))), d = c.getContext("2d").getImageData(x, y, S, S).data;
    for (let j = 8; j < S - 8; j += 2) for (let i = 8; i < S - 8; i++) { const k = (j * S + i) * 4 + 1; n++; H[0][Math.abs(d[k + 4] - d[k - 4])]++; H[1][Math.abs(d[k + 4 * S] - d[k - 4 * S])]++; H[2][Math.abs(d[k + 24] - d[k - 24])]++; H[3][Math.abs(d[k + 24 * S] - d[k - 24 * S])]++; }
  }
  const p = H.map((h) => { let s = 0, v = 255; while (v > 0 && (s += h[v]) < n * .004) v--; return v; });
  return { rank: Math.min(p[0], p[1]), net: Math.min(p[2], p[3]) < 30 ? 1 : Math.min(p[0] / p[2], p[1] / p[3]) }; // gần như không có chữ thì không đánh giá
}
/** bấm một lần, lấy nhiều khung hình trong khoảng nửa giây rồi giữ khung nét nhất */
const snap = () => { const v = $("#vid"); if (!v || !v.videoWidth) return; const q = job1.ky ? KHUNGKY : live; run("Giữ yên máy…", async () => {
  const mk = () => { const c = document.createElement("canvas"); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext("2d", { willReadFrequently: true }); return c; }; let a = mk(), b = mk(), top = null; const t0 = performance.now();
  for (let i = 0; i < 7 && (i < 3 || performance.now() - t0 < 900); i++) { await new Promise((ok) => setTimeout(ok, i ? 50 : 120)); if (!cam) break; b.getContext("2d").drawImage(v, 0, 0); const s = crisp(b, q); if (!top || s.rank > top.rank) { top = s; [a, b] = [b, a]; } }
  b.width = b.height = 1; if (!top) throw new Error("Máy ảnh vừa bị ngắt, bạn chụp lại nhé."); if (!job1.ky) busy("Đang tìm mép giấy…");
  job1.cv = a; job1.cam = true; job1.shake = top.net < NET; job1.net = top.net; await seek(); if (!job1.found && q) { job1.found = true; job1.quad = q.map((p) => [...p]); } job1.live = true; view = "crop";
}); };
const NET = .42, KHUNGKY = [[.05, .34], [.95, .34], [.95, .66], [.05, .66]];
document.addEventListener("visibilitychange", () => { if (document.hidden) { if (cam && view === "cam") closeCam(); } else if (view === "cam" && !cam && !camErr) openCam(); });

for (const q of ["#chup", "#chon"]) $(q).onchange = (e) => { const f = [...e.target.files]; if (!f.length) return; if (view === "ky") return kyNen(f[0]); if (!job1) return; if (job1.ky) f.length = 1; job1.files.push(...f); nextShot(); };
/* ảnh không mở được thì bỏ qua ảnh đó, làm tiếp ảnh sau; hết ảnh thì về tài liệu, không kẹt ở màn hình cũ */
const nextShot = () => run("Đang tìm mép giấy…", async () => {
  let c = null, bad = 0; while (!c && job1.files.length) { try { c = paint(await load(job1.files.shift()), MAXSRC); } catch (e) { bad++; } }
  if (!c) { leave(); throw new Error("Không đọc được ảnh này"); }
  if (bad) { busy(""); await ask("Bỏ qua " + bad + " ảnh", "Máy không mở được ảnh đó, app làm tiếp các ảnh còn lại."); busy("Đang tìm mép giấy…"); }
  job1.cv = c; job1.live = job1.shake = job1.cam = false; await seek(); view = "crop";
});
async function seek() { if (job1.ky) { job1.found = true; job1.quad = (job1.cam ? KHUNGKY : [[.02, .02], [.98, .02], [.98, .98], [.02, .98]]).map((p) => [...p]); return; } const s = data(paint(job1.cv, 400)), r = await job("tim", { ...s, card: !!job1.card }, [s.buf]); job1.found = !!r.quad; job1.quad = r.quad || [[.02, .02], [.98, .02], [.98, .98], [.02, .98]]; }
const accept = () => run("Đang cắt và làm rõ…", async () => {
  const j = job1, c = j.cv, d = c.getContext("2d").getImageData(0, 0, c.width, c.height), w = await job("cat", { buf: d.data.buffer, w: c.width, h: c.height, quad: j.quad, max: j.ky ? 2000 : MAX }, [d.data.buffer]);
  if (j.ky) return kyMoi(w, c);
  const src = await putImg(await jpegOf(w, .92)); c.width = c.height = 1; const at = Date.now(), name = (k) => { const t = new Date(at); return `${k} ${day(at)} ${two(t.getHours())}h${two(t.getMinutes())}`; };
  if (j.card) {
    j.card.push(src); let doc = j.into, old = null;
    const first = { src, out: src, mode: "goc", rot: 0, v: VER, parts: [...j.card] };
    if (!doc) { doc = { id: newId(), name: name("Thẻ"), at, pages: [first] }; await saveDoc(doc); j.into = doc; j.at = 0; }
    busy("Đang xếp thẻ lên trang A4…"); old = doc.pages[j.at]; const k = await putImg(await makeCard(j.card));
    doc = { ...doc, pages: doc.pages.map((p, i) => i === j.at ? { src: k, out: k, mode: "goc", rot: 0, v: VER, parts: [...j.card] } : p) }; await saveDoc(doc); j.into = doc;
    await delImg([old.src, old.out].filter((x) => !j.card.includes(x))); cur = doc; sel = j.at; view = j.card.length < 2 ? "flip" : "doc"; return;
  }
  /* ghi ảnh gốc trước khi lọc: có tắt giữa chừng cũng không mất trang */
  let doc = j.into || { id: newId(), name: name("Scan"), at, pages: [] }; const n = doc.pages.length, page = { src, out: src, mode: "goc", rot: 0, v: VER };
  doc = { ...doc, pages: [...doc.pages, page] }; await saveDoc(doc); j.into = doc; cur = doc; sel = n; j.added++;
  view = j.files.length ? "wait" : "more";
  let o; try { o = await putImg(await render(src, "xoabong", 0, true)); } catch (e) { view = "doc"; job1 = null; throw new Error("Trang đã lưu ở dạng ảnh gốc, nhưng chưa làm rõ được. Bạn thử bấm Xoá bóng lại.\n" + e.message); }
  doc = { ...doc, pages: doc.pages.map((p, i) => i === n ? { ...p, out: o, mode: "xoabong", flat: true } : p) }; await saveDoc(doc); j.into = doc; cur = doc;
}).then(() => { if (view === "wait") nextShot(); });
const change = (mode, rot, flat) => run("Đang xử lý…", async () => { const at = sel, old = cur.pages[at], o = mode === "goc" && !rot && !flat ? old.src : await putImg(await render(old.src, mode, rot, flat)); await saveDoc({ ...cur, pages: cur.pages.map((p, i) => i === at ? { ...p, out: o, mode, rot, flat, v: VER } : p) }); if (old.out !== old.src && old.out !== o) await delImg([old.out]); });
const allSame = () => run("Đang xử lý…", async () => { const mode = cur.pages[sel].mode; for (let i = 0; i < cur.pages.length; i++) { const p = cur.pages[i]; if (p.mode === mode || p.parts && mode === "xoabong") continue; busy(`Đang xử lý trang ${i + 1}/${cur.pages.length}…`); const o = await putImg(await render(p.src, mode, p.rot, !!p.flat)); await saveDoc({ ...cur, pages: cur.pages.map((q, k) => k === i ? { ...q, out: o, mode, v: VER } : q) }); if (p.out !== p.src) await delImg([p.out]); } });

// ---------- chữ ký: tách nét khỏi giấy, đổi nền, màu mực, độ đậm, cỡ ----------
const NENKY = [["", "Chỉ lấy nét"], ["#ffffff", "Trắng"], ["anh", "Chọn ảnh…"], ["#fff6dc", "Kem"], ["#dcebfd", "Xanh nhạt"], ["#fde4e7", "Hồng nhạt"]], MUCKY = [[0, "Màu gốc"], [0x111111, "Đen"], [0x1434a4, "Xanh"], [0xc8102e, "Đỏ"]], NETKY = [[-2, "Nét thật"], [-1, "Mảnh"], [0, "Vừa"], [1, "Đậm"], [2, "Rất đậm"]];
const kyCo = (z) => Math.max(.2, Math.min(4, z));
const toPng = (r) => new Promise((ok, no) => { const c = r.buf ? document.createElement("canvas") : r; if (r.buf) { c.width = r.w; c.height = r.h; c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(r.buf), r.w, r.h), 0, 0); } c.toBlob((b) => { c.width = c.height = 1; b ? ok(b) : no(new Error("Không ghi được ảnh")); }, "image/png"); });
/* đọc lỗi thì vẫn ở màn hình chỉnh khung, ảnh vừa chụp không mất */
async function kyMoi(w, c) {
  busy("Đang tách chữ ký…"); const anh = { buf: w.buf.slice(0), w: w.w, h: w.h }, o = await job("ky", { ...w, ink: 0, dam: -2 }, [w.buf]), out_ = await putImg(await toPng(o)), src = await putImg(await jpegOf(anh, .95)), at = Date.now(), t = new Date(at);
  const d = { id: newId(), name: `Chữ ký ${day(at)} ${two(t.getHours())}h${two(t.getMinutes())}`, at, pages: [{ src, out: out_, mode: "goc", rot: 0, v: VER }], ky: { ink: 0, dam: -2, bg: "", z: 1, x: .5, y: .5, o: o.o, vet: o.vet } }; await saveDoc(d); c.width = c.height = 1; job1 = null; cur = d; sel = 0; ready = null; view = "ky";
}
const kyDat = (p) => { ready = null; const d = { ...cur, ky: { ...cur.ky, ...p } }; cur = d; draw(); saveDoc(d).catch((e) => ask("Chưa lưu được", e.message)); };
const doan = (l = []) => new Float32Array(l.flatMap((n) => { const o = []; for (let i = 1; i + 1 < n.length; i += 2) { const j = Math.max(1, i - 2); if (i > 1 || n.length < 4) o.push(n[j], n[j + 1], n[i], n[i + 1], n[0]); } return o; }));
const kyLoc = (p, v) => run("Đang làm nét…", async () => { const k = { ...cur.ky, ...p }, g = cur.pages[0], m = data(paint(await load(await getImg(g.src)), 2000)), r = await job("ky", { ...m, ink: k.ink, dam: k.dam, tay: doan(k.tay) }, [m.buf]), o = await putImg(await toPng(r)); k.o = r.o; k.vet = r.vet; await saveDoc({ ...cur, ky: k, pages: [{ ...g, out: o, v: VER }] }); ready = null; if (v) { view = v; tay = { s: [], co: tay ? tay.co : 0, z: 1, x: 0, y: 0 }; } await delImg([g.out]); });
/* tẩy vết thừa: cỡ 0 = chạm vào vết rời là mất cả vết, không đụng nét chính; cỡ khác = tẩy tự do. Một ngón tẩy, hai ngón phóng và dời. Đường tẩy lưu theo ảnh gốc nên đổi mực, đổi nét vẫn còn; bấm Xong mới tách nét lại */
const NHACTAY = ["Chạm vào vết thừa là mất cả vết, nét chính giữ nguyên.", "Không có vết rời ở chỗ này. Vết dính vào chữ ký thì chọn cỡ tẩy.", "Quẹt để tẩy, quẹt trúng nét nào mất chỗ đó."];
let tay = null; const COTAY = [[0, "Chạm xoá vết"], [7, "Nhỏ"], [14, "Vừa"], [26, "To"]];
async function tayVe() {
  const box = $("#tay"), cv = box.firstChild, r = box.getBoundingClientRect(), dpr = Math.min(3, devicePixelRatio || 1), o = cur.ky.o; let net; try { [net] = await kyTai(cur); } catch (e) { return ask("Không mở được chữ ký", e.message); } if (!box.isConnected) return;
  cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); cv.style.width = r.width + "px"; cv.style.height = r.height + "px"; const g = cv.getContext("2d"), G = Math.min((r.width - 40) / net.width, (r.height - 40) / net.height), W = net.width * G, H = net.height * G, T = tay, vet = []; for (let i = 0; i < (cur.ky.vet || []).length; i += 6) vet.push(cur.ky.vet.slice(i, i + 6)); let dang = null, tro = null;
  const goc = () => [r.width / 2 + T.x - W * T.z / 2, r.height / 2 + T.y - H * T.z / 2], diem = (p) => { const [X, Y] = goc(); return [o[0] + (p[0] - X) / (W * T.z) * (o[2] - o[0]), o[1] + (p[1] - Y) / (H * T.z) * (o[3] - o[1])]; };
  const show = () => { const [X, Y] = goc(), kx = W * T.z / (o[2] - o[0]), ky = H * T.z / (o[3] - o[1]); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = "#fff"; g.fillRect(0, 0, r.width, r.height); g.imageSmoothingQuality = "high"; g.drawImage(net, X, Y, W * T.z, H * T.z); g.strokeStyle = "#fff"; g.lineCap = g.lineJoin = "round";
    for (const n of dang && T.co ? [...T.s, dang] : T.s) { if (n[0] < 0) { const j = vet.findIndex((v) => v[0] === n[1] && v[1] === n[2]); if (j >= 0) { const v = vet[j]; g.fillRect(X + (v[2] - o[0]) * kx - 2, Y + (v[3] - o[1]) * ky - 2, (v[4] - v[2]) * kx + 4, (v[5] - v[3]) * ky + 4); } continue; } g.lineWidth = n[0] * kx * 2; g.beginPath(); for (let i = 1; i < n.length; i += 2) { const x = X + (n[i] - o[0]) * kx, y = Y + (n[i + 1] - o[1]) * ky; if (i === 1) { g.moveTo(x, y); g.lineTo(x + .01, y); } else g.lineTo(x, y); } g.stroke(); }
    if (tro) { g.lineWidth = 2; g.strokeStyle = "#0f766e"; g.beginPath(); g.arc(tro[0], tro[1], T.co || 16, 0, 7); g.stroke(); } };
  /* các vết rời mà đường chạm trúng: chạm một cái thì lấy vết gần nhất trong 30 điểm, quẹt thì 10 */
  const chamVet = (d) => { const kx = W * T.z / (o[2] - o[0]), ky = H * T.z / (o[3] - o[1]), n = T.s.length; for (let i = 1; i < d.length; i += 2) { let b = d.length > 3 ? 10 : 30, at = null; for (const v of vet) { if (T.s.some((q) => q[0] < 0 && q[1] === v[0] && q[2] === v[1])) continue; const e = Math.hypot(Math.max(v[2] - d[i], 0, d[i] - v[4]) * kx, Math.max(v[3] - d[i + 1], 0, d[i + 1] - v[5]) * ky); if (e < b) { b = e; at = v; } } if (at) T.s.push([-1, at[0], at[1]]); } $("#taynhac").textContent = T.s.length > n ? NHACTAY[0] : NHACTAY[1]; };
  const P = new Map(), pos = (e) => [e.clientX - r.left, e.clientY - r.top]; let last = null, hai = false; const gom = () => { const [a, b] = [...P.values()]; return { x: (a[0] + b[0]) / 2 - r.width / 2, y: (a[1] + b[1]) / 2 - r.height / 2, d: Math.hypot(a[0] - b[0], a[1] - b[1]) }; }, kep = (v, m) => Math.max(-m, Math.min(m, v));
  box.onpointerdown = (e) => { P.set(e.pointerId, pos(e)); try { box.setPointerCapture(e.pointerId); } catch {} if (P.size > 1) { hai = true; dang = tro = null; last = gom(); } else { hai = false; tro = pos(e); dang = [T.co ? T.co / (W * T.z) * (o[2] - o[0]) : -1, ...diem(tro)]; } show(); };
  box.onpointermove = (e) => { if (!P.has(e.pointerId)) return; const p = pos(e); P.set(e.pointerId, p);
    if (P.size > 1) { const n = gom(), z = Math.max(1, Math.min(8, last.d ? T.z * n.d / last.d : T.z)), q = z / T.z; T.x = kep(n.x - (last.x - T.x) * q, W * z / 2); T.y = kep(n.y - (last.y - T.y) * q, H * z / 2); T.z = z; last = n; }
    else if (!hai && dang) { if (Math.hypot(p[0] - tro[0], p[1] - tro[1]) < Math.max(3, (T.co || 24) / 3)) return; tro = p; dang.push(...diem(p)); } show(); };
  const tha = (e) => { if (!P.delete(e.pointerId)) return; if (P.size > 1) last = gom(); if (dang && e.type === "pointerup") { if (T.co) T.s.push(dang); else chamVet(dang); } dang = tro = null; show(); };
  box.onpointerup = box.onpointercancel = tha; show();
}
const kyNen = (f) => run("Đang mở ảnh…", async () => { const b = await toJpeg(paint(await load(f), 2400), .9), k = await putImg(b), g = cur.pages[0]; await saveDoc({ ...cur, ky: { ...cur.ky, bg: "anh" }, pages: [{ ...g, nen: k }] }); ready = null; if (g.nen) await delImg([g.nen]); });
/** vẽ khung W x H đúng như lúc xem; không nền thì để trong suốt */
function kyKhung(g, W, H, k, net, nen) { g.imageSmoothingQuality = "high"; if (k.bg === "anh" && nen) g.drawImage(nen, 0, 0, W, H); else if (k.bg) { g.fillStyle = k.bg; g.fillRect(0, 0, W, H); } const s = Math.min(W * .7 / net.width, H * .7 / net.height) * k.z, w = net.width * s, h = net.height * s; g.drawImage(net, k.x * W - w / 2, k.y * H - h / 2, w, h); }
const kyTai = async (d) => [await load(await getImg(d.pages[0].out)), d.ky.bg === "anh" && d.pages[0].nen ? await load(await getImg(d.pages[0].nen)) : null];
async function kyVe() {
  const box = $("#kynen"), cv = box.firstChild, d = cur, r = box.getBoundingClientRect(), dpr = Math.min(3, devicePixelRatio || 1); let net, nen; try { [net, nen] = await kyTai(d); } catch (e) { return ask("Không mở được chữ ký", e.message); } if (!box.isConnected) return;
  const ti = nen ? nen.width / nen.height : 1.5, W = Math.min(r.width, r.height * ti), H = W / ti; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + "px"; cv.style.height = H + "px"; cv.className = d.ky.bg ? "" : "caro"; const g = cv.getContext("2d"), k = { ...d.ky };
  const show = () => { g.clearRect(0, 0, cv.width, cv.height); kyKhung(g, cv.width, cv.height, k, net, nen); const p = Math.round(k.z * 100); $("#kyp").textContent = p + "%"; $("#kyz").value = p; }, xong = () => { if (k.z !== cur.ky.z || k.x !== cur.ky.x || k.y !== cur.ky.y) kyDat({ z: k.z, x: k.x, y: k.y }); };
  const P = new Map(); let last = null; const gom = () => { const a = [...P.values()], n = a.length; return { n, x: a.reduce((s, p) => s + p[0], 0) / n, y: a.reduce((s, p) => s + p[1], 0) / n, d: n > 1 ? Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]) : 0 }; };
  box.onpointerdown = (e) => { P.set(e.pointerId, [e.clientX, e.clientY]); try { box.setPointerCapture(e.pointerId); } catch {} last = gom(); };
  box.onpointermove = (e) => { if (!P.has(e.pointerId)) return; P.set(e.pointerId, [e.clientX, e.clientY]); const n = gom(); k.x = Math.max(0, Math.min(1, k.x + (n.x - last.x) / W)); k.y = Math.max(0, Math.min(1, k.y + (n.y - last.y) / H)); if (n.d && last.d) k.z = kyCo(k.z * n.d / last.d); last = n; show(); };
  box.onpointerup = box.onpointercancel = (e) => { P.delete(e.pointerId); if (P.size) last = gom(); else xong(); };
  const s = $("#kyz"); s.oninput = () => { k.z = s.value / 100; show(); }; s.onchange = xong; show(); kyChuan();
}
/** nền trong suốt: cắt sát chữ ký; có nền: lấy cả khung. trang = nền trắng cắt sát, để gửi Zalo, Messenger: các app đó tô đen nền trong suốt */
async function kyTep(d, trang) {
  const k = d.ky, [net, nen] = await kyTai(d), ten = fileName(d.name); let W = 2100, H = 1400; if (nen) { W = nen.width; H = nen.height; }
  const c = document.createElement("canvas"); const sat = !k.bg, png = sat && !trang;
  if (sat) { const s = Math.min(W * .7 / net.width, H * .7 / net.height) * Math.min(k.z, 2); const w = Math.max(1, Math.round(net.width * s)), h = Math.max(1, Math.round(net.height * s)), le = png ? 0 : Math.round(w * .07); c.width = w + 2 * le; c.height = h + 2 * le; const g = c.getContext("2d"); if (!png) { g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); } g.imageSmoothingQuality = "high"; g.drawImage(net, le, le, w, h); }
  else { c.width = W; c.height = H; kyKhung(c.getContext("2d"), W, H, k, net, nen); }
  const cw = c.width, ch = c.height, b = png ? await toPng(c) : await toJpeg(c, .94); const f = [new File([b], ten + (png ? ".png" : ".jpg"), { type: b.type })]; f.note = `${png ? "Nền trong suốt, để chèn Word" : sat ? "Nền trắng, gửi Zalo được" : "JPG"} ${cw} × ${ch} · ${mb(b.size)}`; return f;
}
/* iPhone chỉ mở bảng Chia sẻ ngay khi vừa chạm, nên tạo sẵn tệp lúc đang xem; bấm Gửi một lần là hiện */
let kySan = { k: "" }, kyHen = 0; const kyKhoa = (d) => JSON.stringify([d.id, d.name, d.pages[0].out, d.pages[0].nen, d.ky]);
function kyLay(d, trang) { const k = kyKhoa(d); if (kySan.k !== k) kySan = { k }; const s = kySan; return s[trang] || (s[trang] = { p: kyTep(d, trang).then((f) => s[trang].f = f, (e) => { delete s[trang]; throw e; }) }); }
function kyChuan() { clearTimeout(kyHen); if (!pro) return; const d = cur; kyHen = setTimeout(async () => { try { for (const t of d.ky.bg ? [false] : [true, false]) { if (cur !== d || view !== "ky" || running) return; await kyLay(d, t).p; } } catch {} }, 350); }
const kyGui = (trang) => { const s = kyLay(cur, trang); if (s.f) return send(s.f); let f; run("Đang tạo ảnh…", async () => { f = await s.p; }).then(() => { if (f && view === "ky") send(f); }); };

// ---------- PDF ----------
async function stampImg() { const T = THU ? STAMP + " · " + dau() : STAMP, c = document.createElement("canvas"), g = c.getContext("2d"), F = "48px -apple-system,system-ui,sans-serif"; g.font = F; c.width = Math.ceil(g.measureText(T).width) + 24; c.height = 66; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, 66); g.font = F; g.fillStyle = "#6e7d7a"; g.fillText(T, 12, 49); const w = c.width; return { blob: await toJpeg(c, .9), w, h: 66 }; }
async function pdf(imgs, stamp) {
  const P = [], off = []; let n = 0; const ghi = THU ? "%" + plain(dauAn()).replace(/·/g, "|").replace(/[^ -~]/g, "") + "\n" : ""; const put = (x) => { const b = typeof x === "string" ? new TextEncoder().encode(x) : x; P.push(b); n += b.length === undefined ? b.size : b.length; }, obj = (i, s) => { off[i] = n; put(`${i} 0 obj\n${s}\nendobj\n`); }, st = 3 + imgs.length * 3;
  const pic = (i, g) => { off[i] = n; put(`${i} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${g.w} /Height ${g.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${g.blob.size} >>\nstream\n`); put(g.blob); put("\nendstream\nendobj\n"); };
  put("%PDF-1.4\n"); put(new Uint8Array([37, 226, 227, 207, 211, 10])); obj(1, "<< /Type /Catalog /Pages 2 0 R >>"); obj(2, `<< /Type /Pages /Count ${imgs.length} /Kids [ ${imgs.map((_, i) => 3 + i * 3 + " 0 R").join(" ")} ] >>`);
  imgs.forEach((g, i) => {
    const id = 3 + i * 3, L = g.w > g.h, pw = L ? 841.89 : 595.28, ph = L ? 595.28 : 841.89, strip = stamp && !g.card ? 24 : 0, k = Math.min(pw / g.w, (ph - strip) / g.h), iw = g.w * k, ih = g.h * k, f = (v) => v.toFixed(3);
    let c = `q ${f(iw)} 0 0 ${f(ih)} ${f((pw - iw) / 2)} ${f(strip + (ph - strip - ih) / 2)} cm /I Do Q\n`; if (stamp) { const sh = Math.min(9, (pw - 24) * stamp.h / stamp.w), sw = sh * stamp.w / stamp.h; c += `q ${f(sw)} 0 0 ${f(sh)} ${f((pw - sw) / 2)} 12 cm /S Do Q\n`; }
    obj(id, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /I ${id + 2} 0 R ${stamp ? `/S ${st} 0 R ` : ""}>> >> /Contents ${id + 1} 0 R >>`); obj(id + 1, `<< /Length ${c.length} >>\nstream\n${c}\nendstream`); pic(id + 2, g);
  });
  if (stamp) pic(st, stamp); put(ghi); const x = n, N = off.length; put(`xref\n0 ${N}\n0000000000 65535 f \n` + off.slice(1).map((o) => String(o).padStart(10, "0") + " 00000 n \n").join("") + `trailer\n<< /Size ${N} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`);
  return new Blob(P, { type: "application/pdf" });
}
// ---------- Word: đọc chữ trong máy rồi dựng trang, cùng bộ mã với bản Android ----------
let D = null, dseq = 0; const dcho = {};
const tatDoc = (e) => { if (D) D.terminate(); D = null; for (const k in dcho) { dcho[k].no(e || new Error("Đã dừng")); delete dcho[k]; } };
const viec = (cmd, m = {}, tr = [], noi = () => {}) => new Promise((ok, no) => {
  if (!D) { D = new Worker("doc.js?v=29"); D.onmessage = (e) => { const p = dcho[e.data.id]; if (!p) return; if (e.data.tien !== undefined) return p.noi(e.data.tien); delete dcho[e.data.id]; e.data.err ? p.no(new Error(e.data.err)) : p.ok(e.data.r); }; D.onerror = (e) => tatDoc(new Error("Máy hết bộ nhớ hoặc không chạy được bộ đọc chữ. Bạn đóng bớt ứng dụng khác rồi thử lại. " + (e.message || ""))); }
  const id = ++dseq; dcho[id] = { ok, no, noi }; D.postMessage({ id, cmd, m }, tr);
});
let daTai = false; const daDoc = new Map(); // chữ của các trang đã đọc, để đổi tuỳ chọn rồi xuất lại không phải đọc lần nữa
/** tắt phần lọc ảnh để trả bộ nhớ các trang cũ (iPhone rất ít bộ nhớ); lần lọc sau tự mở lại */
const tatLoc = () => { if (W && !Object.keys(wait).length) { W.terminate(); W = null; } };
async function docTrang(p, i, n) {
  const k = [p.src, p.rot, !!p.flat].join("|"); if (daDoc.has(k)) return daDoc.get(k); const ten = `Đang đọc chữ trang ${i + 1}/${n}…`; busy(ten);
  const m = data(paint(await load(await getImg(p.src)), MAX, p.rot)), g = p.flat ? await job("loc", { ...m, mode: "goc", flat: true }, [m.buf]) : m; tatLoc(); tatDoc(); // mỗi trang một bộ đọc mới: nhiều trang không cộng dồn bộ nhớ
  const r = await viec("doc", { buf: g.buf, w: g.w, h: g.h }, [g.buf], (t) => typeof t === "string" ? daTai || busy(t) : (daTai = true, 0) || busy(t < 100 ? `${ten} ${t}%` : `Trang ${i + 1}: bỏ con dấu rồi đọc lại… ${t - 100}%`)); daDoc.set(k, r.tep); return r.tep;
}
async function word() {
  const P = cur.pages, n = P.length, tep = [], mo = [], tay = []; let khoa = null; try { khoa = await navigator.wakeLock.request("screen"); } catch {} // giữ màn hình sáng khi đọc nhiều trang
  try {
    for (let i = 0; i < n; i++) { if (P[i].parts) { tep.push(""); continue; } const t = await docTrang(P[i], i, n), [, , w, d] = t.split("\n")[0].split("\t").map(Number); tep.push(w > 0 && d * 2 > w ? "" : t); if (w < 12) tay.push(i + 1); else if (w >= 20 && d > w * .18) (d * 2 > w ? tay : mo).push(i + 1); }
    if (mo.length || tay.length) { const go = await ask(mo.length ? "Ảnh bị mờ, chữ dễ sai" : "Trang này vào Word dạng hình", [mo.length ? `Trang ${mo.join(", ")} chụp chưa nét nên máy đọc sai nhiều chữ. Bạn nên chụp lại: giữ yên máy, đủ sáng.` : "", tay.length ? `Trang ${tay.join(", ")} là chữ viết tay, rất ít chữ hoặc chụp quá mờ. Máy chưa đọc được nên sẽ đưa nguyên hình trang vào Word, không sửa chữ được.` : ""].filter(Boolean).join(" "), mo.length ? "Để chụp lại" : "Thôi", "Xuất Word"); if (!go) return null; }
    busy("Đang tạo Word…"); tatDoc(); tatLoc(); await viec("moi"); // dựng Word không cần mô hình: mở lại bản nhẹ
    for (let i = 0; i < n; i++) {
      const p = P[i]; busy(`Đang tạo Word, trang ${i + 1}/${n}…`); let m;
      if (tep[i] && p.mode === "goc") { m = data(paint(await load(await getImg(p.src)), MAX, p.rot)); m = await job("loc", { ...m, mode: "xoabong", flat: !!p.flat }, [m.buf]); } else m = data(paint(await load(await getImg(p.out)), MAX));
      const r = await viec("trang", { buf: m.buf, w: m.w, h: m.h, tep: tep[i], to: out.to }, [m.buf]);
      for (const h of r.hinh) { const b = await (await jpegOf(h)).arrayBuffer(); await viec("anh", { i: h.i, buf: b }, [b]); }
    }
    return [new File([(await viec("xong")).buf], fileName(cur.name) + ".docx", { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" })];
  } finally { tatDoc(); if (khoa) khoa.release().catch(() => {}); }
}
const meas = async (blob, card) => { const i = await load(blob); return { blob, w: i.naturalWidth, h: i.naturalHeight, card }; };
async function squeeze(g, [max, q]) { const c = paint(await load(g.blob), max), w = c.width, h = c.height, b = await toJpeg(c, q); return b.size < g.blob.size ? { blob: b, w, h, card: g.card } : g; }
async function build() {
  if (out.kind === "word") return word();
  const base = fileName(cur.name), imgs = [], stamp = pro ? null : await stampImg(); for (const p of cur.pages) imgs.push(await meas(await getImg(p.out), !!p.parts));
  if (out.kind === "jpg") { if (!stamp) return imgs.map((g, i) => new File([g.blob], `${base}_${i + 1}.jpg`, { type: "image/jpeg" })); const s = await load(stamp.blob), r = []; for (let i = 0; i < imgs.length; i++) { const g = imgs[i], im = await load(g.blob), m = Math.max(g.w, g.h), t = Math.round(m / 35), c = document.createElement("canvas"); c.width = g.w; c.height = g.h + (g.card ? 0 : t); const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0); const h = Math.min(m / 80, c.width * .96 * stamp.h / stamp.w), w = h * stamp.w / stamp.h; x.drawImage(s, (c.width - w) / 2, c.height - m / 70 - h, w, h); r.push(new File([await toJpeg(c, .88)], `${base}_${i + 1}.jpg`, { type: "image/jpeg" })); } return r; }
  let b = await pdf(imgs, stamp); const max = out.kb * 1024;
  if (max && b.size > max) { busy("Đang nén PDF…"); const pr = [...imgs].sort((a, c) => c.blob.size - a.blob.size).slice(0, 3), sum = (l) => l.reduce((s, g) => s + g.blob.size, 0), share = sum(imgs) / sum(pr); let k = 0; for (; k < LEVELS.length - 1; k++) { const t = []; for (const g of pr) t.push(await squeeze(g, LEVELS[k])); if (sum(t) * share + 3000 <= max * .97) break; } for (; ; k++) { const t = []; for (const g of imgs) t.push(await squeeze(g, LEVELS[k])); b = await pdf(t, stamp); if (b.size <= max || k === LEVELS.length - 1) break; } }
  return [new File([b], base + ".pdf", { type: "application/pdf" })];
}
/* iPhone chỉ mở bảng Chia sẻ ngay sau khi chạm, nên tạo tệp xong mới hiện nút Gửi */
const prepare = () => run(out.kind === "pdf" ? "Đang tạo PDF…" : out.kind === "word" ? "Đang chuẩn bị…" : "Đang tạo ảnh…", async () => { ready = await build(); if (!ready) return; const s = ready.reduce((a, f) => a + f.size, 0); ready.note = (ready.length > 1 ? ready.length + " ảnh · " : "") + mb(s) + (out.kind === "pdf" && out.kb && s > out.kb * 1024 ? " · nén hết mức vẫn lớn hơn cỡ bạn chọn" : ""); });
async function send(l = ready) { const f = [...l]; if (navigator.canShare && navigator.canShare({ files: f })) { try { await navigator.share({ files: f }); } catch (e) { if (e.name === "NotAllowedError" && view === "ky" && !ready) { ready = l; draw(); } else if (e.name !== "AbortError") ask("Chưa gửi được", e.message); } } else for (const x of f) { const a = document.createElement("a"); a.href = URL.createObjectURL(x); a.download = x.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); } }

// ---------- màn hình ----------
const top_ = (t, sub, back) => `<div class="top">${back ? `<button class="back" data-a="${back}" aria-label="Quay lại">‹</button>` : ""}<div class="ti">${t}<div class="sub">${esc(sub || "")}</div></div></div>`, chip = (a, t, on) => `<button class="chip${on ? " on" : ""}" data-a="${a}">${esc(t)}</button>`, big = (a, t, c = "") => `<button class="big ${c}" data-a="${a}">${esc(t)}</button>`, im = (k) => `<img data-k="${k}" alt="">`;
const V = {
  home() { const live = docs.filter((d) => !d.del), bin = docs.length - live.length, q = plain(find.trim()).toLowerCase(), s = q ? live.filter((d) => plain(d.name).toLowerCase().includes(q)) : live, cai = !(navigator.standalone || matchMedia("(display-mode: standalone)").matches);
    return top_('<b data-a="ten5">Scan Tài Liệu</b>', `${pro ? "Bản Pro" : "Miễn phí"} phiên bản ${VER} · tài liệu chỉ nằm trên máy này`) + (live.length ? `<input class="tim" id="tim" placeholder="Tìm theo tên tài liệu" value="${esc(find)}">` : "") + `<div class="scroll">${cai ? moi() : ""}${s.map((d) => `<div class="card" data-a="open:${d.id}">${im(d.pages[0].out)}<div><b>${esc(d.name)}</b><span class="sub">${d.ky ? "Chữ ký" : d.pages.length + " trang"} · ${day(d.at)}</span></div><button class="x" data-a="bin:${d.id}" aria-label="Bỏ vào thùng rác">✕</button></div>`).join("") || `<p class="trong">${live.length ? "Không có tài liệu nào tên như vậy." : "Chưa có tài liệu. Bấm Chụp để bắt đầu."}</p>`}</div><div class="chips"><button class="chip the" data-a="card">${P_("Scan thẻ 2 mặt")}</button><button class="chip ky" data-a="sign">${P_("Chữ ký")}</button>${pro ? "" : chip("pro", "Bản Pro")}${bin ? chip("trash", `Thùng rác (${bin})`) : ""}</div><div class="row">${big("lib", "Lấy ảnh có sẵn", "nhe")}${big("shoot", "Chụp")}</div>`; },
  crop() { const c = job1.card; return top_(`<b>${c ? (c.length ? "Mặt sau" : "Mặt trước") : job1.ky ? "Khung chữ ký" : "Chỉnh mép giấy"}</b>`, job1.shake ? "Ảnh bị rung hoặc mờ, nên bấm Chụp lại" : job1.ky ? "Kéo 4 góc ôm sát chữ ký" : job1.found ? "Kéo 4 góc nếu chưa khớp" : "Chưa tìm thấy mép, bạn kéo 4 góc vào mép giấy", "dropshot") + `<div class="cat" id="cat"><canvas></canvas></div><div class="chips">${chip("turn", "Xoay")}${chip("full", "Lấy cả ảnh")}${job1.live ? chip("retake", "Chụp lại", job1.shake) : ""}</div>` + big("accept", job1.ky ? "Tách chữ ký" : "Dùng ảnh này"); },
  cam() { const c = job1.card; return `<div class="may">${top_(`<b>${c ? (c.length ? "Chụp mặt sau" : "Chụp mặt trước") : job1.ky ? "Chụp chữ ký" : "Chụp tài liệu"}</b>`, "", "dropcam")}<div class="ngam">${cam ? '<video id="vid" playsinline muted autoplay></video><canvas id="khung"></canvas>' : `<p class="trong">${esc(camErr || "Đang mở máy ảnh…")}</p>`}</div><p id="nhac">${cam && !job1.ky ? "Đang tìm mép giấy…" : ""}</p><div class="bam"><button class="chip" data-a="${job1.ky ? "kyanh" : "native"}">${job1.ky ? "Ảnh có sẵn" : AND ? "Máy ảnh ngoài" : "Máy ảnh iPhone"}</button>${cam ? '<button class="tron" data-a="snap" aria-label="Chụp"></button>' : "<span></span>"}${cam && cam.getVideoTracks()[0].getCapabilities && cam.getVideoTracks()[0].getCapabilities().torch ? chip("torch", "Đèn", torch) : "<span></span>"}</div></div>`; },
  wait() { return ""; },
  ky() { const k = cur.ky; return top_(`<input id="ten" value="${esc(cur.name)}" enterkeyhint="done">`, "Kéo để dời, chụm 2 ngón để phóng", "home") + `<div class="kynen" id="kynen"><canvas></canvas></div><div class="phong"><button class="chip" data-a="kyz:-" aria-label="Thu nhỏ">−</button><input type="range" id="kyz" min="20" max="400" value="${Math.round(k.z * 100)}" aria-label="Cỡ chữ ký"><button class="chip" data-a="kyz:+" aria-label="Phóng to">+</button><span id="kyp">${Math.round(k.z * 100)}%</span><button class="chip tay" data-a="tay">Tẩy</button></div>
<div class="chips hang"><span class="nhan">Nền</span>${NENKY.map(([c, t]) => chip("kybg:" + c, t, k.bg === c)).join("")}</div><div class="chips hang"><span class="nhan">Mực</span>${MUCKY.map(([c, t]) => chip("kyink:" + c, t, k.ink === c)).join("")}</div><div class="chips hang"><span class="nhan">Nét</span>${NETKY.map(([c, t]) => chip("kydam:" + c, t, k.dam === c)).join("")}</div>` + (ready ? `<p class="note" style="text-align:center;margin:8px 0 0">Ảnh đã xong, bấm Gửi hoặc lưu · ${esc(ready.note)}</p>` + (k.bg ? big("send", "Gửi hoặc lưu vào máy") : `<div class="row">${big("kylai", "Loại khác", "nhe")}${big("send", "Gửi hoặc lưu")}</div>`) : k.bg ? big("kyxuat", P_("Gửi hoặc lưu chữ ký")) : `<p class="note" style="text-align:center;margin:8px 0 0">Gửi Zalo, Messenger: nền trắng. Chèn Word: nền trong suốt.</p><div class="row">${big("kyxuat", P_("Chèn Word"), "nhe")}${big("kyzalo", P_("Gửi Zalo"))}</div>`); },
  tay() { return top_("<b>Tẩy vết thừa</b>", "Chụm 2 ngón để phóng to", "taybo") + `<div class="kynen" id="tay"><canvas></canvas></div><p class="note" id="taynhac" style="margin:0 16px 4px;padding-top:0;height:42px;flex:none;overflow:hidden">${NHACTAY[tay.co ? 2 : 0]}</p><div class="chips">${COTAY.map(([c, t]) => chip("tayco:" + c, t, tay.co === c)).join("")}</div><div class="chips">${chip("tayhoan", "Hoàn tác")}${chip("tayca", "Xem cả chữ ký")}${cur.ky.tay && cur.ky.tay.length ? chip("taymoi", "Khôi phục như lúc đầu") : ""}</div>` + big("tayxong", "Xong"); },
  more() { return top_(`<b>Đã thêm trang ${cur.pages.length}</b>`, cur.name, "todoc") + `<div class="xem">${im(cur.pages[sel].out)}</div><div class="row">${big("todoc", "Xong", "nhe")}${big("again", "Chụp trang tiếp")}</div>`; },
  flip() { return top_("<b>Đã có mặt trước</b>", "Lật thẻ lại rồi chụp mặt sau", "todoc") + `<div class="xem">${im(cur.pages[sel].out)}</div><div class="row">${big("todoc", "Chỉ 1 mặt", "nhe")}${big("again", "Chụp mặt sau")}</div>`; },
  doc() { const p = cur.pages[sel], n = cur.pages.length; return top_(`<input id="ten" value="${esc(cur.name)}" enterkeyhint="done">`, `Trang ${sel + 1} / ${n} · chạm tên để đổi`, "home") + `<div class="xem">${im(p.out)}</div>${n > 1 ? `<div class="dai">${cur.pages.map((q, i) => `<button data-a="sel:${i}" class="${i === sel ? "on" : ""}">${im(q.out)}</button>`).join("")}</div>` : ""}<div class="chips">${MODES.filter(([m]) => !(p.parts && m === "xoabong")).map(([m, t]) => chip("mode:" + m, p.parts && m === "goc" ? "Màu" : t, p.mode === m)).join("")}</div><div class="chips">${n > 1 ? chip("all", "Lọc cả bộ") : ""}${p.parts ? (p.parts.length < 2 ? chip("back", P_("Thêm mặt sau")) : "") : chip("flat", "Nắn thẳng", p.flat)}${chip("rot", "Xoay")}${chip("addcam", "Thêm trang")}${chip("addlib", "Thêm từ ảnh")}${sel > 0 ? chip("up", "‹ Lên trước") : ""}${sel < n - 1 ? chip("down", "Ra sau ›") : ""}${chip("del", "Xoá trang")}</div>` + big("exp", "Lưu và gửi"); },
  exp() { return top_("<b>Lưu và gửi</b>", `${cur.name} · ${cur.pages.length} trang`, "todoc") + `<div class="scroll"><h3>Loại tệp</h3><div class="chips">${chip("k:pdf", "PDF", out.kind === "pdf")}${chip("k:word", P_("Word"), out.kind === "word")}${chip("k:jpg", P_("Ảnh JPG"), out.kind === "jpg")}</div>${out.kind === "word" ? `<h3>Tô vàng chữ nghi sai</h3><div class="chips">${chip("to:1", "Có", out.to)}${chip("to:0", "Không", !out.to)}</div><p class="note">${out.to ? "Chữ nào máy đọc chưa chắc sẽ được tô vàng để bạn soát nhanh. Soát xong, chọn cả trang rồi bỏ màu tô trong Word." : "Word không có màu tô. Bạn nên đọc lại một lượt trước khi dùng."}</p><p class="note">Chữ in sửa được trong Word, bảng có khung kẻ vẫn là bảng. Con dấu và chữ ký trên công văn được bỏ đi. Công thức khó, chữ viết tay và hình vẽ được chèn bằng hình.</p><p class="note">Máy đọc chữ ngay trên ${MAY}, không gửi ảnh đi đâu. Lần đầu cần mạng để tải bộ đọc chữ, khoảng 20 MB. Mỗi trang có thể mất nửa phút, bạn giữ app mở.</p>` : ""}${out.kind === "pdf" ? `<h3>Dung lượng</h3><div class="chips">${SIZES.map(([k, t]) => chip("kb:" + k, t, out.kb === k)).join("")}</div>` : ""}${pro ? "" : `<p class="note">Bản miễn phí có dòng "${STAMP}" ở cuối mỗi trang, không đè lên nội dung.${THU ? " Bản thử ghi thêm phiên bản, loại máy và giờ xuất." : ""}</p><div class="chips">${chip("pro", "Bỏ dấu với Pro")}</div>`}</div>` + (ready ? `<p class="note" style="text-align:center;margin:0">Đã xong · ${esc(ready.note)}</p>` + big("send", "Gửi hoặc lưu vào Tệp") : big("make", "Tạo tệp")); },
  pro() { return top_("<b>Bản Pro</b>", "Không cần đăng nhập", "backpro") + `<div class="scroll">${[["Không có dấu cuối trang", "PDF gửi đi sạch hoàn toàn."], ["Chữ ký", "Chụp, xoá nền, chỉ lấy nét, đổi nền và màu mực."], ["Scan thẻ 2 mặt", "Hai mặt nằm chung một trang A4, in ra đúng cỡ thật."], ["Xuất ảnh JPG", "Mỗi trang một ảnh, không có dấu."], ["Xuất Word", "Chữ in sửa được, giữ bảng, công thức và hình."]].map(([a, b]) => `<div class="card"><div><b>${a}</b><span class="sub">${b}</span></div></div>`).join("")}<p class="note">${pro ? (localStorage.getItem("tang") === "1" ? "Bạn được tặng bản Pro trên máy này." : "Bạn đang xem thử Pro.") : "Trả một lần 49.000đ, dùng mãi. Bản miễn phí scan và tạo PDF không giới hạn, có dòng dấu nhỏ cuối mỗi trang."} Bản thử chưa thu tiền, nút dưới chỉ để xem hai bản khác nhau thế nào.</p><p class="note"><a href="giay_phep.txt" target="_blank">Phần mềm nguồn mở dùng trong app</a></p></div>` + big("setpro", pro ? "Về bản miễn phí (thử)" : "Xem thử Pro"); },
  trash() { const b = docs.filter((d) => d.del).sort((x, y) => y.del - x.del); return top_("<b>Thùng rác</b>", "Tự xoá hẳn sau 30 ngày", "home") + `<div class="scroll">${b.map((d) => `<div class="card">${im(d.pages[0].out)}<div><b>${esc(d.name)}</b><div class="chips">${chip("restore:" + d.id, "Lấy lại")}${chip("wipe:" + d.id, "Xoá hẳn")}</div></div></div>`).join("") || '<p class="trong">Thùng rác trống.</p>'}</div>`; },
};
let proBack = "home";
function draw() {
  if (view === "wait") return; $("#app").innerHTML = V[view]();
  for (const i of document.querySelectorAll("img[data-k]")) url(i.dataset.k).then((u) => { i.src = u; }).catch(() => {});
  if (view === "crop") cropper(); if (view === "tay") tayVe(); if (view === "ky") { kyVe(); for (const h of document.querySelectorAll(".hang")) { const o = h.querySelector(".on"); if (o) h.scrollLeft = o.offsetLeft - h.offsetLeft - h.clientWidth / 2 + o.offsetWidth / 2; } }
  if (["home", "doc", "exp", "pro", "trash", "ky", "tay"].includes(view)) closeCam();
  const vd = $("#vid"); if (vd) { vd.srcObject = cam; vd.play().catch(() => {}); }
  const t = $("#tim"); if (t) t.oninput = () => { find = t.value; const p = t.selectionStart; draw(); const n = $("#tim"); if (n) { n.focus(); n.setSelectionRange(p, p); } };
  const n = $("#ten"); if (n) n.onchange = () => { const v = n.value.trim(); if (v && v !== cur.name) saveDoc({ ...cur, name: v }).catch((e) => ask("Chưa đổi được tên", e.message)); };
}
function cropper() {
  const box = $("#cat"), cv = box.firstChild, g = cv.getContext("2d"), r = box.getBoundingClientRect(), dpr = Math.min(3, devicePixelRatio || 1); cv.width = r.width * dpr; cv.height = r.height * dpr; g.scale(dpr, dpr);
  const src = job1.cv, pad = 22, s = Math.min((r.width - pad * 2) / src.width, (r.height - pad * 2) / src.height), w = src.width * s, h = src.height * s, x0 = (r.width - w) / 2, y0 = (r.height - h) / 2, P = (q) => [x0 + q[0] * w, y0 + q[1] * h]; let hold = -1;
  const small = document.createElement("canvas"); small.width = Math.round(w * dpr); small.height = Math.round(h * dpr); small.getContext("2d").drawImage(src, 0, 0, small.width, small.height);
  const show = () => {
    g.clearRect(0, 0, r.width, r.height); g.drawImage(small, x0, y0, w, h); const q = job1.quad.map(P); g.beginPath(); g.rect(x0, y0, w, h); q.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fillStyle = "#0007"; g.fill("evenodd");
    g.beginPath(); q.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.strokeStyle = "#2dd4bf"; g.lineWidth = 2.5; g.stroke(); for (const p of q) { g.beginPath(); g.arc(p[0], p[1], 11, 0, 7); g.fillStyle = "#fffc"; g.fill(); g.stroke(); }
    if (hold >= 0) { const p = job1.quad[hold], R = 55, cx = q[hold][0] < r.width / 2 ? r.width - R - 8 : R + 8, cy = R + 8, z = R / 2.6 / s; g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); g.fillStyle = "#22302d"; g.fillRect(cx - R, cy - R, R * 2, R * 2); g.drawImage(src, p[0] * src.width - z, p[1] * src.height - z, z * 2, z * 2, cx - R, cy - R, R * 2, R * 2); g.restore(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx - 9, cy); g.lineTo(cx + 9, cy); g.moveTo(cx, cy - 9); g.lineTo(cx, cy + 9); g.stroke(); } // kính lúp để đặt góc cho chính xác
  };
  let last; const pos = (e) => [e.clientX - r.left, e.clientY - r.top];
  box.onpointerdown = (e) => { const p = pos(e); let b = 60; job1.quad.forEach((q, i) => { const a = P(q), d = Math.hypot(a[0] - p[0], a[1] - p[1]); if (d < b) { b = d; hold = i; } }); last = p; if (hold >= 0) box.setPointerCapture(e.pointerId); show(); };
  box.onpointermove = (e) => { if (hold < 0) return; const p = pos(e), q = job1.quad[hold]; job1.quad[hold] = [Math.max(0, Math.min(1, q[0] + (p[0] - last[0]) / w)), Math.max(0, Math.min(1, q[1] + (p[1] - last[1]) / h))]; last = p; show(); };
  box.onpointerup = box.onpointercancel = () => { hold = -1; show(); }; show();
}
const go = (v) => { view = v; draw(); }, byId = (id) => docs.find((d) => d.id === id);
let cham = 0;
const A = {
  ten5: () => { if (pro && ++cham % 5 === 0) A.pro(); }, // chạm 5 lần vào tên app: mở lại trang Pro để thử bản miễn phí
  cai: async () => { const e = inst; if (!e) return; inst = null; try { await e.prompt(); await e.userChoice; } catch {} draw(); },
  home: () => { cur = null; go("home"); }, todoc: () => { job1 = null; ready = null; go("doc"); }, open: (id) => { cur = byId(id); sel = 0; ready = null; go(cur.ky ? "ky" : "doc"); },
  shoot: () => startScan({}, false), lib: () => startScan({}, true), card: () => canPro(() => startScan({ card: [] }, false)), sign: () => canPro(() => startScan({ ky: true }, false)), kyanh: () => pick(true), kyz: (d) => kyDat({ z: kyCo(cur.ky.z * (d === "+" ? 1.15 : 1 / 1.15)) }), kybg: (c) => { if (c === "anh") pick(true); else kyDat({ bg: c }); }, kyink: (c) => kyLoc({ ink: +c }), kydam: (c) => kyLoc({ dam: +c }), kyxuat: () => canPro(() => kyGui(false)), kyzalo: () => canPro(() => kyGui(true)), kylai: () => { ready = null; draw(); }, addcam: () => startScan({ into: cur }, false), addlib: () => startScan({ into: cur }, true), back: () => canPro(() => startScan({ into: cur, at: sel, card: [...cur.pages[sel].parts] }, false)), again: () => openCam(), snap, native: () => pick(false), retake: () => { job1.cv = null; openCam(); }, dropcam: () => leave(), torch: async () => { torch = !torch; try { await cam.getVideoTracks()[0].applyConstraints({ advanced: [{ torch }] }); } catch (e) { torch = false; } draw(); },
  dropshot: async () => { if (!await ask("Bỏ ảnh này?", "Ảnh vừa chụp sẽ không được thêm.", "Không", "Bỏ ảnh")) return; if (job1.files.length) return nextShot(); leave(); },
  turn: () => run("Đang xoay…", async () => { const c = paint(job1.cv, MAXSRC, 90); job1.cv.width = 1; job1.cv = c; job1.quad = [3, 0, 1, 2].map((i) => [1 - job1.quad[i][1], job1.quad[i][0]]); }), full: () => { job1.quad = [[0, 0], [1, 0], [1, 1], [0, 1]]; draw(); }, accept,
  tay: () => { if (!cur.ky.vet) return kyLoc({}, "tay"); tay = { s: [], co: tay ? tay.co : 0, z: 1, x: 0, y: 0 }; go("tay"); }, tayco: (c) => { tay.co = +c; draw(); }, tayhoan: () => { tay.s.pop(); draw(); }, tayca: () => { tay.z = 1; tay.x = tay.y = 0; draw(); }, taymoi: () => kyLoc({ tay: [] }, "tay"), tayxong: () => { if (!tay.s.length) return go("ky"); kyLoc({ tay: [...(cur.ky.tay || []), ...tay.s] }, "ky"); }, taybo: async () => { if (tay.s.length && !await ask("Bỏ các vết vừa tẩy?", "Chữ ký sẽ giữ như trước khi tẩy.", "Tẩy tiếp", "Bỏ")) return; go("ky"); },
  sel: (i) => { sel = +i; draw(); }, mode: (m) => { const p = cur.pages[sel]; if (p.mode !== m) change(m, p.rot, !!p.flat); }, flat: () => { const p = cur.pages[sel]; change(p.mode, p.rot, !p.flat); }, rot: () => { const p = cur.pages[sel]; change(p.mode, (p.rot + 90) % 360, !!p.flat); }, all: allSame,
  up: () => swapPage(-1), down: () => swapPage(1),
  del: async () => { if (cur.pages.length === 1) return A.bin(cur.id); if (!await ask("Xoá trang này?", `Trang ${sel + 1} sẽ bị xoá hẳn.`, "Không", "Xoá")) return; run("Đang xoá…", async () => { const p = cur.pages[sel]; await saveDoc({ ...cur, pages: cur.pages.filter((_, i) => i !== sel) }); sel = Math.max(0, sel - 1); await delImg(filesOf([p])); }); },
  bin: async (id) => { const d = byId(id); if (await ask("Bỏ vào thùng rác?", `"${d.name}" giữ trong thùng rác 30 ngày, lấy lại được.`, "Không", "Bỏ vào")) run("", async () => { await saveDoc({ ...d, del: Date.now() }); cur = null; view = "home"; }); },
  restore: (id) => run("", () => { const d = { ...byId(id) }; delete d.del; return saveDoc(d); }), wipe: async (id) => { const d = byId(id); if (await ask("Xoá hẳn tài liệu?", `"${d.name}" sẽ mất hẳn, không lấy lại được.`, "Không", "Xoá hẳn")) run("Đang xoá…", () => wipe(d)); }, trash: () => go("trash"),
  exp: () => { ready = null; go("exp"); }, k: (k) => { const f = () => { out.kind = k; ready = null; draw(); }; k !== "pdf" ? canPro(f) : f(); }, to: (k) => { out.to = k === "1"; ready = null; draw(); }, kb: (k) => { out.kb = +k; ready = null; draw(); }, make: prepare, send: () => send(),
  pro: () => { proBack = view; go("pro"); }, backpro: () => { ready = null; go(proBack); }, setpro: () => { pro = !pro; if (!pro) out.kind = "pdf"; localStorage.setItem("pro", pro ? "1" : "0"); ready = null; go(proBack); },
};
/* miễn phí: scan và xuất PDF có dấu. Còn lại là Pro (chốt 02/01/2027) */
const canPro = (f) => { if (pro) return f(); A.pro(); }, P_ = (t) => pro ? t : t + " · Pro";
/* tặng Pro cho người cài sớm: mở app trước hạn, hoặc máy đã có tài liệu từ trước hạn. Mỗi máy tặng một lần (chốt 02/01/2027) */
const HAN_TANG = Date.parse("2027-01-06T00:00:00+07:00");
async function tang() { if (TRONG || localStorage.getItem("tang") || !(Date.now() < HAN_TANG || docs.some((d) => d.at < HAN_TANG))) return; localStorage.setItem("tang", "1"); localStorage.setItem("pro", "1"); pro = true; draw(); await ask("Tặng bạn bản Pro 🎁", "Cảm ơn bạn đã dùng app sớm. Máy này đã mở đủ: PDF không dấu, xuất Word, chữ ký, scan thẻ 2 mặt, ảnh JPG.", "", "Dùng ngay"); }
const leave = () => { const d = job1.into; job1 = null; if (d) { cur = d; sel = Math.min(sel, d.pages.length - 1); go("doc"); } else go("home"); };
const swapPage = (k) => run("", async () => { const p = [...cur.pages]; p.splice(sel + k, 0, ...p.splice(sel, 1)); await saveDoc({ ...cur, pages: p }); sel += k; });
const wipe = async (d) => { await tx("doc", "readwrite", (s) => s.delete(d.id)); docs = docs.filter((x) => x.id !== d.id); await delImg(filesOf(d.pages)); };
$("#app").onclick = (e) => { const b = e.target.closest("[data-a]"); if (!b || running) return; const [a, v] = b.dataset.a.split(":"); A[a](v); };
addEventListener("resize", () => { if ((view === "crop" || view === "tay" || view === "ky" && document.activeElement !== $("#ten")) && !running) draw(); });
(async () => {
  try { docs = (await tx("doc", "readonly", (s) => s.getAll())).sort((a, b) => b.at - a.at); for (const d of docs.filter((d) => d.del && Date.now() - d.del > 30 * NGAY)) await wipe(d); } catch (e) { ask("Không mở được danh sách tài liệu", "Nếu đang dùng chế độ Riêng tư của Safari, bạn mở lại ở chế độ thường.\n" + (e && e.message || "")); }
  draw(); tang(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
