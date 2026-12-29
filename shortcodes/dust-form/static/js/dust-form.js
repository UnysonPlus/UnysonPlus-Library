/**
 * Dust to Form — a pinned scroll scene on three.js (the Animation Engine's r149 copy, fetched when the scene nears the
 * screen). Pigment particles sampled from the model's surfaces fly in from a cloud as the page scrolls and turn to the
 * landed colour; leftover pigment settles as a ribbon on the floor; the solid lit model (sun, soft shadows, fog in the
 * background colour) fades in; and the camera moves in for the last stretch, while up to three captions take turns.
 */
(function () {
	'use strict';

	var CFG = window.upwDustCfg || {};
	var loading = {};
	function load(src) {
		if (!loading[src]) {
			loading[src] = new Promise(function (res, rej) {
				var s = document.createElement('script'); s.src = src; s.async = true;
				s.onload = res; s.onerror = rej; document.head.appendChild(s);
			});
		}
		return loading[src];
	}
	function three() {
		return window.THREE && window.THREE.WebGLRenderer ? Promise.resolve() : (CFG.three ? load(CFG.three) : Promise.reject());
	}
	function rgb(c, d) {
		var x = document.createElement('canvas').getContext('2d');
		x.fillStyle = d; x.fillStyle = c || d;
		var v = x.fillStyle, m;
		if (v.charAt(0) === '#') { return [parseInt(v.substr(1, 2), 16) / 255, parseInt(v.substr(3, 2), 16) / 255, parseInt(v.substr(5, 2), 16) / 255]; }
		m = v.match(/[\d.]+/g) || [0, 0, 0];
		return [m[0] / 255, m[1] / 255, m[2] / 255];
	}
	function hex(a) { return (Math.round(a[0] * 255) << 16) | (Math.round(a[1] * 255) << 8) | Math.round(a[2] * 255); }
	function ease(q) { return q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2; }
	function sm(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
	function lp(a, b, q) { return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q]; }
	function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
	function g3() { return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; }

	// Camera moves. Colonnade: world points. Own model (scaled to a 12-wide ball, standing on the floor): offsets from its middle.
	var MOVES = {
		colonnade: {
			sweep: { d: [[9.5, 4.6, 14.5], [6.6, 3.1, 10.2], [0, 2.55, 7.6], [-3.4, 1.45, -5.5], [0, 2.3, -14]], m: [[4.5, 4.4, 16], [3.2, 3.2, 12.5], [0, 2.5, 9.5], [-0.6, 1.5, -5], [0, 2.3, -14]] },
			push: { d: [[0, 3.6, 19], [0, 3, 13], [0, 2.55, 7.6], [0, 1.8, -6], [0, 2.3, -14]], m: [[0, 3.8, 21], [0, 3.2, 15], [0, 2.5, 9.5], [0, 1.8, -6], [0, 2.3, -14]] },
			orbit: { d: [[-10.5, 4.2, 6], [-6.5, 3.2, 11], [0, 2.55, 7.6], [-1, 1.5, -5], [0, 2.3, -14]], m: [[-6, 4.2, 10], [-4, 3.2, 13], [0, 2.5, 9.5], [-1, 1.5, -5], [0, 2.3, -14]] }
		},
		model: {
			sweep: [[14, 6, 17], [9, 3.5, 15.5], [0, 1.2, 19.5], [-2, -0.5, 0], [0, -1.4, 0]],
			push: [[0, 5, 27], [0, 3, 20], [0, 1.2, 19], [0, -0.3, 0], [0, -1.4, 0]],
			orbit: [[-19, 5, 5], [-10, 3, 16], [3, 1.2, 19.5], [0, 0, 0], [0, -1.4, 0]]
		}
	};
	var SUN = { 'upper-left': [-7, 11, 6], 'upper-right': [7, 11, 6], above: [1, 14, 2], 'front-left': [-8, 6, 11] };

	// the next quiet moment, so each step of setting up is its own short task
	function later(fn) { if (window.requestIdleCallback) { requestIdleCallback(fn, { timeout: 300 }); } else { setTimeout(fn, 16); } }
	function fallback(el) { el.classList.remove('is-js', 'is-ready'); }

	function setup(el) {
		if (el.__dust) { return; }
		el.__dust = true;
		var o; try { o = JSON.parse(el.getAttribute('data-dust')); } catch (e) { return; }
		var cv = el.querySelector('.sc-dust__cv'), stick = el.querySelector('.sc-dust__stick');
		if (!cv || !stick || !window.IntersectionObserver) { return; }
		el.classList.add('is-js');
		// three.js is big, so it is fetched only when the section is near AND the visitor has started using the page
		// (a scroll, tap, click or key) or the section is already on screen: nothing heavy runs while the page loads.
		var started = false, near = false, seen = false, woke = false, EV = ['scroll', 'wheel', 'touchstart', 'pointerdown', 'keydown'];
		function wake() { woke = true; go(); }
		function go() {
			if (started || !near || !(woke || seen)) { return; }
			started = true; io.disconnect(); io2.disconnect();
			EV.forEach(function (n) { removeEventListener(n, wake, true); });
			three().then(function () { return o.model === 'glb' && o.glb && !THREE.GLTFLoader ? load(CFG.gltf) : null; })
				.then(function () { later(function () { build(el, o, cv, stick); }); })
				.catch(function () { fallback(el); });
		}
		var io = new IntersectionObserver(function (es) { near = es[es.length - 1].isIntersecting; go(); }, { rootMargin: '120% 0px' });
		var io2 = new IntersectionObserver(function (es) { var e = es[es.length - 1]; seen = e.isIntersecting && e.intersectionRatio > 0; go(); }, { threshold: [0, 0.01] });
		EV.forEach(function (n) { addEventListener(n, wake, { capture: true, passive: true }); });
		io.observe(el); io2.observe(el);
	}

	function build(el, o, cv, stick) {
		var T = window.THREE, reduce = CFG.reducedMotion !== false && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
		var small = innerWidth < 800, R;
		try { R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { fallback(el); return; }
		R.setPixelRatio(Math.min(small ? 1.5 : 1.75, devicePixelRatio || 1)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
		if ('outputColorSpace' in R && T.SRGBColorSpace) { R.outputColorSpace = T.SRGBColorSpace; } else if (T.sRGBEncoding) { R.outputEncoding = T.sRGBEncoding; }
		var C = { ink: rgb(o.ink, '#2330e6'), landed: rgb(o.landed, '#858cb8'), stone: rgb(o.stone, '#eceff8'), fog: rgb(o.fog, '#e6e9f3'), shadow: rgb(o.shadow, '#2a3170'), bounce: rgb(o.bounce, '#5560b4') };
		var S = new T.Scene();
		var cam = new T.PerspectiveCamera(38, 1, 0.1, 120);
		S.add(new T.HemisphereLight(0xffffff, hex(C.bounce), 1.0));
		var sun = new T.DirectionalLight(0xfffdf8, 1.25), sp = SUN[o.light] || SUN['upper-left'];
		sun.castShadow = true; sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); sun.shadow.bias = -0.0006; sun.shadow.radius = 4;
		var sc = sun.shadow.camera; sc.near = 1; sc.far = 60;
		S.add(sun, sun.target);
		var ground = new T.Mesh(new T.PlaneGeometry(120, 120), new T.ShadowMaterial({ opacity: 0.22, color: hex(C.shadow) }));
		ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; S.add(ground);

		var mat = new T.MeshStandardMaterial({ color: hex(C.stone), roughness: 0.72, metalness: 0, transparent: true, opacity: 0 });
		var stone = new T.Group(); S.add(stone);
		var parts = [], mats = [mat];

		function begin(mid, radius) {
			var cs = o.camera === 'custom' ? null : (o.model === 'glb' ? MOVES.model[o.camera] : MOVES.colonnade[o.camera]) || null;
			var pts;
			if (o.camera === 'custom') { pts = [o.p0, o.p1, o.p2, o.l0, o.l2]; }
			else if (o.model === 'glb') {
				// phones: the camera points stand a fifth further out, so a narrow screen still shows the whole model
				pts = cs.map(function (p, i) { var f = small && i < 3 ? 1.2 : 1; return add(mid, [p[0] * f, p[1] * f, p[2] * f]); });
			} else { pts = small ? cs.m : cs.d; }
			// sun and shadows around what is there
			var tg = o.model === 'glb' ? [mid[0], 0, mid[2]] : [0, 0, -5];
			sun.position.set(tg[0] + sp[0] * (o.model === 'glb' ? 1.2 : 1), sp[1] * (o.model === 'glb' ? 1.2 : 1), tg[2] + sp[2] * (o.model === 'glb' ? 1.2 : 1) + (o.model === 'glb' ? 0 : 5));
			sun.target.position.set(tg[0], tg[1], tg[2]);
			var ext = o.model === 'glb' ? radius * 1.5 : 12;
			sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = o.model === 'glb' ? -ext : -14; sc.updateProjectionMatrix();
			S.fog = o.model === 'glb' ? new T.Fog(hex(C.fog), 22, 64) : new T.Fog(hex(C.fog), 9, 34);
			later(function () {
				particles(mid);
				later(function () { if (R.compile) { R.compile(S, cam); } later(function () { run(pts); }); });
			});
		}

		// ---- the built-in Colonnade ----
		function colonnade() {
			function part(geo, x, y, z, rx, rz) { var m = new T.Mesh(geo, mat); m.position.set(x, y, z); if (rx) { m.rotation.x = rx; } if (rz) { m.rotation.z = rz; } m.castShadow = true; m.receiveShadow = true; stone.add(m); parts.push(m); return m; }
			function shaft(h) { var g = new T.CylinderGeometry(0.27, 0.31, h, 64, 6, true), p = g.attributes.position; for (var i = 0; i < p.count; i++) { var x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), f = 1 - 0.055 * Math.max(0, Math.cos(a * 20)); p.setX(i, x * f); p.setZ(i, z * f); } g.computeVertexNormals(); return g; }
			function column(x, z, h, broken) {
				part(new T.BoxGeometry(0.86, 0.14, 0.86), x, 0.07, z);
				part(new T.CylinderGeometry(0.38, 0.41, 0.12, 40), x, 0.2, z);
				part(new T.TorusGeometry(0.34, 0.055, 10, 40), x, 0.29, z, Math.PI / 2);
				part(shaft(h), x, 0.32 + h / 2, z);
				var top = 0.32 + h;
				if (broken) { part(new T.CylinderGeometry(0.27, 0.27, 0.04, 40), x, top, z); return 0; }
				part(new T.CylinderGeometry(0.36, 0.28, 0.16, 40), x, top + 0.08, z);
				var vg = new T.TorusGeometry(0.12, 0.045, 10, 28); part(vg, x - 0.34, top + 0.1, z).rotation.y = Math.PI / 2; part(vg, x + 0.34, top + 0.1, z).rotation.y = Math.PI / 2;
				part(new T.BoxGeometry(0.9, 0.12, 0.82), x, top + 0.24, z);
				return top + 0.3;
			}
			var rows = [-1.75, 1.75], H = 3.4, tops = {};
			for (var k = 0; k < 9; k++) {
				var z = 2.6 - k * 2.5;
				for (var r = 0; r < 2; r++) {
					var br = (r === 1 && k === 1) || (r === 0 && k === 4) || (r === 1 && k === 6);
					var t = column(rows[r], z, br ? [1.4, 2.2, 0.9][(k + r) % 3] : H, br); if (!br) { tops[r + ':' + k] = t; }
				}
			}
			[[0, 0], [0, 1], [0, 2], [1, 3], [1, 4]].forEach(function (b) { var t = tops[b[0] + ':' + b[1]], t2 = tops[b[0] + ':' + (b[1] + 1)]; if (t && t2) { part(new T.BoxGeometry(0.8, 0.42, 3.4), rows[b[0]], t + 0.21, 2.6 - (b[1] + 0.5) * 2.5); } });
			part(new T.BoxGeometry(4.4, 0.42, 0.8), 0, tops['0:0'] + 0.21, 2.6);
			part(new T.CylinderGeometry(0.3, 0.3, 0.62, 40), 0.55, 0.3, -1.4, 0, Math.PI / 2).rotation.y = 0.6;
			column(-5.4, -4, 2.6, false); column(-4.6, -9.5, H, false);
			S.updateMatrixWorld(true);
			begin([0, 2, -5], 12);
		}

		// ---- your own model: scaled to a 12-wide ball, standing on the floor in the middle ----
		function model() {
			var gl = new T.GLTFLoader();
			if (T.DRACOLoader && CFG.draco) { var dl = new T.DRACOLoader(); dl.setDecoderPath(CFG.draco); gl.setDRACOLoader(dl); }
			gl.load(o.glb, function (g) {
				var root = g.scene; root.updateMatrixWorld(true);
				var box = new T.Box3().setFromObject(root), sph = box.getBoundingSphere(new T.Sphere()), k = sph.radius > 0 ? 6 / sph.radius : 1;
				root.scale.setScalar(k);
				root.position.set(-sph.center.x * k, -box.min.y * k, -sph.center.z * k);
				stone.add(root); S.updateMatrixWorld(true);
				var own = [];
				root.traverse(function (n) {
					if (!n.isMesh) { return; }
					n.castShadow = true; n.receiveShadow = true; parts.push(n);
					if (o.own) {
						var ms = Array.isArray(n.material) ? n.material : [n.material];
						ms = ms.map(function (m) { m = m.clone(); m.transparent = true; m.opacity = 0; own.push(m); return m; });
						n.material = Array.isArray(n.material) ? ms : ms[0];
					} else { n.material = mat; }
				});
				if (o.own) { mats = own; }
				var b2 = new T.Box3().setFromObject(root);
				begin([0, (b2.min.y + b2.max.y) / 2, 0], 6);
			}, undefined, function () { fallback(el); });
		}

		var U, pts;
		function particles(mid) {
			var N = small ? o.np : o.n, NI = o.ribbon ? (small ? Math.round(o.ni * 0.45) : o.ni) : 0, tri = [], tot = 0;
			var va = new T.Vector3(), vb = new T.Vector3(), vc = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3();
			parts.forEach(function (m) {
				var g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, p = g.attributes.position;
				for (var i = 0; i + 2 < p.count; i += 3) {
					va.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); vb.fromBufferAttribute(p, i + 1).applyMatrix4(m.matrixWorld); vc.fromBufferAttribute(p, i + 2).applyMatrix4(m.matrixWorld);
					var ar = e1.subVectors(vb, va).cross(e2.subVectors(vc, va)).length() / 2;
					if (ar > 0) { tot += ar; tri.push(va.x, va.y, va.z, vb.x, vb.y, vb.z, vc.x, vc.y, vc.z, tot); }
				}
				if (g !== m.geometry) { g.dispose(); }
			});
			var TC = tri.length / 10, glb = o.model === 'glb', x0 = glb ? 0 : -0.35, z0 = glb ? -5 : -0.4;
			var A = N + NI, aT = new Float32Array(A * 3), aS = new Float32Array(A * 3), aD = new Float32Array(A), aW = new Float32Array(A), aI = new Float32Array(A);
			for (var i = 0; i < A; i++) {
				var ink = i >= N, x, y, z;
				if (!ink && TC) {
					var r0 = Math.random() * tot, lo = 0, hi = TC - 1;
					while (lo < hi) { var md = (lo + hi) >> 1; if (tri[md * 10 + 9] < r0) { lo = md + 1; } else { hi = md; } }
					var b = lo * 10, u = Math.random(), v = Math.random(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
					x = tri[b] + (tri[b + 3] - tri[b]) * u + (tri[b + 6] - tri[b]) * v;
					y = tri[b + 1] + (tri[b + 4] - tri[b + 1]) * u + (tri[b + 7] - tri[b + 1]) * v;
					z = tri[b + 2] + (tri[b + 5] - tri[b + 2]) * u + (tri[b + 8] - tri[b + 2]) * v;
				} else { // a thick ribbon of pigment along the floor, running back into the fog
					var s = Math.pow(Math.random(), 0.8), w = g3() * 1.05, cx = x0 + Math.sin(s * 7 + 1) * 0.55, lump = 0.55 + 0.45 * Math.sin(s * 23) * Math.sin(s * 9 + 2), prof = Math.max(0, 1 - (w / 1.1) * (w / 1.1));
					x = cx + w; y = Math.pow(Math.random(), 1.6) * 0.75 * prof * lump + 0.02; z = z0 - s * 12 + g3() * 0.35;
				}
				aT[i * 3] = x; aT[i * 3 + 1] = y; aT[i * 3 + 2] = z;
				if (glb) { aS[i * 3] = mid[0] + g3() * 3.4; aS[i * 3 + 1] = mid[1] + 1 + g3() * 1.8; aS[i * 3 + 2] = mid[2] + 2 + g3() * 3.6; }
				else { aS[i * 3] = g3() * 3.4 - 0.4; aS[i * 3 + 1] = 2.4 + g3() * 1.8; aS[i * 3 + 2] = -1.5 + g3() * 3.6; }
				aD[i] = ink ? Math.random() * 0.2 : 0.08 + Math.random() * 0.34; aW[i] = Math.random(); aI[i] = ink ? 1 : 0;
			}
			var pg = new T.BufferGeometry();
			pg.setAttribute('position', new T.BufferAttribute(aT, 3)); pg.setAttribute('aS', new T.BufferAttribute(aS, 3)); pg.setAttribute('aD', new T.BufferAttribute(aD, 1)); pg.setAttribute('aW', new T.BufferAttribute(aW, 1)); pg.setAttribute('aI', new T.BufferAttribute(aI, 1));
			U = { uForm: { value: 0 }, uTime: { value: 0 }, uPx: { value: 600 }, uFade: { value: 0 }, uInk: { value: 0 }, uC: { value: new T.Vector3(C.ink[0], C.ink[1], C.ink[2]) }, uL: { value: new T.Vector3(C.landed[0], C.landed[1], C.landed[2]) } };
			var pm = new T.ShaderMaterial({
				uniforms: U, transparent: true, depthWrite: false,
				vertexShader: 'attribute vec3 aS;attribute float aD,aW,aI;uniform float uForm,uTime,uPx,uFade,uInk;varying float vA,vQ,vI;void main(){float q=clamp((uForm-aD)/.55,0.,1.);q=q<.5?4.*q*q*q:1.-pow(-2.*q+2.,3.)/2.;vec3 sw=vec3(sin(uTime*.5+aW*31.),cos(uTime*.4+aW*17.)*.6,sin(uTime*.35+aW*23.))*(1.-q)*.55;vec3 p=mix(aS+sw,position,q);vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float s=aI>.5?.055:mix(.06,.028,q);gl_PointSize=max(1.,s*uPx/-mv.z);vQ=q;vI=aI;vA=aI>.5?.78*(1.-uInk*smoothstep(-12.,-3.,p.z)):mix(.5,.85,q)*(1.-uFade);}',
				fragmentShader: 'uniform vec3 uC,uL;varying float vA,vQ,vI;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;vec3 c=vI>.5?uC:mix(uC,uL,smoothstep(.55,1.,vQ));gl_FragColor=vec4(c,vA*smoothstep(.5,.15,d));}'
			});
			pts = new T.Points(pg, pm); pts.frustumCulled = false; S.add(pts);
		}

		function run(P) {
			var P0 = P[0], P1 = P[1], P2 = P[2], L0 = P[3], L2 = P[4];
			var caps = el.querySelectorAll('.sc-dust__cap'), bar = el.querySelector('.sc-dust__bar i');
			var W0 = 0, H0 = 0, shown = -1, live = false, t0 = performance.now(), ticking = false, ready = false;
			function size() {
				var w = cv.clientWidth, h = cv.clientHeight; if (w === W0 && h === H0) { return; }
				W0 = w; H0 = h; R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < 1 ? 58 : 38; cam.updateProjectionMatrix();
				U.uPx.value = h * R.getPixelRatio() / (2 * Math.tan(cam.fov * Math.PI / 360));
			}
			function frame(t) {
				if (!live) { ticking = false; return; }
				size();
				var r = el.getBoundingClientRect(), top = parseFloat(getComputedStyle(stick).top) || 0;
				var prog = Math.min(1, Math.max(0, (top - r.top) / Math.max(1, r.height - stick.offsetHeight)));
				if (bar) { bar.style.width = (prog * 100) + '%'; }
				var c = prog < o.at[0] ? 0 : prog < o.at[1] ? 1 : 2; c = Math.min(c, caps.length - 1);
				if (c !== shown) { for (var i = 0; i < caps.length; i++) { caps[i].classList.toggle('is-on', i === c); } shown = c; }
				U.uForm.value = Math.min(1.2, prog / 0.5); U.uTime.value = reduce ? 0 : (t - t0) / 1000;
				var st = sm(0.42, 0.66, prog), tr = st < 0.999;
				mats.forEach(function (m) { m.opacity = st; m.depthWrite = st > 0.9; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } });
				U.uFade.value = sm(0.6, 0.8, prog); U.uInk.value = sm(0.75, 1, prog); sun.castShadow = st > 0.25; stone.visible = st > 0.001;
				var a = ease(Math.min(1, prog / 0.62)), b = ease(sm(0.62, 1, prog)), p = lp(lp(P0, P1, a), P2, b), l = lp(L0, L2, b);
				cam.position.set(p[0], p[1], p[2]); cam.lookAt(l[0], l[1], l[2]);
				R.render(S, cam);
				if (!ready) { ready = true; el.classList.add('is-ready'); }
				requestAnimationFrame(frame);
			}
			new IntersectionObserver(function (es) {
				live = es[es.length - 1].isIntersecting;
				if (live && !ticking) { ticking = true; requestAnimationFrame(frame); }
			}).observe(el);
		}

		later(function () { if (o.model === 'glb' && o.glb && T.GLTFLoader) { model(); } else { o.model = 'colonnade'; colonnade(); } });
	}

	function boot(root) {
		var list = (root || document).querySelectorAll('.sc-dust[data-dust]');
		for (var i = 0; i < list.length; i++) { setup(list[i]); }
	}
	window.UPWDustForm = { boot: boot };
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', function () { boot(); }); } else { boot(); }
})();
