// The street: ground, houses, trees, the towns as signs, the truck and its trailer, the words painted on the last driveway.
import * as T from 'three';
import {house, box, mesh, std, rnd, rest, WALL} from './world.js';
import {letters, fit} from './letters.js';
import {TX} from './tx.js';
import {aged, ground, worn, shadeTree, weeds, litter, underneath, grass as mown} from './real.js';
import {trees} from './trees.js';
export async function scenery(S, o) { // o: street (the models), U (time), base, dress, font, colors, towns, paint, door, doorImg
  const {U, colors: C, font} = o, N = {}; o.street.children.slice().forEach(c => N[c.name] = c); o.dress(o.street);
  const tl = new T.TextureLoader, tex = (f, r, c) => { const t = tl.load(o.base + f + '.webp'); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(r, r); t.anisotropy = 8; if (c) t.colorSpace = T.SRGBColorSpace; return t };
  const cyl = (a, b, h, n, x, y, z) => new T.CylinderGeometry(a, b, h, n).translate(x, y, z).toNonIndexed(), wall = C.wall || '#2a7377';
  // the towns decide how long the street is
  const words = []; for (const t of o.towns) { const g = await letters(t, font, 2.98, .448); if (g) words.push(g); await rest() } const wide = g => g.boundingBox.max.x - g.boundingBox.min.x;
  const XE = TX.XE.value = Math.max(120, Math.round(30 + words.reduce((a, g) => a + wide(g) + 4, 0) + 34));
  const pave = (x0, x1, z0, z1, mt, y) => {
    const g = new T.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); const u = g.attributes.uv, p = g.attributes.position;
    for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 3.2, p.getZ(i) / 3.2); const m = new T.Mesh(g, mt); m.receiveShadow = true; S.add(m);
  };
  const conc = ground(std(0xd2cfc8, .9, {map: tex('concrete', 1, 1), normalMap: tex('concrete-n', 1), normalScale: new T.Vector2(1.5, 1.5)})), asph = std(0xb9bcc0, .95, {map: tex('asphalt', 1, 1), normalMap: tex('asphalt-n', 1)}), grass = mown(std(0x5c7d38, 1, {map: tex('concrete', .7, 1)}));
  pave(-120, XE + 164, -120, 60, grass, -.02);
  for (const o of [0, XE]) {
    pave(o - 17, o + 14, WALL, 24, conc, .004); const J = [];
    for (const x of [-12.6, -8.4, -4.2, 0, 4.2, 8.4, 12.6]) J.push(box(o + x - .012, o + x + .012, 0, .006, WALL, 24));
    for (const z of [-1.2, 3.2, 7.6, 12]) J.push(box(o - 17, o + 14, 0, .006, z - .012, z + .012)); S.add(mesh(J, std(0x6d6a65, 1), {cast: false}));
  }
  const curb = [], dash = [];
  for (const [a, b] of [[14, XE - 17], [XE + 14, XE + 154]]) {
    pave(a, b, -2.3, 5.6, asph, 0); pave(a, b, -4.1, -2.5, conc, .06); curb.push(box(a, b, -.1, .13, -2.5, -2.3, .03), box(a, b, -.1, .13, 5.6, 5.8, .03));
    for (let x = a + 1; x < b - 2; x += 5) dash.push(box(x, x + 2.2, 0, .008, 1.6, 1.74));
  }
  S.add(mesh(curb, std(0xb8b4ab, .9)), mesh(dash, std(0xe9c65a, .8), {cast: false}));
  // houses
  await rest();
  const mk = x => { const h = house({w: 22, h: 8.6, ridge: 13, depth: 11, garage: [-5, .1, 2.34], color: wall, doorColor: C.door}); h.position.set(x, 0, WALL); S.add(h); return h }, home = mk(0); await rest(); const home2 = mk(XE);
  const ROW = [[0x7f9a86, 11], [0xb85c3e, 13], [0x54707e, 11], [0xd8b45c, 12], [0x7f9a86, 13], [0xa8584a, 11], [0x2f5d68, 12], [0xc98f6a, 13], [0x5f7a6a, 11], [0x4f6f86, 12], [0x9c4a3a, 12], [0x6f8f7a, 10]], HS = [[-22, 0xd8b45c, 12], [-39, 0x7f8f9a, 12], [XE + 23, 0x7f9a86, 11], [XE + 39, 0xb85c3e, 13]];
  for (let i = 0, x = 24; x <= XE - 30; i++, x += 16.55) HS.push([x, ...ROW[i % ROW.length]]);
  for (const [x, c, w] of HS) {
    const h = house({w, h: 4.6 + rnd(), ridge: 7.6 + rnd() * 1.2, color: c, depth: 9, door: -w * .08, windows: [[-w * .32, .95, 1.1, 1.5], [w * .2, .95, 1.7, 1.5], [-w * .2, 3.1, 1, 1.2], [w * .2, 3.1, 1, 1.2]], roof: rnd() > .5 ? 0x3b3f42 : 0x5a4a42}); h.position.set(x, 0, -13 - rnd() * 2.5); S.add(h); await rest();
  }
  const TR = [[12.6, -9, 1.5]]; for (let x = 18; x < XE - 20; x += 11.5 + rnd() * 7) TR.push([x, -9.2 - rnd() * 2.2, 1 + rnd() * .55, .2 + rnd() * .12]); for (let x = -16; x > -50; x -= 9) TR.push([x, -9 - rnd() * 3, 1.3 + rnd() * .4]);
  TR.push([XE + 13, -9, 1.6], [XE + 22, -10, 1.3], [XE - 14.5, -8.5, 1.5]); const tr = trees(TR, U); S.add(tr.G, mesh(tr.wood, tr.bark)); await rest();
  const fen = [], pol = [], gap = x => (x / 13 | 0) % 3 === 1;
  for (let x = 15; x < XE - 18; x += .3) if (!gap(x)) fen.push(box(x - .045, x + .045, .05, .84, -8.3, -8.26)); for (let x = 15; x < XE - 19; x += 2.4) if (!gap(x)) fen.push(box(x, x + 2.4, .3, .37, -8.35, -8.3), box(x, x + 2.4, .62, .69, -8.35, -8.3));
  for (let x = 20; x < XE + 60; x += 27) if (Math.abs(x - XE) > 14) pol.push(cyl(.1, .14, 6, 10, x, 3, -7.3), box(x - .05, x + .05, 5.5, 5.62, -8.2, -6.4));
  S.add(mesh(fen, std(0xeeece6, .7)), mesh(pol, std(0x5c4a3e, .95)));
  const pts = []; for (let x = 20; x < XE + 30; x += 27) for (const z of [-8.1, -7.3, -6.5]) for (let i = 0; i < 12; i++) for (const j of [i, i + 1]) pts.push(x + 27 * j / 12, 5.65 - 3.4 * (j / 12) * (1 - j / 12), z);
  const wg = new T.BufferGeometry; wg.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); S.add(new T.LineSegments(wg, new T.LineBasicMaterial({color: 0x2a3033, transparent: true, opacity: .55})));
  // the towns
  await rest();
  const face = std(0xffffff, .4, {emissive: 0xffffff, emissiveIntensity: .22}), side = std(C.wall ? new T.Color(C.wall).multiplyScalar(.2) : 0x12343a, .5), posts = []; let sx = 30;
  for (const geo of words) {
    const g = new T.Mesh(geo, [face, side]), w = wide(geo), n = Math.max(1, Math.round(w / 2.2)), bb = geo.boundingBox; g.castShadow = g.receiveShadow = true; g.position.set(sx + w / 2 - (bb.max.x + bb.min.x) / 2, 3.75, -4.4); S.add(g);
    for (let p = 0; p <= n; p++) { const X = sx + .5 + (w - 1) * p / n; posts.push(box(X - .06, X + .06, 0, 4.6, -4.74, -4.62)) } posts.push(box(sx, sx + w, 3.68, 3.8, -4.72, -4.3)); sx += w + 4;
  }
  if (posts.length) S.add(mesh(posts, std(0x33474b, .8)));
  for (const o of [0, XE]) { S.add(shadeTree(o - 18.5, 11.2, 2.6, U)); await rest(); S.add(weeds(o), litter(o)); await rest() }
  // truck and trailer
  await rest();
  const RIG = new T.Group, trailer = new T.Group, truck = new T.Group, wheels = []; S.add(RIG); RIG.add(trailer, truck); trailer.add(N.trailer); truck.add(N.truck); truck.position.x = 6.2;
  worn(N.trailer, TX.trailer); worn(N.truck, TX.truck); N.truck.traverse(o => { const m = o.material; if (m && m.name === 'glass') { m.transparent = true; m.opacity = .42; m.depthWrite = false; m.envMapIntensity = 2.6; o.castShadow = false; o.renderOrder = 2 } }); worn(N.wheel, TX.wheel); RIG.add(underneath(0, 0, 4.1, 2.1, .62)); for (const z of [-.92, .92]) for (const x of [-.36, .36]) RIG.add(underneath(x, z, .62, .42, .8)); RIG.add(underneath(6.2, 0, 5.2, 2, .62)); for (const z of [-.82, .82]) for (const x of [-1.5, 1.72]) RIG.add(underneath(6.2 + x, z, .66, .42, .8));
  const wh = (x, z, r) => { const w = new T.Group, q = N.wheel.clone(); if (z < 0) q.rotation.y = Math.PI; q.scale.setScalar(r / .33); w.add(q); w.position.set(x, r, z); w.userData.r = r; RIG.add(w); wheels.push(w) };
  for (const z of [-.92, .92]) for (const x of [-.36, .36]) wh(x, z, .33); for (const z of [-.82, .82]) for (const x of [-1.5, 1.72]) wh(6.2 + x, z, .39);
  const plate = draw => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#0b2a2e'; x.textAlign = 'center'; x.textBaseline = 'middle'; draw(x); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    for (const s of [1, -1]) { const p = new T.Mesh(new T.PlaneGeometry(.46, .23), new T.MeshStandardMaterial({map: t, transparent: true, roughness: .4, polygonOffset: true, polygonOffsetFactor: -2})); p.position.set(.2, .89, s * .957); if (s < 0) p.rotation.y = Math.PI; truck.add(p) }
  };
  if (o.doorImg) { const i = new Image; i.crossOrigin = 'anonymous'; i.onload = () => plate(x => { const k = Math.min(500 / i.width, 244 / i.height); x.drawImage(i, 256 - i.width * k / 2, 128 - i.height * k / 2, i.width * k, i.height * k) }); i.src = o.doorImg }
  else if (o.door.length) plate(x => { const n = o.door.length, h = 244 / n; o.door.forEach((t, i) => { fit(x, font, t, 496, Math.min(150, h * 1.22)); x.fillText(t, 256, 12 + h * (i + .5)) }) });
  for (const [n, X, Z, r] of [['ladder', 0, -5.2, .2], ['can', -4.1, -5.1, 0]]) for (const o of [0, XE]) { const q = N[n].clone(); q.position.set(o + X, 0, WALL + Z); q.rotation.y = r; S.add(q) }
  await rest();
  // worn road paint: as typed on wide screens, on two lines on phones
  const paint = (rows, wm, z, cw, ar) => {
    const c = document.createElement('canvas'), x = c.getContext('2d'), L = 400; x.font = font(L); const mw = Math.max(...rows.map(t => x.measureText(t).width)), px = Math.min(L * (cw - 60) / mw, cw * .62), cap = px * .74; c.width = cw; c.height = Math.ceil((rows.length * cap * 1.2 + cap * .25) * 1.3);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = font(px); x.scale(1, 1.3); rows.forEach((t, i) => x.fillText(t, cw / 2, cap * (1.08 + i * 1.2))); x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 9000; i++) { x.globalAlpha = rnd() * .5; const r = rnd() ** 5 * 9 + .6; x.beginPath(); x.ellipse(rnd() * c.width, rnd() * c.height, r * 2, r, rnd() * 3, 0, 7); x.fill() }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16; const m = new T.Mesh(new T.PlaneGeometry(wm, wm * c.height / c.width), new T.MeshStandardMaterial({map: t, transparent: true, roughness: .85, polygonOffset: true, polygonOffsetFactor: -3}));
    m.rotation.x = -Math.PI / 2; m.position.set(XE - .6, .012, z); m.receiveShadow = true; m.visible = false; S.add(m); return m;
  };
  const halves = t => { const w = t.split(/\s+/); let b = 1, d = 1e9; for (let i = 1; i < w.length; i++) { const e = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (e < d) { d = e; b = i } } return w.length < 2 ? [t] : [w.slice(0, b).join(' '), w.slice(b).join(' ')] };
  const P = o.paint, P1 = P.length ? paint(P, 12.4, 1.5, 2048) : null; await rest(); const P2 = P.length ? paint(P.length > 1 ? P : halves(P[0]), 6.6, 2.6, 1200) : null;
  return {XE, home, home2, RIG, trailer, truck, wheels, P1, P2};
}
