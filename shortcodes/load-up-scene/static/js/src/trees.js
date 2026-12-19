// Street trees: a forked trunk with bark, and about 170 pictures of leafy twigs standing out from the limbs. They move in the wind.
import * as T from 'three';
import {TX} from './tx.js';
const r3 = (s => () => { s = s * 16807 % 2147483647; return s / 2147483647 })(90210), V = (x, y, z) => new T.Vector3(x, y, z), N = 170;
const VERT = s => 'uniform float uT;attribute vec3 aN;attribute float aC;varying float vB;\n' + s
  .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv=vec2(vMapUv.x*.5+aC,vMapUv.y);\n#endif')
  .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\ntransformedNormal=normalMatrix*aN;vB=max(0.,.25-dot(aN,vec3(-.72,.49,.49)));')
  .replace('#include <project_vertex>', 'vec4 ip=instanceMatrix*vec4(transformed,1.);float w=(sin(uT*1.1+ip.x*.5+ip.z)*.05+sin(uT*3.1+ip.y*3.+ip.x*2.)*.016)*(.4+uv.y);ip.x+=w;ip.y+=w*.35;vec4 mvPosition=modelViewMatrix*ip;gl_Position=projectionMatrix*mvPosition;');
export function trees(list, U) { const G = new T.Group, leaf = new T.PlaneGeometry(1, 1, 2, 2).translate(0, .42, 0), p = leaf.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -.5 * p.getX(i) ** 2 - .16 * p.getY(i) ** 2);
  const m = new T.MeshStandardMaterial({color: 0xdfe6d2, map: TX.leaf, roughness: 1, envMapIntensity: .45, side: T.DoubleSide, alphaTest: .36, alphaToCoverage: true});
  m.onBeforeCompile = s => { s.uniforms.uT = U; s.vertexShader = VERT(s.vertexShader); s.fragmentShader = 'varying float vB;\n' + s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.34,.36,.10)*vB;') };
  const I = new T.InstancedMesh(leaf, m, N * list.length), aN = new Float32Array(N * list.length * 3), aC = new Float32Array(N * list.length), M = new T.Matrix4, c = new T.Color, wood = []; let k = 0;
  const stick = (a, b, r0, r1) => { const d = b.clone().sub(a), L = d.length(), g = new T.CylinderGeometry(r1, r0, L, 9, 1, true), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i) * L * .8); g.translate(0, L / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())).translate(a.x, a.y, a.z); wood.push(g.toNonIndexed()) };
  for (const [x, z, s = 1, hue = .28] of list) { const P = (a, b, d) => V(x + a * s, b * s, z + d * s), lean = (r3() - .5) * .25, fork = P(lean * .6, 1.45, 0), top = P(lean, 2.5, .05);
    stick(P(0, -.02, 0), P(lean * .15, .22, 0), .21 * s, .145 * s); stick(P(lean * .15, .2, 0), fork, .145 * s, .115 * s); stick(fork, top, .112 * s, .07 * s); stick(top, P(lean * 1.2, 3.6, 0), .07 * s, .02 * s);
    const B = [[lean, 3.75, 0, .82]], a0 = r3() * 6.3; for (let i = 0; i < 9; i++) { const a = a0 + i * 2.4, up = i / 9, r = (1.28 - up * .5) * (.8 + r3() * .4); B.push([Math.cos(a) * r, 2.0 + up * 1.5 + r3() * .25, Math.sin(a) * r, .62 + r3() * .2]) }
    for (const b of B.slice(1)) stick(b[1] < 2.7 ? fork : top, P(b[0], b[1], b[2]), .055 * s, .014 * s);
    for (let i = 0; i < N; i++) { const b = B[i % 10], u = r3() * 1.75 - .75, t = r3() * 6.283, q = Math.sqrt(Math.max(0, 1 - u * u)), o = V(q * Math.cos(t), u, q * Math.sin(t)), C = P(b[0], b[1], b[2]).addScaledVector(o, b[3] * .42 * s * Math.sqrt(r3()));
      const Y = o.clone().multiplyScalar(.9).add(V((r3() - .5) * .9, .35 - r3() * .35, (r3() - .5) * .9)).normalize(), X = V(r3() - .5, (r3() - .5) * .5, r3() - .5).cross(Y).normalize(), Z = X.clone().cross(Y), h = s * (.78 + r3() * .42);
      M.makeBasis(X.multiplyScalar(h), Y.clone().multiplyScalar(h), Z.multiplyScalar(h)).setPosition(C); I.setMatrixAt(k, M);
      const e = C.clone().addScaledVector(Y, h * .5), n = e.clone().sub(P(lean, 2.7, 0)), f = Math.min(1, n.length() / (1.75 * s)); n.normalize().lerp(o, .45).add(V(0, .12, 0)).normalize(); aN.set([n.x, n.y, n.z], k * 3); aC[k] = r3() < .5 ? 0 : .5;
      const l = (.42 + .62 * f * f) * (.86 + .22 * (e.y / s - 1.6) / 2.6) * (.88 + r3() * .24), w = (hue - .28) * 3; c.setRGB(l * (1.02 - w), l * 1.0, l * (.9 + r3() * .2)); I.setColorAt(k++, c) } }
  leaf.setAttribute('aN', new T.InstancedBufferAttribute(aN, 3)); leaf.setAttribute('aC', new T.InstancedBufferAttribute(aC, 1));
  I.castShadow = I.receiveShadow = true; I.frustumCulled = false; G.add(I); const bark = new T.MeshStandardMaterial({map: TX.bark, color: 0xe8dfd6, roughness: .95}); return {G, wood, bark} }
