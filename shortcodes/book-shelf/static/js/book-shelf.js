/**
 * Book Shelf — the bookcase's live part.
 *
 * Each spine takes the colour of its cover's left edge (a canvas sample of the picture's left tenth; the Spine colour
 * option when the picture cannot be read). + adds the book through the Shop's REST API (fw-shop/v1/cart/add, the same
 * path as Product Wall, so the header's cart count follows) while the book slides off the shelf toward the reader,
 * swings its cover open to the first line, closes, and drops flat onto the pile: one fixed tray per page that stacks a
 * spine per book, with the count, the total and the cart link. The pile is kept for the visit (sessionStorage).
 * With less motion: no flight, the spine just appears on the pile.
 */
(function () {
	'use strict';

	var cfg = window.upwBksCfg || {};
	var reduce = cfg.reducedMotion !== false && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
	var KEY = 'upw-bks-pile';

	function fmt(t) { var a = [].slice.call(arguments, 1); return String(t).replace(/%(\d)\$s|%s|%d/g, function (m, n) { return n ? a[n - 1] : a.shift(); }); }
	function el(tag, cls, html) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (html !== undefined) { e.innerHTML = html; } return e; }
	function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
	function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
	function anim(node, frames, o) {
		if (!node.animate) { return Promise.resolve(); }
		var a = node.animate(frames, o);
		return a.finished ? a.finished.catch(function () {}) : new Promise(function (r) { a.onfinish = r; });
	}

	var noncePromise = null;
	function nonce(ajax) {
		if (!noncePromise) {
			noncePromise = fetch(ajax + '?action=fw_shop_nonce', { credentials: 'same-origin' })
				.then(function (r) { return r.json(); }).then(function (j) { return (j && j.nonce) || ''; })
				.catch(function () { return ''; });
		}
		return noncePromise;
	}

	/* ------------------------------------------------------------------ Colours */

	function parse(c) {
		var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c || '');
		if (m) {
			var h = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1];
			return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)];
		}
		m = /rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/i.exec(c || '');
		return m ? [+m[1], +m[2], +m[3]] : null;
	}
	function inkFor(rgb) {
		if (!rgb) { return '#fff'; }
		var l = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
		var L = 0.2126 * l(rgb[0]) + 0.7152 * l(rgb[1]) + 0.0722 * l(rgb[2]);
		// The spine is drawn 18% darker than the sample: judge the text against that.
		return L * 0.7 > 0.2 ? '#1c1a17' : '#fbf8f1';
	}
	var canvas = null;
	function sample(img) {
		try {
			var w = img.naturalWidth, h = img.naturalHeight;
			if (!w || !h) { return null; }
			canvas = canvas || document.createElement('canvas');
			canvas.width = 4; canvas.height = 24;
			var ctx = canvas.getContext('2d', { willReadFrequently: true });
			ctx.drawImage(img, 0, 0, Math.max(1, Math.round(w * 0.1)), h, 0, 0, 4, 24);
			var d = ctx.getImageData(0, 0, 4, 24).data, r = 0, g = 0, b = 0, n = 0;
			for (var i = 0; i < d.length; i += 4) { if (d[i + 3] > 128) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } }
			if (!n) { return null; }
			return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
		} catch (e) { return null; } // a picture from another site without CORS cannot be read
	}

	/* ------------------------------------------------------------------ The pile (one per page) */

	var pile = null;
	function Pile(d) {
		this.d = d;
		var w = d.w;
		var st = {};
		try { st = JSON.parse(sessionStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
		this.books = Array.isArray(st.s) ? st.s.slice(-8) : [];
		this.n = +st.n || 0;
		this.t = +st.t || 0;
		var a = this.root = el('aside', 'sc-bks-pile');
		a.setAttribute('aria-label', w.title);
		a.innerHTML = '<div class="sc-bks-pile__stack"><div class="sc-bks-pile__empty">' + esc(w.empty) + '</div></div>' +
			'<div class="sc-bks-pile__row"><div><b class="sc-bks-pile__n"></b><span class="sc-bks-pile__t"></span></div>' +
			(d.cart ? '<a class="sc-bks-pile__go" href="' + esc(d.cart) + '">' + esc(w.link) + '</a>' : '') + '</div>';
		if (d.show !== 'always' && !this.books.length) { a.classList.add('is-hidden'); a.setAttribute('aria-hidden', 'true'); }
		document.body.appendChild(a);
		this.stack = a.querySelector('.sc-bks-pile__stack');
		this.empty = a.querySelector('.sc-bks-pile__empty');
		var self = this;
		this.books.forEach(function (b) { self.spine(b, false); });
		this.text();
	}
	Pile.prototype.money = function (v) {
		var m = this.d.money || { sym: '', dec: 2, ts: ',', dp: '.' };
		var s = Math.abs(v).toFixed(m.dec), parts = s.split('.');
		parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, m.ts);
		return (v < 0 ? '-' : '') + m.sym + parts.join(m.dp);
	};
	Pile.prototype.count = function () { var w = this.d.w; return fmt(this.n === 1 ? w.one : w.many, this.n); };
	Pile.prototype.text = function () {
		var w = this.d.w;
		this.empty.style.display = this.books.length ? 'none' : '';
		this.root.querySelector('.sc-bks-pile__n').textContent = this.n ? this.count() : w.none;
		this.root.querySelector('.sc-bks-pile__t').innerHTML = this.n ? esc(this.money(this.t)) + (w.note ? '<span class="sc-bks-pile__note"> · ' + esc(w.note) + '</span>' : '') : esc(w.hint);
		var go = this.root.querySelector('.sc-bks-pile__go');
		if (go) { go.setAttribute('aria-disabled', this.n ? 'false' : 'true'); }
	};
	Pile.prototype.spine = function (b, land) {
		var s = el('div', 'sc-bks-pile__spine' + (land ? ' is-land' : ''));
		s.style.width = Math.min(150 + ((b.t.length * 7) % 60), 230) + 'px';
		s.style.background = b.c; s.style.color = b.k;
		s.style.transform = 'translateX(' + ((((this.stack.children.length) * 37) % 15) - 7) + 'px)';
		s.textContent = b.t;
		this.stack.appendChild(s);
		var all = this.stack.querySelectorAll('.sc-bks-pile__spine');
		if (all.length > 8) { all[0].remove(); }
	};
	// Bring a hidden pile in (at the first +, so it is in place before the book lands).
	Pile.prototype.show = function () { this.root.classList.remove('is-hidden'); this.root.removeAttribute('aria-hidden'); };
	Pile.prototype.add = function (b, price) {
		this.books.push(b); this.books = this.books.slice(-8);
		this.n++; this.t += price || 0;
		this.spine(b, !reduce);
		this.text();
		try { sessionStorage.setItem(KEY, JSON.stringify({ n: this.n, t: this.t, s: this.books })); } catch (e) {}
		if (!reduce) { this.root.classList.remove('is-bump'); void this.root.offsetWidth; this.root.classList.add('is-bump'); }
	};
	// Where the next book lands, in the viewport.
	Pile.prototype.target = function () {
		var r = this.stack.getBoundingClientRect(), h = Math.min(this.stack.children.length - 1, 7) * 14;
		return { x: r.left + r.width / 2, y: r.bottom - 10 - h };
	};

	/* ------------------------------------------------------------------ A bookcase */

	function Shelf(root) {
		this.root = root;
		try { this.d = JSON.parse(root.getAttribute('data-bks') || '{}'); } catch (e) { this.d = {}; }
		var d = this.d, self = this;
		root.upwBookShelf = this;
		this.live = root.querySelector('.sc-bks__live');
		if (d.editor) { return; }
		root.classList.add('is-js');
		if (reduce) { root.classList.add('is-still'); }

		[].forEach.call(root.querySelectorAll('.sc-bks__book'), function (bk) {
			var img = bk.querySelector('img'), it = d.items[+bk.getAttribute('data-i')];
			if (!it) { return; }
			var paint = function () {
				var rgb = img ? sample(img) : null, col = rgb ? 'rgb(' + rgb.join(',') + ')' : d.spine;
				it.col = col; it.ink = inkFor(rgb || parse(d.spine));
				bk.style.setProperty('--sp', col); bk.style.setProperty('--sp-ink', it.ink);
			};
			if (!img || (img.complete && img.naturalWidth)) { paint(); } else { img.addEventListener('load', paint, { once: true }); img.addEventListener('error', paint, { once: true }); }
			var btn = bk.querySelector('.sc-bks__add');
			if (btn) { btn.addEventListener('click', function (e) { e.preventDefault(); self.pull(bk, it, btn); }); }
		});

		if (root.classList.contains('sc-bks--rise') && !reduce && 'IntersectionObserver' in window) {
			var io = new IntersectionObserver(function (es) {
				es.forEach(function (x) {
					if (!x.isIntersecting) { return; }
					x.target.classList.add('is-in'); io.unobserve(x.target);
					setTimeout(function () { x.target.classList.add('is-ready'); }, 2200);
				});
			}, { threshold: 0.15 });
			[].forEach.call(root.querySelectorAll('.sc-bks__shelf'), function (s) { io.observe(s); });
		} else {
			[].forEach.call(root.querySelectorAll('.sc-bks__shelf'), function (s) { s.classList.add('is-in', 'is-ready'); });
		}
		if (d.pile && !pile) { pile = new Pile(d); }
	}

	Shelf.prototype.say = function (t) { if (this.live) { this.live.textContent = ''; var l = this.live; setTimeout(function () { l.textContent = t; }, 30); } };

	Shelf.prototype.request = function (it) {
		var d = this.d;
		if (!d.api) { return Promise.resolve({ ok: false }); }
		return nonce(d.ajax).then(function (n) {
			var h = { 'Content-Type': 'application/json' };
			if (n) { h['X-WP-Nonce'] = n; }
			return fetch(d.api + 'cart/add', { method: 'POST', headers: h, credentials: 'same-origin', body: JSON.stringify({ variant: it.v, qty: 1 }) });
		}).then(function (r) { return r.json().catch(function () { return {}; }); }).catch(function () { return { ok: false }; });
	};

	Shelf.prototype.pull = function (bk, it, btn) {
		var self = this, d = this.d;
		if (btn.classList.contains('is-busy')) { return; }
		btn.classList.add('is-busy'); btn.setAttribute('aria-busy', 'true');
		if (pile) { pile.show(); }
		var req = this.request(it);
		var show = (reduce || !bk.querySelector('.sc-bks__cover').animate) ? Promise.resolve(null) : this.fly(bk, it);

		Promise.all([req, show]).then(function (res) {
			var j = res[0] || {}, f = res[1];
			btn.classList.remove('is-busy'); btn.removeAttribute('aria-busy');
			if (typeof j.count !== 'undefined') {
				[].forEach.call(document.querySelectorAll('[data-fw-shop-count]'), function (c) { c.textContent = j.count; c.setAttribute('data-n', j.count); });
				try { document.dispatchEvent(new CustomEvent('fw-shop-cart-changed', { detail: { count: j.count } })); } catch (e) {}
			}
			if (!j.ok) {
				if (f) { f.back(); } else { bk.classList.remove('is-gone'); }
				self.say(j.message || d.w.failed);
				return;
			}
			try { self.root.dispatchEvent(new CustomEvent('fw-shop-cart-added', { bubbles: true, detail: { line: j.line || '', count: j.count, variant: it.v } })); } catch (e) {}
			var spine = { t: it.title, c: it.col || d.spine, k: it.ink || '#fff' };
			var done = function () {
				if (pile) { pile.add(spine, it.price); }
				var n = pile ? pile.count() : '', t = pile ? pile.money(pile.t) : '';
				self.say(pile ? fmt(d.w.added, it.title, n, t) : (j.message || ''));
			};
			if (f) { f.drop(done); } else { done(); }
		});
	};

	// The book comes off the shelf, opens to its first line and closes. Resolves with { drop, back } at the reader.
	Shelf.prototype.fly = function (bk, it) {
		var d = this.d, cov = bk.querySelector('.sc-bks__cover'), img = cov.querySelector('img');
		// The cover is turned on the shelf, so its box on screen is narrower than the book: use its own size.
		var rr = cov.getBoundingClientRect(), w0 = cov.offsetWidth || rr.width, h0 = cov.offsetHeight || rr.height;
		var r = { left: rr.left + rr.width / 2 - w0 / 2, top: rr.top + rr.height / 2 - h0 / 2, width: w0, height: h0 };
		var W = Math.min(w0 * 1.6, 200), H = W * h0 / w0, k = W / w0;
		var line = it.line || '', col = it.col || d.spine, ink = it.ink || '#fff';
		var f = el('div', 'sc-bks-fly');
		f.setAttribute('aria-hidden', 'true');
		f.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + w0 + 'px;height:' + h0 + 'px;font-size:' + (w0 / (line.length > 120 ? 13.5 : line.length > 70 ? 11.5 : 10)) + 'px';
		var pat = 'radial-gradient(circle at 50% 50%,' + ink + ' 0 1.4px,transparent 1.6px) 0 0/10px 10px,radial-gradient(circle at 50% 50%,' + ink + ' 0 1px,transparent 1.2px) 5px 5px/10px 10px';
		f.innerHTML = (d.open && line ? '<div class="sc-bks-fly__leaf"><small>' + esc(d.w.first) + '</small>' + esc(line) + '</div>' : '') +
			'<div class="sc-bks-fly__front"><div class="sc-bks-fly__outer">' + (img ? '<img alt="" src="' + esc(img.currentSrc || img.src) + '">' : '') + '</div>' +
			'<div class="sc-bks-fly__inner" style="background:color-mix(in oklch,' + col + ' 70%,black);--pat:' + pat + '"><span>' + esc(d.w.plate) + (d.w.plate2 ? '<small>' + esc(d.w.plate2) + '</small>' : '') + '</span></div></div>';
		document.body.appendChild(f);
		bk.classList.add('is-gone');
		var front = f.querySelector('.sc-bks-fly__front');
		var cx = Math.min(Math.max(r.left + w0 / 2, W * 1.5 + 20), innerWidth - W / 2 - 20);
		var cy = Math.min(Math.max(r.top + h0 / 2, H / 2 + 90), innerHeight - H / 2 - 30);
		var at = 'translate(' + (cx - r.left - w0 / 2) + 'px,' + (cy - r.top - h0 / 2) + 'px) scale(' + k + ') rotate(-2deg)';
		var home = function () {
			setTimeout(function () {
				bk.classList.remove('is-gone');
				if (bk.animate) { bk.animate([{ opacity: 0, transform: 'translateY(-20px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'ease-out' }); }
			}, 450);
		};
		var api = {
			drop: function (cb) {
				var t = pile ? pile.target() : null;
				var to = t ? 'translate(' + (t.x - r.left - w0 / 2) + 'px,' + (t.y - r.top - h0 / 2) + 'px) scale(.22) rotate(90deg)' : at.replace('rotate(-2deg)', 'rotate(-2deg)') + ' translateY(40px)';
				anim(f, [{ transform: at, opacity: 1 }, { transform: to, opacity: t ? 0.9 : 0 }], { duration: 720, easing: 'cubic-bezier(.55,0,.25,1)', fill: 'forwards' })
					.then(function () { f.remove(); cb(); home(); });
			},
			back: function () {
				anim(f, [{ transform: at, opacity: 1 }, { transform: 'none', opacity: 0.6 }], { duration: 500, easing: 'cubic-bezier(.55,0,.25,1)', fill: 'forwards' })
					.then(function () { f.remove(); bk.classList.remove('is-gone'); });
			}
		};
		var steps = anim(f, [{ transform: 'none' }, { transform: at }], { duration: 620, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
		if (d.open && line) {
			steps = steps.then(function () { return anim(front, [{ transform: 'rotateY(0)' }, { transform: 'rotateY(-160deg)' }], { duration: 620, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' }); })
				.then(function () { return wait(Math.min(1600, 700 + line.length * 6)); })
				.then(function () { return anim(front, [{ transform: 'rotateY(-160deg)' }, { transform: 'rotateY(0)' }], { duration: 420, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' }); });
		}
		return steps.then(function () { return api; });
	};

	function boot() {
		[].forEach.call(document.querySelectorAll('.sc-bks[data-bks]'), function (e) { if (!e.upwBookShelf) { new Shelf(e); } });
	}
	window.UPWBookShelf = { boot: boot };
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }
})();
