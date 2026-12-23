/*
 * Wipe to Reveal: dirt over a picture that visitors wipe away.
 * Each .sc-wipe holds a picture and a canvas. Once the element is near the screen the dirt picture loads and is painted
 * on the canvas with the picture's "cover" fit; the cloth erases it where it passes (a mouse just by passing over, a
 * finger or a pen while pressed). The strokes are kept as fractions of the picture, so a resize repaints the dirt with
 * the wiped parts still clean. A grid of cells counts how much is clean; past "done" the rest clears (squeegee, fade or
 * at once), the element gets .is-wipe-done and fires "upw:wipe-done". With less motion the dirt stays (wiping is the
 * visitor's own movement) but there is no demo stroke and no glint, and the finish is instant.
 */
(function () {
	'use strict';

	var cfg = window.upwWipeCfg || {};

	function reduced() {
		if (cfg.reducedMotion === false) { return false; }
		if (typeof window.upwReduceMotion === 'function') { return !!window.upwReduceMotion(); }
		return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
	}
	function readData(el) {
		try { return JSON.parse(el.getAttribute('data-wipe') || '{}') || {}; } catch (e) { return {}; }
	}
	function raf(fn) { // fn(now) returns false to stop
		if (window.upwAnimRaf && typeof window.upwAnimRaf.add === 'function') { window.upwAnimRaf.add(fn); return; }
		(function loop(now) { if (fn(now) !== false) { requestAnimationFrame(loop); } })(performance.now());
	}
	function inView(el, cb, margin) {
		if (typeof window.upwInView === 'function') { window.upwInView(el, function (on) { cb(!!on); }, { rootMargin: margin || '0px', once: false }); return; }
		if ('IntersectionObserver' in window) {
			new IntersectionObserver(function (en) { cb(en[0].isIntersecting); }, { rootMargin: margin || '0px' }).observe(el);
			return;
		}
		cb(true);
	}

	// One cloth for the whole page, moved to whichever picture the mouse is over.
	var cursor = null;
	function cloth() {
		if (!cursor) {
			cursor = document.createElement('i');
			cursor.className = 'sc-wipe-cursor';
			cursor.setAttribute('aria-hidden', 'true');
			document.body.appendChild(cursor);
		}
		return cursor;
	}

	function Wipe(el, d, still) {
		this.el = el; this.d = d; this.still = still;
		this.pane = el.querySelector('.sc-wipe__pane');
		this.cv = el.querySelector('.sc-wipe__dirt');
		this.number = el.querySelector('.sc-wipe__number');
		this.strokes = []; this.finished = false; this.played = false; this.onScreen = false;
		this.done = Math.max(.2, Math.min(.95, +d.done || .55));
		this.w = 0; this.h = 0; this.x = null;
		var self = this;

		el.classList.add('is-wipe-live');
		if (still) { el.classList.add('is-wipe-still'); }
		var btn = el.querySelector('.sc-wipe__button');
		if (btn) { btn.addEventListener('click', function () { self.played = true; self.finish(); }); }
		this.bind();

		// The dirt loads after the picture, once the element is near the screen.
		var loading = false;
		inView(el, function (on) {
			self.onScreen = on;
			if (on && !loading) { loading = true; self.load(); }
			if (on) { self.maybeDemo(); }
		}, '200px 0px');
	}

	Wipe.prototype.load = function () {
		var self = this, pic = this.pane.querySelector('.sc-wipe__pic');
		var go = function () {
			var g = new Image();
			g.decoding = 'async';
			g.onload = function () {
				self.g = g; self.size();
				self.el.classList.add('is-wipe-ready');
				if ('ResizeObserver' in window) { new ResizeObserver(function () { self.size(); }).observe(self.pane); }
				else { window.addEventListener('resize', function () { self.size(); }); }
				self.maybeDemo();
			};
			g.onerror = function () { self.el.classList.remove('is-wipe-live'); };
			g.src = self.d.dirt;
		};
		if (pic && !pic.complete) { pic.addEventListener('load', go, { once: true }); pic.addEventListener('error', go, { once: true }); }
		else { go(); }
	};

	Wipe.prototype.size = function () {
		var r = this.pane.getBoundingClientRect();
		if (!r.width || !r.height || !this.g) { return; }
		if (Math.abs(r.width - this.w) < .5 && Math.abs(r.height - this.h) < .5 && this.x) { return; }
		var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
		this.w = r.width; this.h = r.height;
		this.cv.width = Math.round(r.width * dpr); this.cv.height = Math.round(r.height * dpr);
		this.x = this.cv.getContext('2d');
		this.x.setTransform(dpr, 0, 0, dpr, 0, 0);
		this.R = Math.max(14, Math.min(this.w, this.h) * (+this.d.brush || .09));
		this.GX = 24; this.GY = Math.max(8, Math.round(24 * this.h / this.w));
		this.grid = new Uint8Array(this.GX * this.GY); this.n = 0;
		if (this.finished) { this.x.clearRect(0, 0, this.w, this.h); return; }
		this.paint();
		for (var i = 0; i < this.strokes.length; i++) { this.dab(this.strokes[i][0] * this.w, this.strokes[i][1] * this.h, false); }
	};

	Wipe.prototype.paint = function () { // the dirt, laid like object-fit: cover
		var g = this.g, x = this.x, w = this.w, h = this.h;
		var k = Math.max(w / g.naturalWidth, h / g.naturalHeight), gw = g.naturalWidth * k, gh = g.naturalHeight * k;
		x.globalCompositeOperation = 'source-over';
		x.clearRect(0, 0, w, h);
		x.drawImage(g, (w - gw) / 2, (h - gh) / 2, gw, gh);
	};

	Wipe.prototype.dab = function (px, py, keep) {
		var x = this.x, R = this.R, s = Math.max(0, Math.min(1, this.d.soft == null ? .45 : +this.d.soft));
		x.globalCompositeOperation = 'destination-out';
		var gr = x.createRadialGradient(px, py, 0, px, py, R);
		gr.addColorStop(0, 'rgba(0,0,0,.95)');
		gr.addColorStop(Math.max(.02, (1 - s) * .98), 'rgba(0,0,0,.82)');
		gr.addColorStop(1, 'rgba(0,0,0,0)');
		x.fillStyle = gr; x.beginPath(); x.arc(px, py, R, 0, 7); x.fill();
		if (keep !== false) { this.strokes.push([px / this.w, py / this.h]); }
		// count the cells the cloth has passed over
		var cw = this.w / this.GX, ch = this.h / this.GY, rr = R * .72;
		var j0 = Math.max(0, Math.floor((py - rr) / ch)), j1 = Math.min(this.GY - 1, Math.floor((py + rr) / ch));
		var i0 = Math.max(0, Math.floor((px - rr) / cw)), i1 = Math.min(this.GX - 1, Math.floor((px + rr) / cw));
		for (var j = j0; j <= j1; j++) {
			for (var i = i0; i <= i1; i++) {
				var cx = (i + .5) * cw - px, cy = (j + .5) * ch - py, q = j * this.GX + i;
				if (!this.grid[q] && cx * cx + cy * cy < rr * rr) { this.grid[q] = 1; this.n++; }
			}
		}
	};

	Wipe.prototype.line = function (a, b) {
		if (!this.x || this.finished) { return; }
		var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy), st = Math.max(1, Math.ceil(L / (this.R * .3)));
		for (var i = 1; i <= st; i++) { this.dab(a[0] + dx * i / st, a[1] + dy * i / st); }
		this.tick();
	};

	Wipe.prototype.tick = function () {
		if (this.finished) { return; }
		var f = this.n / this.grid.length;
		if (this.number) { this.number.textContent = Math.min(99, Math.round(f / this.done * 100)) + '%'; }
		if (f >= this.done) { this.finish(); }
	};

	Wipe.prototype.finish = function () {
		if (this.finished) { return; }
		this.finished = true;
		var self = this, mode = this.still ? 'none' : (this.d.finish || 'squeegee');
		var end = function () {
			if (self.x) { self.x.globalCompositeOperation = 'source-over'; self.x.clearRect(0, 0, self.w, self.h); }
			self.el.classList.add('is-wipe-done');
			if (self.number) { self.number.textContent = '100%'; }
			var ev;
			try { ev = new CustomEvent('upw:wipe-done', { bubbles: true }); } catch (e) { ev = document.createEvent('CustomEvent'); ev.initCustomEvent('upw:wipe-done', true, false, null); }
			self.el.dispatchEvent(ev);
		};
		if (!this.x || mode === 'none') { end(); return; }
		if (mode === 'fade') {
			this.el.classList.add('is-wipe-fading');
			setTimeout(end, 620);
			return;
		}
		// squeegee: a soft edge pulls the rest down off the picture
		var x = this.x, w = this.w, h = this.h, t0 = 0, T = 750;
		raf(function (now) {
			t0 = t0 || now;
			var p = Math.min(1, (now - t0) / T), e = 1 - Math.pow(1 - p, 3), y = e * (h + 60);
			x.globalCompositeOperation = 'destination-out';
			var gr = x.createLinearGradient(0, y - 60, 0, y);
			gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
			x.fillStyle = '#000'; x.fillRect(0, 0, w, Math.max(0, y - 60));
			x.fillStyle = gr; x.fillRect(0, y - 60, w, 60);
			if (p < 1) { return true; }
			end();
			return false;
		});
	};

	Wipe.prototype.bind = function () {
		var self = this, pane = this.pane, last = null, down = false, d = this.d;
		var useCursor = d.cursor !== 'none';
		var at = function (e) { var r = pane.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
		var show = function (e, on) {
			if (!useCursor || e.pointerType !== 'mouse') { return; }
			var c = cloth();
			if (on) {
				c.className = 'sc-wipe-cursor' + (d.cursor === 'own' && d.curl ? ' sc-wipe-cursor--own' : '');
				if (d.cursor === 'own' && d.curl) { c.style.setProperty('--wr-cursor', 'url("' + String(d.curl).replace(/"/g, '%22') + '")'); }
				else { c.style.removeProperty('--wr-cursor'); }
			}
			var live = on && !self.finished;
			c.classList.toggle('is-on', live);
			self.el.classList.toggle('is-wipe-cursor', live);
		};
		pane.addEventListener('pointerenter', function (e) { show(e, true); });
		pane.addEventListener('pointerleave', function (e) { show(e, false); last = null; });
		pane.addEventListener('pointerdown', function (e) { down = true; last = at(e); self.played = true; self.line(last, last); });
		window.addEventListener('pointerup', function () { down = false; last = null; });
		pane.addEventListener('pointercancel', function () { down = false; last = null; });
		pane.addEventListener('pointermove', function (e) {
			if (useCursor && e.pointerType === 'mouse' && cursor) {
				cursor.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px) rotate(' + ((e.movementX || 0) * .6) + 'deg)';
				if (self.finished) { show(e, false); }
			}
			if (!self.x || self.finished) { return; }
			if (e.pointerType !== 'mouse' && !down) { return; } // fingers and pens wipe while pressed; a mouse just has to pass
			var p = at(e);
			if (last) { self.played = true; self.line(last, p); }
			last = p;
		});
	};

	Wipe.prototype.maybeDemo = function () { // once, if nobody has wiped: the cloth shows what to do
		var self = this, delay = +this.d.demo;
		if (this.still || this.demoed || delay < 0 || !this.x || !this.onScreen || this.played || this.finished) { return; }
		this.demoed = true;
		setTimeout(function () {
			if (self.played || self.finished || !self.onScreen) { self.demoed = false; return; }
			var w = self.w, h = self.h, t0 = 0, T = 1100, prev = null;
			var path = function (p) { return [w * (.18 + .64 * p), h * (.62 + .1 * Math.sin(p * Math.PI * 3))]; };
			raf(function (now) {
				if (self.played || self.finished) { return false; }
				t0 = t0 || now;
				var p = Math.min(1, (now - t0) / T), q = path(p);
				if (prev) { self.line(prev, q); }
				prev = q;
				return p < 1;
			});
		}, delay * 1000);
	};

	function init(el) {
		if (el.__wipe) { return; }
		el.__wipe = true;
		var d = readData(el);
		if (d.editor || !d.dirt || !el.querySelector('.sc-wipe__dirt')) { return; }
		if (!document.createElement('canvas').getContext) { return; }
		new Wipe(el, d, reduced());
	}

	function scan(root) {
		var list = (root || document).querySelectorAll('.sc-wipe');
		for (var i = 0; i < list.length; i++) { init(list[i]); }
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', function () { scan(); });
	} else {
		scan();
	}
	if ('MutationObserver' in window) {
		new MutationObserver(function (m) {
			for (var i = 0; i < m.length; i++) { if (m[i].addedNodes.length) { scan(); return; } }
		}).observe(document.documentElement, { childList: true, subtree: true });
	}
})();
