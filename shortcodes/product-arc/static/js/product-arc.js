/*
 * Product Arc: Shop products on a turning board.
 * The items sit on a big circle whose centre is below the element: the middle one largest, the others smaller and
 * lower towards the sides. Items that would not fit whole fade out instead of being cut off. The board turns with the
 * arrows, a drag or swipe, a click on a side item and the left / right keys; the turn eases. The panel shows the middle
 * product (name, text, option buttons, the price of the chosen variant from the Shop) and adds it to the cart through
 * the Shop's REST API (fw-shop/v1/cart/add). No price is worked out here: every variant's price HTML comes from the
 * Shop. With less motion: no opening, no rolling, the board jumps. Without JavaScript the board is a row of links.
 */
(function () {
	'use strict';

	var cfg = window.upwParcCfg || {};

	function reduced() {
		if (cfg.reducedMotion === false) { return false; }
		if (typeof window.upwReduceMotion === 'function') { return !!window.upwReduceMotion(); }
		return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
	}
	function raf(fn) {
		if (window.upwAnimRaf && typeof window.upwAnimRaf.add === 'function') { window.upwAnimRaf.add(fn); return; }
		(function loop(now) { if (fn(now) !== false) { requestAnimationFrame(loop); } })(performance.now());
	}
	function inView(el, cb) {
		if (typeof window.upwInView === 'function') { window.upwInView(el, function (on) { cb(!!on); }, { threshold: 0, once: false }); return; }
		if ('IntersectionObserver' in window) { new IntersectionObserver(function (en) { cb(en[0].isIntersecting); }).observe(el); return; }
		cb(true);
	}
	function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
	function eio(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
	function back(t) { var c = 1.5; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
	function mix(a, b, t) { return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, s: a.s + (b.s - a.s) * t, r: a.r + (b.r - a.r) * t, o: a.o + (b.o - a.o) * t, z: b.z }; }

	var noncePromise = null;
	function nonce(ajax) {
		if (!noncePromise) {
			noncePromise = fetch(ajax + '?action=fw_shop_nonce', { credentials: 'same-origin' })
				.then(function (r) { return r.json(); }).then(function (j) { return (j && j.nonce) || ''; })
				.catch(function () { return ''; });
		}
		return noncePromise;
	}

	function Arc(el, d, items) {
		var self = this;
		this.el = el; this.d = d; this.items = items; this.n = items.length;
		this.still = reduced();
		this.board = el.querySelector('.sc-parc__board');
		this.list = el.querySelector('.sc-parc__items');
		this.lis = [].slice.call(this.list.children);
		this.ball = el.querySelector('.sc-parc__ball');
		this.panel = el.querySelector('.sc-parc__panel');
		this.cur = this.target = +d.start || 0;
		this.shown = this.cur; this.spin = 0; this.last = 0; this.intro = null; this.running = false; this.visible = false; this.started = false;
		this.chosen = {}; // product index -> { option: value }

		el.classList.add('is-parc-live');
		this.list.setAttribute('aria-hidden', 'true');
		this.lis.forEach(function (li) { var a = li.querySelector('a'); if (a) { a.setAttribute('tabindex', '-1'); } });
		[].forEach.call(el.querySelectorAll('.sc-parc__nav'), function (b) { b.hidden = false; });

		this.measure();
		this.bind();
		this.update(true);
		if ('ResizeObserver' in window) { new ResizeObserver(function () { self.measure(); self.draw(); }).observe(el); }
		else { window.addEventListener('resize', function () { self.measure(); self.draw(); }); }

		this.draw();
		if (this.still || d.intro === 'none') { this.ready(); }
		else { this.lis.forEach(function (li) { li.style.opacity = 0; }); if (this.ball) { this.ball.style.opacity = 0; } }

		inView(el, function (on) {
			self.visible = on;
			if (on && !self.started) {
				self.started = true;
				if (!self.still && d.intro !== 'none') { self.intro = 0; }
			}
			if (on) { self.go(); }
		});
	}

	Arc.prototype.ready = function () {
		this.intro = null;
		if (this.ball) { this.ball.style.display = 'none'; }
		this.el.classList.add('is-parc-ready');
	};

	Arc.prototype.measure = function () {
		var d = this.d, W = this.board.clientWidth || this.el.clientWidth;
		if (!W) { return; }
		var vw = window.innerWidth || W, dev = vw < 700 ? 2 : vw < 1024 ? 1 : 0, phone = dev === 2;
		var side = Math.max(.3, Math.min(1, +d.side || .62)), c = Math.max(0, Math.min(1, d.curve == null ? .6 : +d.curve));
		// On a phone the middle item is sized so the side items still fit whole: pz*(.5+side) + 14 <= W/2.
		var phoneSides = !(d.sides && d.sides[2] != null) || +d.sides[2] > 0;
		var pz = phone ? Math.min(+d.sizeM || 230, phoneSides ? (W / 2 - 16) / (.5 + side) : W * .7) : Math.min(+d.size || 320, W * (dev === 1 ? .34 : .3));
		pz = Math.max(80, pz);
		var R = W * (.6 + 2.4 * (1 - c) * (1 - c)) * (phone ? 1.4 : 1);
		var step = (pz * (1 + side) / 2 + (phone ? 10 : 6)) / R;
		this.W = W; this.pz = pz; this.R = R; this.step = step; this.side = side; this.phone = phone;
		this.dy = pz / 2 + 12; this.cy = this.dy + R;
		// how many on each side: no more than fit whole
		var want = (d.sides && d.sides[dev] != null) ? +d.sides[dev] : (phone ? 1 : 2), k = Math.min(want, Math.floor((this.n - 1) / 2));
		while (k > 0 && W / 2 + R * Math.sin(k * step) + pz * this.scale(k) / 2 > W - 4) { k--; }
		this.kmax = k;
		// The panel sits between the side items that reach down beside it when there is room; otherwise under them.
		var top = this.dy + pz / 2 + 18, gap = W, lowest = this.dy + pz / 2;
		for (var j = 1; j <= k; j++) {
			var sj = this.scale(j), bottom = this.cy - R * Math.cos(j * step) + pz * sj / 2;
			lowest = Math.max(lowest, bottom);
			if (bottom > top + 8) { gap = Math.min(gap, 2 * (R * Math.sin(j * step) - pz * sj / 2 - 16)); }
		}
		var flank = gap >= 380;
		var wh = flank ? top : lowest + 22;
		var s = this.el.style;
		s.setProperty('--parc-pz', pz + 'px'); s.setProperty('--parc-R', R + 'px'); s.setProperty('--parc-dy', this.dy + 'px');
		s.setProperty('--parc-cy', this.cy + 'px'); s.setProperty('--parc-wh', wh + 'px');
		s.setProperty('--parc-panel', (flank ? Math.max(280, gap) : W) + 'px');
		this.el.classList.toggle('sc-parc--stacked', !flank);
		this.el.style.minHeight = flank ? Math.ceil(lowest + 16) + 'px' : '';
	};

	Arc.prototype.scale = function (k) {
		var drop = 1 - this.side;
		return Math.max(.15, 1 - drop * Math.min(k, 1) - (drop * .2 + .04) * Math.max(0, k - 1));
	};
	Arc.prototype.wrap = function (x) { var n = this.n; x = ((x % n) + n) % n; return x > n / 2 ? x - n : x; };
	Arc.prototype.idx = function () { var n = this.n; return ((Math.round(this.target) % n) + n) % n; };

	Arc.prototype.layout = function (i, c) {
		var dd = this.wrap(i - c), a = dd * this.step, k = Math.abs(dd), km = this.kmax;
		var roll = this.d.roll && !this.still;
		return {
			x: this.W / 2 + this.R * Math.sin(a),
			y: this.cy - this.R * Math.cos(a),
			s: this.scale(k),
			r: roll ? a * 57.3 * 2.2 + i * 47 + this.spin : 0,
			o: k <= km + .15 ? 1 : Math.max(0, 1 - (k - km - .15) / .45),
			z: 100 - Math.round(k * 10)
		};
	};
	Arc.prototype.put = function (li, p) {
		li.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px) scale(' + p.s.toFixed(3) + ') rotate(' + p.r.toFixed(1) + 'deg)';
		li.style.opacity = p.o.toFixed(3);
		li.style.zIndex = p.z;
		li.style.visibility = p.o < .01 ? 'hidden' : '';
	};
	Arc.prototype.draw = function () {
		if (this.intro !== null) { return; }
		var self = this;
		this.lis.forEach(function (li, i) { self.put(li, self.layout(i, self.cur)); });
	};

	Arc.prototype.frame = function (t) {
		var dt = this.last ? Math.min(.05, (t - this.last) / 1000) : 0, self = this;
		this.last = t;
		if (this.d.roll && !this.still) { this.spin += dt * 4; }
		if (this.intro !== null) {
			this.intro = this.intro || t;
			var e = (t - this.intro) / 1000;
			if (this.d.intro === 'burst') { this.burst(e); } else { this.rise(e); }
		} else {
			this.cur += (this.target - this.cur) * Math.min(1, dt * 7);
			if (Math.abs(this.target - this.cur) < .0005) { this.cur = this.target; }
			this.draw();
		}
		var moving = this.intro !== null || this.cur !== this.target || (this.d.roll && !this.still) || this.dragging;
		if (this.visible && moving) { return true; }
		this.running = false;
		return false;
	};
	Arc.prototype.go = function () {
		if (this.running) { return; }
		var self = this;
		this.running = true; this.last = 0;
		raf(function (t) { return self.frame(t); });
	};

	// The ball pops in and squashes, the items burst out of it in a ring, then swing into the arc.
	Arc.prototype.burst = function (e) {
		var self = this, W = this.W, pz = this.pz, n = this.n, ball = this.ball;
		var bs = e < .25 ? back(e / .25) : 1, sq = e > .25 && e < .7 ? Math.sin((e - .25) / .45 * Math.PI * 2) : 0, grow = e > .7 ? 1 + (e - .7) * 2 : 1;
		if (ball) {
			ball.style.opacity = e > .7 ? Math.max(0, 1 - (e - .7) / .25) : 1;
			ball.style.transform = 'scale(' + (bs * (1 + sq * .22) * grow) + ',' + (bs * (1 - sq * .18) * grow) + ')';
		}
		var rs = this.phone ? .34 : .4, rx = this.phone ? Math.min(W / 2 - pz * rs / 2 - 12, pz * 1.15) : Math.min(W * .3, pz * .95), ryr = this.phone ? pz * .62 : rx * .62;
		this.lis.forEach(function (li, i) {
			var th = i / n * Math.PI * 2 - Math.PI / 2;
			var C = { x: W / 2, y: self.dy, s: .12, r: i * 47, o: 0, z: 50 };
			var B = { x: W / 2 + Math.cos(th) * rx, y: self.dy + Math.sin(th) * ryr, s: rs, r: i * 47 + 90, o: 1, z: 60 };
			var A = self.layout(i, self.cur), p;
			if (!self.d.roll) { C.r = B.r = 0; }
			var ea = (e - .62 - i * .03) / .5, eb = (e - 1.3) / .85;
			if (ea <= 0) { p = C; } else if (ea < 1 && eb <= 0) { p = mix(C, B, back(ea)); } else if (eb <= 0) { p = B; } else if (eb < 1) { p = mix(B, A, eio(eb)); } else { p = A; }
			p.o = Math.min(p.o, A.o + (1 - A.o) * (eb < 1 ? 1 - Math.max(0, eb) : 0));
			self.put(li, p);
		});
		if (e > 2.2) { this.ready(); this.draw(); }
	};
	// The items rise into place one after the other, from the middle out.
	Arc.prototype.rise = function (e) {
		var self = this;
		this.lis.forEach(function (li, i) {
			var A = self.layout(i, self.cur), k = Math.abs(self.wrap(i - self.cur));
			var t = Math.max(0, Math.min(1, (e - k * .12) / .7)), q = eio(t);
			self.put(li, { x: A.x, y: A.y + (1 - q) * 60, s: A.s * (.85 + .15 * q), r: A.r, o: A.o * q, z: A.z });
		});
		if (e > .7 + (this.kmax + 1) * .12) { this.ready(); this.draw(); }
	};

	Arc.prototype.turn = function (by) { this.to(Math.round(this.target) + by); };
	Arc.prototype.to = function (t) {
		this.target = t;
		if (this.still) { this.cur = t; }
		if (this.intro !== null) { this.ready(); }
		this.update(); this.draw(); this.go();
	};

	/* ---------------------------------------------------------------- The panel */

	Arc.prototype.variant = function (i) {
		var it = this.items[i], pick = this.chosen[i] || it.first || {}, vars = it.vars || [];
		for (var v = 0; v < vars.length; v++) {
			var ok = true;
			for (var o = 0; o < it.options.length; o++) {
				var name = it.options[o].name;
				if (String(vars[v].attrs[name] == null ? '' : vars[v].attrs[name]) !== String(pick[name] == null ? '' : pick[name])) { ok = false; break; }
			}
			if (ok) { return vars[v]; }
		}
		return null;
	};
	Arc.prototype.update = function (force) {
		var i = this.idx(), d = this.d, it = this.items[i], self = this;
		if (i === this.shown && !force) { return; }
		this.shown = i;
		this.lis.forEach(function (li, j) { li.classList.toggle('is-current', j === i); });
		try { this.el.dispatchEvent(new CustomEvent('upw:product-arc-change', { bubbles: true, detail: { index: i, id: it.id, name: it.name, url: it.url } })); } catch (e) {}
		if (!this.chosen[i]) { this.chosen[i] = {}; for (var k in it.first) { if (Object.prototype.hasOwnProperty.call(it.first, k)) { this.chosen[i][k] = it.first[k]; } } }
		var p = this.panel, nameA = p.querySelector('.sc-parc__name a'), text = p.querySelector('.sc-parc__text');
		if (nameA) { nameA.textContent = it.name; nameA.href = it.url; }
		if (text) { text.textContent = it.text; }
		var box = p.querySelector('.sc-parc__options');
		if (box && d.opts) {
			var html = '';
			it.options.forEach(function (o, n) {
				var name = d.uid + '-' + it.id + '-' + n, picked = String(self.chosen[i][o.name] == null ? '' : self.chosen[i][o.name]);
				html += '<fieldset class="sc-parc__option"><legend class="sc-parc__legend">' + esc(o.name) + '</legend><div class="sc-parc__values">';
				o.values.forEach(function (v) {
					var color = o.style === 'swatch' && o.colors ? (o.colors[v] || '') : '';
					html += '<label class="sc-parc__choice' + (color ? ' sc-parc__choice--swatch' : '') + '"><input type="radio" name="' + esc(name) + '" value="' + esc(v) + '" data-opt="' + esc(o.name) + '"' + (String(v) === picked ? ' checked' : '') + '>';
					html += color ? '<span style="--parc-swatch:' + esc(color) + '" title="' + esc(v) + '"><span class="screen-reader-text">' + esc(v) + '</span></span>' : '<span>' + esc(v) + '</span>';
					html += '</label>';
				});
				html += '</div></fieldset>';
			});
			box.innerHTML = html;
		}
		this.price();
		var result = p.querySelector('.sc-parc__result');
		if (result && !force) { result.textContent = ''; }
		if (!force && !this.still) { p.classList.remove('is-swap'); void p.offsetWidth; p.classList.add('is-swap'); }
	};
	Arc.prototype.price = function () {
		var i = this.idx(), it = this.items[i], v = this.variant(i), p = this.panel;
		var price = p.querySelector('.sc-parc__price'), add = p.querySelector('.sc-parc__add'), see = p.querySelector('.sc-parc__see');
		if (price) { price.innerHTML = v ? v.price : ''; } // the Shop's own price HTML
		var buy = it.buy && this.d.api && add;
		if (add) {
			add.hidden = !buy;
			add.disabled = !v || v.out;
			add.textContent = v && v.out ? (v.stock || this.d.label) : this.d.label;
		}
		if (see) { see.hidden = !!buy; see.href = it.url; }
	};

	Arc.prototype.add = function () {
		var self = this, d = this.d, i = this.idx(), it = this.items[i], v = this.variant(i), p = this.panel;
		var btn = p.querySelector('.sc-parc__add'), result = p.querySelector('.sc-parc__result');
		if (!v || !d.api) { return; }
		btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.classList.add('is-busy');
		var img = this.lis[i] && this.lis[i].querySelector('img');
		nonce(d.ajax).then(function (n) {
			var h = { 'Content-Type': 'application/json' };
			if (n) { h['X-WP-Nonce'] = n; }
			return fetch(d.api + 'cart/add', { method: 'POST', headers: h, credentials: 'same-origin', body: JSON.stringify({ variant: v.id, qty: 1 }) });
		}).then(function (r) { return r.json().catch(function () { return {}; }); }).then(function (j) {
			btn.disabled = false; btn.removeAttribute('aria-busy'); btn.classList.remove('is-busy');
			if (typeof j.count !== 'undefined') {
				[].forEach.call(document.querySelectorAll('[data-fw-shop-count]'), function (c) { c.textContent = j.count; });
			}
			result.className = 'sc-parc__result ' + (j.ok ? 'is-ok' : 'is-error');
			result.textContent = (j.message || d.failed) + ' ';
			if (j.ok && j.cart_url) {
				var a = document.createElement('a'); a.href = j.cart_url; a.textContent = j.cart_label || ''; result.appendChild(a);
				if (d.fly && !self.still && img) { self.fly(img); }
			}
		}).catch(function () { btn.disabled = false; btn.removeAttribute('aria-busy'); btn.classList.remove('is-busy'); result.className = 'sc-parc__result is-error'; result.textContent = d.failed; });
	};
	// The picture flies to the header's cart (the first cart count that can be seen).
	Arc.prototype.fly = function (img) {
		var to = null;
		[].some.call(document.querySelectorAll('[data-fw-shop-count]'), function (c) {
			var t = c.closest('a') || c, r = t.getBoundingClientRect();
			if (r.width && r.height && r.bottom > 0 && r.top < window.innerHeight) { to = t; return true; }
			return false;
		});
		if (!to || !img.animate) { return; }
		var a = img.getBoundingClientRect(), b = to.getBoundingClientRect(), f = img.cloneNode();
		f.className = 'sc-parc__fly'; f.removeAttribute('loading'); f.removeAttribute('srcset'); f.src = img.currentSrc || img.src;
		f.style.cssText = 'left:' + a.left + 'px;top:' + a.top + 'px;width:' + a.width + 'px;height:' + a.height + 'px';
		document.body.appendChild(f);
		f.animate([
			{ transform: 'translate(0,0) scale(1)', opacity: 1 },
			{ transform: 'translate(' + (b.left + b.width / 2 - a.left - a.width / 2) + 'px,' + (b.top + b.height / 2 - a.top - a.height / 2) + 'px) scale(.08) rotate(220deg)', opacity: .7 }
		], { duration: 750, easing: 'cubic-bezier(.5,0,.75,0)' }).onfinish = function () {
			f.remove(); to.classList.add('sc-parc-bump'); setTimeout(function () { to.classList.remove('sc-parc-bump'); }, 320);
		};
	};

	/* ---------------------------------------------------------------- Controls */

	Arc.prototype.bind = function () {
		var self = this, board = this.board, p = this.panel, down = null;
		var prev = p.querySelector('.sc-parc__nav--prev'), next = p.querySelector('.sc-parc__nav--next');
		if (prev) { prev.addEventListener('click', function () { self.turn(-1); }); }
		if (next) { next.addEventListener('click', function () { self.turn(1); }); }
		board.addEventListener('keydown', function (e) {
			if (e.key === 'ArrowLeft') { self.turn(-1); e.preventDefault(); }
			else if (e.key === 'ArrowRight') { self.turn(1); e.preventDefault(); }
		});
		p.addEventListener('change', function (e) {
			var t = e.target;
			if (!t || !t.getAttribute('data-opt')) { return; }
			var i = self.idx();
			self.chosen[i] = self.chosen[i] || {};
			self.chosen[i][t.getAttribute('data-opt')] = t.value;
			self.price();
		});
		p.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.sc-parc__add')) { self.add(); } });
		// The pictures are links for visitors without JavaScript; here a click turns the board instead.
		board.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.sc-parc__item a')) { e.preventDefault(); } });
		board.addEventListener('dragstart', function (e) { e.preventDefault(); }); // a link or picture would start a native drag
		board.addEventListener('pointerdown', function (e) {
			if (e.button && e.button !== 0) { return; }
			if (self.intro !== null) { self.ready(); self.draw(); }
			down = { x: e.clientX, c: self.target, moved: false, li: e.target.closest ? e.target.closest('.sc-parc__item') : null, id: e.pointerId };
		});
		board.addEventListener('pointermove', function (e) {
			if (!down) { return; }
			var dx = e.clientX - down.x;
			if (!down.moved && Math.abs(dx) > 6) {
				down.moved = true; self.dragging = true; board.classList.add('is-drag');
				try { board.setPointerCapture(down.id); } catch (er) { /* the pointer is gone */ }
			}
			if (down.moved) { self.target = down.c - dx / (self.step * self.R); self.cur = self.target; self.draw(); self.go(); }
		});
		var up = function () {
			if (!down) { return; }
			board.classList.remove('is-drag'); self.dragging = false;
			if (!down.moved && down.li) { var i = +down.li.getAttribute('data-i'); self.to(Math.round(self.target + self.wrap(i - self.target))); }
			else { self.to(Math.round(self.target)); }
			down = null;
		};
		board.addEventListener('pointerup', up);
		board.addEventListener('pointercancel', up);
	};

	function init(el) {
		if (el.__parc) { return; }
		el.__parc = true;
		var d, items;
		try { d = JSON.parse(el.getAttribute('data-parc') || '{}'); } catch (e) { return; }
		if (!d || d.editor) { return; }
		try { items = JSON.parse((el.querySelector('.sc-parc__data') || {}).textContent || '[]'); } catch (e) { return; }
		if (!items || items.length < 1) { return; }
		new Arc(el, d, items);
	}
	function scan() { [].forEach.call(document.querySelectorAll('.sc-parc'), init); }

	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', scan); } else { scan(); }
})();
