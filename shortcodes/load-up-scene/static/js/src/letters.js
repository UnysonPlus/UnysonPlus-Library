// Solid letters from any font the page has loaded: the word is drawn on a canvas, its outline traced, then given depth.
import * as T from 'three';
import {rest} from './world.js';
const S = 150; // px per em while tracing
export function fit(x, font, text, max, px) { x.font = font(px); const w = x.measureText(text).width; if (w > max) x.font = font(px * max / w); }
export async function letters(text, font, cap, depth) { // cap: height of a capital in metres
  const c = document.createElement('canvas'), x = c.getContext('2d', {willReadFrequently: true}), pad = 6;
  x.font = font(S); const H = x.measureText('H').actualBoundingBoxAscent || S * .7, m = x.measureText(text), W = c.width = Math.ceil(m.width) + pad * 2 + S * .2 | 0, up = Math.ceil(Math.max(m.actualBoundingBoxAscent, H)) + pad, B = c.height = up + Math.ceil(m.actualBoundingBoxDescent || 0) + pad;
  x.font = font(S); x.fillStyle = '#000'; x.fillText(text, pad, up);
  await rest(); const d = x.getImageData(0, 0, W, B).data, on = new Uint8Array(W * B); for (let i = 0; i < on.length; i++) on[i] = d[i * 4 + 3] > 127.5 ? 1 : 0; const a = (i, j) => i < 0 || j < 0 || i >= W || j >= B ? 0 : d[(j * W + i) * 4 + 3] / 255;
  // marching squares: every crossed cell edge is one point; next[] walks round the outline with the ink on one side
  const next = new Map, P = new Map, key = (i, j, v) => (j * (W + 2) + i) * 2 + v;
  const hz = (i, j) => { const k = key(i, j, 0); if (!P.has(k)) { const p = a(i, j), q = a(i + 1, j); P.set(k, [i + (.5 - p) / (q - p), j]) } return k }, vt = (i, j) => { const k = key(i, j, 1); if (!P.has(k)) { const p = a(i, j), q = a(i, j + 1); P.set(k, [i, j + (.5 - p) / (q - p)]) } return k };
  for (let j = 0; j < B - 1; j++) for (let i = 0; i < W - 1; i++) {
    const o = j * W + i, n = on[o] | on[o + 1] << 1 | on[o + W + 1] << 2 | on[o + W] << 3; if (!n || n === 15) continue;
    const t = () => hz(i, j), r = () => vt(i + 1, j), b = () => hz(i, j + 1), l = () => vt(i, j), go = (p, q) => next.set(p, q);
    switch (n) { case 1: go(l(), t()); break; case 2: go(t(), r()); break; case 3: go(l(), r()); break; case 4: go(r(), b()); break; case 5: go(l(), t()); go(r(), b()); break; case 6: go(t(), b()); break; case 7: go(l(), b()); break;
      case 8: go(b(), l()); break; case 9: go(b(), t()); break; case 10: go(t(), r()); go(b(), l()); break; case 11: go(b(), r()); break; case 12: go(r(), l()); break; case 13: go(r(), t()); break; case 14: go(t(), l()) }
  }
  const simple = (q, e) => { // Douglas-Peucker
    if (q.length < 3) return q; const [A, Z] = [q[0], q.at(-1)], dx = Z[0] - A[0], dy = Z[1] - A[1], L = Math.hypot(dx, dy); let far = 0, at = 0;
    for (let i = 1; i < q.length - 1; i++) { const v = L ? Math.abs((q[i][0] - A[0]) * dy - (q[i][1] - A[1]) * dx) / L : Math.hypot(q[i][0] - A[0], q[i][1] - A[1]); if (v > far) { far = v; at = i } }
    return far > e ? [...simple(q.slice(0, at + 1), e).slice(0, -1), ...simple(q.slice(at), e)] : [A, Z];
  };
  await rest(); const k = cap / H, loops = [];
  while (next.size) {
    const s = next.keys().next().value, q = []; let p = s; while (next.has(p)) { q.push(P.get(p)); const n = next.get(p); next.delete(p); p = n } if (q.length < 8) continue;
    const h = q.length >> 1, o = [...simple(q.slice(0, h + 1), .28).slice(0, -1), ...simple([...q.slice(h), q[0]], .28).slice(0, -1)].map(([u, v]) => new T.Vector2((u - W / 2) * k, (up - v) * k)); if (o.length > 2) loops.push({o, A: T.ShapeUtils.area(o)});
  }
  if (!loops.length) return null; await rest();
  const sign = Math.sign(loops.reduce((u, v) => Math.abs(v.A) > Math.abs(u.A) ? v : u).A), ins = (p, o) => { let c = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) if (o[i].y > p.y !== o[j].y > p.y && p.x < (o[j].x - o[i].x) * (p.y - o[i].y) / (o[j].y - o[i].y) + o[i].x) c = !c; return c };
  const outer = loops.filter(l => Math.sign(l.A) === sign).map(l => ({...l, s: new T.Shape(l.o)}));
  for (const l of loops) if (Math.sign(l.A) !== sign) { const o = outer.filter(u => ins(l.o[0], u.o)).sort((u, v) => Math.abs(u.A) - Math.abs(v.A))[0]; o && o.s.holes.push(new T.Path(l.o)) }
  const g = new T.ExtrudeGeometry(outer.map(o => o.s), {depth, bevelEnabled: false, curveSegments: 1}); g.translate(0, 0, -depth / 2); g.computeBoundingBox(); return g; // group 0 the faces, group 1 the sides
}
