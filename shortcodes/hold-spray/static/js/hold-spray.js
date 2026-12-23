/**
 * Hold to spray — the press, the mist and the glass that empties.
 *
 * The element works over one picture: the LAST picture of the film behind a Scrollytelling Stage (it reads the
 * section's __storyFilm, published by Animation Engine 1.6.34+, and listens for "upw:story-frame"), or its own still
 * picture. Over it go two canvases: one shows the pressed pictures and the glass level, one the mist. Holding the
 * button gives one press at once and one every 0.42 s; each press makes a puff of mist from the nozzle point, counts
 * down and lowers the glass. Scrolling back fills the glass first (the film waits on its last picture until it is
 * full), and coming forward again empties it to where it was. Fires "upw:hold-spray" { used, left } on each press.
 *
 * Less motion: no mist and no pressed pictures; the number, the line and the level still change, at once.
 * The pictures load after the film, and nothing is drawn while the section is off the screen.
 */
(function () {
	'use strict';

	var cfg = window.upwHsprayCfg || {};
	var REPEAT = 0.42;

	function reduced() {
		if (cfg.reducedMotion === false) { return false; }
		if (typeof window.upwReduceMotion === 'function') { return !!window.upwReduceMotion(); }
		return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
	}
	function readData(el) {
		try { return JSON.parse(window.atob(el.getAttribute('data-hspray') || '')) || null; } catch (e) { return null; }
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
	function loadAll(urls, done) {
		var out = new Array(urls.length), left = urls.length;
		if (!left) { done(out); return; }
		urls.forEach(function (u, i) {
			var im = new Image();
			im.decoding = 'async';
			im.onload = function () { out[i] = im; if (--left === 0) { done(out); } };
			im.onerror = function () { if (--left === 0) { done(out); } };
			im.src = u;
		});
	}
	// A soft round puff in the mist colour, drawn once and stamped many times.
	function sprite(colour) {
		var c = document.createElement('canvas');
		c.width = c.height = 128;
		var g = c.getContext('2d'), m = /rgba?\(([^)]+)\)/.exec(colour || ''), rgb = '255,255,255', a = 1;
		if (m) {
			var p = m[1].split(',');
			rgb = [p[0], p[1], p[2]].map(function (v) { return parseFloat(v) || 0; }).join(',');
			if (p.length > 3) { a = Math.max(0, Math.min(1, parseFloat(p[3]))); }
		} else if (/^#[0-9a-f]{6}$/i.test(colour || '')) {
			rgb = [1, 3, 5].map(function (k) { return parseInt(colour.substr(k, 2), 16); }).join(',');
		}
		var r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
		r.addColorStop(0, 'rgba(' + rgb + ',' + (0.5 * a) + ')');
		r.addColorStop(0.4, 'rgba(' + rgb + ',' + (0.2 * a) + ')');
		r.addColorStop(1, 'rgba(' + rgb + ',0)');
		g.fillStyle = r;
		g.fillRect(0, 0, 128, 128);
		return { img: c, fill: 'rgba(' + rgb + ',' + a + ')' };
	}

	function Spray(el, d) {
		var calm = reduced();
		var phone = window.matchMedia && window.matchMedia('(max-width: 767px)').matches;
		// Over a still with no phone version, phones show the wide picture: use the wide sets too.
		if (phone && d.stillP === false && el.querySelector('.sc-hspray__img')) { phone = false; }
		var full = Math.max(1, d.full | 0), used = 0, down = false, acc = 0, head = 0, lv = 0;
		var noz = (phone && d.nozP) || d.noz || [0.5, 0.2];
		var pressedUrls = (phone && d.pressedP && d.pressedP.length) ? d.pressedP : (d.pressed || []);
		var glassUrls = (phone && d.glassP && d.glassP.length) ? d.glassP : (d.glass || []);
		var gpos = (phone && d.glassP && d.glassP.length) ? (d.gposP || [0, 0]) : (d.gpos || [0, 0]);
		var emptyAt = Math.max(1, d.emptyAt | 0), levels = 0;
		var pressed = [], glass = [], loading = false;
		var sec = el.closest('[data-story-backdrop]');
		var stillImg = el.querySelector('.sc-hspray__img');
		var mode = stillImg ? 'still' : (sec ? 'film' : 'bare');
		var hold = el.querySelector('.sc-hspray__hold'), again = el.querySelector('.sc-hspray__again');
		var leftEl = el.querySelector('.sc-hspray__left'), lineEl = el.querySelector('.sc-hspray__line');
		var layer = null, mist = null, lx = null, mx = null, host = null, on = false, t0 = 0, drawn = '', P = [];
		var sp = sprite(d.colour), amount = +d.amount || 1, size = +d.size || 1;
		var lines = (d.lines || []).slice().sort(function (a, b) { return a[0] - b[0]; });

		function film() { return mode === 'film' && sec ? sec.__storyFilm || null : null; }
		// Is the picture ours to act on (the film at its last picture, or the still)?
		function ready() {
			if (mode === 'bare') { return true; }
			if (mode === 'still') { return !!(stillImg.naturalWidth); }
			var f = film();
			return !!(f && f.atEnd && f.size && !back());
		}
		// The visitor scrolls back out of the last picture.
		function back() {
			var f = film();
			if (!f || f.count < 2 || typeof sec.__storyProgress !== 'number') { return false; }
			// The film rests on its last picture from restFrom (it may end on repeats of it).
			var rest = typeof f.restFrom === 'number' ? f.restFrom : f.count - 1;
			return sec.__storyProgress * (f.count - 1) < rest - 0.5;
		}

		function tell() {
			var left = full - used, text = '';
			for (var i = 0; i < lines.length; i++) { if (lines[i][0] <= used) { text = lines[i][1]; } }
			if (leftEl) { leftEl.textContent = String(left); }
			if (lineEl) {
				lineEl.textContent = text.replace(/\{left\}/g, left).replace(/\{used\}/g, used)
					.replace(/\{ml\}/g, (left * (+d.ml || 0)).toFixed(1));
			}
			el.classList.toggle('is-hs-used', used > 0);
			el.classList.toggle('is-hs-empty', used >= full);
			if (hold) { hold.setAttribute('aria-disabled', used >= full ? 'true' : 'false'); }
		}
		function puff() {
			if (used >= full) { return; }
			used++;
			tell();
			try { el.dispatchEvent(new CustomEvent('upw:hold-spray', { bubbles: true, detail: { used: used, left: full - used } })); } catch (e) {}
			wake();
			if (calm || !mist) { return; }
			var R = Math.random, nc = Math.round(46 * amount), nd = Math.round(60 * amount), i;
			for (i = 0; i < nc; i++) { P.push({ a: R() * 6.283, r: Math.sqrt(R()), v: 0.5 + R() * 0.9, t: -R() * 0.16, l: 1.1 + R() * 1.5, s: 0.5 + R(), d: 0 }); }
			for (i = 0; i < nd; i++) { P.push({ a: R() * 6.283, r: Math.sqrt(R()) * 1.1, v: 0.9 + R() * 1.5, t: -R() * 0.14, l: 0.5 + R() * 0.6, s: R(), d: 1 }); }
		}
		function press() {
			if (down || used >= full || !ready()) { return; }
			down = true; acc = 0;
			el.classList.add('is-hs-down');
			puff();
		}
		function free() {
			if (!down) { return; }
			down = false;
			el.classList.remove('is-hs-down');
			wake();
		}

		// The canvases go where the picture is drawn: inside the film's backdrop, or over the still.
		function mount() {
			if (layer) { return true; }
			if (mode === 'still') { host = stillImg.closest('.sc-hspray__stage'); }
			else if (mode === 'film') { var f = film(); host = f ? f.wrap : null; }
			if (!host) { return false; }
			layer = document.createElement('canvas');
			layer.className = 'sc-hspray__layer';
			layer.setAttribute('aria-hidden', 'true');
			mist = document.createElement('canvas');
			mist.className = 'sc-hspray__mist';
			mist.setAttribute('aria-hidden', 'true');
			host.appendChild(layer);
			host.appendChild(mist);
			lx = layer.getContext('2d');
			mx = mist.getContext('2d');
			if (mode === 'film') { el.classList.add('is-hs-film'); }
			return true;
		}
		// Where the picture sits in its box: cover (or contain) fit, in CSS pixels.
		function box() {
			var w = host.clientWidth, h = host.clientHeight, f = film(), iw, ih, fit = 'cover';
			if (mode === 'still') {
				var own = (phone && d.stillWHP) || d.stillWH;
				var nat = stillImg.naturalWidth / Math.max(1, stillImg.naturalHeight);
				// The photo's own size when it matches the picture shown (a srcset may pick a smaller copy).
				if (own && Math.abs(own[0] / own[1] - nat) < 0.02) { iw = own[0]; ih = own[1]; }
				else { iw = stillImg.naturalWidth; ih = stillImg.naturalHeight; }
			}
			else if (f && f.size) { iw = f.size[0]; ih = f.size[1]; fit = f.fit; }
			if (!iw || !ih) { return null; }
			var s = (fit === 'contain' ? Math.min : Math.max)(w / iw, h / ih);
			return { w: w, h: h, s: s, x: (w - iw * s) / 2, y: (h - ih * s) / 2, iw: iw, ih: ih };
		}
		function load() {
			if (loading) { return; }
			loading = true;
			loadAll(calm ? [] : pressedUrls, function (list) {
				pressed = list.filter(Boolean);
				loadAll(glassUrls, function (g) { glass = g.filter(Boolean); levels = glass.length - 1; drawn = ''; wake(); });
			});
		}
		// The film's own size changes do not reach us; keep the canvases matched to the box.
		function fitCanvas(c, ctx, b, q) {
			var cw = Math.round(b.w * q), ch = Math.round(b.h * q);
			if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; drawn = ''; }
			ctx.setTransform(q, 0, 0, q, 0, 0);
		}

		function paintLayer(b, show) {
			var hi = show ? Math.round(head) : 0, lvl = show ? lv : 0;
			var key = hi + '|' + lvl.toFixed(2) + '|' + b.w + 'x' + b.h;
			if (key === drawn) { return; }
			drawn = key;
			fitCanvas(layer, lx, b, Math.min(2, window.devicePixelRatio || 1));
			lx.clearRect(0, 0, b.w, b.h);
			if (!show) { return; }
			if (hi > 0 && pressed[hi - 1]) {
				lx.drawImage(pressed[hi - 1], b.x, b.y, b.iw * b.s, b.ih * b.s);
			}
			if (lvl > 0 && glass.length) {
				var i = Math.floor(lvl), g = glass[i];
				var draw = function (im, a) {
					if (!im) { return; }
					lx.globalAlpha = a;
					lx.drawImage(im, b.x + gpos[0] * b.s, b.y + gpos[1] * b.s, im.naturalWidth * b.s, im.naturalHeight * b.s);
				};
				draw(g, 1);
				if (lvl > i) { draw(glass[i + 1], lvl - i); }
				lx.globalAlpha = 1;
			}
		}
		function paintMist(b, dt) {
			if (mist.width !== Math.round(b.w) || mist.height !== Math.round(b.h)) { mist.width = Math.round(b.w); mist.height = Math.round(b.h); }
			else if (mist.__d) { mx.clearRect(0, 0, mist.width, mist.height); }
			mist.__d = P.length;
			if (!P.length) { return; }
			var nx = b.x + noz[0] * b.iw * b.s, ny = b.y + noz[1] * b.ih * b.s, R = Math.max(b.w, b.h) * 0.36 * size;
			P = P.filter(function (p) { return (p.t += dt) < p.l; });
			for (var k = 0; k < P.length; k++) {
				var p = P[k];
				if (p.t < 0) { continue; }
				var u = p.t / p.l, e = 1 - Math.pow(1 - u, 2.4), q = e * R * p.r * p.v;
				var x = nx + Math.cos(p.a) * q, y = ny + Math.sin(p.a) * q * 0.8 + (p.d ? 60 * u * u : -18 * u);
				if (p.d) {
					mx.globalAlpha = (1 - u) * 0.9;
					mx.fillStyle = sp.fill;
					mx.beginPath();
					mx.arc(x, y, 0.7 + p.s * 1.8 * (1 + e * 2), 0, 7);
					mx.fill();
				} else {
					var s = 14 + e * R * 0.62 * p.s;
					mx.globalAlpha = Math.min(1, u * 9) * Math.pow(1 - u, 1.6) * 0.5;
					mx.drawImage(sp.img, x - s, y - s, s * 2, s * 2);
				}
			}
			mx.globalAlpha = 1;
		}

		var running = false, waited = 0;
		function wake() { if (on && !running) { running = true; t0 = 0; raf(tick); } }
		function tick(now) {
			if (!on) { running = false; return false; }
			var dt = t0 ? Math.min(0.06, (now - t0) / 1000) : 0.016;
			t0 = now;
			var f = film();
			// No film to draw over (less motion turns the Stage into plain scenes, or a video backdrop): just count.
			if (mode === 'film' && !f && (sec.classList.contains('upw-story--plain') || (waited += dt) > 4)) { mode = 'bare'; }
			if (mode === 'bare') {
				if (down) { acc += dt; if (acc > REPEAT) { acc = 0; puff(); } if (used >= full) { free(); } }
				if (!down) { running = false; return false; }
				return true;
			}
			if (mode === 'film' && f && !loading && (f.atEnd || f.index >= (typeof f.restFrom === 'number' ? f.restFrom : f.count) * 0.5)) { load(); }
			if (!mount()) { return true; } // the Stage has not built its backdrop yet
			var b = box();
			if (!b) { return true; }
			var isBack = back(), show = mode === 'still' || !!(f && f.atEnd);
			if (!ready() && down) { free(); }
			if (down) { acc += dt; if (acc > REPEAT) { acc = 0; puff(); } if (used >= full) { free(); } }
			// Level: towards the presses so far; back to full when the visitor scrolls back.
			var to = isBack ? 0 : (levels > 0 ? Math.min(levels, Math.round(used / emptyAt * levels)) : 0);
			var tau = isBack ? 0.2 : (to < lv ? 0.18 : 0.16); // refills in about a second
			lv = (calm || Math.abs(to - lv) < 0.06) ? to : lv + (to - lv) * (1 - Math.exp(-dt / tau));
			// The film waits on its last picture until the glass is full again. Raised before the visitor scrolls
			// back (the Stage moves the film before this runs), released once the glass is full.
			if (f) {
				var wantHold = lv > 0.5 && (f.atEnd || f.hold);
				if (f.hold !== wantHold) { f.hold = wantHold; if (!wantHold) { f.repaint(); } }
			}
			var goal = (down && !calm) ? (acc < 0.3 ? 3 : 1) : 0;
			goal = Math.min(goal, pressed.length);
			head += (goal - head) * (1 - Math.exp(-dt / 0.035));
			if (Math.abs(goal - head) < 0.02) { head = goal; }
			paintLayer(b, show);
			paintMist(b, dt);
			var busy = down || P.length || lv !== to || head !== goal;
			if (!busy) { running = false; return false; }
			return true;
		}

		// Controls.
		if (hold) {
			hold.addEventListener('pointerdown', function (e) {
				if (e.button > 0) { return; }
				e.preventDefault();
				try { hold.focus({ preventScroll: true }); } catch (x) {}
				if (hold.setPointerCapture) { try { hold.setPointerCapture(e.pointerId); } catch (x) {} }
				press();
			});
			['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach(function (k) { hold.addEventListener(k, free); });
			hold.addEventListener('contextmenu', function (e) { e.preventDefault(); });
			hold.addEventListener('keydown', function (e) {
				if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) { press(); } }
			});
			hold.addEventListener('keyup', free);
			// A click with no pointer (assistive tech): one press.
			hold.addEventListener('click', function (e) { if (e.detail === 0 && !down) { press(); setTimeout(free, 200); } });
		}
		if (again) {
			again.addEventListener('click', function () {
				used = 0;
				tell();
				wake();
				if (hold) { try { hold.focus({ preventScroll: true }); } catch (x) {} }
			});
		}
		if (mode === 'film' && sec) { sec.addEventListener('upw:story-frame', function () { drawn = ''; wake(); }); }
		window.addEventListener('resize', function () { drawn = ''; wake(); });
		// A held film does not change picture, so scrolling back would not wake us: the scroll does.
		if (mode === 'film') { window.addEventListener('scroll', function () { if (lv > 0) { wake(); } }, { passive: true }); }
		if (mode === 'still') {
			if (!stillImg.complete) { stillImg.addEventListener('load', function () { drawn = ''; wake(); }); }
		}

		tell();
		el.__hsState = function () { return { used: used, lv: lv, head: head, running: running, on: on, mode: mode, levels: levels, drawn: drawn }; };
		el.classList.add('is-hs-ready');
		inView(mode === 'film' ? sec : el, function (v) {
			on = v;
			if (v) {
				if (mode !== 'film') { load(); }
				wake();
			} else if (down) { free(); }
		}, '0px');
	}

	function init(el) {
		if (el.__hspray) { return; }
		el.__hspray = true;
		var d = readData(el);
		if (!d || !document.createElement('canvas').getContext) { return; }
		new Spray(el, d);
	}
	function scan(root) {
		var list = (root || document).querySelectorAll('.sc-hspray[data-hspray]');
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
