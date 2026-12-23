/**
 * Brush Stroke — a brush travels along a path and leaves ink behind it.
 *
 * Each `.sc-brush[data-brush]` gets a canvas laid over its box. The stroke is worked out once: the path
 * (a circle round the words, an underline, a flourish, or the first line of the person's own SVG) is
 * sampled every ~2 px, and the ink is a bundle of bristles that follow it side by side. The brush presses
 * in at the start and lifts at the end, so the stroke is thin, then full, then tapers; with "dryness" the
 * bristles run out of ink and leave streaks, more towards the end and at the edges.
 *
 * The ink is drawn as the brush moves: each frame adds only the new piece of every bristle, so where the
 * path crosses itself the later ink lies over the earlier ink, as with a real brush. Going back (with the
 * scroll) redraws from the start. The brush picture is placed with its tip on the point being painted.
 *
 * Rides the shared frame scheduler (window.upwAnimRaf) and the in-view helper (window.upwInView). With
 * reduced motion the finished stroke is shown and the brush is not.
 */
(function () {
	'use strict';

	var cfg = window.upwBrushCfg || {};
	var NS = 'http://www.w3.org/2000/svg';

	function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
	function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
	function reduced() {
		if (cfg.reducedMotion === false) { return false; }
		if (typeof window.upwReduceMotion === 'function') { return window.upwReduceMotion(); }
		return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
	}

	/* A small seeded random and a smooth 1D value noise. */
	function rng(seed) {
		var s = (seed >>> 0) || 1;
		return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
	}
	function noise(x, seed) {
		var i = Math.floor(x), f = x - i;
		var h = function (n) { var v = Math.sin((n + seed * 7.13) * 127.1) * 43758.5453; return v - Math.floor(v); };
		var u = f * f * (3 - 2 * f);
		return h(i) * (1 - u) + h(i + 1) * u;
	}

	/* ---------- Paths, in a 0-1 box (x right, y down) ---------- */

	function circlePath(r) {
		// A hand-drawn loop: it starts at the upper right, goes round anticlockwise a little more than once,
		// and comes in slightly on the second pass so the tail runs inside the start.
		var pts = [], turns = 1.12, n = 240, a0 = -0.55, tilt = -0.05;
		var wob = r() * 6.28;
		for (var i = 0; i <= n; i++) {
			var t = i / n, a = a0 - t * turns * 6.2832;
			var k = 1 + 0.035 * Math.sin(3 * a + wob) - 0.07 * smooth(0.75, 1, t);
			var x = 0.5 * Math.cos(a) * k, y = 0.5 * Math.sin(a) * k;
			pts.push([0.5 + x * Math.cos(tilt) - y * Math.sin(tilt), 0.5 + x * Math.sin(tilt) + y * Math.cos(tilt)]);
		}
		return pts;
	}
	function bezier(p0, p1, p2, p3, n) {
		var pts = [];
		for (var i = 0; i <= n; i++) {
			var t = i / n, u = 1 - t;
			pts.push([
				u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
				u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]
			]);
		}
		return pts;
	}
	function underlinePath() {
		// A swoosh: in low at the left, a long gentle sweep, out with a flick upwards at the right.
		return bezier([0.01, 0.42], [0.3, 0.95], [0.68, 0.55], [0.99, 0.12], 160);
	}
	function signaturePath() {
		// Cursive loops along the line, then a long swash back underneath.
		var pts = [], n = 320, i, t;
		for (i = 0; i <= n; i++) {
			t = i / n;
			var env = Math.sin(Math.PI * clamp(t * 1.05, 0, 1));
			pts.push([0.04 + 0.7 * t - 0.075 * Math.sin(t * 6.2832 * 3), 0.4 - 0.3 * env * Math.cos(t * 6.2832 * 3) + 0.08 * t]);
		}
		var last = pts[pts.length - 1];
		return pts.concat(bezier(last, [0.95, 0.75], [0.6, 0.98], [0.08, 0.86], 140).slice(1));
	}

	/* The first line / path / polyline of the person's SVG, as points in its own box, and the box. */
	function ownPath(holder) {
		var svg = holder && holder.querySelector('svg');
		if (!svg) { return null; }
		var src = svg.querySelector('path, polyline, polygon, line, ellipse, circle, rect');
		if (!src) { return null; }
		var tmp = document.createElementNS(NS, 'svg');
		tmp.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden;visibility:hidden');
		var vb = svg.getAttribute('viewBox');
		if (vb) { tmp.setAttribute('viewBox', vb); }
		var el = src.cloneNode(false);
		tmp.appendChild(el);
		document.body.appendChild(tmp);
		var pts = [];
		try {
			var len = el.getTotalLength(), n = Math.max(60, Math.min(900, Math.round(len / 2)));
			for (var i = 0; i <= n; i++) { var p = el.getPointAtLength(len * i / n); pts.push([p.x, p.y]); }
		} catch (e) { pts = []; }
		tmp.remove();
		if (pts.length < 2) { return null; }
		var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
		pts.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
		var w = Math.max(1e-6, x1 - x0), h = Math.max(1e-6, y1 - y0);
		return { pts: pts.map(function (p) { return [(p[0] - x0) / w, (p[1] - y0) / h]; }), aspect: w / h };
	}

	/* ---------- The bundled brush: a picture drawn tilted, tip at the lower left ---------- */

	var TIP = [30 / 240, 345 / 360];
	function brushSvg() {
		return '<svg xmlns="' + NS + '" viewBox="0 0 240 360" aria-hidden="true" focusable="false">' +
			'<g transform="translate(30 345) rotate(30)">' +
			'<path d="M-9 -92 C-11 -160 -14 -250 -11 -322 Q0 -334 11 -322 C14 -250 11 -160 9 -92 Z" fill="#3a2a1e"/>' +
			'<path d="M-4 -100 C-5 -170 -7 -250 -5 -318" stroke="#7a5a40" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>' +
			'<rect x="-13" y="-96" width="26" height="36" rx="3" fill="#b9bec6"/>' +
			'<path d="M-13 -86 H13 M-13 -72 H13" stroke="#8b919a" stroke-width="2"/>' +
			'<path d="M-12 -61 C-14 -40 -7 -16 0 0 C7 -16 14 -40 12 -61 Z" fill="#e8d8b6"/>' +
			'<path d="M-11.5 -40 C-9 -24 -4 -10 0 0 C4 -10 9 -24 11.5 -40 Q0 -34 -11.5 -40 Z" fill="var(--brush-ink, #1c1e22)"/>' +
			'</g></svg>';
	}

	/* ---------- One element ---------- */

	function Stroke(el) {
		this.el = el;
		try { this.o = JSON.parse(el.getAttribute('data-brush') || '{}'); } catch (e) { this.o = {}; }
		this.box = el.querySelector('.sc-brush__box');
		this.words = el.querySelector('.sc-brush__words');
		this.p = 0;          // how far the brush has gone, 0-1
		this.drawn = 0;      // how many points of the stroke are on the canvas
		this.ready = false;
		var o = this.o;
		if (o.path === 'own') { this.own = ownPath(el.querySelector('.sc-brush__shape')); }
		if (!this.own && o.path === 'own') { o.path = 'circle'; }
		var r = rng((+o.seed || 7) * 9973 + 1);
		this.norm = this.own ? this.own.pts : o.path === 'underline' ? underlinePath() : o.path === 'signature' ? signaturePath() : circlePath(r);
		if (!this.words && this.box) {
			var aspect = this.own ? clamp(this.own.aspect, 0.3, 5) : o.path === 'circle' ? 1.6 : o.path === 'underline' ? 5 : 2.6;
			this.box.style.aspectRatio = String(aspect);
		}

		this.cv = document.createElement('canvas');
		this.cv.className = 'sc-brush__ink';
		this.cv.setAttribute('aria-hidden', 'true');
		this.box.appendChild(this.cv);
		this.ctx = this.cv.getContext('2d');

		if (o.brush !== false && !reduced()) {
			this.tool = document.createElement('span');
			this.tool.className = 'sc-brush__tool';
			this.tool.setAttribute('aria-hidden', 'true');
			if (o.img) {
				var im = new Image();
				im.alt = '';
				im.decoding = 'async';
				im.src = o.img;
				this.tool.appendChild(im);
				this.tip = o.tip || [0.12, 0.96];
				var self = this;
				im.onload = function () { self.ratio = im.naturalWidth / Math.max(1, im.naturalHeight); self.layoutTool(); };
				this.ratio = 0.667;
			} else {
				this.tool.innerHTML = brushSvg();
				this.tip = TIP;
				this.ratio = 240 / 360;
			}
			this.box.appendChild(this.tool);
		}
	}

	/* Works out the stroke in element pixels: the path's points, its bristles and where each runs dry. */
	Stroke.prototype.layout = function () {
		var o = this.o, b = this.box.getBoundingClientRect();
		if (b.width < 2 || b.height < 2) { return false; }
		var T = Math.max(2, +o.thick || 18) * clamp((window.innerWidth || 1200) / 900, 0.6, 1); // a little thinner on phones
		var wr = this.words ? this.wordsRect(b) : { l: 0, t: 0, w: b.width, h: b.height };
		// Where the path sits, in box pixels.
		var R;
		if (o.path === 'signature') { T *= 0.6; } // a flourish is written with the tip
		if (!this.words) {
			var m = T * 0.8;
			R = { l: m, t: m, w: b.width - 2 * m, h: b.height - 2 * m };
		} else if (o.path === 'underline') {
			R = { l: wr.l - wr.w * 0.03, t: wr.t + wr.h * 0.78, w: wr.w * 1.06, h: Math.max(T * 2, wr.h * 0.42) };
		} else if (o.path === 'signature') {
			R = { l: wr.l - wr.w * 0.08, t: wr.t + wr.h * 0.98, w: wr.w * 1.16, h: Math.max(T * 4, wr.h * 0.9) };
		} else {
			var px = Math.max(wr.w * 0.1, wr.h * 0.45, T * 1.5), py = Math.max(wr.h * 0.38, T * 1.2);
			R = { l: wr.l - px, t: wr.t - py, w: wr.w + 2 * px, h: wr.h + 2 * py };
		}
		// The canvas covers the path and the ink's width round it.
		var pad = T * 1.5 + 4;
		var cl = R.l - pad, ct = R.t - pad, cw = R.w + 2 * pad, ch = R.h + 2 * pad;
		var dpr = Math.min(2, window.devicePixelRatio || 1);
		var s = this.cv.style;
		s.left = cl + 'px'; s.top = ct + 'px'; s.width = cw + 'px'; s.height = ch + 'px';
		this.cv.width = Math.max(2, Math.round(cw * dpr));
		this.cv.height = Math.max(2, Math.round(ch * dpr));
		this.scale = dpr;
		this.off = [cl, ct];

		// Resample the path evenly, every ~1.5 px.
		var raw = this.norm.map(function (p) { return [R.l + p[0] * R.w - cl, R.t + p[1] * R.h - ct]; });
		var acc = [0], i;
		for (i = 1; i < raw.length; i++) { acc.push(acc[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1])); }
		var L = acc[acc.length - 1] || 1, M = Math.max(40, Math.min(3000, Math.round(L / 1.5)));
		var pts = [], j = 0;
		for (i = 0; i <= M; i++) {
			var d = L * i / M;
			while (j < acc.length - 2 && acc[j + 1] < d) { j++; }
			var f = (d - acc[j]) / Math.max(1e-6, acc[j + 1] - acc[j]);
			pts.push([raw[j][0] + (raw[j + 1][0] - raw[j][0]) * f, raw[j][1] + (raw[j + 1][1] - raw[j][1]) * f]);
		}
		this.pts = pts;
		this.len = L;

		// The bristles: each follows the path at its own place across the brush.
		var N = clamp(Math.round(T / 1.4), 6, 44), r = rng((+o.seed || 7) * 31 + 5), dry = clamp(+o.dry || 0, 0, 1);
		var bx = new Float32Array(N * (M + 1) * 2), on = new Uint8Array(N * (M + 1));
		var nrm = [];
		for (i = 0; i <= M; i++) {
			var a = pts[Math.max(0, i - 2)], c = pts[Math.min(M, i + 2)], dx = c[0] - a[0], dy = c[1] - a[1], dl = Math.hypot(dx, dy) || 1;
			nrm.push([-dy / dl, dx / dl]);
		}
		// The brush is held at a slant, so it paints wide across that slant and narrower along it,
		// the thick-and-thin of a real brush.
		var cal = [], SL = -0.75;
		for (i = 0; i <= M; i++) {
			var th = Math.atan2(nrm[i][0], -nrm[i][1]);
			cal.push(0.5 + 0.5 * Math.abs(Math.sin(th - SL)));
		}
		for (i = 1; i <= M; i++) { cal[i] = cal[i - 1] + (cal[i] - cal[i - 1]) * 0.08; }
		var wob = r() * 50;
		for (var k = 0; k < N; k++) {
			var u = ((k + 0.5) / N - 0.5), edge = Math.abs(u) * 2;
			var ks = r() * 100, rate = 1 / (24 + r() * 40), thirst = 0.55 + r() * 0.9, js = r() * 100;
			for (i = 0; i <= M; i++) {
				var t = i / M;
				// Pressure: a firm press at the start, full in the middle, a long lift at the end.
				var pr = (0.5 + 0.5 * smooth(0, 0.05, t)) * (1 - 0.85 * smooth(0.72, 1, t)) * (1 + 0.08 * Math.sin(t * 9 + wob));
				// Each bristle drifts a little across the brush, which leaves the fine streaks.
				var uu = u + (noise(i * 0.02 + js, k + 3) - 0.5) * (1.4 / N);
				var off = uu * T * pr * cal[i];
				var q = (k * (M + 1) + i) * 2;
				bx[q] = pts[i][0] + nrm[i][0] * off;
				bx[q + 1] = pts[i][1] + nrm[i][1] * off;
				// Dry streaks: the bristle skips where its noise falls under how dry it is by now. The edges
				// are always a little ragged.
				var need = dry * thirst * (0.1 + 0.9 * Math.pow(t, 1.3)) * (0.5 + 0.9 * edge) + (edge > 0.8 ? 0.12 : 0);
				on[k * (M + 1) + i] = noise(i * 1.5 * rate + ks, k) > need ? 1 : 0;
			}
		}
		this.N = N; this.M = M; this.bx = bx; this.on = on;
		this.lw = Math.max(1, (T / N) * 2.1);
		var probe = this.el.querySelector('.sc-brush__ink-colour');
		this.ink = getComputedStyle(probe || this.el).color;
		this.el.style.setProperty('--brush-ink', this.ink);
		this.drawn = 0;
		this.ctx.setTransform(1, 0, 0, 1, 0, 0);
		this.ctx.clearRect(0, 0, this.cv.width, this.cv.height);
		this.ready = true;
		this.layoutTool();
		this.size = Math.round(b.width) + 'x' + Math.round(b.height);
		return true;
	};

	Stroke.prototype.wordsRect = function (b) {
		// The words' own lines, not the full width of a heading block.
		var range = document.createRange();
		range.selectNodeContents(this.words);
		var rs = range.getClientRects(), l = Infinity, t = Infinity, r = -Infinity, bt = -Infinity;
		for (var i = 0; i < rs.length; i++) {
			if (rs[i].width < 1) { continue; }
			l = Math.min(l, rs[i].left); t = Math.min(t, rs[i].top); r = Math.max(r, rs[i].right); bt = Math.max(bt, rs[i].bottom);
		}
		if (!isFinite(l)) { var w = this.words.getBoundingClientRect(); l = w.left; t = w.top; r = w.right; bt = w.bottom; }
		return { l: l - b.left, t: t - b.top, w: r - l, h: bt - t };
	};

	Stroke.prototype.layoutTool = function () {
		if (!this.tool || !this.box) { return; }
		var bw = this.box.getBoundingClientRect().width || 300;
		var h = Math.min(+this.o.size || 150, Math.max(60, bw * 0.45));
		this.th = h; this.tw = h * (this.ratio || 0.667);
		this.tool.style.width = this.tw + 'px';
		this.tool.style.height = this.th + 'px';
		this.tool.style.transformOrigin = (this.tip[0] * 100) + '% ' + (this.tip[1] * 100) + '%';
	};

	/* Puts the ink on the canvas up to point `to`: only the new piece, or from the start when going back. */
	Stroke.prototype.paintTo = function (to) {
		var c = this.ctx, M = this.M, N = this.N, from = this.drawn;
		if (to === from) { return; }
		c.setTransform(this.scale, 0, 0, this.scale, 0, 0);
		if (to < from) { c.clearRect(0, 0, this.cv.width, this.cv.height); from = 0; }
		c.strokeStyle = this.ink;
		c.lineWidth = this.lw;
		c.lineCap = 'round';
		c.lineJoin = 'round';
		c.beginPath();
		var start = Math.max(0, from - 1);
		for (var k = 0; k < N; k++) {
			var row = k * (M + 1), pen = false;
			for (var i = start + 1; i <= to; i++) {
				if (this.on[row + i] && this.on[row + i - 1]) {
					var q = (row + i) * 2;
					if (!pen) { var p0 = (row + i - 1) * 2; c.moveTo(this.bx[p0], this.bx[p0 + 1]); pen = true; }
					c.lineTo(this.bx[q], this.bx[q + 1]);
				} else { pen = false; }
			}
		}
		c.stroke();
		this.drawn = to;
	};

	/* Shows the stroke `p` of the way along (0-1); `lift` 0-1 takes the brush away after the end. */
	Stroke.prototype.show = function (p, lift) {
		if (!this.ready) { return; }
		p = clamp(p, 0, 1);
		this.p = p;
		this.paintTo(Math.round(p * this.M));
		if (!this.tool) { return; }
		var i = Math.round(p * this.M), pt = this.pts[i];
		var a = this.pts[Math.max(0, i - 6)], b = this.pts[Math.min(this.M, i + 6)];
		var lean = clamp((b[0] - a[0]) / 12, -1, 1) * 7; // it leans a little the way it is moving
		var x = this.off[0] + pt[0] - this.tip[0] * this.tw, y = this.off[1] + pt[1] - this.tip[1] * this.th;
		var inn = this.mode === 'scroll' ? smooth(0, 0.03, p) : smooth(0, 1, this.enter == null ? 1 : this.enter);
		var up = (1 - inn) * 28 + (lift || 0) * 40, show = inn * (1 - (lift || 0));
		if (this.mode === 'scroll' && p >= 1) { show = 0; }
		this.tool.style.opacity = String(show);
		this.tool.style.transform = 'translate(' + (x + up * 0.6) + 'px,' + (y - up) + 'px) rotate(' + lean + 'deg)';
	};

	Stroke.prototype.finish = function () {
		this.paintTo(this.M);
		if (this.tool) { this.tool.style.opacity = '0'; }
	};

	/* ---------- Start ---------- */

	function scrollP(el) {
		if (typeof window.upwScrollProgress === 'function') {
			// Starts as it rises past the bottom fifth of the screen, done by the middle.
			var r = el.getBoundingClientRect(), vh = window.innerHeight || 1;
			return clamp((vh * 0.85 - (r.top + r.height / 2)) / (vh * 0.4), 0, 1);
		}
		return 1;
	}

	function start(el) {
		if (el.__upwBrush) { return; }
		var s = new Stroke(el);
		el.__upwBrush = s;
		if (!s.box) { return; }
		s.mode = s.o.trigger === 'scroll' ? 'scroll' : 'arrival';
		var calm = reduced(), raf = window.upwAnimRaf;
		var go = function () {
			if (!s.layout()) { return false; }
			if (calm || !raf) { s.finish(); return true; }
			return true;
		};
		var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
		fonts.then(function () {
			if (!go() || calm || !raf) {
				if (!s.ready) { setTimeout(function () { if (s.layout()) { s.finish(); } }, 400); }
				return;
			}
			if (window.ResizeObserver) {
				var ro = new ResizeObserver(function () {
					var b = s.box.getBoundingClientRect(), key = Math.round(b.width) + 'x' + Math.round(b.height);
					if (key !== s.size && s.layout()) { var p = s.p; s.drawn = 0; s.show(p, s.done ? 1 : 0); }
				});
				ro.observe(s.box);
			}
			if (s.mode === 'scroll') {
				raf.add(function () {
					if (!el.isConnected) { return false; }
					var p = scrollP(el);
					if (p !== s.p || s.drawn === 0) { s.show(p, 0); }
				});
				return;
			}
			var t0 = null, D = (+s.o.duration || 1.6) * 1000, W = (+s.o.delay || 0) * 1000;
			var play = function () {
				var begin = performance.now() + W;
				raf.add(function (now) {
					if (!el.isConnected) { return false; }
					var e = (now - begin + 260) / 260; // the brush comes down just before the stroke starts
					s.enter = clamp(e, 0, 1);
					var t = (now - begin) / D;
					if (t < 0) { if (e > 0) { s.show(0, 0); } return; }
					var ease = t < 1 ? (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2) : 1;
					ease = 0.15 * t + 0.85 * ease; // mostly steady, a little slower at both ends
					var lift = clamp((now - begin - D) / 420, 0, 1);
					s.show(Math.min(1, ease), lift);
					if (lift >= 1) { s.done = true; if (s.tool) { s.tool.style.opacity = '0'; } return false; }
				});
			};
			if (typeof window.upwInView === 'function') {
				window.upwInView(el, function () { if (t0 === null) { t0 = 1; play(); } }, { threshold: 0.5, once: true });
			} else { play(); }
		});
	}

	function init(root) {
		(root || document).querySelectorAll('.sc-brush[data-brush]').forEach(start);
	}
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', function () { init(); }); } else { init(); }
	// The Live Editor and the page builder re-render elements: pick up new ones.
	if (window.MutationObserver) {
		var later = 0;
		new MutationObserver(function (list) {
			if (later) { return; }
			for (var i = 0; i < list.length; i++) {
				if (list[i].addedNodes.length) { later = setTimeout(function () { later = 0; init(); }, 120); return; }
			}
		}).observe(document.documentElement, { childList: true, subtree: true });
	}
})();
