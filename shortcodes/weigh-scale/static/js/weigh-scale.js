/**
 * Weigh Scale — each product button drops its picture onto the scale; the needle swings to the new weight on a
 * damped spring (it overshoots by about 4%, like a real dial), the grams and price count up, and the button
 * under the products adds the whole pile to the cart through the Shop's REST API (fw-shop/v1/cart/add), one call
 * per product with its quantity. The price shown is only the sum of the prices on the buttons; the cart works out
 * the real total. With reduced motion nothing falls and the needle jumps.
 *
 * Fires `upw-weigh-change` on document ({ grams, total, count, items }) and fills any
 * [data-upw-weigh-grams] / [data-upw-weigh-total] / [data-upw-weigh-count] on the page (a header counter).
 */
(function () {
	'use strict';

	var CFG = window.upwWscCfg || {};
	var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
	function still() { return CFG.reducedMotion !== false && mq && mq.matches; }
	function fmt(t) { var a = [].slice.call(arguments, 1); return String(t).replace(/%(\d)\$s/g, function (m, n) { return a[n - 1]; }); }

	var noncePromise = null;
	function nonce(ajax) {
		if (!noncePromise) {
			noncePromise = fetch(ajax + '?action=fw_shop_nonce', { credentials: 'same-origin' })
				.then(function (r) { return r.json(); }).then(function (j) { return (j && j.nonce) || ''; })
				.catch(function () { return ''; });
		}
		return noncePromise;
	}

	function Scale(root) {
		this.root = root;
		this.d = JSON.parse(root.getAttribute('data-wsc') || '{}');
		try { this.items = JSON.parse(root.querySelector('.sc-wsc__data').textContent); } catch (e) { this.items = []; }
		this.pile = [];
		this.box = root.querySelector('.sc-wsc__pile');
		this.inner = root.querySelector('.sc-wsc__pile-in');
		this.scale = root.querySelector('.sc-wsc__scale');
		this.needle = root.querySelector('.sc-wsc__needle');
		this.gEl = root.querySelector('.sc-wsc__grams b');
		this.pEl = root.querySelector('.sc-wsc__total b');
		this.addBtn = root.querySelector('.sc-wsc__add');
		this.undoBtn = root.querySelector('.sc-wsc__undo');
		this.clearBtn = root.querySelector('.sc-wsc__clear');
		this.result = root.querySelector('.sc-wsc__result');
		this.shown = { g: 0, p: 0 };
		this.ang = -150; this.vel = 0; this.target = -150; this.nraf = 0; this.craf = 0;
		this.box.classList.add('is-empty');
		this.bind();
		root.classList.add('is-wsc-live');
	}

	Scale.prototype.money = function (v) {
		var m = this.d.money || { sym: '', dec: 2, ts: ',', dp: '.' };
		var s = Math.abs(v).toFixed(m.dec), parts = s.split('.');
		parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, m.ts);
		return (v < 0 ? '-' : '') + m.sym + parts.join(m.dp);
	};
	Scale.prototype.grams = function (g) { return Math.round(g).toString().replace(/\B(?=(\d{3})+(?!\d))/g, (this.d.money || {}).ts || ','); };

	Scale.prototype.total = function () {
		var self = this;
		return this.pile.reduce(function (a, i) { return { g: a.g + self.items[i].g, p: a.p + self.items[i].price }; }, { g: 0, p: 0 });
	};

	/* ---------------------------------------------------------------- The numbers */

	Scale.prototype.countTo = function (g, p) {
		var self = this, g0 = this.shown.g, p0 = this.shown.p, t0 = performance.now(), dur = still() ? 0 : 700;
		cancelAnimationFrame(this.craf);
		var step = function (t) {
			var k = dur ? Math.min(1, (t - t0) / dur) : 1, e = 1 - Math.pow(1 - k, 4);
			self.shown.g = g0 + (g - g0) * e; self.shown.p = p0 + (p - p0) * e;
			if (self.gEl) { self.gEl.textContent = self.grams(self.shown.g); }
			if (self.pEl) { self.pEl.textContent = self.money(self.shown.p); }
			if (k < 1) { self.craf = requestAnimationFrame(step); }
		};
		if (dur) { this.craf = requestAnimationFrame(step); } else { step(t0); }
	};

	// The needle: a damped spring (stiffness 90, damping 13.5: about 4% overshoot), stopped at the top of the dial.
	Scale.prototype.needleTo = function (g) {
		var self = this;
		this.target = -150 + Math.min(g, this.d.top || 2500) / (this.d.top || 2500) * 300;
		if (still()) { this.ang = this.target; this.vel = 0; this.needle.style.transform = 'rotate(' + this.ang + 'deg)'; return; }
		if (this.nraf) { return; }
		var last = performance.now();
		var tick = function (t) {
			var dt = Math.min(0.032, (t - last) / 1000); last = t;
			self.vel += ((self.target - self.ang) * 90 - self.vel * 13.5) * dt;
			self.ang += self.vel * dt;
			if (Math.abs(self.target - self.ang) < 0.05 && Math.abs(self.vel) < 0.05) { self.ang = self.target; self.nraf = 0; }
			else { self.nraf = requestAnimationFrame(tick); }
			self.needle.style.transform = 'rotate(' + self.ang + 'deg)';
		};
		this.nraf = requestAnimationFrame(tick);
	};

	/* ---------------------------------------------------------------- The pile */

	// Rows like a heap: the widest at the bottom, each row above a little narrower. Heavier dishes are drawn bigger (by area).
	// Only the last 9 pictures are drawn; a pile taller than its box shrinks to fit.
	Scale.prototype.lay = function (dropLast) {
		var self = this, W = this.box.clientWidth, k = W / 380, ov = 14 * k, cs = getComputedStyle(this.box);
		var H = parseFloat(cs.getPropertyValue('--wsc-pile-h')) || 440, H0 = parseFloat(cs.getPropertyValue('--wsc-pile-min')) || 0;
		this.inner.textContent = '';
		this.box.classList.toggle('is-empty', !this.pile.length);
		var vis = this.pile.filter(function (i) { return self.items[i].img; }).slice(-9);
		// A picture's area grows with its weight (a 400 g burger is about 165 px wide on a 380 px pile), whatever its shape.
		var width = function (i) { var it = self.items[i], a = it.img.w / it.img.h; return Math.round(Math.max(W * 0.17, Math.min(W * 0.5, k * Math.sqrt(62 * Math.max(60, it.g) * a)))); };
		var rows = [], row = [], rw = 0, cap = W * 0.78;
		vis.forEach(function (i) {
			var w = width(i);
			if (row.length && rw + w - ov > cap) { rows.push(row); row = []; rw = 0; cap = Math.max(W * 0.4, cap - 50 * k); }
			row.push(i); rw += w - (row.length > 1 ? ov : 0);
		});
		if (row.length) { rows.push(row); }
		var base = 0, n = 0, top = 0;
		rows.forEach(function (r, ri) {
			var ws = r.map(width), tot = ws.reduce(function (a, b) { return a + b; }, 0) - ov * (r.length - 1), x = (W - tot) / 2, maxH = 0;
			r.forEach(function (i, j) {
				var it = self.items[i], w = ws[j], h = w * it.img.h / it.img.w, im = new Image();
				maxH = Math.max(maxH, h);
				im.className = 'sc-wsc__dish'; im.alt = ''; im.decoding = 'async';
				if (it.img.srcset) { im.srcset = it.img.srcset; im.sizes = w + 'px'; }
				im.src = it.img.src; im.width = it.img.w; im.height = it.img.h; im.style.width = w + 'px';
				var rot = ((n * 53) % 7 - 3) * (ri ? 1.4 : 0.6);
				im.style.left = x + 'px'; im.style.bottom = base + 'px'; im.style.transform = 'rotate(' + rot + 'deg)';
				im.style.setProperty('--wsc-r0', (rot - 10) + 'deg');
				im.style.zIndex = 10 + ri * 10 + (j % 2 ? 1 : 2);
				if (dropLast && n === vis.length - 1 && !still()) {
					im.classList.add('is-drop');
					im.addEventListener('animationend', function () { im.classList.remove('is-drop'); self.thud(); }, { once: true });
				}
				self.inner.appendChild(im);
				x += w - ov; n++; top = Math.max(top, base + h);
			});
			base += maxH * 0.5;
		});
		this.inner.style.transform = top > H ? 'scale(' + (H / top) + ')' : '';
		this.room(Math.max(H0, Math.min(H, Math.ceil(top))));
	};
	// The pile's room starts small and grows with the heap, so an empty scale sits close to what is above it. While the
	// scale is on screen beside the buttons, the page scrolls by the same amount, so both stay where the visitor is tapping.
	Scale.prototype.room = function (h) {
		var box = this.box, old = box.offsetHeight;
		if (Math.abs(h - old) < 1) { return; }
		// Stacked (buttons above the scale): leave the scroll alone, so the buttons stay under the visitor's thumb.
		var r = this.scale.getBoundingClientRect(), c = this.root.querySelector('.sc-wsc__controls');
		var stacked = c && c.getBoundingClientRect().bottom <= box.getBoundingClientRect().top + 1;
		var keep = !stacked && r.top < window.innerHeight && r.bottom > 0;
		box.style.height = h + 'px';
		if (keep) {
			var d = this.scale.getBoundingClientRect().top - r.top;
			if (d) { window.scrollBy(0, d); }
		}
	};
	Scale.prototype.thud = function () {
		var s = this.scale; s.classList.remove('is-thud'); void s.offsetWidth; s.classList.add('is-thud');
	};

	/* ---------------------------------------------------------------- Changes */

	Scale.prototype.sync = function (dropLast, say) {
		var self = this, t = this.total(), n = this.pile.length;
		this.countTo(t.g, t.p);
		// A dish that falls moves the needle when it lands; one without a picture (or a removal) moves it at once.
		if (dropLast && !still() && this.items[this.pile[n - 1]].img) { setTimeout(function () { self.needleTo(t.g); }, 480); } else { this.needleTo(t.g); }
		if (!dropLast && !still() && this.pile.length) { this.thud(); }
		this.lay(dropLast);
		if (this.addBtn) { this.addBtn.disabled = !n || !this.d.api; }
		if (this.undoBtn) { this.undoBtn.disabled = !n; }
		if (this.clearBtn) { this.clearBtn.disabled = !n; }
		if (say !== undefined) {
			this.result.className = 'sc-wsc__result';
			this.result.textContent = say + ' ' + fmt(this.d.sTotal, this.grams(t.g), this.money(t.p));
		}
		var gs = this.grams(t.g) + ' g', ps = this.money(t.p);
		[].forEach.call(document.querySelectorAll('[data-upw-weigh-grams]'), function (el) { el.textContent = gs; });
		[].forEach.call(document.querySelectorAll('[data-upw-weigh-total]'), function (el) { el.textContent = ps; });
		[].forEach.call(document.querySelectorAll('[data-upw-weigh-count]'), function (el) { el.textContent = n; });
		document.dispatchEvent(new CustomEvent('upw-weigh-change', { detail: { grams: t.g, total: t.p, count: n, items: this.pile.map(function (i) { return self.items[i].variant; }), scale: this.root } }));
	};

	Scale.prototype.add = function (i) {
		this.pile.push(i);
		this.sync(true, fmt(this.d.sAdded, this.items[i].name));
	};

	// Every dish in the cart: one call per product, with how many of it are on the scale.
	Scale.prototype.toCart = function () {
		var self = this, d = this.d, btn = this.addBtn, counts = {}, order = [];
		if (!btn || !this.pile.length || !d.api) { return; }
		this.pile.forEach(function (i) { var v = self.items[i].variant; if (!counts[v]) { counts[v] = 0; order.push(v); } counts[v]++; });
		btn.disabled = true; btn.classList.add('is-busy'); btn.setAttribute('aria-busy', 'true');
		this.result.className = 'sc-wsc__result'; this.result.textContent = '';
		var last = null, ok = true;
		var chain = nonce(d.ajax).then(function (n) {
			var h = { 'Content-Type': 'application/json' };
			if (n) { h['X-WP-Nonce'] = n; }
			return order.reduce(function (p, v) {
				return p.then(function () {
					if (!ok) { return null; }
					return fetch(d.api + 'cart/add', { method: 'POST', headers: h, credentials: 'same-origin', body: JSON.stringify({ variant: v, qty: counts[v] }) })
						.then(function (r) { return r.json().catch(function () { return {}; }); })
						.then(function (j) {
							last = j;
							if (!j || !j.ok) { ok = false; return; }
							// What went in comes off the scale, so a failure part-way leaves only what is still to add.
							self.pile = self.pile.filter(function (i) { return self.items[i].variant !== v; });
						});
				});
			}, Promise.resolve());
		});
		chain.then(function () {
			btn.classList.remove('is-busy'); btn.removeAttribute('aria-busy');
			if (last && typeof last.count !== 'undefined') {
				[].forEach.call(document.querySelectorAll('[data-fw-shop-count]'), function (c) { c.textContent = last.count; c.setAttribute('data-n', last.count); });
				document.dispatchEvent(new CustomEvent('fw-shop-cart-changed', { detail: { count: last.count } }));
			}
			self.sync(false);
			if (!ok) {
				self.result.className = 'sc-wsc__result is-error';
				self.result.textContent = (last && last.message) || d.failed;
				return;
			}
			self.root.dispatchEvent(new CustomEvent('fw-shop-cart-added', { bubbles: true, detail: { count: last && last.count, variants: counts } }));
			if (d.after === 'cart' && (last.cart_url || d.cart)) { window.location.href = last.cart_url || d.cart; return; }
			self.result.className = 'sc-wsc__result is-ok';
			self.result.textContent = d.done;
			var url = last.cart_url || d.cart;
			if (url) { var a = document.createElement('a'); a.href = url; a.textContent = last.cart_label || d.view; self.result.appendChild(a); }
			self.headerCart();
		}).catch(function () {
			btn.classList.remove('is-busy'); btn.removeAttribute('aria-busy'); btn.disabled = !self.pile.length;
			self.result.className = 'sc-wsc__result is-error'; self.result.textContent = d.failed;
		});
	};
	// Bump the header's Shop Cart and open it, only when its icon can be seen.
	Scale.prototype.headerCart = function () {
		var box = document.querySelector('[data-fw-shop-hcart]') || document.querySelector('.fw-shop-hcart');
		if (!box) { return; }
		box.classList.remove('is-bump'); void box.offsetWidth; box.classList.add('is-bump');
		var b = box.querySelector('.fw-shop-hcart__btn'), r = b && b.getBoundingClientRect();
		if (box.hasAttribute('data-fw-shop-hcart') && r && r.bottom > 0 && r.top < window.innerHeight && b.getAttribute('aria-expanded') !== 'true') { b.click(); }
	};

	Scale.prototype.bind = function () {
		var self = this, resizeT = 0;
		this.root.querySelector('.sc-wsc__picker').addEventListener('click', function (e) {
			var b = e.target.closest('.sc-wsc__pick');
			if (b && !b.disabled) { self.add(+b.getAttribute('data-i')); }
		});
		if (this.undoBtn) {
			this.undoBtn.addEventListener('click', function () {
				var i = self.pile.pop();
				if (i !== undefined) { self.sync(false, fmt(self.d.sOff, self.items[i].name)); }
				if (!self.pile.length) { var f = self.root.querySelector(".sc-wsc__pick:not(:disabled)"); if (f) { f.focus(); } }
			});
		}
		if (this.clearBtn) {
			this.clearBtn.addEventListener('click', function () { self.pile = []; self.sync(false, self.d.sClear); });
		}
		if (this.addBtn) { this.addBtn.addEventListener('click', function () { self.toCart(); }); }
		window.addEventListener('resize', function () { clearTimeout(resizeT); resizeT = setTimeout(function () { if (self.pile.length) { self.lay(false); } }, 150); });
	};

	function init(scope) {
		[].forEach.call((scope || document).querySelectorAll('.sc-wsc'), function (el) {
			if (el.upwWsc) { return; }
			el.upwWsc = new Scale(el);
		});
	}
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', function () { init(); }); } else { init(); }
	// The page builder's live preview and the Live Editor print the element again.
	document.addEventListener('fw:shortcode:render', function (e) { init(e.target && e.target.querySelectorAll ? e.target : document); });
	window.upwWeighScaleInit = init;
})();
