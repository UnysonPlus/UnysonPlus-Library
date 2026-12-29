/*!
 * Product Stage — one big cut-out product on a stage, a pick for each product.
 *
 * The first product is printed by the page (the picture, the words, the glow, the word behind it), so this only adds
 * what moves: the garnish (placed round the product's drawn picture, kept clear of the words and the picks, bobbing and
 * drifting with the pointer by depth), the swap on a pick (the product tips out one way and swings in from the other,
 * the words blur out and back, the colour and the word change), auto-advance (a bar on the chosen pick; stops for good
 * on the visitor's first pick; waits off screen and in a hidden tab), the arrow keys, and the Shop's cart
 * (fw-shop/v1/cart/add, then the picture flies to the header's cart). Less motion: an instant swap, nothing floats.
 */
(function () {
	'use strict';
	var CFG = window.upwPstCfg || {};

	/* garnish places, in product heights from its middle: [across, down, size, garnish, depth, front, blur] */
	var PRESETS = {
		around: [[-.44, -.30, .21, 1, .9], [.40, -.36, .17, 2, .6], [-.58, .06, .14, 3, .35, 0, 1], [.50, .02, .20, 4, .8],
			[-.33, .38, .17, 2, .7, 1], [.36, .40, .19, 1, 1, 1], [.16, -.56, .10, 3, .3, 0, 1], [-.12, .55, .12, 4, .5, 1]],
		few: [[-.44, -.30, .21, 1, .9], [.50, .02, .20, 2, .8], [.36, .40, .19, 3, 1, 1], [-.40, .30, .16, 4, .6, 0, 1]],
		none: []
	};

	var noncePromise = null;
	function nonce(ajax) {
		if (!noncePromise) {
			noncePromise = fetch(ajax + '?action=fw_shop_nonce', { credentials: 'same-origin' })
				.then(function (r) { return r.json(); }).then(function (j) { return (j && j.nonce) || ''; })
				.catch(function () { return ''; });
		}
		return noncePromise;
	}
	function pad(n) { return (n < 10 ? '0' : '') + n; }
	function deepOf(it) { return it.deep || 'color-mix(in srgb,' + it.c + ' 32%,#000)'; }

	function Stage(el) {
		var self = this;
		this.el = el;
		this.d = JSON.parse(el.getAttribute('data-pst') || '{}');
		this.items = this.d.items || [];
		this.reduce = CFG.reducedMotion !== false && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (this.reduce) { el.classList.add('is-pst-still'); } else if (!this.d.editor) { el.classList.remove('is-pst-still'); }
		this.slots = Array.isArray(this.d.slots) ? this.d.slots : (PRESETS[this.d.slots] || PRESETS.around);
		this.cur = 0; this.busy = false; this.mx = 0; this.my = 0;
		this.auto = !this.reduce && this.d.auto > 0 && this.items.length > 1;
		this.inView = true; this.timer = 0;
		this.q = function (s) { return el.querySelector(s); };
		this.prod = this.q('.sc-pst__prod'); this.img = this.q('.sc-pst__img');
		this.gWrap = this.q('.sc-pst__garnish'); this.word = this.q('.sc-pst__word'); this.track = this.q('.sc-pst__track');
		this.picks = this.q('.sc-pst__picks'); this.copy = this.q('.sc-pst__copy');
		this.name = this.q('.sc-pst__name'); this.btn = this.q('.sc-pst__btn'); this.count = this.q('.sc-pst__count b');
		this.label = this.q('.sc-pst__label i'); this.note = this.q('.sc-pst__note');

		if (this.track && !el.classList.contains('sc-pst--font-serif')) {
			this.track.style.fontFamily = getComputedStyle(this.name).fontFamily;
		}
		if (this.btn) { this.btn.addEventListener('click', function (e) { self.buy(e); }); }
		if (this.d.editor) { return; }

		this.bindPicks();
		this.bindAuto();
		this.bindPointer();
		var first = function () { self.place(self.items[0], !self.reduce); };
		if (this.img.complete && this.img.naturalWidth) { first(); } else { this.img.addEventListener('load', first, { once: true }); }
		var rz = 0;
		window.addEventListener('resize', function () {
			clearTimeout(rz);
			rz = setTimeout(function () { self.clear(); self.place(self.items[self.cur], false); }, 150);
		});
		// The other products' pictures load once the page has.
		var warm = function () {
			self.items.forEach(function (it, i) {
				if (i) { var p = new Image(); if (it.srcset) { p.srcset = it.srcset; p.sizes = self.img.sizes || ''; } p.src = it.src; }
				(it.g || []).forEach(function (g) { new Image().src = g; });
			});
		};
		if (document.readyState === 'complete') { setTimeout(warm, 300); } else { window.addEventListener('load', function () { setTimeout(warm, 300); }); }
	}

	/* ---------------------------------------------------------------- Garnish */

	Stage.prototype.clear = function () { this.gWrap.innerHTML = ''; };
	Stage.prototype.place = function (it, entering) {
		var self = this, g = it.g || [];
		if (!g.length || !this.slots.length) { return; }
		var s = this.el.getBoundingClientRect(), r = lay(this.prod, this.el, s);
		if (!r.height) { return; }
		// The picture as drawn inside its box (object-fit: contain).
		var nw = this.img.naturalWidth || it.w || 1, nh = this.img.naturalHeight || it.h || 1, nr = nw / nh, br = r.width / r.height;
		var w = nr > br ? r.width : r.height * nr, h = nr > br ? r.width / nr : r.height;
		var cx = r.left - s.left + r.width / 2, cy = r.top - s.top + r.height / 2;
		var u = Math.max(h, w * .75), yu = Math.max(h, u * .6);
		var phone = window.innerWidth <= 760, k = this.d.gsize * (phone ? .6 : 1);
		var pr = this.picks ? lay(this.picks, this.el, s) : null, cr = lay(this.copy, this.el, s);
		var picksOverlapX = pr && pr.left < r.right && pr.right > r.left;
		var obst = [];
		[pr, cr].forEach(function (b) { if (b && b.width && b.height) { obst.push({ l: b.left - s.left, t: b.top - s.top, r: b.right - s.left, b: b.bottom - s.top }); } });
		var out = [];
		this.slots.forEach(function (sl, i) {
			var gw = sl[2] * u * k, sx = sl[0] > 0 ? 1 : -1;
			var x = cx + sx * w / 2 + (sl[0] - sx * .1625) * u, y = cy + sl[1] * yu;
			if (pr && pr.left >= r.right - 4 && pr.top < r.bottom) { x = Math.min(x, pr.left - s.left - gw * .45 - 14); }
			if (pr && pr.right <= r.left + 4 && pr.top < r.bottom) { x = Math.max(x, pr.right - s.left + gw * .45 + 14); }
			if (cr.right <= r.left + 4) { x = Math.max(x, cr.right - s.left + gw * .2); }
			if (cr.left >= r.right - 4) { x = Math.min(x, cr.left - s.left - gw * .2); }
			if (pr && picksOverlapX && pr.top >= r.bottom - 20) { y = Math.min(y, pr.top - s.top - gw * .55); }
			if (cr.top >= r.bottom - 20) { y = Math.min(y, cr.top - s.top - gw * .55); }
			// Then, whatever the layout: no piece on the picks or the words. A piece that still touches one (with room
			// for its float and the pointer drift) moves out by the shortest way that stays on the stage and clear of
			// the other; one that cannot is left out.
			var pt = avoid(x, y, gw, sl[4], obst, s);
			if (!pt) { return; }
			x = pt[0]; y = pt[1];
			var len = Math.hypot(sl[0], sl[1]) || 1;
			var el = document.createElement('div');
			el.className = 'sc-pst__gar' + (sl[5] ? ' is-front' : '') + (sl[6] ? ' is-blur' : '') + (entering ? ' is-off' : '');
			el.style.cssText = '--x:' + x.toFixed(1) + 'px;--y:' + y.toFixed(1) + 'px;--w:' + Math.round(sl[2] * u * self.d.gsize) + 'px;--r:' + (i * 47 % 360 - 180) + 'deg;' +
				'--d:' + (3.2 + (i % 4) * .7) + 's;--ox:' + (sl[0] / len * 420).toFixed(0) + 'px;--oy:' + (sl[1] / len * 420).toFixed(0) + 'px';
			el.setAttribute('data-depth', sl[4]);
			var im = document.createElement('img');
			im.src = g[((sl[3] || 1) - 1) % g.length]; im.alt = ''; im.decoding = 'async';
			el.appendChild(im);
			self.gWrap.appendChild(el);
			out.push(el);
		});
		if (entering) {
			requestAnimationFrame(function () { requestAnimationFrame(function () {
				out.forEach(function (e, i) { setTimeout(function () { e.classList.remove('is-off'); }, i * 45); });
			}); });
		}
		this.parallax();
	};
	// A box where the layout puts it, in page pixels like getBoundingClientRect(), but without the entrance's moves
	// (the first garnish is placed while the words, the picks and the product are still rising in).
	function lay(e, root, s) {
		var x = 0, y = 0, n = e;
		while (n && n !== root) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
		if (n !== root) { return e.getBoundingClientRect(); }
		var l = s.left + root.clientLeft + x, t = s.top + root.clientTop + y, w = e.offsetWidth, h = e.offsetHeight;
		return { left: l, top: t, right: l + w, bottom: t + h, width: w, height: h };
	}

	// Keeps a garnish piece (centre x, y; width gw) off the given boxes, all in stage coordinates. Returns the new centre,
	// or null when no short move clears every box while staying on the stage.
	function avoid(x, y, gw, depth, obst, s) {
		var m = 10 + (+depth || 0) * 22, hx = gw * .5 + m, hy = gw * .58 + m;
		function hits(px, py) {
			for (var i = 0; i < obst.length; i++) {
				var o = obst[i];
				if (px + hx > o.l && px - hx < o.r && py + hy > o.t && py - hy < o.b) { return true; }
			}
			return false;
		}
		if (!hits(x, y)) { return [x, y]; }
		var cand = [];
		obst.forEach(function (o) {
			cand.push([o.l - hx, y], [o.r + hx, y], [x, o.t - hy], [x, o.b + hy]);
		});
		cand.sort(function (a, b) { return Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y); });
		for (var k = 0; k < cand.length; k++) {
			var c = cand[k];
			if (c[0] - gw * .3 < 0 || c[0] + gw * .3 > s.width || c[1] - gw * .3 < 0 || c[1] + gw * .3 > s.height) { continue; }
			if (Math.hypot(c[0] - x, c[1] - y) > Math.max(gw * 3, 260)) { break; }
			if (!hits(c[0], c[1])) { return c; }
		}
		return null;
	}

	Stage.prototype.parallax = function () {
		if (this.reduce || !this.d.drift) { return; }
		var mx = this.mx, my = this.my;
		[].forEach.call(this.gWrap.children, function (e) {
			var k = +e.getAttribute('data-depth') * 38;
			e.style.setProperty('--px', (mx * k).toFixed(1) + 'px');
			e.style.setProperty('--py', (my * k).toFixed(1) + 'px');
		});
		if (!this.busy) { this.prod.style.transform = 'rotate(' + (mx * 3).toFixed(2) + 'deg) translateX(' + (mx * 10).toFixed(1) + 'px)'; }
	};
	Stage.prototype.bindPointer = function () {
		var self = this, el = this.el;
		if (this.reduce || !this.d.drift || !window.matchMedia('(pointer: fine)').matches) { return; }
		el.addEventListener('pointermove', function (e) {
			var r = el.getBoundingClientRect();
			self.mx = (e.clientX - r.left) / r.width * 2 - 1; self.my = (e.clientY - r.top) / r.height * 2 - 1;
			self.parallax();
		});
		el.addEventListener('pointerleave', function () { self.mx = self.my = 0; self.parallax(); });
	};

	/* ---------------------------------------------------------------- The swap */

	Stage.prototype.show = function (i, fromUser) {
		var self = this, el = this.el;
		if (i === this.cur || this.busy) { return; }
		if (fromUser) { this.stopAuto(); }
		this.busy = true;
		var it = this.items[i], old = [].slice.call(this.gWrap.children);
		this.prod.style.transform = '';
		[].forEach.call(this.picks.children, function (p, k) { p.setAttribute('aria-selected', k === i ? 'true' : 'false'); p.tabIndex = k === i ? 0 : -1; });
		if (!this.reduce) {
			el.classList.add('is-pst-out');
			if (this.word) { this.word.classList.add('is-swap'); }
			old.forEach(function (e) { e.classList.add('is-off'); });
			this.prod.classList.add('is-leave');
		}
		var swap = function () {
			self.cur = i;
			self.fill(it, i);
			old.forEach(function (e) { e.remove(); });
			var done = function () {
				if (!self.reduce) {
					self.prod.classList.remove('is-leave'); self.prod.classList.add('is-enter');
					void self.prod.offsetWidth;
					self.prod.classList.remove('is-enter');
				}
				self.place(it, !self.reduce);
				el.classList.remove('is-pst-out');
				if (self.word) { self.word.classList.remove('is-swap'); }
				setTimeout(function () { self.busy = false; }, self.reduce ? 0 : 500);
				if (self.auto) { self.restart(); }
			};
			// Wait for the new picture (it is usually in the cache already), so it never swings in blank.
			if (self.img.complete && self.img.naturalWidth) { done(); } else {
				var t = setTimeout(done, 600);
				self.img.addEventListener('load', function () { clearTimeout(t); done(); }, { once: true });
			}
		};
		setTimeout(swap, this.reduce ? 0 : 420);
	};
	Stage.prototype.fill = function (it, i) {
		var el = this.el, q = this.q, set = function (s, v, html) {
			var e = q(s); if (!e) { return; }
			e.hidden = !v; if (html) { e.innerHTML = v || ''; } else { e.textContent = v || ''; }
		};
		el.style.setProperty('--pst-c', it.c);
		if (it.deep) { el.style.setProperty('--pst-deep', it.deep); } else { el.style.removeProperty('--pst-deep'); }
		if (it.w && it.h) { el.style.setProperty('--pst-ratio', (it.w / it.h).toFixed(4)); }
		if (this.d.accent) {
			document.documentElement.style.setProperty('--stage-tint', it.c);
			document.documentElement.style.setProperty('--stage-tint-deep', deepOf(it));
		}
		set('.sc-pst__over', it.over);
		set('.sc-pst__n1', it.name);
		set('.sc-pst__n2', it.name2);
		this.q('.sc-pst__n1').hidden = false;
		set('.sc-pst__text', it.text);
		set('.sc-pst__price', it.price, true);
		if (this.btn) {
			this.btn.hidden = !it.label;
			this.btn.href = it.link || '#';
			var l = this.btn.querySelector('.btn__label'); (l || this.btn).textContent = it.label || '';
		}
		if (this.track) {
			var s = '', w = String(it.word || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
			for (var k = 0; k < 6; k++) { s += '<span>' + w + '</span>'; }
			this.track.innerHTML = s;
		}
		if (this.count) { this.count.textContent = pad(i + 1); }
		if (this.label) { this.label.textContent = 'No. ' + (i + 1); }
		this.img.removeAttribute('srcset');
		if (it.srcset) { this.img.srcset = it.srcset; }
		this.img.src = it.src;
		this.img.alt = it.alt || '';
		if (it.w && it.h) { this.img.width = it.w; this.img.height = it.h; }
	};

	/* ---------------------------------------------------------------- Picks, keys, auto-advance */

	Stage.prototype.bindPicks = function () {
		var self = this;
		if (!this.picks) { return; }
		[].forEach.call(this.picks.children, function (p, i) { p.addEventListener('click', function () { self.show(i, true); }); });
		this.picks.addEventListener('keydown', function (e) {
			var d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
			var n = self.items.length;
			if (e.key === 'Home') { d = -self.cur; } else if (e.key === 'End') { d = n - 1 - self.cur; }
			if (!d) { return; }
			e.preventDefault();
			var to = (self.cur + d + n) % n;
			self.show(to, true);
			self.picks.children[to].focus();
		});
	};
	Stage.prototype.bindAuto = function () {
		var self = this;
		if (!this.auto) { return; }
		if ('IntersectionObserver' in window) {
			new IntersectionObserver(function (es) { self.inView = es[0].isIntersecting; self.restart(); }, { threshold: .35 }).observe(this.el);
		} else { this.restart(); }
		document.addEventListener('visibilitychange', function () { self.restart(); });
	};
	Stage.prototype.restart = function () {
		var self = this, el = this.el;
		clearTimeout(this.timer);
		el.classList.remove('is-pst-auto'); void el.offsetWidth;
		if (!this.auto || !this.inView || document.hidden) { return; }
		el.classList.add('is-pst-auto');
		this.timer = setTimeout(function () { self.show((self.cur + 1) % self.items.length); }, this.d.auto * 1000);
	};
	Stage.prototype.stopAuto = function () { this.auto = false; clearTimeout(this.timer); this.el.classList.remove('is-pst-auto'); };

	/* ---------------------------------------------------------------- The Shop */

	Stage.prototype.buy = function (e) {
		var self = this, d = this.d, it = this.items[this.cur], btn = this.btn;
		if (!it || !it.buy || !it.variant || !d.api || d.editor) { return; }
		e.preventDefault();
		this.stopAuto();
		btn.classList.add('is-busy'); btn.setAttribute('aria-busy', 'true');
		var end = function () { btn.classList.remove('is-busy'); btn.removeAttribute('aria-busy'); };
		nonce(d.ajax).then(function (n) {
			var h = { 'Content-Type': 'application/json' };
			if (n) { h['X-WP-Nonce'] = n; }
			return fetch(d.api + 'cart/add', { method: 'POST', headers: h, credentials: 'same-origin', body: JSON.stringify({ variant: it.variant, qty: 1 }) });
		}).then(function (r) { return r.json().catch(function () { return {}; }); }).then(function (j) {
			end();
			if (typeof j.count !== 'undefined') {
				[].forEach.call(document.querySelectorAll('[data-fw-shop-count]'), function (c) { c.textContent = j.count; });
				document.dispatchEvent(new CustomEvent('fw-shop-cart-changed', { detail: { count: j.count } }));
			}
			if (self.note) { self.note.textContent = j.ok ? (j.message || d.added) : (j.message || d.failed); }
			if (j.ok) {
				self.el.dispatchEvent(new CustomEvent('fw-shop-cart-added', { bubbles: true, detail: { line: j.line, count: j.count, variant: it.variant } }));
				if (!self.reduce) { self.fly(); }
			} else if (!self.note) { window.alert(d.failed); }
		}).catch(function () { end(); if (self.note) { self.note.textContent = d.failed; } });
	};
	Stage.prototype.fly = function () {
		var to = null, img = this.img;
		[].some.call(document.querySelectorAll('[data-fw-shop-count]'), function (c) {
			var t = c.closest('a,button') || c, r = t.getBoundingClientRect();
			if (r.width && r.height && r.bottom > 0 && r.top < window.innerHeight) { to = t; return true; }
			return false;
		});
		if (!to || !img.animate) { return; }
		var a = img.getBoundingClientRect(), b = to.getBoundingClientRect(), f = document.createElement('img');
		f.className = 'sc-pst__fly'; f.src = img.currentSrc || img.src; f.alt = '';
		f.style.cssText = 'left:' + a.left + 'px;top:' + a.top + 'px;width:' + a.width + 'px;height:' + a.height + 'px';
		document.body.appendChild(f);
		f.animate([
			{ transform: 'translate(0,0) scale(1)', opacity: 1 },
			{ transform: 'translate(' + (b.left + b.width / 2 - a.left - a.width / 2) + 'px,' + (b.top + b.height / 2 - a.top - a.height / 2) + 'px) scale(.06) rotate(25deg)', opacity: .5 }
		], { duration: 800, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = function () {
			f.remove(); to.classList.add('is-pst-bump'); setTimeout(function () { to.classList.remove('is-pst-bump'); }, 360);
		};
	};

	function init() {
		[].forEach.call(document.querySelectorAll('.sc-pst[data-pst]'), function (el) {
			if (el.__pst) { return; }
			el.__pst = new Stage(el);
		});
	}
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
