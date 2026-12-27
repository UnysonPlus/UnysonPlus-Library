/**
 * Living Grass — a field of grass drawn in WebGL that sways in the wind and parts round the pointer.
 *
 * Every blade is one instance of a nine-point tapered strip, placed on a ground seen from just above it. The vertex
 * shader bends each blade (its own lean, the wind's rolling gusts, the push of the pointer and the springy way it
 * comes back), so the whole field costs one draw call. The ground is a second, coarse mesh that fades into the
 * sky's colour at the horizon. Runs on the shared frame scheduler and stops when off screen.
 */
(function () {
	'use strict';

	var CFG = window.upwGrassCfg || {};
	var REDUCE = CFG.reducedMotion !== false && !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
	var HORIZON = 0.46, CAM = 1.0, NEAR = 0.6, FAR = 90, MAX_T = 12;
	var COUNT = { high: 60000, medium: 32000, low: 14000 };

	function isWeak() {
		var n = navigator;
		var mobile = /Mobi|Android|iPhone|iPad/i.test(n.userAgent || '') || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
		return mobile || (n.deviceMemory && n.deviceMemory <= 4) || (n.hardwareConcurrency && n.hardwareConcurrency <= 4);
	}

	function hexRgb(h, d) {
		var m = /^#?([0-9a-f]{6})$/i.exec(h || '');
		if (!m) { return d; }
		var v = parseInt(m[1], 16);
		return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
	}

	function rng(seed) {
		var s = seed >>> 0;
		return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
	}

	function smooth(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

	// The ground's height: flat, rolling hills further back, or one mound in the middle. Mirrored in the shaders.
	function groundAt(kind, x, z) {
		if (kind === 0) { return 0; }
		if (kind === 1) {
			return smooth(2.0, 11.0, z) * (0.75 + 0.55 * Math.sin(x * 0.21 + 0.8) * Math.cos(z * 0.13 - 0.4) + 0.35 * Math.sin(x * 0.47 + z * 0.11 + 2.0));
		}
		var dx = x / 6.5, dz = (z - 11) / 5;
		return 2.0 * Math.exp(-(dx * dx + dz * dz));
	}

	var GH = [
		'uniform float uGround;',
		'float gh(vec2 p){',
		'  if(uGround<0.5) return 0.0;',
		'  if(uGround<1.5) return smoothstep(2.0,11.0,p.y)*(0.75+0.55*sin(p.x*0.21+0.8)*cos(p.y*0.13-0.4)+0.35*sin(p.x*0.47+p.y*0.11+2.0));',
		'  vec2 d=vec2(p.x/6.5,(p.y-11.0)/5.0); return 2.0*exp(-dot(d,d));',
		'}',
		'uniform float uF,uW,uH,uHy,uCam,uNear,uFar;',
		'vec4 proj(vec3 q){ float z=q.z; return vec4(2.0*uF*q.x/uW, z-2.0*(uHy*z+uF*(uCam-q.y))/uH, (z*(uFar+uNear)-2.0*uFar*uNear)/(uFar-uNear), z); }',
		'uniform vec3 uFog; uniform float uClear;',
		'float fogAt(float z){ return 1.0-exp(-max(z-1.5,0.0)*0.055); }',
		// With no sky the far field fades out to transparent (the page shows behind it) rather than to a colour.
		'float fadeA(float f){ return uClear>0.5 ? 1.0-smoothstep(0.35,0.95,f) : 1.0; }'
	].join('\n');

	var BLADE_VS = [
		'precision highp float;',
		'attribute vec2 aV; attribute vec2 aP; attribute vec4 aR;',
		'uniform float uT,uSpan,uHeight,uThick,uWind,uVar,uReach;',
		'uniform vec4 uTr[' + MAX_T + '];',
		'uniform vec3 uBase,uTip;',
		'varying vec3 vC; varying float vA;',
		GH,
		'void main(){',
		'  float z=aP.y; vec2 b=vec2(aP.x*z*uSpan, z);',
		'  float t=aV.x;',
		'  float h=uHeight*(0.2+0.3*aR.x)*(1.0+z*0.025);',
		'  float w=uThick*0.016*(0.7+0.6*aR.y)*(1.0+z*0.09);',
		'  float fa=(aR.z-0.5)*1.4; vec2 side=vec2(cos(fa),sin(fa));',
		'  float la=aR.w*6.2832; vec2 B=vec2(cos(la),sin(la))*(0.12+0.22*aR.x);',
		'  float ph=b.x*0.45+b.y*0.2-uT*1.7;',
		'  float gust=0.55+0.45*sin(ph)*sin(ph*0.37+1.3);',
		'  float flut=sin(uT*3.1+aR.y*40.0+b.x*2.0)*0.12;',
		'  B+=vec2(1.0,0.22)*uWind*(gust*0.9+flut);',
		'  float pushed=0.0;',
		'  for(int i=0;i<' + MAX_T + ';i++){',
		'    vec4 q=uTr[i]; if(q.w<=0.0) continue;',
		'    vec2 d=b-q.xy; float dd=length(d)+1e-4; float R=uReach*0.5;',
		'    float e=exp(-(dd*dd)/(R*R))*q.w*exp(-q.z*2.2)*cos(q.z*5.0);',
		'    B+=d/dd*e*1.7; pushed+=abs(e);',
		'  }',
		'  float lean=clamp(length(B),0.001,1.45); vec2 bd=B/max(length(B),0.001);',
		'  float a=lean*t; float hor=h*(1.0-cos(a))/lean; float ver=h*sin(a)/lean;',
		'  float s=aV.y*w*pow(1.0-t,0.75);',
		'  vec3 p=vec3(b.x+bd.x*hor+side.x*s, gh(b)+ver, b.y+bd.y*hor+side.y*s);',
		'  gl_Position=proj(p);',
		'  vec3 c=mix(uBase,uTip,pow(t,1.25));',
		'  c*=1.0+(aR.y-0.5)*uVar*0.6;',
		'  c=mix(c,c*vec3(1.28,1.12,0.55),aR.z*aR.x*uVar*0.9);',
		'  c*=(0.42+0.58*t)*(0.92+0.16*gust*t)+0.1*t*min(pushed,1.0);',
		'  float fg=fogAt(p.z); vA=fadeA(fg); vC=mix(c,uFog,fg*(1.0-uClear));',
		'}'
	].join('\n');

	var BLADE_FS = 'precision mediump float; varying vec3 vC; varying float vA; void main(){ gl_FragColor=vec4(vC*vA,vA); }';

	var GROUND_VS = [
		'precision highp float;',
		'attribute vec2 aG;',
		'uniform float uSpan,uZn,uZf,uGrassFar;',
		'uniform vec3 uBase,uTip;',
		'varying vec3 vC; varying vec3 vFc; varying vec2 vP; varying float vFog; varying float vA;',
		GH,
		'void main(){',
		'  float z=uZn*pow(uZf/uZn,aG.y); vec2 b=vec2(aG.x*z*uSpan*1.2, z);',
		'  vec3 p=vec3(b.x, gh(b), b.y);',
		'  gl_Position=proj(p);',
		'  vC=mix(uBase*0.55, mix(uBase,uTip,0.5), smoothstep(uGrassFar*0.55,uGrassFar,z));',
		'  vP=b; float fg=fogAt(z); vA=fadeA(fg); vFog=fg*(1.0-uClear); vFc=uFog;',
		'}'
	].join('\n');

	var GROUND_FS = [
		'precision mediump float;',
		'varying vec3 vC; varying vec3 vFc; varying vec2 vP; varying float vFog; varying float vA;',
		'float hs(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }',
		'float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }',
		'void main(){ float n=vn(vP*2.2)*0.6+vn(vP*0.5)*0.4; gl_FragColor=vec4(mix(vC*(0.78+0.4*n),vFc,vFog)*vA,vA); }'
	].join('\n');

	function compile(gl, type, src) {
		var s = gl.createShader(type);
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { if (window.console) { console.warn('[living-grass]', gl.getShaderInfoLog(s)); } return null; }
		return s;
	}
	function program(gl, vs, fs) {
		var v = compile(gl, gl.VERTEX_SHADER, vs), f = compile(gl, gl.FRAGMENT_SHADER, fs);
		if (!v || !f) { return null; }
		var p = gl.createProgram();
		gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
		if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { return null; }
		return p;
	}
	function uniforms(gl, p, names) {
		var o = {};
		for (var i = 0; i < names.length; i++) { o[names[i]] = gl.getUniformLocation(p, names[i]); }
		return o;
	}

	var SHARED = ['uGround', 'uF', 'uW', 'uH', 'uHy', 'uCam', 'uNear', 'uFar', 'uFog', 'uClear', 'uSpan', 'uBase', 'uTip'];

	function Field(root, cfg) {
		this.root = root;
		this.cfg = cfg;
		this.t = 0;
		this.trail = [];
		this.pointer = { on: false, x: 0, z: 0 };
		this.ground = cfg.ground === 'flat' ? 0 : (cfg.ground === 'mound' ? 2 : 1);
	}

	Field.prototype.start = function () {
		var root = this.root, cfg = this.cfg, self = this;
		var weak = isWeak();
		var q = cfg.quality === 'auto' || !COUNT[cfg.quality] ? (weak ? 'low' : 'high') : cfg.quality;
		this.cap = weak ? 1.25 : (q === 'high' ? 2 : 1.5);

		var c = document.createElement('canvas');
		c.className = 'sc-grass__gl';
		c.setAttribute('aria-hidden', 'true');
		root.appendChild(c);
		this.canvas = c;
		var opts = { antialias: !weak, alpha: true, premultipliedAlpha: true, depth: true, preserveDrawingBuffer: false, powerPreference: weak ? 'low-power' : 'default' };
		var gl = c.getContext('webgl2', opts), inst = null;
		if (gl) {
			inst = { draw: function (m, f, n, k) { gl.drawArraysInstanced(m, f, n, k); }, div: function (l, d) { gl.vertexAttribDivisor(l, d); } };
		} else {
			gl = c.getContext('webgl', opts) || c.getContext('experimental-webgl', opts);
			var ext = gl && gl.getExtension('ANGLE_instanced_arrays');
			if (ext) { inst = { draw: function (m, f, n, k) { ext.drawArraysInstancedANGLE(m, f, n, k); }, div: function (l, d) { ext.vertexAttribDivisorANGLE(l, d); } }; }
		}
		if (!gl || !inst) { c.remove(); root.classList.add('is-grass-still'); return; }
		this.gl = gl; this.inst = inst;

		this.pb = program(gl, BLADE_VS, BLADE_FS);
		this.pg = program(gl, GROUND_VS, GROUND_FS);
		if (!this.pb || !this.pg) { c.remove(); root.classList.add('is-grass-still'); return; }
		this.ub = uniforms(gl, this.pb, SHARED.concat(['uT', 'uHeight', 'uThick', 'uWind', 'uVar', 'uReach', 'uTr']));
		this.ug = uniforms(gl, this.pg, SHARED.concat(['uZn', 'uZf', 'uGrassFar']));
		this.ab = { v: gl.getAttribLocation(this.pb, 'aV'), p: gl.getAttribLocation(this.pb, 'aP'), r: gl.getAttribLocation(this.pb, 'aR') };
		this.ag = gl.getAttribLocation(this.pg, 'aG');

		// One blade: pairs of points up the stem, then the tip.
		var strip = new Float32Array([0, -1, 0, 1, 0.25, -1, 0.25, 1, 0.5, -1, 0.5, 1, 0.75, -1, 0.75, 1, 1, 0]);
		this.vb = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.vb);
		gl.bufferData(gl.ARRAY_BUFFER, strip, gl.STATIC_DRAW);

		// The blades: across the view (u from -1 to 1, widened with distance in the shader) and into the distance.
		var n = Math.round(COUNT[q] * (cfg.density || 1));
		this.zFar = q === 'low' ? 13 : (q === 'medium' ? 15 : 17);
		var zn = 1.1, r = rng(424242), data = new Float32Array(n * 6);
		for (var i = 0; i < n; i++) {
			var o = i * 6;
			data[o] = r() * 2.16 - 1.08;
			data[o + 1] = zn + r() * (this.zFar - zn);
			data[o + 2] = r(); data[o + 3] = r(); data[o + 4] = r(); data[o + 5] = r();
		}
		this.n = n;
		this.drawN = n;
		this.ib = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.ib);
		gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);

		// The ground: a grid spread out with distance, so it is fine near and coarse far away.
		var GX = 40, GZ = 80, gv = [], gi = [];
		for (var zj = 0; zj <= GZ; zj++) { for (var xi = 0; xi <= GX; xi++) { gv.push(xi / GX * 2 - 1, zj / GZ); } }
		for (zj = 0; zj < GZ; zj++) {
			for (xi = 0; xi < GX; xi++) {
				var a = zj * (GX + 1) + xi, b2 = a + GX + 1;
				gi.push(a, a + 1, b2, a + 1, b2 + 1, b2);
			}
		}
		this.gb = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.gb);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(gv), gl.STATIC_DRAW);
		this.gi = gl.createBuffer();
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.gi);
		gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(gi), gl.STATIC_DRAW);
		this.gCount = gi.length;

		this.base = hexRgb(cfg.base, [0.12, 0.3, 0.1]);
		this.tip = hexRgb(cfg.tip, [0.61, 0.8, 0.29]);
		this.fog = hexRgb(cfg.fog, [0.91, 0.945, 0.88]);
		this.tr = new Float32Array(MAX_T * 4);

		c.addEventListener('webglcontextlost', function (e) { e.preventDefault(); self.stop(); self.live = false; root.classList.remove('is-grass-live'); root.classList.add('is-grass-still'); }, false);

		this.measure();
		if ('ResizeObserver' in window) {
			new ResizeObserver(function () { self.measure(); if (!self.running && self.live) { self.frame(performance.now(), true); } }).observe(root);
		} else {
			window.addEventListener('resize', function () { self.measure(); });
		}
		if (!REDUCE && cfg.pointer) { this.bindPointer(); }
		this.ready();
	};

	Field.prototype.measure = function () {
		var r = this.root.getBoundingClientRect();
		var W = Math.max(1, Math.round(r.width)), H = Math.max(1, Math.round(r.height));
		var dpr = Math.min(window.devicePixelRatio || 1, this.cap) * (this.scaleDown || 1);
		this.W = W; this.H = H;
		this.f = H * 1.05;
		this.hy = H * HORIZON;
		this.span = W / (2 * this.f);
		var cw = Math.round(W * dpr), ch = Math.round(H * dpr);
		if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
	};

	// Where on the ground the pointer is: a ray from the eye through the pixel, stepped onto the hills.
	Field.prototype.pick = function (px, py) {
		var dy = py - this.hy;
		var z = dy > 0.5 ? this.f * CAM / dy : 30, x = 0;
		for (var i = 0; i < 4; i++) {
			x = (px - this.W / 2) * z / this.f;
			var y = groundAt(this.ground, x, z);
			if (Math.abs(dy) < 0.5) { return null; }
			z = this.f * (CAM - y) / dy;
			if (!(z > 0.5) || z > 40) { return null; }
		}
		return { x: (px - this.W / 2) * z / this.f, z: z };
	};

	Field.prototype.bindPointer = function () {
		var self = this;
		var target = this.cfg.background ? (this.root.parentElement || this.root) : this.root;
		var reach = 0.5 * (this.cfg.reach || 1);
		function move(e) {
			var r = self.root.getBoundingClientRect();
			var px = e.clientX - r.left, py = e.clientY - r.top;
			var inside = px >= 0 && py >= 0 && px <= r.width && py <= r.height;
			var g = inside ? self.pick(px, py) : null;
			if (!g) { self.leave(); return; }
			var p = self.pointer;
			// Leave a mark behind every so often: each one springs back on its own.
			if (p.on) {
				var dx = g.x - p.x, dz = g.z - p.z;
				if (dx * dx + dz * dz > reach * reach * 0.16) { self.mark(p.x, p.z); p.x = g.x; p.z = g.z; }
			} else {
				p.x = g.x; p.z = g.z;
			}
			p.cx = g.x; p.cz = g.z; p.on = true;
		}
		target.addEventListener('pointermove', move, { passive: true });
		target.addEventListener('pointerdown', move, { passive: true });
		target.addEventListener('pointerleave', function () { self.leave(); }, { passive: true });
		target.addEventListener('pointercancel', function () { self.leave(); }, { passive: true });
	};

	Field.prototype.mark = function (x, z) {
		if (this.trail.length >= MAX_T - 1) { this.trail.shift(); }
		this.trail.push({ x: x, z: z, t0: this.t });
	};

	Field.prototype.leave = function () {
		var p = this.pointer;
		if (p.on) { this.mark(p.cx, p.cz); }
		p.on = false;
	};

	Field.prototype.ready = function () {
		var self = this;
		this.live = true;
		this.frame(performance.now(), true);
		requestAnimationFrame(function () { self.root.classList.add('is-grass-live'); });
		if (REDUCE) { this.root.classList.add('is-grass-still'); return; }
		var watch = function (on) { if (on) { self.play(); } else { self.stop(); } };
		if (typeof window.upwInView === 'function') {
			window.upwInView(this.root, function (on) { watch(!!on); }, { threshold: 0, once: false });
		} else if ('IntersectionObserver' in window) {
			new IntersectionObserver(function (es) { watch(es[0].isIntersecting); }).observe(this.root);
		} else {
			this.play();
		}
		document.addEventListener('visibilitychange', function () { if (document.hidden) { self.stop(); } });
	};

	Field.prototype.play = function () {
		if (this.running || !this.live) { return; }
		var self = this;
		this.running = true;
		this.last = performance.now();
		this.slow = 0; this.frames = 0;
		this.tick = function (t) { if (!self.running) { return false; } self.frame(typeof t === 'number' ? t : performance.now(), false); };
		if (window.upwAnimRaf && typeof window.upwAnimRaf.add === 'function') {
			window.upwAnimRaf.add(this.tick);
		} else {
			var loop = function (t) { if (!self.running) { return; } self.frame(t, false); requestAnimationFrame(loop); };
			requestAnimationFrame(loop);
		}
	};

	Field.prototype.stop = function () {
		this.running = false;
		if (this.tick && window.upwAnimRaf && window.upwAnimRaf.remove) { window.upwAnimRaf.remove(this.tick); }
	};

	Field.prototype.frame = function (now, still) {
		var raw = still ? 0 : Math.max(0, (now - this.last) / 1000);
		var dt = Math.min(0.05, raw);
		this.last = now;
		this.t += dt;

		// Too slow for this device: draw fewer blades (they are in random order, so the field thins evenly).
		if (!still && raw > 0 && raw < 0.5) {
			this.frames++;
			if (raw > 1 / 38) { this.slow++; }
			if (this.frames >= 90) {
				if (this.slow > 45 && this.drawN > this.n * 0.3) { this.drawN = Math.round(this.drawN * 0.75); }
				this.frames = 0; this.slow = 0;
			}
		}

		// The pointer's marks, oldest first; the live point never springs back until it moves on.
		for (var i = this.trail.length - 1; i >= 0; i--) { if (this.t - this.trail[i].t0 > 2.6) { this.trail.splice(i, 1); } }
		var tr = this.tr, k = 0;
		tr.fill(0);
		for (i = 0; i < this.trail.length; i++, k++) {
			var m = this.trail[i];
			tr[k * 4] = m.x; tr[k * 4 + 1] = m.z; tr[k * 4 + 2] = this.t - m.t0; tr[k * 4 + 3] = 1;
		}
		if (this.pointer.on) { tr[k * 4] = this.pointer.cx; tr[k * 4 + 1] = this.pointer.cz; tr[k * 4 + 2] = 0; tr[k * 4 + 3] = 1; }

		var gl = this.gl, cfg = this.cfg;
		gl.viewport(0, 0, this.canvas.width, this.canvas.height);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		gl.enable(gl.DEPTH_TEST);
		gl.depthFunc(gl.LEQUAL);

		// The ground.
		gl.useProgram(this.pg);
		this.shared(this.ug);
		gl.uniform1f(this.ug.uZn, 0.8);
		gl.uniform1f(this.ug.uZf, 80);
		gl.uniform1f(this.ug.uGrassFar, this.zFar);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.gb);
		gl.enableVertexAttribArray(this.ag);
		this.inst.div(this.ag, 0);
		gl.vertexAttribPointer(this.ag, 2, gl.FLOAT, false, 0, 0);
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.gi);
		gl.drawElements(gl.TRIANGLES, this.gCount, gl.UNSIGNED_SHORT, 0);
		gl.disableVertexAttribArray(this.ag);

		// The blades, all in one call.
		var U = this.ub, A = this.ab;
		gl.useProgram(this.pb);
		this.shared(U);
		gl.uniform1f(U.uT, this.t * (cfg.windSpeed || 1));
		gl.uniform1f(U.uHeight, cfg.height || 1);
		gl.uniform1f(U.uThick, cfg.thickness || 1);
		gl.uniform1f(U.uWind, cfg.wind == null ? 0.5 : cfg.wind);
		gl.uniform1f(U.uVar, cfg.variety == null ? 0.5 : cfg.variety);
		gl.uniform1f(U.uReach, cfg.reach || 1);
		gl.uniform4fv(U.uTr, tr);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.vb);
		gl.enableVertexAttribArray(A.v);
		this.inst.div(A.v, 0);
		gl.vertexAttribPointer(A.v, 2, gl.FLOAT, false, 0, 0);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.ib);
		gl.enableVertexAttribArray(A.p);
		gl.vertexAttribPointer(A.p, 2, gl.FLOAT, false, 24, 0);
		this.inst.div(A.p, 1);
		gl.enableVertexAttribArray(A.r);
		gl.vertexAttribPointer(A.r, 4, gl.FLOAT, false, 24, 8);
		this.inst.div(A.r, 1);
		this.inst.draw(gl.TRIANGLE_STRIP, 0, 9, this.drawN);
		this.inst.div(A.p, 0); this.inst.div(A.r, 0);
		gl.disableVertexAttribArray(A.p); gl.disableVertexAttribArray(A.r); gl.disableVertexAttribArray(A.v);
	};

	Field.prototype.shared = function (U) {
		var gl = this.gl;
		gl.uniform1f(U.uGround, this.ground);
		gl.uniform1f(U.uF, this.f);
		gl.uniform1f(U.uW, this.W);
		gl.uniform1f(U.uH, this.H);
		gl.uniform1f(U.uHy, this.hy);
		gl.uniform1f(U.uCam, CAM);
		gl.uniform1f(U.uNear, NEAR);
		gl.uniform1f(U.uFar, FAR);
		gl.uniform3fv(U.uFog, this.fog);
		gl.uniform1f(U.uClear, this.cfg.sky ? 0 : 1);
		gl.uniform1f(U.uSpan, this.span);
		gl.uniform3fv(U.uBase, this.base);
		gl.uniform3fv(U.uTip, this.tip);
	};

	function initOne(root) {
		if (root.__grass) { return; }
		root.__grass = true;
		var cfg;
		try { cfg = JSON.parse(root.getAttribute('data-grass') || '{}'); } catch (e) { cfg = {}; }
		// Less motion with a still picture chosen: keep the picture.
		if (REDUCE && root.classList.contains('has-still')) { root.classList.add('is-grass-still'); return; }
		var f = new Field(root, cfg);
		root.__grassField = f;
		f.start();
	}

	function initAll(ctx) {
		var list = (ctx || document).querySelectorAll('.sc-grass[data-grass]');
		for (var i = 0; i < list.length; i++) { initOne(list[i]); }
	}

	// Start each field only when it comes near the screen.
	function boot() {
		var list = document.querySelectorAll('.sc-grass[data-grass]');
		if (!('IntersectionObserver' in window)) { initAll(); return; }
		var io = new IntersectionObserver(function (es) {
			es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); initOne(e.target); } });
		}, { rootMargin: '300px 0px' });
		for (var i = 0; i < list.length; i++) { io.observe(list[i]); }
	}

	window.upwGrassScan = initAll;
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }
})();
