/*
 * Product Wall: a wall of product pictures; a click flies one up close.
 * The wall is a grid of links (one per product, to its page), so it works with no script. With the script a click
 * opens the stage: the product's big picture flies from its tile (it grows from the tile's own rectangle while a
 * clip opens around it) to a framed spot, then the panel fades in beside it with the product's kind, name, price,
 * words, option buttons and Add to cart. The arrows (and the left / right keys) change product without leaving the
 * stage: the pictures crossfade and the panel swaps. Back (or Esc) flies it home and gives the focus back to its
 * tile. Adding goes through the Shop's REST API (fw-shop/v1/cart/add); every price is the Shop's own HTML. Then the
 * picture, or a small icon that rides up, flies to the header's cart and the count bumps. With less motion: no
 * flight and no ride, the stage just appears.
 */
(function () {
	'use strict';

	var cfg = window.upwPwlCfg || {};

	function reduced() {
		if (cfg.reducedMotion === false) { return false; }
		if (typeof window.upwReduceMotion === 'function') { return !!window.upwReduceMotion(); }
		return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
	}
	function inView(el, cb) {
		if ('IntersectionObserver' in window) {
			var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); cb(); } }, { threshold: 0.15 });
			io.observe(el);
			return;
		}
		cb();
	}
	function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
	function pad(n) { return (n < 10 ? '0' : '') + n; }

	var EASE = 'cubic-bezier(.76,0,.24,1)';
	var noncePromise = null;
	function nonce(ajax) {
		if (!noncePromise) {
			noncePromise = fetch(ajax + '?action=fw_shop_nonce', { credentials: 'same-origin' })
				.then(function (r) { return r.json(); }).then(function (j) { return (j && j.nonce) || ''; })
				.catch(function () { return ''; });
		}
		return noncePromise;
	}
	// The box (in the picture's own shape) that covers a rectangle.
	function cover(x, y, w, h, R) { var bw = Math.max(w, h * R), bh = bw / R; return { x: x + (w - bw) / 2, y: y + (h - bh) / 2, w: bw, h: bh }; }
	function tf(b, ref) { return 'translate(' + b.x + 'px,' + b.y + 'px) scale(' + (b.w / ref.w) + ')'; }
	// The site's header, when it stays on screen: the stage goes under it (or starts below it).
	function header() {
		var list = document.querySelectorAll('header, .site-header, #masthead, [data-fw-header]');
		for (var i = 0; i < list.length; i++) {
			var h = list[i], r = h.getBoundingClientRect();
			if (r.height && r.height < 260 && r.top <= 1 && r.bottom > 0) { return h; }
		}
		return null;
	}

	function Wall(el, d) {
		var self = this;
		this.el = el; this.d = d; this.items = d.items || []; this.n = this.items.length;
		this.still = reduced();
		this.tiles = [].slice.call(el.querySelectorAll('.sc-pwall__tile'));
		this.stage = el.querySelector('.sc-pwall__stage');
		this.cur = -1; this.busy = false; this.chosen = {};
		if (!this.stage || !this.n) { return; }
		// The stage is fixed to the window; an ancestor with a transform would trap it, so it lives on <body>.
		document.body.appendChild(this.stage);
		if (this.still) { this.stage.classList.add('is-pwl-still'); }
		this.box = this.stage.querySelector('.sc-pwall__box');
		// The two pictures that crossfade up close are made here, not printed empty (an <img> with no source).
		if (!this.box.querySelector('img')) {
			for (var k = 0; k < 2; k++) { var im = document.createElement('img'); im.className = 'sc-pwall__im' + (k ? ' is-out' : ''); im.alt = ''; im.decoding = 'async'; this.box.appendChild(im); }
		}
		this.ims = [].slice.call(this.box.querySelectorAll('img'));
		this.panel = this.stage.querySelector('.sc-pwall__panel');
		this.q = function (s) { return self.stage.querySelector(s); };

		this.tiles.forEach(function (t) {
			t.addEventListener('click', function (e) {
				if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) { return; } // a new tab still works
				e.preventDefault();
				self.open(+t.getAttribute('data-i'));
			});
		});
		this.bind();
		this.clear();
		if (el.classList.contains('sc-pwall--in') && !this.still) {
			inView(el, function () { el.classList.add('is-pwl-lit'); });
		} else {
			el.classList.add('is-pwl-lit');
		}
	}

	// A tag under the overlay words or the hint waits for its tile's hover or focus instead of colliding with them.
	Wall.prototype.clear = function () {
		var self = this, over = [].slice.call(this.el.querySelectorAll('.sc-pwall__mark, .sc-pwall__hint')).map(function (o) { return o.getBoundingClientRect(); })
			.filter(function (r) { return r.width > 2 && r.height > 2; });
		var hit = function (a, b) { return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top; };
		this.tiles.forEach(function (t) {
			var tag = t.querySelector('.sc-pwall__tag');
			if (!tag) { return; }
			var r = tag.getBoundingClientRect(), under = false;
			for (var i = 0; i < over.length && !under; i++) { under = hit(r, over[i]); }
			tag.classList.toggle('is-under', under);
		});
		if (!this.clearBound) {
			this.clearBound = true;
			var tm = 0;
			window.addEventListener('resize', function () { clearTimeout(tm); tm = setTimeout(function () { self.clear(); }, 120); });
			if (document.fonts && document.fonts.ready) { document.fonts.ready.then(function () { self.clear(); }); }
		}
	};
	Wall.prototype.ratio = function (i) {
		var s = this.items[i].stage || {};
		return s.w && s.h ? s.w / s.h : 16 / 9;
	};
	// Where the stage starts (below a header that stays on top) and its size.
	Wall.prototype.frame = function () {
		var top = 0, st = this.stage;
		st.style.top = ''; st.style.zIndex = '';
		if (!st.classList.contains('sc-pwall__stage--top')) {
			var h = header();
			if (h) {
				var cs = getComputedStyle(h), z = parseInt(cs.zIndex, 10);
				if ((cs.position === 'fixed' || cs.position === 'sticky') && z > 1) {
					st.style.zIndex = String(z - 1); // under the header: the header (and its cart) stays on top
				} else {
					top = Math.max(0, Math.round(h.getBoundingClientRect().bottom));
					st.style.top = top + 'px';
				}
			}
		}
		this.top = top;
		return { w: window.innerWidth, h: window.innerHeight - top, top: top };
	};
	// The picture's place up close.
	Wall.prototype.closeBox = function (i, f) {
		var d = this.d, R = this.ratio(i), b, s;
		if (f.w <= 860) {
			b = cover(0, 0, f.w, f.h * 0.62, R); s = d.zoomM || 0.8;
			return { x: f.w * 0.5 - b.w * s * 0.5, y: f.h * 0.29 - b.h * s * 0.5, w: b.w * s, h: b.h * s };
		}
		b = cover(0, 0, f.w, f.h, R); s = d.zoom || 1.06;
		// Off centre, the picture still reaches both edges of the screen (no strip beside it).
		s = Math.max(s, Math.min(s * 1.3, Math.max(2 * Math.max(d.x, 1 - d.x) * f.w / b.w, 2 * Math.max(d.y, 1 - d.y) * f.h / b.h)));
		return { x: f.w * d.x - b.w * s * 0.5, y: f.h * d.y - b.h * s * 0.5, w: b.w * s, h: b.h * s };
	};
	Wall.prototype.fromTile = function (i, f) {
		var r = this.tiles[i].getBoundingClientRect(), top = f.top;
		return {
			box: cover(r.left, r.top - top, r.width, r.height, this.ratio(i)),
			clip: 'inset(' + Math.max(0, r.top - top) + 'px ' + Math.max(0, f.w - r.right) + 'px ' + Math.max(0, f.h - (r.bottom - top)) + 'px ' + Math.max(0, r.left) + 'px)'
		};
	};
	Wall.prototype.place = function (b) { this.box.style.width = b.w + 'px'; this.box.style.height = b.h + 'px'; };
	Wall.prototype.picture = function (img, i) {
		var it = this.items[i], s = it.stage || {};
		if (s.srcset) { img.srcset = s.srcset; img.sizes = '100vw'; } else { img.removeAttribute('srcset'); }
		img.src = s.src; img.alt = it.alt || it.name;
	};
	Wall.prototype.shown = function () { return this.ims[0].classList.contains('is-out') ? this.ims[1] : this.ims[0]; };

	Wall.prototype.open = function (i) {
		if (this.busy || this.cur >= 0) { return; }
		var self = this, st = this.stage, f, b, a;
		this.cur = i; this.opener = this.tiles[i];
		this.picture(this.ims[0], i); this.ims[0].classList.remove('is-out'); this.ims[1].classList.add('is-out');
		this.fill(i);
		st.hidden = false;
		f = this.frame(); b = this.closeBox(i, f); this.place(b);
		st.classList.add('is-on'); this.el.classList.add('is-pwl-open');
		this.lock(true);
		var ready = function () { self.busy = false; st.classList.add('is-ready'); var bk = self.q('.sc-pwall__back'); if (bk) { bk.focus({ preventScroll: true }); } };
		if (this.still || !this.box.animate) { this.box.style.transform = tf(b, b); ready(); return; }
		this.busy = true;
		a = this.fromTile(i, f);
		this.box.animate([{ transform: tf(a.box, b) }, { transform: tf(b, b) }], { duration: this.d.ms, easing: EASE, fill: 'forwards' });
		st.animate([{ clipPath: a.clip }, { clipPath: 'inset(0px 0px 0px 0px)' }], { duration: this.d.ms, easing: EASE, fill: 'forwards' }).onfinish = ready;
	};
	Wall.prototype.close = function () {
		if (this.busy || this.cur < 0) { return; }
		var self = this, st = this.stage, i = this.cur, f, b, a, ms;
		st.classList.remove('is-ready');
		var done = function () {
			st.classList.remove('is-on'); st.hidden = true; self.el.classList.remove('is-pwl-open');
			st.getAnimations && st.getAnimations().forEach(function (x) { x.cancel(); });
			self.box.getAnimations && self.box.getAnimations().forEach(function (x) { x.cancel(); });
			self.lock(false); self.busy = false; self.cur = -1;
			var t = self.tiles[i]; if (t) { t.focus({ preventScroll: true }); }
		};
		if (this.still || !this.box.animate) { done(); return; }
		this.busy = true;
		f = this.frame(); b = this.closeBox(i, f); a = this.fromTile(i, f);
		ms = Math.round(this.d.ms * 0.82);
		this.box.animate([{ transform: tf(b, b) }, { transform: tf(a.box, b) }], { duration: ms, delay: 150, easing: EASE, fill: 'forwards' });
		st.animate([{ clipPath: 'inset(0px 0px 0px 0px)' }, { clipPath: a.clip }], { duration: ms, delay: 150, easing: EASE, fill: 'forwards' }).onfinish = done;
	};
	// Next / previous: the stage stays, the picture crossfades and the panel swaps.
	Wall.prototype.go = function (dir) {
		if (this.busy || this.cur < 0 || this.n < 2) { return; }
		var self = this, st = this.stage, i = (this.cur + dir + this.n) % this.n;
		var show = this.shown() === this.ims[0] ? this.ims[1] : this.ims[0], hide = show === this.ims[0] ? this.ims[1] : this.ims[0];
		this.cur = i;
		var f = this.frame(), b = this.closeBox(i, f);
		this.picture(show, i);
		var swap = function () {
			self.box.getAnimations && self.box.getAnimations().forEach(function (x) { x.cancel(); });
			self.place(b); self.box.style.transform = tf(b, b);
			show.classList.remove('is-out'); hide.classList.add('is-out');
		};
		(show.decode ? show.decode() : Promise.resolve()).catch(function () {}).then(swap);
		if (this.still) { this.fill(i); return; }
		st.classList.remove('is-ready');
		setTimeout(function () { self.fill(i); st.classList.add('is-ready'); }, 260);
	};
	Wall.prototype.lock = function (on) {
		var de = document.documentElement;
		if (on) {
			this.scrollGap = window.innerWidth - de.clientWidth;
			de.classList.add('sc-pwall-locked');
			if (this.scrollGap > 0) { de.style.paddingRight = this.scrollGap + 'px'; }
		} else {
			de.classList.remove('sc-pwall-locked'); de.style.paddingRight = '';
		}
	};

	/* ---------------------------------------------------------------- The panel */

	Wall.prototype.variant = function (i) {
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
	Wall.prototype.fill = function (i) {
		var self = this, d = this.d, it = this.items[i], q = this.q, k;
		if (!this.chosen[i]) { this.chosen[i] = {}; for (k in it.first) { if (Object.prototype.hasOwnProperty.call(it.first, k)) { this.chosen[i][k] = it.first[k]; } } }
		this.stage.setAttribute('aria-label', it.name);
		var kind = q('.sc-pwall__kind'); kind.textContent = it.kind; kind.hidden = !it.kind;
		q('.sc-pwall__name').textContent = it.name;
		var spec = q('.sc-pwall__spec'); spec.innerHTML = it.spec; spec.hidden = !it.spec; // already made safe on the server
		var html = '';
		it.options.forEach(function (o, n) {
			var name = d.uid + '-' + it.id + '-' + n, picked = String(self.chosen[i][o.name] == null ? '' : self.chosen[i][o.name]);
			html += '<fieldset class="sc-pwall__option"><legend class="sc-pwall__legend">' + esc(o.name) + '</legend><div class="sc-pwall__values">';
			o.values.forEach(function (v) {
				var color = o.style === 'swatch' && o.colors ? (o.colors[v] || '') : '';
				html += '<label class="sc-pwall__choice' + (color ? ' sc-pwall__choice--swatch' : '') + '"><input type="radio" name="' + esc(name) + '" value="' + esc(v) + '" data-opt="' + esc(o.name) + '"' + (String(v) === picked ? ' checked' : '') + '>';
				html += color ? '<span style="--pwl-swatch:' + esc(color) + '" title="' + esc(v) + '"><span class="sc-pwall__sr">' + esc(v) + '</span></span>' : '<span>' + esc(v) + '</span>';
				html += '</label>';
			});
			html += '</div></fieldset>';
		});
		var opts = q('.sc-pwall__opts'); opts.innerHTML = html; opts.hidden = !html;
		var det = q('.sc-pwall__details'); if (det) { det.href = it.url; }
		var count = q('.sc-pwall__count'); if (count) { count.textContent = pad(i + 1) + ' / ' + pad(this.n); }
		var note = q('.sc-pwall__note'); note.textContent = ''; note.className = 'sc-pwall__note';
		var add = q('.sc-pwall__add'); add.classList.remove('is-added');
		this.price();
	};
	Wall.prototype.price = function () {
		var i = this.cur, it = this.items[i], v = this.variant(i), q = this.q;
		var price = q('.sc-pwall__price'), add = q('.sc-pwall__add'), see = q('.sc-pwall__see');
		price.innerHTML = v ? v.price : it.price; // the Shop's own price HTML
		price.hidden = !price.textContent.trim();
		var buy = it.buy && this.d.api;
		add.hidden = !buy;
		add.disabled = !v || v.out;
		add.textContent = v && v.out ? (v.stock || this.d.label) : this.d.label;
		see.hidden = !!buy; see.href = it.url;
	};
	Wall.prototype.add = function () {
		var self = this, d = this.d, i = this.cur, v = this.variant(i), q = this.q, st = this.stage;
		var btn = q('.sc-pwall__add'), note = q('.sc-pwall__note');
		if (!v) { note.className = 'sc-pwall__note is-error'; note.textContent = d.choose; return; }
		if (!d.api || btn.classList.contains('is-busy')) { return; }
		btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.classList.add('is-busy');
		nonce(d.ajax).then(function (n) {
			var h = { 'Content-Type': 'application/json' };
			if (n) { h['X-WP-Nonce'] = n; }
			return fetch(d.api + 'cart/add', { method: 'POST', headers: h, credentials: 'same-origin', body: JSON.stringify({ variant: v.id, qty: 1 }) });
		}).then(function (r) { return r.json().catch(function () { return {}; }); }).then(function (j) {
			btn.disabled = false; btn.removeAttribute('aria-busy'); btn.classList.remove('is-busy');
			if (self.cur === i && !st.contains(document.activeElement)) { btn.focus({ preventScroll: true }); }
			var count = function () {
				if (typeof j.count === 'undefined') { return; }
				[].forEach.call(document.querySelectorAll('[data-fw-shop-count]'), function (c) { c.textContent = j.count; c.setAttribute('data-n', j.count); });
				try { document.dispatchEvent(new CustomEvent('fw-shop-cart-changed', { detail: { count: j.count } })); } catch (e) {}
			};
			note.className = 'sc-pwall__note ' + (j.ok ? 'is-ok' : 'is-error');
			note.textContent = (j.message || d.failed) + ' ';
			if (j.ok) {
				if (j.cart_url) { var a = document.createElement('a'); a.href = j.cart_url; a.textContent = j.cart_label || ''; note.appendChild(a); }
				btn.classList.add('is-added'); btn.textContent = d.added;
				setTimeout(function () { if (self.cur === i) { btn.classList.remove('is-added'); self.price(); } }, 1800);
				try { st.dispatchEvent(new CustomEvent('fw-shop-cart-added', { bubbles: true, detail: { line: j.line || '', count: j.count, variant: v.id } })); } catch (e) {}
				self.fly(btn, count);
			} else {
				count();
			}
		}).catch(function () {
			btn.disabled = false; btn.removeAttribute('aria-busy'); btn.classList.remove('is-busy');
			note.className = 'sc-pwall__note is-error'; note.textContent = d.failed;
		});
	};
	// To the header's cart (the first cart count that can be seen): the picture shrinks into it, or the icon rides up.
	Wall.prototype.fly = function (btn, done) {
		var to = null, d = this.d;
		[].some.call(document.querySelectorAll('[data-fw-shop-count]'), function (c) {
			var t = c.closest('a') || c, r = t.getBoundingClientRect();
			if (r.width && r.height && r.bottom > 0 && r.top < window.innerHeight) { to = t; return true; }
			return false;
		});
		var bump = function () {
			done();
			if (!to) { return; }
			to.classList.remove('is-pwl-bump'); void to.offsetWidth; to.classList.add('is-pwl-bump');
			setTimeout(function () { to.classList.remove('is-pwl-bump'); }, 520);
		};
		if (!to || this.still || d.fly === 'none' || !btn.animate) { bump(); return; }
		var c = to.getBoundingClientRect(), f;
		if (d.fly === 'icon' && d.icon) {
			var a = btn.getBoundingClientRect(), x0 = a.left + a.width / 2 - 23, y0 = a.top - 40, x1 = c.left + c.width / 2 - 23, y1 = c.top + c.height / 2 - 18;
			f = document.createElement('img'); f.src = d.icon; f.alt = ''; f.className = 'sc-pwall__fly sc-pwall__fly--icon';
			document.body.appendChild(f);
			f.animate([
				{ transform: 'translate(' + x0 + 'px,' + (y0 + 30) + 'px)', opacity: 0 },
				{ transform: 'translate(' + x0 + 'px,' + y0 + 'px)', opacity: 1, offset: 0.12 },
				{ transform: 'translate(' + (x0 + 40) + 'px,' + y0 + 'px) rotate(-14deg)', offset: 0.3 },
				{ transform: 'translate(' + ((x0 + x1) / 2) + 'px,' + (Math.min(y0, y1) - 60) + 'px) rotate(-8deg)', offset: 0.65 },
				{ transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.5)', opacity: 0 }
			], { duration: 1300, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = function () { f.remove(); bump(); };
			return;
		}
		var img = this.shown(), r = img.getBoundingClientRect(), w = Math.min(220, r.width * 0.3), h = w * (r.height / r.width);
		var sx = r.left + r.width * this.d.x - w / 2, sy = r.top + r.height / 2 - h / 2;
		if (window.innerWidth <= 860) { sx = r.left + r.width / 2 - w / 2; }
		f = document.createElement('img'); f.src = img.currentSrc || img.src; f.alt = ''; f.className = 'sc-pwall__fly';
		f.style.cssText = 'left:' + sx + 'px;top:' + sy + 'px;width:' + w + 'px;height:' + h + 'px';
		document.body.appendChild(f);
		f.animate([
			{ transform: 'translate(0,0) scale(1)', opacity: 1 },
			{ transform: 'translate(' + (c.left + c.width / 2 - sx - w / 2) + 'px,' + (c.top + c.height / 2 - sy - h / 2) + 'px) scale(.08)', opacity: 0.6 }
		], { duration: 800, easing: 'cubic-bezier(.5,0,.75,0)' }).onfinish = function () { f.remove(); bump(); };
	};

	/* ---------------------------------------------------------------- Controls */

	Wall.prototype.bind = function () {
		var self = this, st = this.stage, q = this.q;
		q('.sc-pwall__back').addEventListener('click', function () { self.close(); });
		var prev = q('.sc-pwall__prev'), next = q('.sc-pwall__next');
		if (prev) { prev.addEventListener('click', function () { self.go(-1); }); }
		if (next) { next.addEventListener('click', function () { self.go(1); }); }
		q('.sc-pwall__add').addEventListener('click', function () { self.add(); });
		this.panel.addEventListener('change', function (e) {
			var t = e.target;
			if (!t || !t.getAttribute('data-opt')) { return; }
			self.chosen[self.cur] = self.chosen[self.cur] || {};
			self.chosen[self.cur][t.getAttribute('data-opt')] = t.value;
			q('.sc-pwall__add').classList.remove('is-added');
			self.price();
		});
		// On the document: a button that is busy (disabled) drops the focus out of the stage.
		document.addEventListener('keydown', function (e) {
			if (self.cur < 0) { return; }
			if (!st.contains(document.activeElement) && e.key !== 'Escape' && e.key !== 'Tab') { st.querySelector('.sc-pwall__back').focus({ preventScroll: true }); }
			var radio = e.target && e.target.type === 'radio';
			if (e.key === 'Escape') { e.preventDefault(); self.close(); }
			else if (!radio && e.key === 'ArrowRight') { e.preventDefault(); self.go(1); }
			else if (!radio && e.key === 'ArrowLeft') { e.preventDefault(); self.go(-1); }
			else if (e.key === 'Tab') { // keep the focus inside the stage
				var f = [].filter.call(st.querySelectorAll('a[href], button, input'), function (x) {
					return !x.disabled && !x.hidden && x.offsetParent !== null && !(x.type === 'radio' && !x.checked && st.querySelector('input[name="' + x.name + '"]:checked'));
				});
				if (!f.length) { return; }
				var first = f[0], last = f[f.length - 1];
				if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
				else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
			}
		});
		var t = 0;
		window.addEventListener('resize', function () {
			clearTimeout(t);
			t = setTimeout(function () {
				if (self.cur < 0 || self.busy) { return; }
				var f = self.frame(), b = self.closeBox(self.cur, f);
				self.box.getAnimations && self.box.getAnimations().forEach(function (x) { x.cancel(); });
				st.getAnimations && st.getAnimations().forEach(function (x) { x.cancel(); });
				self.place(b); self.box.style.transform = tf(b, b);
			}, 80);
		});
	};

	function boot() {
		[].forEach.call(document.querySelectorAll('.sc-pwall[data-pwl]:not(.is-pwl-ready)'), function (el) {
			var d;
			try { d = JSON.parse(el.getAttribute('data-pwl') || '{}'); } catch (e) { return; }
			if (d.editor) { return; }
			el.classList.add('is-pwl-ready');
			new Wall(el, d);
		});
	}
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }
	document.addEventListener('fw:shortcode:rendered', boot);
})();
