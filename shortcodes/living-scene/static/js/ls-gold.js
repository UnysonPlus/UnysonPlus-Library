/**
 * Living Scene — a picture made of light: golden dots that drift, then gather into a picture (a face, a logo), hold
 * it a while, and let go again.
 *
 * The picture is any image with a see-through or dark background (a cut-out face, a logo). It is read once into a
 * grid: each dot takes a place in it, chosen more often where the picture is bright, and shines brighter there, so the
 * dots draw its light and shade. Drawn in the scene's top layer with additive light.
 *   The cycle: the dots drift as dust (a slow swirling current), gather (each with its own small delay, on a spring
 *   that settles), hold the picture (breathing a little, each dot twinkling), and let go with a soft outward puff.
 *   "Gather once" holds the picture for good after the first gathering.
 *   The pointer pushes dots aside (they spring back into the picture) or, with "Follow", draws the drifting dust; a
 *   click blows a hole that closes again.
 * While it is held, the picture's own light glows in faintly under the dots, so the face reads at a glance.
 * Phones get about 60% as many dots. "How many" 5 = 2400 dots.
 */
(function () {
	'use strict';
	var LS = window.upwLiving;
	if (!LS || !LS.define) { return; }

	function hexRgb(h, d) {
		var m = /^#?([0-9a-f]{6})$/i.exec(h || '');
		if (!m) { return d; }
		var v = parseInt(m[1], 16);
		return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
	}
	function sstep(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

	// One soft dot: a near-white core in the dot's colour and a wide glow. Drawn once at 32px and scaled.
	function sprite(c) {
		var cv = document.createElement('canvas'); cv.width = cv.height = 32;
		var x = cv.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
		var core = [Math.min(255, c[0] + 70), Math.min(255, c[1] + 70), Math.min(255, c[2] + 70)];
		g.addColorStop(0, 'rgba(' + core.join(',') + ',1)');
		g.addColorStop(0.18, 'rgba(' + c.join(',') + ',.9)');
		g.addColorStop(0.45, 'rgba(' + c.join(',') + ',.22)');
		g.addColorStop(1, 'rgba(' + c.join(',') + ',0)');
		x.fillStyle = g; x.fillRect(0, 0, 32, 32);
		return cv;
	}

	// Reads the picture into weighted places. A photo (or a light picture on a see-through background) is read by its
	// light: brightness times opacity, so its dark background weighs nothing and its shading shows. A see-through
	// picture that is mostly dark (a black logo) is read by its shape instead: every visible part gets dots. The "read"
	// setting ('light' | 'shape') overrides the guess.
	function readShape(img, read) {
		var GH = 240, GW = Math.max(8, Math.round(GH * img.naturalWidth / Math.max(1, img.naturalHeight)));
		if (GW > 400) { GW = 400; GH = Math.max(8, Math.round(GW * img.naturalHeight / img.naturalWidth)); }
		var cv = document.createElement('canvas'); cv.width = GW; cv.height = GH;
		var x = cv.getContext('2d');
		x.drawImage(img, 0, 0, GW, GH);
		var d = x.getImageData(0, 0, GW, GH).data, w = [], pts = [], sum = 0, max = 0, clear = 0, seen = 0, lsum = 0, i, p;
		for (i = 0, p = 0; i < GW * GH; i++, p += 4) {
			if (d[p + 3] < 200) { clear++; } else { seen++; lsum += (0.3 * d[p] + 0.59 * d[p + 1] + 0.11 * d[p + 2]) / 255; }
		}
		var byShape = read === 'shape' || (read !== 'light' && clear > GW * GH * 0.05 && seen > 0 && lsum / seen < 0.35);
		for (i = 0, p = 0; i < GW * GH; i++, p += 4) {
			var l = (0.3 * d[p] + 0.59 * d[p + 1] + 0.11 * d[p + 2]) / 255, al = d[p + 3] / 255;
			var v = byShape ? al * (0.75 + 0.25 * (1 - l)) : Math.pow(l, 0.9) * al;
			if (v > max) { max = v; }
			if (v > 0.02) { pts.push(i); w.push(v); }
		}
		var cum = new Float32Array(w.length);
		for (var j = 0; j < w.length; j++) { sum += w[j]; cum[j] = sum; }
		return { gw: GW, gh: GH, pts: pts, w: w, cum: cum, sum: sum, max: max || 1, byShape: byShape };
	}

	// The picture in the dots' colour, small (scaled up it blurs into a soft glow), for the light under the dots while
	// it is held.
	function tinted(img, c, byShape) {
		var h = Math.min(70, img.naturalHeight), w = Math.round(h * img.naturalWidth / Math.max(1, img.naturalHeight));
		var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
		var x = cv.getContext('2d');
		x.drawImage(img, 0, 0, w, h);
		if (byShape) { x.globalCompositeOperation = 'source-in'; x.fillStyle = 'rgb(' + c.join(',') + ')'; x.fillRect(0, 0, w, h); return cv; }
		x.globalCompositeOperation = 'multiply'; x.fillStyle = 'rgb(' + c.join(',') + ')'; x.fillRect(0, 0, w, h);
		x.globalCompositeOperation = 'destination-in'; x.drawImage(img, 0, 0, w, h);
		return cv;
	}

	LS.define('gold', function (scene, o) {
		var rnd = scene.rand, col = hexRgb(o.colour, [242, 196, 107]), spr = sprite(col);
		var n = Math.round(2400 * (o.count || 5) / 5 * (scene.mobile ? 0.6 : 1));
		n = Math.max(200, Math.min(4800, n));
		var size = o.size || 1, speed = o.speed || 1, once = o.cycle === 'once';
		var cx = o.x == null ? 0.5 : o.x, cy = o.y == null ? 0.5 : o.y, hf = o.height || 0.8;
		var shape = null, glowPic = null, held = 0, dots = [];
		// Seconds: the first drift is short so the picture forms soon after the scene shows.
		var DRIFT = 4.5, FIRST = 1.4, GATHER = 2.8, HOLD = 5, LET = 1.4, LOOP = DRIFT + GATHER + HOLD + LET;
		var clock = 0, lastPhase = '';
		function us() { return Math.max(0.7, Math.min(1.5, scene.unit / 160)) * size; }
		function react() { return (scene.cfg.pointer || {}).reaction || 'flee'; }

		for (var i = 0; i < n; i++) {
			dots.push({ x: rnd() * (scene.W || 800), y: rnd() * (scene.H || 500), vx: 0, vy: 0, tu: 0.5, tv: 0.5, b: 0.5,
				z: 0.4 + rnd() * 0.6, ph: rnd() * 6.283, tw: 0.6 + rnd() * 1.8, delay: rnd() * 0.9, has: false });
		}

		// Gives each dot a place in the picture.
		function assign() {
			if (!shape || !shape.pts.length) { return; }
			for (var i = 0; i < dots.length; i++) {
				var r = rnd() * shape.sum, lo = 0, hi = shape.cum.length - 1;
				while (lo < hi) { var mid = (lo + hi) >> 1; if (shape.cum[mid] < r) { lo = mid + 1; } else { hi = mid; } }
				var k = shape.pts[lo], d = dots[i];
				d.tu = ((k % shape.gw) + rnd()) / shape.gh;
				d.tv = (Math.floor(k / shape.gw) + rnd()) / shape.gh;
				d.b = Math.min(1, shape.w[lo] / shape.max);
				d.has = true;
			}
		}
		if (o.shape) {
			var img = new Image();
			if (/^https?:/i.test(o.shape) && o.shape.indexOf(location.origin) !== 0) { img.crossOrigin = 'anonymous'; }
			img.onload = function () { try { shape = readShape(img, o.read); assign(); glowPic = tinted(img, col, shape.byShape); } catch (e) { shape = null; } };
			img.src = o.shape;
		}

		// Where the picture sits: its height a share of the scene's, kept inside the width, centred on (x, y).
		function box() {
			var W = scene.W, H = scene.H, ph = H * hf, aspect = shape ? shape.gw / shape.gh : 0.7;
			if (ph * aspect > W * 0.92) { ph = W * 0.92 / aspect; }
			// A narrow scene (a phone) has no room for an off-centre picture: centre it across.
			var x = ph * aspect > W * 0.7 ? 0.5 : cx;
			return { s: ph, x0: W * x - ph * aspect / 2, y0: H * cy - ph / 2, w: ph * aspect };
		}

		// How strongly each dot is held to its place (0 drifting .. 1 in the picture), and the phase name.
		function phase() {
			if (!shape) { return { name: 'drift', at: clock }; }
			var t = clock - FIRST;
			if (t < 0) { return { name: 'drift', at: t }; }
			if (once && t >= GATHER) { return { name: 'hold', at: t - GATHER }; }
			t = t % LOOP;
			if (t < GATHER) { return { name: 'gather', at: t }; }
			if (t < GATHER + HOLD) { return { name: 'hold', at: t - GATHER }; }
			if (t < GATHER + HOLD + LET) { return { name: 'let', at: t - GATHER - HOLD }; }
			return { name: 'drift', at: t - GATHER - HOLD - LET };
		}

		// The dots in WebGL: one call draws them all as soft points with added light (thousands of separate 2D draws
		// cost several milliseconds a frame). Its own canvas sits over the scene's top layer. null = draw in 2D instead.
		var gp = null, arr = null;
		function glPoints() {
			var top = scene.top;
			if (!top || !top.parentNode) { return null; }
			var cv = document.createElement('canvas');
			cv.className = 'sc-living__top sc-living__dots';
			var g = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
			if (!g) { return null; }
			function sh(type, src) { var o = g.createShader(type); g.shaderSource(o, src); g.compileShader(o); return g.getShaderParameter(o, g.COMPILE_STATUS) ? o : null; }
			var vs = sh(g.VERTEX_SHADER, 'attribute vec4 aD;uniform vec2 uRes;uniform float uDpr;varying float vA;void main(){vA=aD.w;gl_PointSize=aD.z*uDpr;gl_Position=vec4(aD.x/uRes.x*2.-1.,1.-aD.y/uRes.y*2.,0.,1.);}');
			var fs = sh(g.FRAGMENT_SHADER, 'precision mediump float;uniform vec3 uCol;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float gw=exp(-d*d*5.)*(1.-d*.6);float co=exp(-d*d*26.);vec3 c=uCol*gw*.95+(uCol*.55+.45)*co;gl_FragColor=vec4(c*vA,min(1.,gw*.95+co)*vA);}');
			if (!vs || !fs) { return null; }
			var pr = g.createProgram(); g.attachShader(pr, vs); g.attachShader(pr, fs); g.linkProgram(pr);
			if (!g.getProgramParameter(pr, g.LINK_STATUS)) { return null; }
			g.useProgram(pr);
			var buf = g.createBuffer(), loc = g.getAttribLocation(pr, 'aD');
			g.bindBuffer(g.ARRAY_BUFFER, buf); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 4, g.FLOAT, false, 0, 0);
			var uRes = g.getUniformLocation(pr, 'uRes'), uDpr = g.getUniformLocation(pr, 'uDpr');
			g.uniform3f(g.getUniformLocation(pr, 'uCol'), col[0] / 255, col[1] / 255, col[2] / 255);
			g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE);
			var lost = false;
			cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; gp = false; cv.remove(); }, false);
			top.parentNode.insertBefore(cv, top.nextSibling);
			return {
				paint: function (data, count) {
					if (lost) { return; }
					var W = scene.W, H = scene.H, dpr = scene.dpr, cw = Math.round(W * dpr), ch = Math.round(H * dpr);
					if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
					g.viewport(0, 0, cw, ch);
					g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
					g.uniform2f(uRes, W, H); g.uniform1f(uDpr, dpr);
					g.bufferData(g.ARRAY_BUFFER, data.subarray(0, count * 4), g.DYNAMIC_DRAW);
					g.drawArrays(g.POINTS, 0, count);
				}
			};
		}

		return {
			update: function (dt) {
				clock += dt * speed;
				var W = scene.W, H = scene.H, t = scene.t, u = us(), B = box(), ph = phase(), ptr = scene.pointer, rc = react();
				var mx = B.x0 + B.w / 2, my = B.y0 + B.s / 2;
				if (ph.name === 'let' && lastPhase !== 'let') {
					// A soft outward puff as the picture lets go.
					for (var q = 0; q < dots.length; q++) {
						var e = dots[q], ex = e.x - mx, ey = e.y - my, el = Math.sqrt(ex * ex + ey * ey) + 1;
						e.vx += ex / el * (60 + rnd() * 140) * u + (rnd() - 0.5) * 70;
						e.vy += ey / el * (60 + rnd() * 140) * u + (rnd() - 0.5) * 70 - 25;
					}
				}
				lastPhase = ph.name;
				held = ph.name === 'hold' ? Math.min(1, ph.at / 1.2) : (ph.name === 'let' ? Math.max(0, 1 - ph.at / 0.5) : 0);
				for (var i = 0; i < dots.length; i++) {
					var d = dots[i], pull = 0;
					if (d.has) {
						if (ph.name === 'gather') { pull = sstep(d.delay, d.delay + GATHER - 0.9, ph.at); }
						else if (ph.name === 'hold') { pull = 1; }
						else if (ph.name === 'let') { pull = 1 - sstep(0, 0.35, ph.at); }
					}
					// The drifting current: slow, swirling, a little upward, stronger for the dots in front.
					var fx = Math.sin(d.y * 0.006 + t * 0.35 + d.ph) * 14 + Math.cos(d.x * 0.004 - t * 0.21) * 9;
					var fy = Math.cos(d.x * 0.005 + t * 0.3 + d.ph) * 12 - 5;
					var ax = fx * d.z * (1 - pull), ay = fy * d.z * (1 - pull);
					if (pull > 0) {
						var br = 1 + 0.012 * Math.sin(t * 1.3);
						var tx = mx + (B.x0 + d.tu * B.s - mx) * br + Math.sin(t * d.tw + d.ph) * 0.6 * u;
						var ty = my + (B.y0 + d.tv * B.s - my) * br + Math.cos(t * d.tw * 0.8 + d.ph) * 0.6 * u;
						var K = 40 * pull;
						ax += (tx - d.x) * K - d.vx * 9 * pull;
						ay += (ty - d.y) * K - d.vy * 9 * pull;
					} else {
						ax -= d.vx * 0.6; ay -= d.vy * 0.6;
						// Keep the dust in the scene: a soft push back near the edges.
						var m = Math.min(W, H) * 0.04;
						if (d.x < m) { ax += (m - d.x) * 3; } else if (d.x > W - m) { ax -= (d.x - W + m) * 3; }
						if (d.y < m) { ay += (m - d.y) * 3; } else if (d.y > H - m) { ay -= (d.y - H + m) * 3; }
					}
					if (ptr.on && rc !== 'ignore') {
						var px = d.x - ptr.x, py = d.y - ptr.y, pd2 = px * px + py * py, R = scene.unit * 0.75;
						if (rc === 'follow' && pull < 0.5) { ax -= px * 0.5; ay -= py * 0.5; }
						else if (pd2 < R * R) { var pd = Math.sqrt(pd2) + 0.01, p = 1 - pd / R; ax += px / pd * p * 2400; ay += py / pd * p * 2400; }
					}
					for (var pb = 0; pb < scene.pebbles.length; pb++) {
						var c = scene.pebbles[pb], qx = d.x - c.x, qy = d.y - c.y, qd = Math.sqrt(qx * qx + qy * qy) + 0.01;
						if (qd < scene.unit * 1.6) { var f = (1 - qd / (scene.unit * 1.6)) * 520; d.vx += qx / qd * f; d.vy += qy / qd * f; }
					}
					d.vx += ax * dt; d.vy += ay * dt;
					d.x += d.vx * dt; d.y += d.vy * dt;
					d.pull = pull;
				}
			},
			draw: function (tc) {
				var t = scene.t, u = us();
				if (glowPic && held > 0) {
					var B = box();
					tc.save();
					tc.globalCompositeOperation = 'lighter';
					tc.globalAlpha = 0.17 * held * (0.92 + 0.08 * Math.sin(t * 1.3));
					tc.imageSmoothingQuality = 'high';
					tc.drawImage(glowPic, B.x0, B.y0, B.w, B.s);
					tc.restore();
				}
				var gl = gp === null ? (gp = glPoints()) : gp, k = 0;
				if (gl) { arr = arr || new Float32Array(dots.length * 4); }
				else { tc.save(); tc.globalCompositeOperation = 'lighter'; }
				for (var i = 0; i < dots.length; i++) {
					var d = dots[i], p = d.pull || 0, tw = 0.5 + 0.5 * Math.sin(t * d.tw * 2 + d.ph);
					// Drifting: faint twinkling dust. In the picture: as bright as the picture is there.
					var a = (0.16 + 0.34 * tw) * d.z * (1 - p) + (0.18 + 0.82 * d.b) * (0.8 + 0.2 * tw) * p;
					if (a < 0.02) { continue; }
					var r = (1.4 + 2.2 * d.z) * u * (1 - p) + (0.8 + 1.3 * d.b) * u * p;
					if (gl) { arr[k++] = d.x; arr[k++] = d.y; arr[k++] = r * 4; arr[k++] = Math.min(1, a); }
					else { tc.globalAlpha = Math.min(1, a); tc.drawImage(spr, d.x - r * 2, d.y - r * 2, r * 4, r * 4); }
				}
				if (gl) { gl.paint(arr, k / 4); } else { tc.restore(); }
			},
			resize: function () {}
		};
	});
})();
