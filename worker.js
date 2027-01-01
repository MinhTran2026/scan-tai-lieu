importScripts("loc.js?v=13", "mep.js?v=13");
const L = self, LOC = self.loc, swap = (p) => { const o = new Int32Array(p.length); for (let i = 0; i < p.length; i++) { const v = p[i]; o[i] = (v & 0xff00ff00) | (v & 255) << 16 | v >>> 16 & 255; } return o; };
const F = { 
  tim: (m) => Mep.detect(new Uint8ClampedArray(m.buf), m.w, m.h, m.card),
  cat: (m) => { const r = Mep.warp(new Uint32Array(m.buf), m.w, m.h, m.quad, m.max); return { buf: r.px.buffer, w: r.w, h: r.h }; },
  loc: (m) => { const r = LOC(swap(new Uint32Array(m.buf)), m.w, m.h, m.mode, m.flat), w = L.w(), h = L.h(); return { buf: swap(r).buffer, w, h }; },
  the: (m) => { L.theMoi(); m.sides.forEach((s, i) => L.theDat(swap(new Uint32Array(s.buf)), s.w, s.h, i)); const r = L.theXong(); return { buf: swap(r).buffer, w: L.w(), h: L.h() }; },
};
onmessage = (e) => { const { id, cmd, m } = e.data; try { const r = F[cmd](m); postMessage({ id, r }, r.buf ? [r.buf] : []); } catch (x) { postMessage({ id, err: String(x && x.message || x) }); } };
