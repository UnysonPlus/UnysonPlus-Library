/**
 * Ink Smoke — a small stable-fluids simulation (curl, vorticity confinement, pressure, advection) on WebGL 2, drawn as
 * ink into the section the element sits in. An opening bloom when the section first comes into view, an optional soft
 * drift every few seconds, and the visitor's pointer stirring it. Pauses off screen; one settled still frame for
 * reduced motion; nothing at all without WebGL 2 or float render targets.
 */
(function () {
	'use strict';

	var CFG = window.upwInkCfg || {};

	function rgb(c, d) {
		var x = document.createElement('canvas').getContext('2d');
		x.fillStyle = d; x.fillStyle = c || d;
		var v = x.fillStyle, m;
		if (v.charAt(0) === '#') {
			return [parseInt(v.substr(1, 2), 16) / 255, parseInt(v.substr(3, 2), 16) / 255, parseInt(v.substr(5, 2), 16) / 255];
		}
		m = v.match(/[\d.]+/g) || [0, 0, 0];
		return [m[0] / 255, m[1] / 255, m[2] / 255];
	}

	function host(el, fill) {
		if (fill === 'column') {
			var c = el.closest('.fw-col, [class*="fw-col-"], .fw-flexbox-item, .fw-column');
			if (c) { return c; }
		}
		return el.closest('section, .fw-section, .fw-main-row, .fw-flexbox.fw-full-bleed') || el.closest('.fw-flexbox') || el.parentNode;
	}

	function setup(el) {
		if (el.__ink) { return; }
		el.__ink = true;
		var o; try { o = JSON.parse(el.getAttribute('data-ink')); } catch (e) { return; }
		var cv = el.querySelector('.sc-ink__cv'), box = host(el, o.fill);
		if (!cv || !box) { return; }
		var reduce = CFG.reducedMotion !== false && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
		var gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
		if (!gl || !gl.getExtension('EXT_color_buffer_float')) { cv.classList.add('is-off'); return; }

		// The canvas goes into the section, so it fills it whatever column the marker is in.
		if (getComputedStyle(box).position === 'static') { box.style.position = 'relative'; }
		box.classList.add('sc-ink-host', 'sc-ink-host--' + o.layer);
		box.insertBefore(cv, box.firstChild);

		var small = innerWidth < 800, SIM = small ? 96 : 128, DYE = small ? 512 : 1024;
		var bx, by, k;
		function place() { var ph = innerWidth < 800; bx = ph ? o.px : o.x; by = 1 - (ph ? o.py : o.y); k = ph ? o.pk : o.k; }
		var A = rgb(o.dense, '#141ab8'), B = rgb(o.thin, '#3847ff');

		var VS = '#version 300 es\nin vec2 p;out vec2 v,vL,vR,vT,vB;uniform vec2 tx;void main(){v=p*.5+.5;vL=v-vec2(tx.x,0.);vR=v+vec2(tx.x,0.);vT=v+vec2(0.,tx.y);vB=v-vec2(0.,tx.y);gl_Position=vec4(p,0.,1.);}';
		var H = '#version 300 es\nprecision highp float;precision highp sampler2D;in vec2 v,vL,vR,vT,vB;out vec4 o;';
		var FS = {
			splat: H + 'uniform sampler2D T;uniform float asp,r;uniform vec3 c;uniform vec2 pt;void main(){vec2 d=v-pt;d.x*=asp;o=vec4(texture(T,v).xyz+exp(-dot(d,d)/r)*c,1.);}',
			adv: H + 'uniform sampler2D V,S;uniform vec2 vtx;uniform float dt,dis;void main(){vec2 c=v-dt*texture(V,v).xy*vtx;o=texture(S,c)/(1.+dis*dt);}',
			div: H + 'uniform sampler2D V;void main(){float L=texture(V,vL).x,R=texture(V,vR).x,T=texture(V,vT).y,B=texture(V,vB).y;vec2 C=texture(V,v).xy;if(vL.x<0.)L=-C.x;if(vR.x>1.)R=-C.x;if(vT.y>1.)T=-C.y;if(vB.y<0.)B=-C.y;o=vec4(.5*(R-L+T-B),0.,0.,1.);}',
			curl: H + 'uniform sampler2D V;void main(){o=vec4(.5*(texture(V,vR).y-texture(V,vL).y-texture(V,vT).x+texture(V,vB).x),0.,0.,1.);}',
			vort: H + 'uniform sampler2D V,C;uniform float k,dt;void main(){float L=texture(C,vL).x,R=texture(C,vR).x,T=texture(C,vT).x,B=texture(C,vB).x,M=texture(C,v).x;vec2 f=.5*vec2(abs(T)-abs(B),abs(R)-abs(L));f/=length(f)+1e-4;f*=k*M;f.y*=-1.;o=vec4(clamp(texture(V,v).xy+f*dt,-1000.,1000.),0.,1.);}',
			pres: H + 'uniform sampler2D P,D;void main(){o=vec4((texture(P,vL).x+texture(P,vR).x+texture(P,vT).x+texture(P,vB).x-texture(D,v).x)*.25,0.,0.,1.);}',
			grad: H + 'uniform sampler2D P,V;void main(){vec2 u=texture(V,v).xy-vec2(texture(P,vR).x-texture(P,vL).x,texture(P,vT).x-texture(P,vB).x);o=vec4(u,0.,1.);}',
			clr: H + 'uniform sampler2D T;uniform float k;void main(){o=k*texture(T,v);}',
			show: H + 'uniform sampler2D T;uniform vec3 a,b;uniform float cap,gr;float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}void main(){float d=texture(T,v).x;float n=h(floor(gl_FragCoord.xy/1.6));float m=h(floor(gl_FragCoord.xy/5.)+7.);float al=smoothstep(.02,.9,d);al*=mix(1.-gr,1.,n)*mix(1.-gr*.4,1.,m);al=clamp(al*1.02,0.,cap);vec3 col=mix(b,a,smoothstep(.2,1.3,d));o=vec4(col*al,al);}'
		};
		// Shaders: linked together, then waited for (in the background where the browser can), so setting up never
		// holds the page in one long task.
		var bad = false, par = gl.getExtension('KHR_parallel_shader_compile'), list = [], P = {};
		function sh(t, src) { var x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); return x; }
		var vs = sh(gl.VERTEX_SHADER, VS);
		Object.keys(FS).forEach(function (n) {
			var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS[n])); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr);
			list.push([n, pr]);
		});
		function finish() {
			list.forEach(function (e) {
				var pr = e[1];
				if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { bad = true; return; }
				var u = {}, c = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS) || 0;
				for (var i = 0; i < c; i++) { var nm = gl.getActiveUniform(pr, i).name; u[nm] = gl.getUniformLocation(pr, nm); }
				P[e[0]] = { p: pr, u: u };
			});
			if (bad) { cv.classList.add('is-off'); return; }
			setTimeout(rest, 0);
		}
		(function wait() {
			if (!par || list.every(function (e) { return gl.getProgramParameter(e[1], par.COMPLETION_STATUS_KHR); })) { setTimeout(finish, 0); }
			else { setTimeout(wait, 40); }
		})();

		function rest() {
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
		gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.enableVertexAttribArray(0);

		var made = [];
		function fbo(w, h) {
			var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
			var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
			gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT);
			made.push(t, f);
			return { t: t, f: f, w: w, h: h, tx: [1 / w, 1 / h] };
		}
		function dbl(w, h) { var a = fbo(w, h), b = fbo(w, h); return { r: a, w: b, swap: function () { var x = this.r; this.r = this.w; this.w = x; } }; }
		var asp, vel, dye, dv, cu, pr, W0 = 0, H0 = 0;
		function size() {
			made.forEach(function (x) { if (gl.isTexture(x)) { gl.deleteTexture(x); } else { gl.deleteFramebuffer(x); } });
			made = [];
			var dpr = Math.min(1.5, devicePixelRatio || 1);
			W0 = box.clientWidth; H0 = box.clientHeight;
			cv.width = Math.max(2, Math.min(4096, Math.round(W0 * dpr))); cv.height = Math.max(2, Math.min(4096, Math.round(H0 * dpr)));
			asp = cv.width / cv.height;
			// a very tall or wide section keeps the long side at 2.5x the grid, so it never builds a huge texture
			function rs(n) { return asp > 1 ? [Math.round(n * Math.min(asp, 2.5)), n] : [n, Math.round(n / Math.max(asp, 0.4))]; }
			var s = rs(SIM), d = rs(DYE); vel = dbl(s[0], s[1]); dye = dbl(d[0], d[1]); dv = fbo(s[0], s[1]); cu = fbo(s[0], s[1]); pr = dbl(s[0], s[1]);
		}
		size();
		function tex(u, i, t) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, i); }
		function run(n, target, set) {
			var q = P[n]; gl.useProgram(q.p); var tw = target ? target.w : cv.width, th = target ? target.h : cv.height;
			gl.uniform2f(q.u.tx, target ? target.tx[0] : 1 / tw, target ? target.tx[1] : 1 / th); set(q.u);
			gl.viewport(0, 0, tw, th); gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.f : null); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		}
		function splat(x, y, dx, dy, amt, r) {
			run('splat', vel.w, function (u) { tex(u.T, 0, vel.r.t); gl.uniform1f(u.asp, asp); gl.uniform2f(u.pt, x, y); gl.uniform3f(u.c, dx, dy, 0); gl.uniform1f(u.r, r / 100); }); vel.swap();
			run('splat', dye.w, function (u) { tex(u.T, 0, dye.r.t); gl.uniform1f(u.asp, asp); gl.uniform2f(u.pt, x, y); gl.uniform3f(u.c, amt, 0, 0); gl.uniform1f(u.r, r / 100); }); dye.swap();
		}
		function step(dt) {
			run('curl', cu, function (u) { tex(u.V, 0, vel.r.t); });
			run('vort', vel.w, function (u) { tex(u.V, 0, vel.r.t); tex(u.C, 1, cu.t); gl.uniform1f(u.k, 26); gl.uniform1f(u.dt, dt); }); vel.swap();
			run('div', dv, function (u) { tex(u.V, 0, vel.r.t); });
			run('clr', pr.w, function (u) { tex(u.T, 0, pr.r.t); gl.uniform1f(u.k, 0.8); }); pr.swap();
			for (var i = 0; i < 22; i++) { run('pres', pr.w, function (u) { tex(u.P, 0, pr.r.t); tex(u.D, 1, dv.t); }); pr.swap(); }
			run('grad', vel.w, function (u) { tex(u.P, 0, pr.r.t); tex(u.V, 1, vel.r.t); }); vel.swap();
			run('adv', vel.w, function (u) { tex(u.V, 0, vel.r.t); tex(u.S, 1, vel.r.t); gl.uniform2f(u.vtx, vel.r.tx[0], vel.r.tx[1]); gl.uniform1f(u.dt, dt); gl.uniform1f(u.dis, 0.15); }); vel.swap();
			run('adv', dye.w, function (u) { tex(u.V, 0, vel.r.t); tex(u.S, 1, dye.r.t); gl.uniform2f(u.vtx, vel.r.tx[0], vel.r.tx[1]); gl.uniform1f(u.dt, dt); gl.uniform1f(u.dis, o.fade); }); dye.swap();
		}
		function draw() {
			gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT);
			run('show', null, function (u) { tex(u.T, 0, dye.r.t); gl.uniform3f(u.a, A[0], A[1], A[2]); gl.uniform3f(u.b, B[0], B[1], B[2]); gl.uniform1f(u.cap, o.opacity); gl.uniform1f(u.gr, o.grain); });
			gl.disable(gl.BLEND);
		}
		function bloom(n, f) {
			place();
			for (var i = 0; i < n; i++) {
				var a = i / n * 6.283 + Math.random() * 0.5, rr = 0.02 + Math.random() * 0.05;
				splat(bx + Math.cos(a) * rr * k, by + Math.sin(a) * rr * asp * k, Math.cos(a + 1.2) * f * k, Math.sin(a + 1.2) * f * k, 1.4 * k, (0.35 + Math.random() * 0.3) * k);
			}
		}

		var started = false, mx = -1, my = -1, last = performance.now(), live = false, nextAmb = last + 2600, ticking = false;
		if (o.pointer && !reduce) {
			box.addEventListener('pointermove', function (e) {
				if (!live) { return; }
				var r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = 1 - (e.clientY - r.top) / r.height;
				if (mx >= 0) { var dx = (x - mx) * 5200, dy = (y - my) * 5200; if (Math.abs(dx) + Math.abs(dy) > 4) { splat(x, y, dx, dy, 0.22, 0.07); } }
				mx = x; my = y;
			}, { passive: true });
			box.addEventListener('pointerleave', function () { mx = -1; });
		}
		function loop(t) {
			if (!live || reduce) { ticking = false; return; }
			var dt = Math.min(0.025, Math.max(0, (t - last) / 1000)); last = t;
			if (o.drift && t > nextAmb) {
				nextAmb = t + 3200 + Math.random() * 2400;
				var a = Math.random() * 6.283;
				splat(0.25 + Math.random() * 0.5, 0.35 + Math.random() * 0.35, Math.cos(a) * 420, Math.sin(a) * 260, 0.9, 0.45);
			}
			step(dt); draw();
			requestAnimationFrame(loop);
		}
		function settle() { for (var i = 0; i < 40; i++) { step(0.016); } draw(); }
		new IntersectionObserver(function (es) {
			live = es[es.length - 1].isIntersecting;
			if (live && !started) {
				started = true;
				if (o.bloom) { bloom(7, 700); }
				if (reduce) { settle(); }
			}
			if (live && !ticking && !reduce) { ticking = true; last = performance.now(); requestAnimationFrame(loop); }
		}).observe(box);

		if (window.ResizeObserver) {
			new ResizeObserver(function () {
				if (Math.abs(box.clientWidth - W0) > 80 || Math.abs(box.clientHeight - H0) > 80) {
					size();
					if (started && o.bloom) { bloom(5, 500); }
					if (reduce) { settle(); }
				}
			}).observe(box);
		}
		}
	}

	// After the page has loaded and the browser is idle: the ink is decoration, so it never competes with the page.
	function later(fn) {
		function go() { if (window.requestIdleCallback) { requestIdleCallback(fn, { timeout: 1200 }); } else { setTimeout(fn, 200); } }
		if (document.readyState === 'complete') { go(); } else { addEventListener('load', go, { once: true }); }
	}
		function boot(root) {
		var list = (root || document).querySelectorAll('.sc-ink[data-ink]');
		for (var i = 0; i < list.length; i++) { later(setup.bind(null, list[i])); }
	}
	window.UPWInkSmoke = { boot: boot };
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', function () { boot(); }); } else { boot(); }
})();
