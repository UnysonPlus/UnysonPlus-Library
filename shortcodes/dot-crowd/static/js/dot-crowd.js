/**
 * Dot Crowd: a canvas of dots that light up, in a ranked and slightly clustered order, up to a percentage.
 * Modes: loop (through the stages, paused off screen and in a hidden tab), view (ramp to the target once on view),
 * scroll (the crowd crossing the screen, or the tall pinned band it sits in), manual (another script sets it).
 * Drive it from outside: el.upwDotCrowd.set(pct, alarm, words), or el.dispatchEvent(new CustomEvent('upw:dotcrowd',
 * { detail: { pct: 50, alarm: false, state: 'healthy' } })). With less motion it shows the still frame and stays.
 */
(function () {
	'use strict';

	var cfg = window.upwDcrCfg || {};
	var reduce = cfg.reducedMotion !== false && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	function rgb(c, fallback) {
		var cv = rgb.cv || (rgb.cv = document.createElement('canvas').getContext('2d'));
		cv.fillStyle = '#000';
		cv.fillStyle = fallback;
		cv.fillStyle = c || fallback;
		var s = cv.fillStyle, m;
		if (s.charAt(0) === '#') { return [parseInt(s.substr(1, 2), 16), parseInt(s.substr(3, 2), 16), parseInt(s.substr(5, 2), 16), 1]; }
		m = s.match(/[\d.]+/g) || [0, 0, 0, 1];
		return [+m[0], +m[1], +m[2], m[3] === undefined ? 1 : +m[3]];
	}
	function css(c) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ','; }
	function fmt(p) { return (Math.round(p * 10) / 10).toString(); }

	function Crowd(root) {
		var d;
		try { d = JSON.parse(root.getAttribute('data-dcr')); } catch (e) { return; }
		this.root = root;
		this.d = d;
		this.field = root.querySelector('[data-dcr-field]');
		this.pctEl = root.querySelector('[data-dcr-pct]');
		this.stateEl = root.querySelector('[data-dcr-state]');
		this.chips = [].slice.call(root.querySelectorAll('.sc-dcr__steps li'));
		this.dots = [];
		this.target = 0;
		this.shown = 0;
		this.alarm = false;
		this.visible = false;
		this.stage = 0;
		var cv = document.createElement('canvas');
		cv.setAttribute('aria-hidden', 'true');
		this.field.appendChild(cv);
		this.cv = cv;
		this.ctx = cv.getContext('2d');
		root.classList.add('is-live');
		var self = this;
		root.upwDotCrowd = { set: function (p, a, s) { self.set(p, a, s); } };
		root.addEventListener('upw:dotcrowd', function (e) { var x = e.detail || {}; self.set(x.pct, x.alarm, x.state); });
		this.colours();
		if (window.ResizeObserver) { new ResizeObserver(function () { self.build(); }).observe(this.field); } else { window.addEventListener('resize', function () { self.build(); }); }
		this.build();
		this.start();
	}

	Crowd.prototype.colours = function () {
		var cs = getComputedStyle(this.root);
		var text = rgb(cs.color, '#888'), dim = cs.getPropertyValue('--dcr-dim').trim();
		// The default dim colour is a color-mix of the text colour, which a canvas cannot read: use the text colour faintly.
		this.cDim = dim && dim.indexOf('color-mix') < 0 ? rgb(dim, '#888') : [text[0], text[1], text[2], 0.14];
		this.cLit = rgb(cs.getPropertyValue('--dcr-lit').trim(), '#00b295');
		this.cAlarm = rgb(cs.getPropertyValue('--dcr-alarm').trim(), '#ff3b3b');
	};

	/** Lay the grid out and rank who lights up first: random, pulled into small groups by the clustering. */
	Crowd.prototype.build = function () {
		var r = this.field.getBoundingClientRect();
		if (!r.width || !r.height) { return; }
		var d = this.d, gap = parseFloat(getComputedStyle(this.root).getPropertyValue('--dcr-gap')) || 13;
		this.dpr = Math.min(2, window.devicePixelRatio || 1);
		this.w = r.width;
		this.h = r.height;
		this.gap = gap;
		this.cv.width = Math.round(this.w * this.dpr);
		this.cv.height = Math.round(this.h * this.dpr);
		var cols = Math.max(1, Math.floor(this.w / gap)), rows = Math.max(1, Math.floor(this.h / gap));
		var ox = (this.w - (cols - 1) * gap) / 2, oy = (this.h - (rows - 1) * gap) / 2;
		var seed = 1000 + d.seed * 7919, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
		var k = d.cluster, fx = 0.2 + rnd() * 0.3, fy = 0.3 + rnd() * 0.4, px = rnd() * 6, py = rnd() * 6;
		var dots = [], old = this.dots;
		for (var y = 0; y < rows; y++) {
			for (var x = 0; x < cols; x++) {
				var group = Math.sin(x * fx + px) * Math.cos(y * fy + py);
				dots.push({ x: ox + x * gap, y: oy + y * gap, rank: rnd() * (1 - k * 0.5) - group * k * 0.45, v: 0 });
			}
		}
		dots.sort(function (a, b) { return a.rank - b.rank; });
		var n = dots.length, cur = this.shown / 100;
		dots.forEach(function (p, i) { p.rank = i / n; p.v = p.rank < cur ? 1 : 0; });
		this.dots = dots;
		this.draw(true);
	};

	Crowd.prototype.set = function (pct, alarm, state) {
		pct = Math.max(0, Math.min(100, +pct || 0));
		this.target = pct;
		this.alarm = !!alarm;
		this.root.classList.toggle('is-alarm', this.alarm);
		if (this.stateEl && state !== undefined) { this.stateEl.textContent = state || ''; }
		var self = this;
		this.chips.forEach(function (c) { c.classList.toggle('is-on', pct > 0 && +c.getAttribute('data-p') <= pct + 0.001); });
		if (reduce) { this.shown = pct; this.text(); this.dots.forEach(function (p) { p.v = p.rank < pct / 100 ? 1 : 0; }); this.draw(true); return; }
		this.kick();
	};

	/** The stage whose words fit a percentage (for the view and scroll modes). */
	Crowd.prototype.stateFor = function (pct) {
		var s = null;
		this.d.stages.forEach(function (x) { if (x.pct > 0 && x.pct <= pct + 0.001) { s = x; } });
		return s;
	};

	Crowd.prototype.text = function () {
		if (this.pctEl) { this.pctEl.textContent = fmt(this.shown) + '%'; }
	};

	Crowd.prototype.kick = function () {
		if (this.raf) { return; }
		var self = this;
		this.raf = requestAnimationFrame(function () { self.raf = 0; self.draw(false); });
	};

	Crowd.prototype.draw = function (now) {
		if (!this.w) { return; }
		var ctx = this.ctx, dots = this.dots, gap = this.gap, d = this.d, t = this.target / 100, busy = false;
		// The number follows the dots: it eases towards the target with them.
		var diff = this.target - this.shown;
		if (now || reduce) { this.shown = this.target; }
		else if (Math.abs(diff) > 0.05) { this.shown += diff * 0.12; busy = true; } else { this.shown = this.target; }
		this.text();
		ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
		ctx.clearRect(0, 0, this.w, this.h);
		var rad = gap * d.size / 2, c = this.alarm ? this.cAlarm : this.cLit, cs = css(c), glow = d.glow;
		ctx.fillStyle = css(this.cDim) + this.cDim[3] + ')';
		ctx.beginPath();
		for (var i = 0; i < dots.length; i++) {
			var p = dots[i], on = p.rank < t ? 1 : 0;
			if (now || reduce) { p.v = on; }
			else if (p.v !== on) {
				// Who lights first lights fastest: a small delay by rank gives the spreading look.
				var nv = p.v + (on - p.v) * (on ? 0.09 : 0.12);
				if (Math.abs(nv - on) < 0.01) { nv = on; } else { busy = true; }
				p.v = nv;
			}
			if (p.v < 0.98) { ctx.moveTo(p.x + rad, p.y); ctx.arc(p.x, p.y, rad, 0, 6.2832); }
		}
		ctx.fill();
		for (var j = 0; j < dots.length; j++) {
			var q = dots[j];
			if (q.v <= 0.02) { continue; }
			if (glow > 0) {
				ctx.fillStyle = cs + (q.v * 0.24 * glow).toFixed(3) + ')';
				ctx.beginPath();
				ctx.arc(q.x, q.y, rad * (1.4 + q.v * 1.8 * glow), 0, 6.2832);
				ctx.fill();
			}
			ctx.fillStyle = cs + q.v.toFixed(3) + ')';
			ctx.beginPath();
			ctx.arc(q.x, q.y, rad * (1 + q.v * 0.3), 0, 6.2832);
			ctx.fill();
		}
		if (busy) { this.kick(); }
	};

	Crowd.prototype.start = function () {
		var self = this, d = this.d, mode = d.mode;
		if (reduce || mode === 'still') {
			var s = this.stateFor(d.still);
			this.set(mode === 'manual' ? d.target : d.still, s && s.alarm, s ? s.state : '');
			this.draw(true);
			return;
		}
		if (mode === 'manual') { var m = this.stateFor(d.target); this.set(d.target, m && m.alarm, m ? m.state : undefined); return; }
		if (mode === 'scroll') { this.scroll(); return; }
		var io = window.IntersectionObserver ? new IntersectionObserver(function (en) {
			self.visible = en[0].isIntersecting;
			if (mode === 'view') {
				if (self.visible && !self.ramped) { self.ramped = true; self.ramp(); }
				return;
			}
			if (self.visible) { self.next(); } else { clearTimeout(self.timer); }
		}, { threshold: 0.2 }) : null;
		if (io) { io.observe(this.root); } else { this.visible = true; if (mode === 'view') { this.ramp(); } else { this.next(); } }
		if (mode === 'loop') {
			document.addEventListener('visibilitychange', function () { if (document.hidden) { clearTimeout(self.timer); } else if (self.visible) { self.next(); } });
		}
	};

	/** Loop: show a stage, hold it, go on. Paused off screen and in a hidden tab. */
	Crowd.prototype.next = function () {
		clearTimeout(this.timer);
		if (!this.visible || document.hidden) { return; }
		var st = this.d.stages, s = st[this.stage % st.length], self = this;
		this.set(s.pct, s.alarm, s.state);
		this.stage++;
		this.timer = setTimeout(function () { self.next(); }, s.hold * 1000);
	};

	/** View: from none to the target over the ramp time, the state and chips following. */
	Crowd.prototype.ramp = function () {
		var self = this, d = this.d, t0 = performance.now(), dur = d.ramp * 1000;
		(function tick(now) {
			var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3), p = d.target * e, s = self.stateFor(p);
			self.set(p, s && s.alarm, s ? s.state : '');
			if (k < 1) { requestAnimationFrame(tick); }
		})(t0);
	};

	/** Scroll: the crowd crossing the screen, or the progress through the tall band it sits in. */
	Crowd.prototype.scroll = function () {
		var self = this, d = this.d, band = null, ticking = false;
		if (d.follow === 'band') {
			for (var el = this.root.parentElement; el && el !== document.body; el = el.parentElement) {
				if (el.offsetHeight > window.innerHeight * 1.5) { band = el; break; }
			}
		}
		var update = function () {
			ticking = false;
			var vh = window.innerHeight, p;
			if (band) {
				var b = band.getBoundingClientRect(), span = band.offsetHeight - vh;
				p = span > 0 ? -b.top / span : 0;
			} else {
				var r = self.root.getBoundingClientRect();
				// From its top entering low on the screen to its middle passing the screen's middle.
				p = (vh * 0.9 - r.top) / (vh * 0.9 - vh * 0.45 + r.height / 2);
			}
			p = Math.max(0, Math.min(1, p));
			var pct = d.target * p, s = self.stateFor(pct);
			self.set(pct, s && s.alarm, s ? s.state : '');
		};
		window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
		window.addEventListener('resize', update);
		update();
	};

	function boot() {
		[].forEach.call(document.querySelectorAll('.sc-dcr[data-dcr]'), function (el) { if (!el.upwDotCrowd) { new Crowd(el); } });
	}
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }
	window.UPWDotCrowd = { boot: boot };
}());
