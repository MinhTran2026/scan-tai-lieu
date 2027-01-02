// Đọc chữ in tiếng Việt và dựng Word, chạy ngay trên máy. Chỉ bật khi cần, xong thì tắt để trả bộ nhớ.
importScripts("chu.js?v=29", "ort/ort.wasm.min.js");
const L = self.chu || self, swap = (p) => { const o = new Int32Array(p.buffer); /* đổi tại chỗ, khỏi thêm một bản trang */ for (let i = 0; i < p.length; i++) { const v = p[i]; o[i] = (v & 0xff00ff00) | (v & 255) << 16 | v >>> 16 & 255; } return o; };
const TEP = [["ort/ort-wasm-simd-threaded.wasm", 14848852], ["may/tim_dong.onnx", 4826518], ["may/doc_chu.onnx", 8068048], ["may/tieng_viet.bin", 518416], ["may/doc_chu.txt", 2976]];
let det, rec, san;
async function tai(noi, TEP) {
  const all = TEP.reduce((s, t) => s + t[1], 0), co = TEP.map(() => 0); let cu = -1;
  const bao = () => { const p = Math.min(99, Math.floor(co.reduce((a, b) => a + b, 0) / all * 100)); if (p !== cu) { cu = p; noi(`Đang chuẩn bị bộ đọc chữ ${p}%… (chỉ tải lần đầu)`); } };
  return Promise.all(TEP.map(async ([u, n], i) => {
    const r = await fetch(u).catch(() => null); if (!r || !r.ok) throw new Error("Chưa tải được bộ đọc chữ. Lần đầu cần có mạng, khoảng 20 MB: bạn kiểm tra mạng rồi bấm lại.");
    const g = r.body.getReader(), o = []; let k = 0; for (;;) { const { done, value } = await g.read(); if (done) break; o.push(value); k += value.length; co[i] = k; bao(); }
    if (k !== n) throw new Error("Bộ đọc chữ tải về chưa đủ, bạn bấm lại nhé."); const b = new Uint8Array(k); let at = 0; for (const v of o) { b.set(v, at); at += v.length; } return b;
  }));
}
/** chỉ từ điển, cho phần dựng Word */
let nhe; const moNhe = (noi) => nhe || (nhe = tai(noi, TEP.slice(3)).then(([bin, chu]) => L.mo(new Int8Array(bin.buffer), new TextDecoder().decode(chu))).catch((e) => { nhe = null; throw e; }));
const mo = (noi) => san || (san = (async () => {
  const [wasm, m1, m2, bin, chu] = await tai(noi, TEP); ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = new URL("ort/", location.href).href; ort.env.wasm.wasmBinary = wasm.buffer;
  const o = { executionProviders: ["wasm"], logSeverityLevel: 3, enableMemPattern: false };
  try { det = await ort.InferenceSession.create(m1, o); rec = await ort.InferenceSession.create(m2, o); } catch (e) { throw new Error("Máy này chưa chạy được bộ đọc chữ (iPhone cần iOS 16.4 trở lên, Android cần Chrome mới). " + (e && e.message || "")); }
  L.mo(new Int8Array(bin.buffer), new TextDecoder().decode(chu));
})().catch((e) => { san = null; throw e; }));
const chay = async (s, x, h, w) => { const t = new ort.Tensor("float32", x, [1, 3, h, w]), r = (await s.run({ [s.inputNames[0]]: t }))[s.outputNames[0]]; return r; };
async function luot(noi) {
  const x = L.tim(), n = L.dai((await chay(det, x, L.th(), L.tw())).data);
  for (let i = 0; i < n; i++) { if (i % 5 === 0) noi(Math.round(i / n * 100)); if (L.cu(i)) continue; const red = L.net(i); for (const k of red ? [false, true] : [false]) { const r = await chay(rec, L.vao(k), 48, L.rong()); L.doc(i, r.data, r.dims[2]); } L.chot(i); }
}
/** các mảnh hình Word cần, cắt từ trang trước khi bị sửa; từ mảnh thứ n0 */
const manh = (px, w, n0) => { const o = []; for (let i = n0; i < L.wSo(); i++) { const [l, t, r, b] = L.wCat(i), W = r - l, H = b - t, c = new Uint32Array(W * H); for (let y = 0; y < H; y++) c.set(px.subarray((t + y) * w + l, (t + y) * w + r), y * W); o.push({ i, buf: c.buffer, w: W, h: H }); } return o; };
const F = {
  doc: async (m, noi) => { await mo(noi); noi(0); L.trang(swap(new Uint32Array(m.buf)), m.w, m.h); await luot(noi); if (L.dau()) await luot((p) => noi(typeof p === "number" ? p + 100 : p)); return { tep: L.xong() }; },
  moi: async (m, noi) => { await moNhe(noi); L.wMoi(); return {}; },
  trang: async (m) => { const px = new Uint32Array(m.buf).slice(), n = L.wSo(), q = swap(new Uint32Array(m.buf)); if (m.tep) L.wTrang(q, m.w, m.h, m.tep, m.to); else L.wHinh(q, m.w, m.h); return { hinh: manh(px, m.w, n) }; },
  anh: async (m) => { L.wAnh(m.i, new Int8Array(m.buf)); return {}; },
  xong: async () => { const b = L.wXong(); return { buf: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; },
};
onmessage = async (e) => { const { id, cmd, m } = e.data; try { const r = await F[cmd](m, (tien) => postMessage({ id, tien })); postMessage({ id, r }, r.buf ? [r.buf] : r.hinh ? r.hinh.map((x) => x.buf) : []); } catch (x) { postMessage({ id, err: String(x && x.message || x) }); } };
