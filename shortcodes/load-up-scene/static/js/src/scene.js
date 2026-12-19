/**
 * Load-up Scene: the 3D part. Loaded by load-up-scene.js (which owns what is picked, the sum and the words on the page) only where it will run.
 * start(ctx) resolves once the first picture can be drawn. Built into ../vendor/load-up-3d.min.js, see ../vendor/README.txt.
 */
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {maps, pack, BX, BZ} from './pack.js';
import {scenery} from './scenery.js';
import {places} from './places.js';
import {rnd, rest, WALL} from './world.js';
import {TX} from './tx.js';
import {footprint} from './real.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = T.MathUtils.lerp;
const ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v) };
const D = Math.PI / 180, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), U = {value: 0};
const BOXY = ['boxes', 'fridge', 'mattress', 'washer'], GAPS = ['chair', 'bookshelf', 'armchair']; // GAPS: the pointer would slip through their slats

// film-like contrast on top of AgX, close to the first renders
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',
  'vec3 CustomToneMapping(vec3 color){color=AgXToneMapping(color);color=pow(max(color,0.),vec3(1.18))*1.13;return max(vec3(0.),mix(vec3(dot(color,vec3(.2126,.7152,.0722))),color,1.3));}');

export async function start(ctx) {
  const {cv, calm, parts, S: St, cfg} = ctx, INFO = {}, ORDER = cfg.things.map(t => (INFO[t.k] = t, t.k)), C = cfg.colors; let W, H, L;
  const gl = new T.WebGLRenderer({canvas: cv, antialias: true, powerPreference: 'high-performance'});
  gl.toneMapping = T.CustomToneMapping; gl.toneMappingExposure = 1.3; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap;
  if (!gl.capabilities.isWebGL2) throw Error('no WebGL 2');
  const S = new T.Scene, cam = new T.PerspectiveCamera(30, 1, .5, 260);
  const air = C.sky ? new T.Color(C.sky).convertLinearToSRGB() : null, haze = air && air.clone().lerp(new T.Color(1, 1, 1), .72);
  S.fog = new T.Fog(haze ? '#' + haze.clone().convertSRGBToLinear().getHexString() : 0xcfdad8, 45, 190);
  const sky = new T.Mesh(new T.SphereGeometry(230, 32, 16), new T.ShaderMaterial({side: T.BackSide, depthWrite: false, fog: false, uniforms: {t: U, lo: {value: haze || new T.Color().setRGB(.84, .89, .88)}, hi: {value: air || new T.Color().setRGB(.40, .64, .74)}}, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p;uniform float t;uniform vec3 lo,hi;float h(vec2 q){return fract(sin(dot(q,vec2(12.9,78.2)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float y=max(p.y,0.);vec3 c=mix(lo,hi,pow(min(1.,y*2.2),.75));vec2 q=p.xz/(y+.16)*1.5+t*.012;float f=n(q)*.5+n(q*2.1)*.28+n(q*4.3)*.15+n(q*8.7)*.07;c=mix(c,vec3(.97,.96,.93),smoothstep(.46,.72,f)*.8*smoothstep(.02,.16,y));gl_FragColor=vec4(c,1.);}'}));
  sky.renderOrder = -1; sky.frustumCulled = false; S.add(sky);
  const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), draco = new DRACOLoader().setDecoderPath(cfg.draco); gltf.setDRACOLoader(draco);
  const files = {}, get = u => files[u] || (files[u] = gltf.loadAsync(u)), font = px => `${ctx.font.weight} ${px}px ${ctx.font.family}`;
  for (const t of cfg.things) get(t.file).catch(() => {});
  const tl = new T.TextureLoader, surface = (n, f = true) => tl.loadAsync(cfg.models + n + '.webp').then(t => { t.flipY = f; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = n === 'grime' ? 4 : 8; if (n === 'planks' || n === 'leaf' || n === 'bark') t.colorSpace = T.SRGBColorSpace; TX[n] = t });
  const [street, hdr] = await Promise.all([get(cfg.models + 'street.glb'), new HDRLoader().loadAsync(cfg.models + 'sky.hdr'), document.fonts.load(font(40), cfg.towns.join('') + cfg.paint.join('') + cfg.door.join('')).catch(() => {}), surface('trailer', false), surface('wheel', false), surface('truck', false), surface('leaf'), surface('bark'), surface('grime'), surface('planks'), surface('planks-n')]);
  const N = {}; await Promise.all(cfg.things.map(t => files[t.file].then(g => { N[t.k] = g.scene }, () => console.warn('Load-up Scene: could not load the model of "' + t.name + '"'))));
  for (let i = ORDER.length; i--;) if (!N[ORDER[i]]) ORDER.splice(i, 1);
  await rest(); hdr.mapping = T.EquirectangularReflectionMapping;
  S.environment = new T.PMREMGenerator(gl).fromEquirectangular(hdr).texture; S.environmentIntensity = .42; S.environmentRotation.y = 3.5; hdr.dispose();
  const sun = new T.DirectionalLight(0xffe3c2, 4.7), SD = V(-.92, .62, .62).normalize();
  sun.castShadow = true; sun.shadow.normalBias = .025; sun.shadow.bias = -.0002; sun.shadow.radius = 2.6; sun.shadow.camera.near = 1; sun.shadow.camera.far = 90;
  S.add(sun, sun.target, new T.HemisphereLight(0xd2e2f2, 0xb5a08a, .85));

  const dressed = new Set, dress = root => root.traverse(o => {
    if (!o.isMesh) return; o.castShadow = o.receiveShadow = true;
    for (const m of [o.material].flat()) { if (dressed.has(m)) continue; dressed.add(m); if (m.map) m.map.anisotropy = 8; if (m.name.startsWith('glass')) m.envMapIntensity = 2.2 }
  });
  const {XE, home, home2, RIG, trailer, truck, wheels, P1, P2} = await scenery(S, {street: street.scene, U, base: cfg.models, dress, font, colors: C, towns: cfg.towns, paint: cfg.paint, door: cfg.door, doorImg: cfg.doorImg});
  trailer.traverse(o => { if (o.isMesh && o.material.name === 'red') { if (C.trailer) o.material.color.set(C.trailer); else o.material.color.setRGB(.8, .062, .006); o.material.roughness = .5 } });
  if (C.stripe) truck.traverse(o => { if (o.isMesh && o.material.name === 'band') o.material.color.set(C.stripe) });

  // ---- things: look, shape maps for stacking, and a body for throwing
  const IT = {}, byMesh = new Map; let phys = null, rigB;
  let woken = false; const wake = () => { if (woken) return; woken = true; physics().catch(e => console.warn('Load-up Scene: nothing can be thrown.', e)) };
  async function physics() { // 3 MB, so only for someone who points at the driveway; until it is here things can be clicked but not thrown
  const [R, wasm] = await Promise.all([import(/* @vite-ignore */ cfg.physics).then(m => m.default), fetch(cfg.wasm).then(r => { if (!r.ok) throw Error('physics ' + r.status); return r.arrayBuffer() })]); globalThis.__upwPhysicsWasm = wasm; await R.init(); delete globalThis.__upwPhysicsWasm; await rest(); const w = new R.World({x: 0, y: -12, z: 0});
  w.createCollider(R.ColliderDesc.cuboid(60, .5, 60).setTranslation(0, -.5, 0).setFriction(1));
  w.createCollider(R.ColliderDesc.cuboid(30, 8, .5).setTranslation(0, 8, WALL - .45).setFriction(.8));
  const rig = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
  for (const [a, b, c, x, y, z] of [[1.85, .09, .8, 0, .55, 0], [1.85, .3, .05, 0, .92, .78], [1.85, .4, .05, 0, .92, -.78], [.05, .35, .8, -1.83, .92, 0], [.05, .35, .8, 1.83, .92, 0], [2.65, .45, .95, 6.2, .75, 0], [.6, .35, .8, 6.2, 1.35, 0]])
    w.createCollider(R.ColliderDesc.cuboid(a, b, c).setTranslation(x, y, z).setFriction(.9), rig);
  for (const k of ORDER) {
    await rest(); const i = IT[k], {tri, half} = i, b = w.createRigidBody(R.RigidBodyDesc.dynamic().setCanSleep(true).setAngularDamping(.6).setLinearDamping(.05));
    const n = Math.min(tri.length / 3, 800), pts = new Float32Array(n * 3), step = Math.floor(tri.length / 3 / n);
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) pts[i * 3 + j] = tri[i * step * 3 + j];
    const cd = BOXY.includes(INFO[k].model) ? R.ColliderDesc.cuboid(half.x, half.y, half.z).setTranslation(0, half.y, 0) : R.ColliderDesc.convexHull(pts);
    w.createCollider(cd.setDensity(80).setFriction(1).setRestitution(.12), b); i.b = b; i.tri = null; setB(i, false);
  }
  rigB = rig; phys = w;
  }
  const ghost = new T.MeshBasicMaterial, seen = new Set;
  for (const k of ORDER) {
    await rest(); const t = INFO[k], g = new T.Group; let n = N[k]; if (seen.has(n)) n = n.clone(); seen.add(n); dress(n); g.add(n); S.add(g);
    if (!t.model) { // a model of your own: to size, small enough for the trailer, standing on the ground, centred
      let b = new T.Box3().setFromObject(g), z = b.getSize(V()); let q = t.height ? t.height / Math.max(.001, z.y) : 1; const lo = Math.max(z.x, z.z) * q, sh = Math.min(z.x, z.z) * q; q *= Math.min(1, (BX - .1) / lo, (BZ - .08) / sh, 2.6 / (z.y * q));
      n.scale.multiplyScalar(q); b = new T.Box3().setFromObject(g); const c = b.getCenter(V()); n.position.x -= c.x; n.position.z -= c.z; n.position.y -= b.min.y;
    }
    g.updateMatrixWorld(true);
    const tri = [], v = V();
    g.traverse(o => {
      if (!o.isMesh) return; byMesh.set(o, k);
      const p = o.geometry.attributes.position, ix = o.geometry.index;
      for (let i = 0; i < (ix ? ix.count : p.count); i++) { v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld); tri.push(v.x, v.y, v.z) }
    });
    const ta = new Float32Array(tri), bb = new T.Box3().setFromObject(g), half = bb.getSize(V()).multiplyScalar(.5);
    if (GAPS.includes(t.model)) for (const up of [0, 1]) { // solid shapes to point at
      const b = new T.Box3; for (let i = 0; i < ta.length; i += 3) if (ta[i + 1] > half.y * .9 === !!up) b.expandByPoint(v.set(ta[i], ta[i + 1], ta[i + 2])); if (b.isEmpty()) continue;
      b.expandByScalar(.03); const z = b.getSize(V()), m = new T.Mesh(new T.BoxGeometry(z.x, z.y, z.z), ghost); b.getCenter(m.position); m.visible = false; g.add(m); byMesh.set(m, k);
    }
    await rest(); const fp = footprint(ta, bb); S.add(fp);
    IT[k] = {fp, k, g, tri: ta, half, h: bb.max.y, tall: t.model ? ['mattress', 'bookshelf', 'fridge'].includes(t.model) : half.y > .75, tw: (rnd() - .5) * .16, maps: [maps(ta, 0), (await rest(), maps(ta, Math.PI / 2))], mode: 'home', t: 0, p: V(), q: new T.Quaternion, hop: 0, from: null};
  }
  const HOME = places(ORDER.map(k => INFO[k]), Object.fromEntries(ORDER.map(k => [k, {x: IT[k].half.x, z: IT[k].half.z, h: IT[k].h}])));
  await rest(); const FULL = pack(ORDER, IT); await rest();
  let SLOT = {}; const has = k => St.picked.includes(k), repack = () => { SLOT = pack(St.picked.filter(k => IT[k]), IT) };
  const RX = () => L === 'desk' ? 4 : -.35, RZ = () => L === 'desk' ? .1 : 3.5;
  const homeP = (k, p, q) => { const [x, z, r] = HOME[L][k]; p.set(x, 0, z); q.setFromEuler(new T.Euler(INFO[k].model === 'mattress' ? -11 * D : 0, r * D, 0, 'YXZ')) };
  const setB = (i, wake) => { if (!i.b) return; i.b.setTranslation(i.p, wake); i.b.setRotation(i.q, wake); i.b.setLinvel({x: 0, y: 0, z: 0}, wake); i.b.setAngvel({x: 0, y: 0, z: 0}, wake); if (!wake) i.b.sleep() };

  // ---- dust
  const DN = 260, dg = new T.BufferGeometry, dp = new Float32Array(DN * 3), da = new Float32Array(DN * 2), dv = Array.from({length: DN}, () => ({l: 0, v: V()}));
  dg.setAttribute('position', new T.BufferAttribute(dp, 3)); dg.setAttribute('a', new T.BufferAttribute(da, 2)); let di = 0;
  const dm = new T.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {h: {value: 800}},
    vertexShader: 'attribute vec2 a;varying float o;uniform float h;void main(){o=a.y;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=a.x*h/-m.z;}',
    fragmentShader: 'varying float o;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.86,.82,.76,o*smoothstep(.5,.05,d));}'});
  const dust = new T.Points(dg, dm); dust.frustumCulled = false; S.add(dust);
  const puff = (x, z, n = 10, r = .6) => {
    for (let i = 0; i < n; i++) {
      const j = di++ % DN, a = rnd() * 6.283, d = dv[j]; d.l = 1; d.k = .7 + rnd() * .7; d.s = .35 + rnd() * .5;
      dp[j * 3] = x + Math.cos(a) * r * .6; dp[j * 3 + 1] = .06; dp[j * 3 + 2] = z + Math.sin(a) * r * .5;
      d.v.set(Math.cos(a) * (.8 + rnd()), .35 + rnd() * .5, Math.sin(a) * (.6 + rnd() * .6));
    }
  };

  // ---- what a visitor can do
  const sp = {y: 0, v: 0, r: 0, w: 0}, hit = (m, x = 0) => { sp.v -= m; sp.w += m * x * .35 };
  const fly = (i, to, dur) => { i.from = {p: i.p.clone(), q: i.q.clone()}; i.mode = 'fly'; i.to = to; i.t = 0; i.dur = dur || .85; i.spin = rnd() > .5 ? 1 : -1 };
  function load(k) { if (has(k) || !IT[k]) return; St.add(k); repack(); fly(IT[k], 'slot', IT[k].mode === 'free' ? .45 : .95) }
  function unload(k, go = true) { if (!has(k)) return; St.drop(k); repack(); if (go && IT[k]) fly(IT[k], 'home') }
  const lost = p => Math.abs(p.x) > (L === 'phone' ? 3.6 : 6.9) || p.z > (L === 'phone' ? 5.6 : 2.4);
  let hov = null, hovKey = null, held = null, fillP = 0, ready = false, grabbing = false;
  ctx.hover = k => { hovKey = k };
  ctx.act.toggle = k => has(k) ? unload(k) : load(k);
  ctx.act.all = () => ORDER.filter(k => !has(k)).forEach((k, i) => setTimeout(() => fillP < .001 && load(k), calm ? 0 : i * Math.min(150, 2000 / ORDER.length)));
  ctx.act.none = () => { ORDER.forEach(k => { const i = IT[k], p = V(), q = new T.Quaternion; homeP(k, p, q); if ((i.mode === 'home' || i.mode === 'free') && (p.distanceTo(i.p) > .1 || q.angleTo(i.q) > .1)) fly(i, 'home') }); [...St.picked].reverse().forEach((k, i) => setTimeout(() => unload(k), calm ? 0 : i * 60)) };

  // ---- pointer: grab and throw, or just click
  const ray = new T.Raycaster, ms = new T.Vector2(9, 9), mw = new T.Vector2, par = new T.Vector2, meshes = [...byMesh.keys()];
  const aim = e => { ms.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); ms.in = e.pointerType !== 'touch'; mw.set(e.clientX, e.clientY) };
  const pick = () => { ray.setFromCamera(ms, cam); const h = ray.intersectObjects(meshes, false)[0]; return h && {k: byMesh.get(h.object), pt: h.point} };
  const active = () => ready && fillP < .001 && grabbing, inBed = p => Math.abs(p.x - RX()) < 2.1 && Math.abs(p.z - RZ()) < 1.15;
  cv.addEventListener('touchstart', e => { if (!active()) return; aim(e.touches[0]); if (pick()) e.preventDefault() }, {passive: false});
  cv.addEventListener('pointerdown', e => {
    if (!active() || e.button) return; aim(e); const h = pick(); if (!h) return; wake(); const i = IT[h.k]; if (i.mode === 'fly') return;
    cv.setPointerCapture(e.pointerId); held = {i, x: e.clientX, y: e.clientY, off: h.pt.clone().sub(i.p), z0: h.pt.z, moved: false, s0: ms.clone(), was: has(h.k)};
  });
  addEventListener('pointermove', e => {
    aim(e); hovKey = null; if (e.pointerType !== 'touch' && active()) wake(); if (!held || held.moved || Math.hypot(e.clientX - held.x, e.clientY - held.y) < 7 || !phys) return;
    held.moved = true; const i = held.i; if (held.was) unload(i.k, false); i.mode = 'held'; setB(i, true); cv.classList.add('grab');
  });
  const drop = () => {
    if (!held) return; const h = held, i = h.i; held = null; cv.classList.remove('grab');
    if (!h.moved) { hov = null; ctx.act.toggle(i.k); return }
    i.mode = 'free'; i.rest = 0; const v = i.b.linvel(), c = Math.min(1, 13 / Math.max(.01, Math.hypot(v.x, v.y, v.z)));
    i.b.setLinvel({x: v.x * c, y: v.y * c, z: clamp(v.z, -3, 3)}, true); 
    const ts = V(RX(), 1.4, RZ()).project(cam), vw = V(RX() + 1.95, 1.4, RZ()).project(cam).x - ts.x, tm = (v.y + Math.sqrt(Math.max(0, v.y * v.y + 24 * Math.max(0, i.p.y - .8)))) / 12, lx = i.p.x + v.x * c * tm;
    if (inBed(i.p) || Math.abs(ms.x - ts.x) < vw && Math.abs(ms.y - ts.y) < .45) load(i.k);
    else if (tm > .05 && Math.abs(lx - RX()) < 2.3) i.b.setLinvel({x: v.x * c, y: v.y * c, z: clamp((RZ() - i.p.z) / tm, -7, 7)}, true);
  };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  const tg = V(), pl = new T.Plane, N0 = V(0, 0, 1);
  function steer(h) { // the held thing hangs from the pointer; the nearer the pointer gets to the trailer, the more it lines up with it in depth
    ray.setFromCamera(ms, cam); const ts = V(RX(), 1.4, RZ()).project(cam), d0 = Math.hypot(h.s0.x - ts.x, h.s0.y - ts.y), d1 = Math.hypot(ms.x - ts.x, ms.y - ts.y);
    const u = ss(.1, .85, 1 - d1 / Math.max(.2, d0)), z = lerp(h.z0, RZ() + h.off.z, u); pl.setFromNormalAndCoplanarPoint(N0, V(0, 0, z)); if (!ray.ray.intersectPlane(pl, tg)) return;
    tg.sub(h.off); tg.y = Math.max(tg.y, .12 + u * .95); const p = h.i.b.translation(), v = {x: (tg.x - p.x) * 14, y: (tg.y - p.y) * 14, z: (tg.z - p.z) * 14}; h.i.b.setLinvel(v, true);
    const q = h.i.b.rotation(), e = new T.Euler().setFromQuaternion(new T.Quaternion(q.x, q.y, q.z, q.w), 'YXZ');
    h.i.b.setAngvel({x: (clamp(v.z * .03, -.3, .3) - e.x) * 9, y: Math.sin(U.value * 2) * .3, z: (clamp(-v.x * .035, -.5, .5) - e.z) * 9}, true);
  }

  // ---- camera. A shot = where it stands, what it looks at, how many metres wide the picture is there, where that sits on screen
  const K = (p, t, w, sx = 0, sy = 0) => ({p: V(...p), t: V(...t), w, sx, sy});
  const mix = (a, b, k) => ({p: a.p.clone().lerp(b.p, k), t: a.t.clone().lerp(b.t, k), w: lerp(a.w, b.w, k), sx: lerp(a.sx, b.sx, k), sy: lerp(a.sy, b.sy, k)});
  const run = (list, v) => { let i = 0; while (i < list.length - 2 && v > list[i + 1][0]) i++; const [a, A] = list[i], [b, B] = list[i + 1]; return mix(A, B, ss(a, b, v)) };
  const heroShot = o => { if (L === 'phone') return K([o - .1, 8.6, 21], [o - .1, 0, -.2], 7.5, 0, -.135); const w = 13.4, h = w / (W / H); return K([o, 3.7, 19], [o, 3.7, -1], w, 0, (3.7 - (h / 2 - 1.05)) / h) };
  // what lies under a point of the still picture, for whoever clicked before the scene was there
  const under = (x, y) => { const s = heroShot(0); cam.position.copy(s.p); cam.lookAt(s.t); cam.fov = 2 * Math.atan(s.w / 2 / s.p.distanceTo(s.t) / (W / H)) / D; cam.setViewOffset(W, H, s.sx * W, s.sy * H, W, H); cam.updateMatrixWorld(); S.updateMatrixWorld();
    ray.setFromCamera(new T.Vector2(x * 2 - 1, 1 - y * 2), cam); const h = ray.intersectObjects(meshes, false)[0]; return h && byMesh.get(h.object) };
  const early = () => { St.picked.filter(k => IT[k] && IT[k].mode === 'home').forEach((k, n) => setTimeout(() => has(k) && IT[k].mode === 'home' && fly(IT[k], 'slot', .95), calm ? 0 : n * 90)); for (const [x, y] of ctx.taps.splice(0)) { const k = under(x, y); if (k) ctx.act.toggle(k) } };
  function camera(P, x) {
    const X = x + RX(), Z = RZ(), ph = L === 'phone', w = ph ? .6 : 1;
    if (P.end > 0 || P.sheet > .6) return run([[0, heroShot(XE)], [.25, heroShot(XE)], [1, ph ? K([XE - .6, 17, 9], [XE - .6, 0, 1.2], 8.2) : K([XE - .6, 13, 10.4], [XE - .6, 0, 1.9], 15)]], P.end);
    const last = ph ? K([X + 4, 2.6, Z + 8.5], [X + .3, 1.5, Z], 6, 0, -.05) : K([X + 4.6, 2.3, Z + 8], [X + .4, 1.6, Z], 8.6, -.2, -.03);
    if (P.drive <= 0 && !parts.climb) return heroShot(0);
    if (P.drive <= 0) return run([[0, heroShot(0)], [.22, ph ? K([X - 5.4, 3.6, Z + 7.2], [X, 1.45, Z - .1], 5.6, 0, -.05) : K([X - 6.4, 3.1, Z + 6.6], [X, 1.65, Z - .1], 7.6, -.19, -.03)],
      [.62, ph ? K([X - .2, 3.4, Z + 9], [X, 1.6, Z], 5.4, 0, -.05) : K([X - 1.5, 2.9, Z + 9], [X, 1.75, Z], 8.2, -.2, -.03)], [1, last]], P.price);
    const C = X + 2.6, y = ph ? -.17 : -.03;
    return run([[0, parts.climb ? last : heroShot(0)], [.14, K([C - 5, 2.5, Z + 13], [C + .5, 3.2, Z - 1], 19 * w, 0, y)], [.5, K([C + 5, 2.2, Z + 12.5], [C + 1, 3.2, Z - 1], 18.5 * w, 0, y)], [.8, K([C - 7, 3.2, Z + 12], [C + 2, 3.2, Z - 1], 18.5 * w, 0, y)], [1, K([C - 14, 4.6, Z + 15], [C - 3, 2.6, Z - 1], 24 * w, 0, y)]], P.drive);
  }

  // ---- page
  const PS = {price: 0, drive: 0, sheet: 0, end: 0}, PT = {...PS}, Y = {}; let top = 0;
  const measure = () => { const y = scrollY; for (const k in parts) if (parts[k]) { const r = parts[k].getBoundingClientRect(); Y[k] = [r.top + y, r.height] } };
  const read = () => {
    top = scrollY; const f = (k, a, b) => Y[k] ? clamp((top - (Y[k][0] + a * H)) / Math.max(1, Y[k][1] + (b - a) * H)) : 0; PT.price = f('climb', -.75, -1); PT.drive = f('drive', -.35, -.6); PT.end = f('end', -.9, -1);
    const d = Y.drive || Y.climb; PT.sheet = Y.end && d ? clamp((top - d[0] - d[1] + H) / H) : 0; grabbing = !!Y.grab && top > Y.grab[0] - H * .4 && top < Y.grab[0] + Math.min(Y.grab[1], H) * .6;
  };
  let eco = 1, slow = 0, asked = false;
  function size() {
    W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight; const l = W / H < .9 ? 'phone' : 'desk', dpr = Math.min(devicePixelRatio, l === 'phone' ? 2 : 1.75) * eco; measure();
    gl.setPixelRatio(dpr); gl.setSize(W, H, false); cam.aspect = W / H; dm.uniforms.h.value = H * dpr * 1.1;
    const s = l === 'phone' ? 2048 : 4096; if (sun.shadow.mapSize.x !== s) { sun.shadow.mapSize.set(s, s); sun.shadow.map?.dispose(); sun.shadow.map = null }
    if (l !== L) { L = l; for (const k of ORDER) { const i = IT[k]; if (i.mode !== 'slot') { homeP(k, i.p, i.q); i.mode = 'home'; setB(i, false) } } if (P1) { P1.visible = L === 'desk'; P2.visible = !P1.visible } } read();
  }
  size(); Object.assign(PS, PT); let rt = 0; const later = () => { clearTimeout(rt); rt = setTimeout(size, 60) };
  addEventListener('resize', later); addEventListener('scroll', read, {passive: true}); if (window.ResizeObserver) new ResizeObserver(later).observe(ctx.root);

  const tagEl = ctx.tag;
  let landed = -1, rigX = 0, lastX = RX(), intro = calm || !cfg.opening || scrollY > H * .5 ? 9 : 0, rigIn = 0, backed = false, prev = performance.now(), acc = 0;
  const arc = (A, B, e, h, spin, op, oq) => { op.lerpVectors(A.p, B.p, e); op.y += h * 4 * e * (1 - e); oq.slerpQuaternions(A.q, B.q, e); if (spin) oq.multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.sin(e * Math.PI) * .55 * spin)) };
  const tp = V(), tq = new T.Quaternion, tilt = new T.Quaternion, zAx = V(0, 0, 1);
  const slotPose = (s, p, q) => { const c = Math.cos(sp.r), n = Math.sin(sp.r), y = .22 + s.y; p.set(s.x * c - y * n + RIG.position.x, .4 + s.x * n + y * c + sp.y, s.z + RIG.position.z); q.setFromEuler(new T.Euler(0, s.yaw, 0)).premultiply(tilt.setFromAxisAngle(zAx, sp.r)) };
  const ST = {}; ORDER.forEach((k, i) => ST[k] = INFO[k].model === 'mattress' ? .5 : .55 + i * Math.min(.085, 1.1 / ORDER.length));

  function frame(now) {
    const raw = now - prev, dt = Math.min(.05, (now - prev) / 1000); prev = now; if (raw < 200) slow += raw > 30 ? 1 : raw < 22 ? -1 : 0; if (slow < 0) slow = 0; if (slow > 70 && eco > .5) { slow = 0; eco *= .8; size() } if (!calm) U.value += dt;
    const kq = calm ? 1 : 1 - Math.exp(-dt * 7); for (const k in PS) PS[k] = Math.abs(PT[k] - PS[k]) < 1e-5 ? PT[k] : lerp(PS[k], PT[k], kq);
    ctx.mark('end', PT.end > .02);
    // rest while ordinary content covers the whole screen, and past the last part
    const d = Y.drive || Y.climb, last = Y.end || d || Y.grab; if (drawn && last && (top >= last[0] + last[1] || Y.end && d && top >= d[0] + d[1] && Y.end[0] >= top + H)) return;
    fillP = PS.price; const fill = clamp((PS.price - .14) / .74), go = PS.drive;
    // truck and trailer
    rigX = (go < .12 ? go * go / .24 : go - .06) / .94 * (XE - 40);
    if (intro < 9) { intro += dt; const b = clamp((intro - 1.2) / 1.7); rigIn = (1 - b) ** 3 * 15; if (b >= 1 && !backed) { backed = true; hit(.5, 1) } } else rigIn = 0;
    RIG.position.set(RX() + rigX + rigIn, 0, RZ()); const dx = RIG.position.x - lastX; lastX = RIG.position.x;
    if (Math.abs(dx) < 9) for (const w of wheels) w.rotation.z -= dx / w.userData.r;
    const spd = clamp(Math.abs(dx) / Math.max(dt, .001) / 12);
    sp.v += (-sp.y * 190 - sp.v * 9) * dt; sp.w += (-sp.r * 150 - sp.w * 8) * dt; sp.y += sp.v * dt; sp.r += sp.w * dt; if (go > 0 && !calm) sp.v += (Math.sin(now * .031) + Math.sin(now * .047)) * spd * .06;
    trailer.position.y = sp.y; trailer.rotation.z = sp.r; truck.position.y = (calm ? 0 : Math.sin(now * .05) * .0016) + sp.y * .25 + Math.sin(now * .02) * spd * .008; truck.rotation.z = -sp.r * .15;
    if (go > 0 && spd > .15 && rnd() < spd * .5) puff(RIG.position.x - 1.2, RIG.position.z + (rnd() > .5 ? 1 : -1), 1, .2);
    rigB?.setNextKinematicTranslation({x: RX() + rigIn, y: 0, z: RZ()});
    // garage doors
    home.userData.door(intro < 9 ? ss(.05, .75, intro) * (1 - ss(1.9, 2.5, intro)) : 0); home2.userData.door(1 - ss(.35, .8, PS.end));
    if (!ready && intro > 2.9) { ready = true; ctx.mark('ready', true); asked = true } if (intro > 3.2) intro = 9;
    // things
    const anyFree = held?.moved || ORDER.some(k => IT[k].mode === 'free'); if (held?.moved) steer(held);
    if (fillP < .001 && anyFree && phys) { acc = Math.min(acc + dt, .06); while (acc >= 1 / 90) { phys.timestep = 1 / 90; phys.step(); acc -= 1 / 90 } }
    const got = St.picked.length, rest = ORDER.length - got, seq = got ? [...ORDER.filter(has), ...ORDER.filter(k => !has(k))] : ORDER; let land = got;
    seq.forEach((k, n) => {
      const i = IT[k], g = i.g, e0 = n < got ? clamp(fill * 6) : clamp(fill * (rest + 1.2) - n + got, 0, 2.2) / 2.2;
      if (i.mode === 'fly') {
        i.t += dt / (calm ? .001 : i.dur); const e = clamp(i.t); if (i.to === 'slot' && SLOT[k]) slotPose(SLOT[k], tp, tq); else homeP(k, tp, tq);
        arc(i.from, {p: tp, q: tq}, ss(0, 1, e) * .35 + e * .65, (i.to === 'slot' ? 1.25 : 1) + Math.abs(i.from.p.x - tp.x) * .12, i.spin, i.p, i.q);
        if (e >= 1) { i.mode = i.to; if (i.to === 'slot') hit(.55 + Math.min(1.2, i.half.x * i.half.y * 1.1), (SLOT[k]?.x || 0) * -.5); else { setB(i, false); puff(i.p.x, i.p.z, 7, i.half.x) } }
      } else if (i.mode === 'slot') {
        if (SLOT[k]) { const s = i.sl || (i.sl = {...SLOT[k]}), c = 1 - Math.exp(-dt * 11); for (const q of ['x', 'y', 'z', 'yaw']) s[q] = lerp(s[q], SLOT[k][q], c); slotPose(s, i.p, i.q) }
      } else {
        if (anyFree && i.b) { const p = i.b.translation(), r = i.b.rotation(); i.p.set(p.x, p.y, p.z); i.q.set(r.x, r.y, r.z, r.w) }
        if (i.mode === 'free') {
          i.rest += dt; if (inBed(i.p) && i.p.y < 2.6 && i.p.y > .3) load(k); else if (lost(i.p) || i.rest > 9) fly(i, 'home');
          else if (i.b.isSleeping() || i.rest > 3.5 && Math.abs(i.b.linvel().y) < .02) i.mode = 'home';
        }
      }
      if (i.mode === 'home' && anyFree && lost(i.p)) fly(i, 'home');
      if (i.mode !== 'slot') i.sl = null;
      g.position.copy(i.p); g.quaternion.copy(i.q); let sq = 0;
      if (intro < 9) { // everything tumbles out of the garage
        const e = clamp((intro - ST[k]) / .8), A = {p: V(lerp(-4, -1, ((n * 5) % 13) / 12) + (L === 'phone' ? 2.4 : 0), .1 + (n % 3) * .5, WALL - 3.4), q: new T.Quaternion().setFromEuler(new T.Euler(2 * (n % 3 - 1), n, n % 2 ? 3 : -3))};
        const f = Math.min(1, e / .72); g.position.lerpVectors(A.p, i.p, f); g.position.y += 1.5 * f * (1 - f) * (i.p.z < -4 ? .6 : 1.2); if (i.p.z < -4) g.position.z += Math.sin(f * Math.PI) * 2.6; g.quaternion.slerpQuaternions(A.q, i.q, ss(0, 1, f));
        if (f >= 1) { const b = (e - .72) / .28; g.position.y += Math.sin(b * Math.PI) * .16; sq = -.09 * Math.sin(b * Math.PI * 2) * (1 - b); if (!i.in) { i.in = 1; puff(i.p.x, i.p.z + .2, 9, i.half.x * 1.2) } }
      }
      if (e0 > 0 && FULL[k]) {
        slotPose(FULL[k], tp, tq); arc({p: i.p, q: i.q}, {p: tp, q: tq}, ss(0, 1, e0), n < got ? 0 : 1.1 + Math.abs(i.p.x - tp.x) * .14, e0 < 1 && n >= got ? (n % 2 ? 1 : -1) : 0, g.position, g.quaternion); if (e0 > .93) land = Math.max(land, n + 1);
      }
      i.hop = lerp(i.hop, hov === k && !held && i.mode !== 'fly' && fillP < .001 ? 1 : 0, 1 - Math.exp(-dt * 14));
      if (i.hop > .002) { g.position.y += i.hop * (.09 + Math.abs(Math.sin(now * .009)) * .05); g.rotateZ(Math.sin(now * .013) * .028 * i.hop) }
      g.scale.set(1 - sq * .5, 1 + sq, 1 - sq * .5);
      const up = g.position.y, yw = i.fp; yw.visible = i.mode !== 'slot' && up < .7 && e0 < .2; if (yw.visible) { tq.copy(g.quaternion); yw.position.set(g.position.x, .012, g.position.z); yw.rotation.y = 2 * Math.atan2(tq.y, tq.w); yw.material.opacity = .85 * (1 - ss(0, .7, up)) }
    });
    if (parts.climb && PS.price > 0 && land !== landed) {
      if (land > landed && !calm) hit(.75, -.3); landed = land; ctx.climb(seq, land, got);
    }
    // dust
    for (let j = 0; j < DN; j++) { const d = dv[j]; if (d.l <= 0) { da[j * 2 + 1] = 0; continue } d.l -= dt / d.k; d.v.multiplyScalar(1 - dt * 2.4); for (let q = 0; q < 3; q++) dp[j * 3 + q] += d.v.getComponent(q) * dt; da[j * 2] = d.s * (1.6 - d.l); da[j * 2 + 1] = Math.max(0, d.l) * .42 }
    dg.attributes.position.needsUpdate = dg.attributes.a.needsUpdate = true;
    // camera
    const s = camera(PS, rigX), live = calm || L === 'phone' ? 0 : 1 - ss(0, .2, PS.price) * .75, inside = ms.x < 9 && !held?.moved ? 1 : 0, kp = 1 - Math.exp(-dt * 3.2);
    par.x = lerp(par.x, clamp(ms.x, -1, 1) * inside, kp); par.y = lerp(par.y, clamp(ms.y, -1, 1) * inside, kp);
    const dist = s.p.distanceTo(s.t); cam.position.copy(s.p).add(V(par.x * 1.5 * live, par.y * .45 * live, intro < 9 ? -(1 - ss(0, 3, intro)) * 3.2 : 0)); cam.lookAt(s.t.x + par.x * .12 * live, s.t.y + par.y * .45 * live, s.t.z);
    cam.fov = 2 * Math.atan(s.w / 2 / dist / (W / H)) / D; cam.setViewOffset(W, H, s.sx * W, s.sy * H, W, H);
    // the sun's shadow follows the picture, in whole steps so it doesn't shimmer
    const half = PS.drive > 0 && PS.end <= 0 ? 19 : PS.price > .1 && PS.end <= 0 ? 11 : 12, c = sun.shadow.camera; if (c.right !== half) { c.left = c.bottom = -half; c.right = c.top = half; c.updateProjectionMatrix() }
    const f = V(s.t.x, 0, s.t.z), t = 2 * half / sun.shadow.mapSize.x, m = new T.Matrix4().lookAt(SD, V(), V(0, 1, 0)); f.applyMatrix4(m.clone().invert()); f.x = Math.round(f.x / t) * t; f.y = Math.round(f.y / t) * t; f.applyMatrix4(m); sun.target.position.copy(f); sun.position.copy(f).addScaledVector(SD, 42);
    // pointing at something
    if (!active()) hov = null; else if (hovKey) hov = hovKey; else if (!held && ms.in) { const h = document.elementFromPoint(mw.x, mw.y) === cv && pick(); hov = h ? h.k : null; cv.style.cursor = h ? 'grab' : '' } else if (!held) hov = null;
    if (hov && IT[hov] && fillP < .001) { const i = IT[hov], v = V(i.p.x, i.p.y + i.h + .2, i.p.z).project(cam); ctx.label(hov, (v.x + 1) / 2 * W, (1 - v.y) / 2 * H) } else ctx.label(null);
    sky.position.copy(cam.position); ctx.css(PS.end, go);
    // what has not been in the picture yet goes to the graphics chip a little a frame, or the first scroll would stop for it
    const far = []; if (ready) for (let n = 0; cold.length && n < 15000;) { const o = cold.pop(); n += 800 + o.geometry.attributes.position.count; far.push(o); o.frustumCulled = false }
    gl.render(S, cam); for (const o of far) o.frustumCulled = true; drawn = true; if (asked) { asked = false; early() }
  }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ctx.fail() });
  // the shaders are made beside the page's own work, then the pictures go to the graphics chip one at a time
  repack(); await gl.compileAsync(S, cam); const sent = new Set, mats = new Set; S.traverse(o => [o.material].flat().forEach(m => m && mats.add(m)));
  for (const m of mats) for (const n of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap']) { const t = m[n]; if (!t || sent.has(t) || !t.image) continue; sent.add(t); gl.initTexture(t); await rest() }
  const cold = []; S.traverse(o => o.geometry && o.frustumCulled && cold.push(o)); cold.reverse();
  let drawn = false; const at = v => { v.project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H] };
  return {
    IT, PS, gl, XE, load, unload, ready: () => ready, isDrawn: () => drawn, warm: () => !cold.length, quality: () => eco, project: k => at(V(IT[k].p.x, IT[k].p.y + IT[k].h * .45, IT[k].p.z)), bed: () => at(V(RX(), 2.2, RZ())),
    wake, run() { prev = performance.now(); (window.upwAnimRaf || {add: f => { const g = n => { f(n); requestAnimationFrame(g) }; requestAnimationFrame(g) }}).add(frame) }
  };
}
