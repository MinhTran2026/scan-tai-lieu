// Tìm 4 góc tờ giấy trong ảnh chụp và kéo thẳng về hình chữ nhật. JS thuần, chạy được trong worker và node.
(function (G) {
  /** d: RGBA, w x h (nên thu về khoảng 400 điểm). Trả về {quad:[[x,y] x4] trái-trên, phải-trên, phải-dưới, trái-dưới, tỉ lệ 0..1, score} ; không chắc thì quad = null */
  function detect(d, w, h, card) { const a = find(d, w, h, 0, card); if (a.quad) return a; const b = find(d, w, h, 1, card); if (b.quad || card) return b.quad ? b : a; const c = find(d, w, h, 0, 1); return c.quad && c.score >= .8 ? c : a; }
  /** weak = 1: lượt hai, nhận cả mép mờ (giấy trắng trên bàn sáng) */
  function find(d, w, h, weak, card) {
    const n = w * h, ch = [0, 1, 2].map((c) => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = d[i * 4 + c]; return blur(blur(a, w, h), w, h); });
    const mag = new Float32Array(n), ang = new Float32Array(n);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x; let best = 0, bx = 0, by = 0;
      for (const a of ch) { const gx = a[i + 1] - a[i - 1] + .5 * (a[i + 1 - w] - a[i - 1 - w] + a[i + 1 + w] - a[i - 1 + w]), gy = a[i + w] - a[i - w] + .5 * (a[i + w - 1] - a[i - w - 1] + a[i + w + 1] - a[i - w + 1]), m = gx * gx + gy * gy; if (m > best) { best = m; bx = gx; by = gy; } }
      mag[i] = Math.sqrt(best); ang[i] = Math.atan2(by, bx);
    }
    const thr = weak ? Math.max(3.5, Math.min(9, quant(mag, .7))) : Math.max(9, quant(mag, .88)), T = 180, R = Math.ceil(Math.hypot(w, h)), cos = [], sin = []; for (let t = 0; t < T; t++) { cos.push(Math.cos(t * Math.PI / T)); sin.push(Math.sin(t * Math.PI / T)); }
    const acc = new Float32Array(T * (2 * R + 1));
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x; if (mag[i] < thr) continue; const a = ang[i], ax = Math.round(Math.cos(a)), ay = Math.round(Math.sin(a)); if (mag[i] < mag[i + ax + ay * w] || mag[i] < mag[i - ax - ay * w]) continue; // chỉ giữ đỉnh của mép
      const t0 = Math.round(a * T / Math.PI), v = weak ? 1 : Math.min(3, mag[i] / thr);
      for (let k = -4; k <= 4; k++) { const t = ((t0 + k) % T + T) % T; acc[t * (2 * R + 1) + Math.round(x * cos[t] + y * sin[t]) + R] += v; }
    }
    // lấy lần lượt các đường mạnh nhất, tách nhóm gần ngang / gần dọc
    const H = [], V = [], W2 = 2 * R + 1;
    for (let it = 0; it < 60 && (H.length < 12 || V.length < 12); it++) {
      let b = 0, bi = 0; for (let i = 0; i < acc.length; i++) if (acc[i] > b) { b = acc[i]; bi = i; }
      if (b < Math.min(w, h) * .12) break;
      const t = Math.floor(bi / W2), r = bi % W2 - R;
      for (let dt = -5; dt <= 5; dt++) { let tt = t + dt, rr = r; if (tt < 0) { tt += T; rr = -r; } else if (tt >= T) { tt -= T; rr = -r; } for (let dr = -6; dr <= 6; dr++) { const q = rr + dr + R; if (q >= 0 && q < W2) acc[tt * W2 + q] = 0; } }
      const dev = Math.abs(t - T / 2); (dev < T * .25 ? H : V).push({ a: cos[t], b: sin[t], c: -r });
    }
    // mép ảnh: dùng khi giấy tràn khung
    H.push({ a: 0, b: 1, c: -1, edge: 1 }, { a: 0, b: 1, c: -(h - 2), edge: 1 }); V.push({ a: 1, b: 0, c: -1, edge: 1 }, { a: 1, b: 0, c: -(w - 2), edge: 1 });
    const all = [], memo = new Map(); let top = 0;
    const sd = (key, p, q, nx, ny) => { let v = memo.get(key); if (v === undefined) memo.set(key, v = side(p, q, nx, ny)); return v; };
    for (let i = 0; i < H.length; i++) for (let j = 0; j < H.length; j++) {
      if (i === j || at(H[i], w / 2, 1) >= at(H[j], w / 2, 1) - h * (card ? .12 : .2)) continue;
      for (let k = 0; k < V.length; k++) for (let l = 0; l < V.length; l++) {
        if (k === l || at(V[k], h / 2, 0) >= at(V[l], h / 2, 0) - w * (card ? .12 : .2)) continue;
        if (H[i].edge && H[j].edge && V[k].edge && V[l].edge) continue;
        const q = [cross(H[i], V[k]), cross(H[i], V[l]), cross(H[j], V[l]), cross(H[j], V[k])]; if (q.some((p) => !p || p[0] < -w * .04 || p[0] > w * 1.04 || p[1] < -h * .04 || p[1] > h * 1.04)) continue;
        const A = area(q) / n; if (A < (card ? .05 : .1) || !square(q)) continue;
        if (card) { const a = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) + Math.hypot(q[2][0] - q[3][0], q[2][1] - q[3][1]), b = Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]) + Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1]), t = Math.max(a, b) / Math.min(a, b); if (t < 1.35 || t > 1.95) continue; } // thẻ, danh thiếp: dài gấp 1,4–1,9 lần rộng
        let s = 0, low = 1; for (let e = 0; e < 4; e++) {
          const v = [H[i], V[l], H[j], V[k]][e].edge ? .42 : e === 0 ? sd(i * 1e4 + k * 100 + l, q[0], q[1], 0, 1) : e === 2 ? sd(1e6 + j * 1e4 + k * 100 + l, q[3], q[2], 0, -1) : e === 1 ? sd(2e6 + l * 1e4 + i * 100 + j, q[1], q[2], -1, 0) : sd(3e6 + k * 1e4 + i * 100 + j, q[0], q[3], 1, 0);
          s += v; low = Math.min(low, v);
        }
        const sc = (s / 4 * .7 + low * .3) * (card ? .8 + .2 * Math.sqrt(Math.min(1, A / .3)) : .62 + .38 * Math.sqrt(Math.min(1, A / .7))); if (sc >= .5) all.push({ quad: q, score: sc }); top = Math.max(top, sc);
      }
    }
    /** độ rõ của một cạnh: có mép chạy dọc theo, và hai bên khác màu nhau */
    function side(p, q, ix, iy) {
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]); let nx = -(q[1] - p[1]) / len, ny = (q[0] - p[0]) / len; if (ix * nx + iy * ny < 0) { nx = -nx; ny = -ny; }
      let hit = 0, diff = 0, m = 0, rule = 0, seen = 0; const N = 50, lum = (i) => (ch[0][i] + ch[1][i] + ch[2][i]) / 3;
      for (let k = 2; k < N - 1; k++) {
        const x = p[0] + (q[0] - p[0]) * k / N, y = p[1] + (q[1] - p[1]) * k / N; m++; let g = 0; for (let o = -2; o <= 2; o++) { const X = Math.round(x + nx * o), Y = Math.round(y + ny * o); if (X > 0 && Y > 0 && X < w - 1 && Y < h - 1) g = Math.max(g, mag[Y * w + X] * Math.abs(Math.cos(ang[Y * w + X]) * nx + Math.sin(ang[Y * w + X]) * ny)); }
        if (g > thr * .6) hit++;
        const a = px(x + nx * 5, y + ny * 5), b = px(x - nx * 5, y - ny * 5); if (a < 0 || b < 0) continue; let s = 0; for (const c of ch) s = Math.max(s, Math.abs(c[a] - c[b])); const br = ch[0][a] + ch[1][a] + ch[2][a] > ch[0][b] + ch[1][b] + ch[2][b]; diff += Math.min(1, s / (weak ? 10 : 32)) * (br ? 1 : .7);
        // nét in: ở giữa sẫm hẳn, hai bên lại cùng màu
        let lo = 255; for (let o = -3; o <= 3; o++) { const i = px(x + nx * o, y + ny * o); if (i >= 0) lo = Math.min(lo, lum(i)); } const la = lum(a), lb = lum(b); seen++; if (Math.min(la, lb) - lo > 18 && Math.abs(la - lb) < 22) rule++;
      }
      return (hit / m * .6 + diff / m * .4) * (seen && rule / seen > .45 ? .45 : 1);
    }
    /** giấy đặt chồng lên tờ khác màu: cạnh nào còn dính viền khác màu thì co vào mép trong */
    function tighten(q) {
      q = q.map((p) => [...p]); const md = (v) => v.sort((a, b) => a - b)[v.length * .7 | 0], far = (a, b) => Math.max(...a.map((v, c) => Math.abs(v - b[c])));
      const bil = (u, v) => [0, 1].map((c) => (q[0][c] * (1 - u) + q[1][c] * u) * (1 - v) + (q[3][c] * (1 - u) + q[2][c] * u) * v);
      const tone = (pts) => { const T = [[], [], []]; for (const p of pts) { const i = px(p[0], p[1]); if (i >= 0) for (let c = 0; c < 3; c++) T[c].push(ch[c][i]); } if (!T[0].length) return null; const m = T.map(md), s = (m[0] + m[1] + m[2]) / 3 + 1; return m.map((v) => v / s * 150); }; // chỉ so sắc màu, bóng và chữ không làm lệch
      for (let e = 0; e < 4; e++) {
        const hor = e % 2 === 0, a = q[e], b = q[(e + 1) % 4], a2 = q[(e + 3) % 4], b2 = q[(e + 2) % 4], S1 = line(a, a2), S2 = line(b, b2), dep = Math.min(Math.hypot(a[0] - a2[0], a[1] - a2[1]), Math.hypot(b[0] - b2[0], b[1] - b2[1])); let pick = null;
        for (const L of hor ? H : V) {
          if (L.edge) continue; const A = cross(L, S1), B = cross(L, S2); if (!A || !B) continue; const da = ((A[0] - a[0]) * (a2[0] - a[0]) + (A[1] - a[1]) * (a2[1] - a[1])) / Math.hypot(a2[0] - a[0], a2[1] - a[1]), db = ((B[0] - b[0]) * (b2[0] - b[0]) + (B[1] - b[1]) * (b2[1] - b[1])) / Math.hypot(b2[0] - b[0], b2[1] - b[1]);
          if (Math.min(da, db) < -2 || Math.max(da, db) < 4 || Math.max(da, db) > dep * .13) continue;
          const d = [[0, 1], [-1, 0], [0, -1], [1, 0]][e], v = side(A, B, d[0], d[1]); if (v < .6) continue;
          const st = [], inn = [], out = [], deep = []; for (let k = 3; k < 38; k++) { const t = k / 40, o = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], m = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], g = Math.hypot(m[0] - o[0], m[1] - o[1]); if (g >= 4) for (const z of [.35, .5, .65]) st.push([o[0] + (m[0] - o[0]) * z, o[1] + (m[1] - o[1]) * z]); inn.push([m[0] + d[0] * 5, m[1] + d[1] * 5]); if (g >= 6) out.push([m[0] - d[0] * 4, m[1] - d[1] * 4]); for (const z of [.18, .24, .3]) deep.push(e === 0 ? bil(t, z) : e === 2 ? bil(t, 1 - z) : e === 1 ? bil(1 - z, t) : bil(z, t)); }
          const cs = st.length > 20 && tone(st), ci = tone(inn), cd = tone(deep); if (!cs || !ci || !cd) continue;
          const x = far(cs, cd); const co = tone(out); if (x < 14 || far(ci, cd) > x * .5 || !co || far(co, ci) < Math.max(12, x * .5)) continue; if (!pick || v > pick.v) pick = { v, A, B };
        }
        if (pick) { q[e] = pick.A; q[(e + 1) % 4] = pick.B; }
      }
      return q;
    }
    function line(p, t) { const a = p[1] - t[1], b = t[0] - p[0]; return { a, b, c: -(a * p[0] + b * p[1]) }; }
    function px(x, y) { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= w || y >= h ? -1 : y * w + x; }
    // ngoài khung cùng màu với trong khung thì đó là khung bảng trên tờ giấy lấp kín ảnh, không phải mép giấy
    all.sort((a, b) => b.score - a.score); const best = all.slice(0, 60).find((c) => card || differ(c.quad)); if (!best) return { quad: null, score: top };
    function differ(q) {
      const I = [[], [], []], O = [[], [], []]; for (let y = 2; y < h; y += 4) for (let x = 2; x < w; x += 4) { let s = 0; for (let e = 0; e < 4; e++) { const a = q[e], b = q[(e + 1) % 4]; if ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) > 0) s++; } const T = s === 4 ? I : O; for (let c = 0; c < 3; c++) T[c].push(ch[c][y * w + x]); }
      if (O[0].length < 40) return true; const md = (v) => v.sort((a, b) => a - b)[v.length * .75 | 0]; return Math.max(...I.map((v, c) => Math.abs(md(v) - md(O[c])))) > 30 || weak && !inkOut(q);
    }
    /** nền sáng cùng màu giấy: chỉ nhận khi ngoài khung sạch, không có chữ hay đường kẻ */
    function inkOut(q) {
      let n = 0, m = 0; for (let y = 3; y < h - 3; y += 2) for (let x = 3; x < w - 3; x += 2) { let o = 0; for (let e = 0; e < 4; e++) { const a = q[e], b = q[(e + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / L < -7) o = 1; } if (o) { n++; if (mag[y * w + x] > 45) m++; } }
      return m > n * .012;
    }
    const Q = card || weak ? best.quad : tighten(best.quad); return { quad: Q.map((p) => [clamp(p[0] / w), clamp(p[1] / h)]), score: best.score };
  }
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const at = (L, v, hor) => hor ? (-L.c - L.a * v) / L.b : (-L.c - L.b * v) / L.a;
  function cross(p, q) { const d = p.a * q.b - q.a * p.b; return Math.abs(d) < 1e-6 ? null : [(p.b * q.c - q.b * p.c) / d, (q.a * p.c - p.a * q.c) / d]; }
  function area(q) { let s = 0; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; }
  /** các góc phải gần vuông (55–125 độ) */
  function square(q) { for (let i = 0; i < 4; i++) { const a = q[(i + 3) % 4], b = q[i], c = q[(i + 1) % 4], x1 = a[0] - b[0], y1 = a[1] - b[1], x2 = c[0] - b[0], y2 = c[1] - b[1]; if (Math.abs(x1 * x2 + y1 * y2) > .57 * Math.hypot(x1, y1) * Math.hypot(x2, y2)) return false; } return true; }
  function blur(a, w, h) { const t = new Float32Array(a.length), o = new Float32Array(a.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; t[i] = (a[x ? i - 1 : i] + 2 * a[i] + a[x < w - 1 ? i + 1 : i]) / 4; } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; o[i] = (t[y ? i - w : i] + 2 * t[i] + t[y < h - 1 ? i + w : i]) / 4; } return o; }
  function quant(a, q) { const H = new Uint32Array(1024); for (const v of a) H[Math.min(1023, v | 0)]++; let s = 0; for (let i = 0; i < 1024; i++) { s += H[i]; if (s >= a.length * q) return i; } return 1023; }

  /** kéo tứ giác về hình chữ nhật; p: Uint32 điểm ảnh, quad theo tỉ lệ 0..1. Trả về {px,w,h} */
  function warp(p, w, h, quad, max) {
    const q = quad.map((c) => [c[0] * (w - 1), c[1] * (h - 1)]), D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    let W = Math.max(D(q[0], q[1]), D(q[3], q[2])), Hh = Math.max(D(q[0], q[3]), D(q[1], q[2])); const ratio = Math.max(W, Hh) / Math.min(W, Hh);
    if (Math.abs(ratio / Math.SQRT2 - 1) < .09) { if (Hh > W) Hh = W * Math.SQRT2; else W = Hh * Math.SQRT2; } // gần khổ A4 thì về đúng A4
    const s = Math.min(1, max / Math.max(W, Hh)); W = Math.max(8, Math.round(W * s)); Hh = Math.max(8, Math.round(Hh * s));
    // phép chiếu từ ô vuông đơn vị sang tứ giác
    const [a, b, c, d] = q, sx = a[0] - b[0] + c[0] - d[0], sy = a[1] - b[1] + c[1] - d[1], dx1 = b[0] - c[0], dx2 = d[0] - c[0], dy1 = b[1] - c[1], dy2 = d[1] - c[1], den = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / den, k = (dx1 * sy - sx * dy1) / den;
    const A = b[0] - a[0] + g * b[0], B = d[0] - a[0] + k * d[0], E = b[1] - a[1] + g * b[1], F = d[1] - a[1] + k * d[1], out = new Uint32Array(W * Hh), N = s < .7 ? 2 : 1;
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      let r = 0, gg = 0, bb = 0;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const u = (x + (i + .5) / N) / W, v = (y + (j + .5) / N) / Hh, z = g * u + k * v + 1, X = Math.max(0, Math.min(w - 1.001, (A * u + B * v + a[0]) / z)), Y = Math.max(0, Math.min(h - 1.001, (E * u + F * v + a[1]) / z)), x0 = X | 0, y0 = Y | 0, fx = X - x0, fy = Y - y0, o = y0 * w + x0;
        const p0 = p[o], p1 = p[o + 1], p2 = p[o + w], p3 = p[o + w + 1], k0 = (1 - fx) * (1 - fy), k1 = fx * (1 - fy), k2 = (1 - fx) * fy, k3 = fx * fy;
        r += (p0 & 255) * k0 + (p1 & 255) * k1 + (p2 & 255) * k2 + (p3 & 255) * k3; gg += (p0 >> 8 & 255) * k0 + (p1 >> 8 & 255) * k1 + (p2 >> 8 & 255) * k2 + (p3 >> 8 & 255) * k3; bb += (p0 >> 16 & 255) * k0 + (p1 >> 16 & 255) * k1 + (p2 >> 16 & 255) * k2 + (p3 >> 16 & 255) * k3;
      }
      const m = N * N; out[y * W + x] = (255 << 24 | (bb / m + .5) << 16 | (gg / m + .5) << 8 | (r / m + .5)) >>> 0;
    }
    return { px: out, w: W, h: Hh };
  }
  G.Mep = { detect, warp };
})(typeof self !== "undefined" ? self : globalThis);
