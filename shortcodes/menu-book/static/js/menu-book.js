/**
 * Menu Book — the category tabs turn a page (a leaf swings over the spine and the new page is shown halfway), or the
 * pages fade on phones, with reduced motion and when turning is off. The photo on the right page follows the line
 * pointed at or focused. Add puts the line's product in the cart (Shop REST fw-shop/v1/cart/add, qty 1) and stamps
 * the line ("ADDED", then "ADDED ×2"…). Tabs follow the ARIA tabs pattern (arrow keys, Home, End).
 */
(function () {
	'use strict';

	var CFG = window.upwMbkCfg || {};
	var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
	var phone = window.matchMedia ? window.matchMedia('(max-width: 760px)') : null;
	function still() { return CFG.reducedMotion !== false && mq && mq.matches; }

	var noncePromise = null;
	function nonce(ajax) {
		if (!noncePromise) {
			noncePromise = fetch(ajax + '?action=fw_shop_nonce', { credentials: 'same-origin' })
				.then(function (r) { return r.json(); }).then(function (j) { return (j && j.nonce) || ''; })
				.catch(function () { return ''; });
		}
		return noncePromise;
	}

	function Book(root) {
		var self = this;
		this.root = root;
		this.d = JSON.parse(root.getAttribute('data-mbk') || '{}');
		this.book = root.querySelector('.sc-mbk__book');
		this.tabs = [].slice.call(root.querySelectorAll('.sc-mbk__tab'));
		this.panels = [].slice.call(root.querySelectorAll('.sc-mbk__panel'));
		this.leaf = root.querySelector('.sc-mbk__leaf');
		this.photo = root.querySelector('.sc-mbk__photo');
		this.caption = root.querySelector('.sc-mbk__caption');
		this.result = root.querySelector('.sc-mbk__result');
		this.cur = Math.max(0, Math.min(this.panels.length - 1, this.d.start || 0));
		this.counts = {};
		this.shownLine = null;
		this.busy = false;
		var tl = root.querySelector('.sc-mbk__tabs');
		if (tl) { tl.hidden = false; }
		this.panels.forEach(function (p, i) { p.hidden = i !== self.cur; });
		this.feature(this.firstLine(this.cur), true);
		this.bind();
		root.classList.add('is-mbk-live');
	}

	Book.prototype.firstLine = function (i) {
		var lines = this.panels[i].querySelectorAll('.sc-mbk__item');
		for (var k = 0; k < lines.length; k++) { if (this.info(lines[k]).img) { return lines[k]; } }
		return lines[0];
	};
	Book.prototype.info = function (li) {
		if (!li.mbkInfo) { try { li.mbkInfo = JSON.parse(li.getAttribute('data-line')); } catch (e) { li.mbkInfo = {}; } }
		return li.mbkInfo;
	};

	// The photo and caption on the right page. A line with no photo keeps the last one.
	Book.prototype.feature = function (li, quiet) {
		if (!li || li === this.shownLine) { return; }
		var self = this, inf = this.info(li), im = this.photo;
		[].forEach.call(this.root.querySelectorAll('.sc-mbk__item.is-current'), function (x) { x.classList.remove('is-current'); });
		li.classList.add('is-current');
		if (!inf.img) { return; }
		this.shownLine = li;
		var put = function () {
			if (inf.img.srcset) { im.srcset = inf.img.srcset; } else { im.removeAttribute('srcset'); }
			im.src = inf.img.src; im.width = inf.img.w; im.height = inf.img.h; im.hidden = false;
			self.caption.innerHTML = '';
			var s = document.createElement('strong'); s.textContent = inf.name; self.caption.appendChild(s);
			if (inf.g) { self.caption.appendChild(document.createTextNode(' \u00b7 ' + String(self.d.of || '%s').replace('%s', inf.g))); }
		};
		if (quiet || still()) { put(); im.classList.remove('is-out'); return; }
		im.classList.add('is-out');
		clearTimeout(this.ft);
		this.ft = setTimeout(function () {
			put();
			var show = function () { im.classList.remove('is-out'); };
			if (im.complete) { show(); } else { im.addEventListener('load', show, { once: true }); im.addEventListener('error', show, { once: true }); }
		}, 220);
	};

	Book.prototype.go = function (i, focus) {
		var self = this, from = this.cur;
		if (i === from || i < 0 || i >= this.panels.length) { return; }
		this.cur = i;
		this.tabs.forEach(function (t, k) { t.setAttribute('aria-selected', k === i ? 'true' : 'false'); t.tabIndex = k === i ? 0 : -1; });
		if (focus && this.tabs[i]) { this.tabs[i].focus(); }
		var show = function () {
			self.panels.forEach(function (p, k) { p.hidden = k !== i; });
			self.shownLine = null;
			self.feature(self.firstLine(i), true);
		};
		var turn = this.d.turn && !still() && !(phone && phone.matches) && this.leaf;
		if (!turn) {
			show();
			if (!still()) { this.book.classList.remove('is-fading'); void this.book.offsetWidth; this.book.classList.add('is-fading'); }
			return;
		}
		var leaf = this.leaf;
		leaf.className = 'sc-mbk__leaf is-turning' + (i > from ? '' : ' is-back');
		clearTimeout(this.tt);
		this.tt = setTimeout(show, 400);
		leaf.addEventListener('animationend', function () { leaf.className = 'sc-mbk__leaf'; }, { once: true });
	};

	Book.prototype.add = function (btn) {
		var self = this, d = this.d, li = btn.closest('.sc-mbk__item'), v = +btn.getAttribute('data-variant');
		if (!d.api || btn.classList.contains('is-busy')) { return; }
		btn.classList.add('is-busy'); btn.setAttribute('aria-busy', 'true');
		nonce(d.ajax).then(function (n) {
			var h = { 'Content-Type': 'application/json' };
			if (n) { h['X-WP-Nonce'] = n; }
			return fetch(d.api + 'cart/add', { method: 'POST', headers: h, credentials: 'same-origin', body: JSON.stringify({ variant: v, qty: 1 }) });
		}).then(function (r) { return r.json().catch(function () { return {}; }); }).then(function (j) {
			btn.classList.remove('is-busy'); btn.removeAttribute('aria-busy');
			if (j && typeof j.count !== 'undefined') {
				[].forEach.call(document.querySelectorAll('[data-fw-shop-count]'), function (c) { c.textContent = j.count; c.setAttribute('data-n', j.count); });
				document.dispatchEvent(new CustomEvent('fw-shop-cart-changed', { detail: { count: j.count } }));
			}
			if (!j || !j.ok) {
				self.result.className = 'sc-mbk__result is-error';
				self.result.textContent = (j && j.message) || d.failed;
				return;
			}
			var name = self.info(li).name || '';
			self.counts[v] = (self.counts[v] || 0) + 1;
			var st = li.querySelector('.sc-mbk__stamp');
			st.textContent = d.stamp + (self.counts[v] > 1 ? ' \u00d7' + self.counts[v] : '');
			st.classList.remove('is-on'); void st.offsetWidth; st.classList.add('is-on');
			self.result.className = 'sc-mbk__result is-ok';
			self.result.textContent = String(d.added).replace('%s', name);
			li.dispatchEvent(new CustomEvent('fw-shop-cart-added', { bubbles: true, detail: { line: j.line || '', count: j.count, variant: v, picks: {} } }));
			self.headerCart();
		}).catch(function () {
			btn.classList.remove('is-busy'); btn.removeAttribute('aria-busy');
			self.result.className = 'sc-mbk__result is-error'; self.result.textContent = d.failed;
		});
	};
	Book.prototype.headerCart = function () {
		var box = document.querySelector('[data-fw-shop-hcart]') || document.querySelector('.fw-shop-hcart');
		if (!box) { return; }
		box.classList.remove('is-bump'); void box.offsetWidth; box.classList.add('is-bump');
		if (this.d.after !== 'open') { return; }
		var b = box.querySelector('.fw-shop-hcart__btn'), r = b && b.getBoundingClientRect();
		if (box.hasAttribute('data-fw-shop-hcart') && r && r.bottom > 0 && r.top < window.innerHeight && b.getAttribute('aria-expanded') !== 'true') { b.click(); }
	};

	Book.prototype.bind = function () {
		var self = this, tl = this.root.querySelector('.sc-mbk__tabs');
		if (tl) {
			tl.addEventListener('click', function (e) {
				var t = e.target.closest('.sc-mbk__tab');
				if (t) { self.go(self.tabs.indexOf(t)); }
			});
			tl.addEventListener('keydown', function (e) {
				var n = self.tabs.length, i = self.cur, to = null;
				if (e.key === 'ArrowRight') { to = (i + 1) % n; } else if (e.key === 'ArrowLeft') { to = (i - 1 + n) % n; }
				else if (e.key === 'Home') { to = 0; } else if (e.key === 'End') { to = n - 1; }
				if (to !== null) { e.preventDefault(); self.go(to, true); }
			});
		}
		var page = this.root.querySelector('.sc-mbk__page--l');
		page.addEventListener('click', function (e) {
			var b = e.target.closest('.sc-mbk__add');
			if (b) { self.add(b); }
			var li = e.target.closest('.sc-mbk__item');
			if (li) { self.feature(li); }
		});
		page.addEventListener('pointerover', function (e) {
			if (e.pointerType !== 'mouse') { return; }
			var li = e.target.closest('.sc-mbk__item');
			if (li) { self.feature(li); }
		});
		page.addEventListener('focusin', function (e) {
			var li = e.target.closest('.sc-mbk__item');
			if (li) { self.feature(li); }
		});
	};

	function init(scope) {
		[].forEach.call((scope || document).querySelectorAll('.sc-mbk'), function (el) {
			if (el.upwMbk) { return; }
			el.upwMbk = new Book(el);
		});
	}
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', function () { init(); }); } else { init(); }
	document.addEventListener('fw:shortcode:render', function (e) { init(e.target && e.target.querySelectorAll ? e.target : document); });
	window.upwMenuBookInit = init;
})();
