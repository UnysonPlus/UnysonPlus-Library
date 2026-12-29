/**
 * Seat Map: draws a Shop performance's seating plan (FW_Shop_Seats::map()) as SVG, lets the visitor pick seats with
 * the mouse, a finger or the keyboard (arrow keys move, Enter or Space picks), finds the best N seats together, keeps
 * what is taken up to date, and adds the pick to the cart through POST fw-shop/v1/seats/add.
 *
 * Nothing is priced here for the cart: the total shown is the sum of the seats' own prices, and the cart prices
 * them again on the server.
 */
(function () {
	'use strict';

	var NS = 'http://www.w3.org/2000/svg';
	var U = 30;   // one seat cell, in plan units
	var LP = 36;  // room for the row letters on each side

	var noncePromise = null;
	function nonce(ajax) {
		if (!noncePromise) {
			noncePromise = fetch(ajax + '?action=fw_shop_nonce', { credentials: 'same-origin' })
				.then(function (r) { return r.json(); }).then(function (j) { return (j && j.nonce) || ''; })
				.catch(function () { return ''; });
		}
		return noncePromise;
	}

	function fmt(s) {
		var a = [].slice.call(arguments, 1), i = 0;
		return String(s).replace(/%(\d)\$[ds]|%[ds]/g, function (m, n) { return n ? a[n - 1] : a[i++]; });
	}

	/** The total in this shop's own money format, copied from a band's price ("$65.00", "65,00 €"). */
	function money(sample, n) {
		var m = String(sample || '').match(/\d[\d.,\s\u00a0]*\d|\d/);
		if (!m) { return n.toFixed(2); }
		var num = m[0], dec = /[.,](\d{1,2})$/.exec(num), places = dec ? dec[1].length : 0;
		var dsep = dec ? num.charAt(num.length - places - 1) : '.';
		var rest = dec ? num.slice(0, num.length - places - 1) : num;
		var t = /[.,\s\u00a0]/.exec(rest), tsep = t ? t[0] : (dsep === ',' ? '.' : ',');
		var parts = n.toFixed(places).split('.');
		var whole = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, tsep);
		return sample.replace(num, whole + (places ? dsep + parts[1] : ''));
	}

	function el(name, attrs, parent) {
		var e = document.createElementNS(NS, name);
		for (var k in attrs) { if (Object.prototype.hasOwnProperty.call(attrs, k)) { e.setAttribute(k, attrs[k]); } }
		if (parent) { parent.appendChild(e); }
		return e;
	}

	function Seats(root) {
		var d;
		try { d = JSON.parse(root.getAttribute('data-seats')); } catch (e) { return; }
		this.root = root;
		this.d = d;
		this.t = d.t;
		this.plan = root.querySelector('[data-plan]');
		this.tip = root.querySelector('.sc-seats__tip');
		this.note = root.querySelector('[data-note]');
		this.picked = [];
		this.standing = 0;
		this.byId = {};
		this.rows = [];
		this.still = root.classList.contains('is-seats-still');
		root.classList.add('is-seats-js');
		this.draw(d.map);
		if (this.still) { return; }
		this.bind();
		this.roomInit();
		this.load(d.map.product, true);
		var self = this;
		this.timer = setInterval(function () { if (!document.hidden) { self.load(self.d.map.product, true); } }, Math.max(10, d.refresh || 20) * 1000);
		document.addEventListener('visibilitychange', function () { if (!document.hidden) { self.load(self.d.map.product, true); } });
	}

	/* ------------------------------------------------------------------ Drawing */

	Seats.prototype.bandOf = function (key) {
		var b = this.d.map.bands;
		for (var i = 0; i < b.length; i++) { if (b[i].key === key) { return b[i]; } }
		return { name: '', color: '', price_html: '' };
	};

	Seats.prototype.draw = function (m) {
		var self = this;
		this.d.map = m;
		this.byId = {};
		this.rows = [];
		this.plan.innerHTML = '';
		var maxX = 0;
		m.sections.forEach(function (s) { s.rows.forEach(function (r) { r.seats.forEach(function (x) { maxX = Math.max(maxX, x.x); }); }); });
		var w = (maxX + 1) * U + LP * 2;
		var svg = el('svg', { viewBox: '0 0 ' + w + ' 100', class: 'sc-seats__svg', role: 'group', 'aria-label': fmt(this.t.planLabel, m.title), focusable: 'false' });
		this.svg = svg;

		// The stage, at the top.
		var sw = Math.min(w - LP * 2, Math.max(160, w * 0.56)), sx = (w - sw) / 2;
		el('path', { class: 'sc-seats__stage', d: 'M' + sx + ' 30 Q' + (w / 2) + ' 6 ' + (sx + sw) + ' 30 L' + (sx + sw) + ' 40 Q' + (w / 2) + ' 18 ' + sx + ' 40 Z' }, svg);
		var st = el('text', { class: 'sc-seats__stage-txt', x: w / 2, y: 58, 'text-anchor': 'middle' }, svg);
		st.textContent = m.stage;
		var y = 78, ri = 0;

		m.sections.forEach(function (sec) {
			if (sec.name) {
				var t = el('text', { class: 'sc-seats__sec', x: w / 2, y: y + 14, 'text-anchor': 'middle' }, svg);
				t.textContent = sec.name;
				y += 30;
			}
			sec.rows.forEach(function (r) {
				if (!r.name || !r.seats.length) { y += U * 0.6; return; }
				var g = el('g', { class: 'sc-seats__row' }, svg);
				var cy = y + U / 2;
				[LP / 2, w - LP / 2].forEach(function (lx) {
					var lt = el('text', { class: 'sc-seats__rowname', x: lx, y: cy + 4, 'text-anchor': 'middle', 'aria-hidden': 'true' }, g);
					lt.textContent = r.name;
				});
				var row = { name: r.name, section: sec.name, seats: [], i: ri++ };
				r.seats.forEach(function (s, si) {
					var cx = LP + s.x * U + U / 2;
					var seat = self.seat(s, cx, cy, g);
					seat.row = row;
					seat.si = si;
					row.seats.push(seat);
					self.byId[s.id] = seat;
				});
				self.rows.push(row);
				y += U;
			});
			y += U * 0.4;
		});
		var h = y + 6;
		svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
		// Seats stay at least ~24px on a phone: a wide room scrolls sideways instead of shrinking.
		// and no bigger than ~32px on a wide screen, centred.
		svg.style.minWidth = Math.round(w * 1.1) + 'px';
		svg.style.maxWidth = Math.round(w * 1.45) + 'px';
		this.plan.appendChild(svg);
		if (this.room) { this.room.setMap(m); }
		// A plan wider than the screen opens centred on the stage, cut seats at both sides showing it scrolls.
		this.plan.scrollLeft = Math.max(0, (this.plan.scrollWidth - this.plan.clientWidth) / 2);
		this.focusFirst();
		this.paintKey();
		this.paintStanding();
		this.sum();
		this.count();
	};

	Seats.prototype.seat = function (s, cx, cy, parent) {
		var band = this.bandOf(s.band);
		var g = el('g', { class: 'sc-seats__seat', transform: 'translate(' + cx + ' ' + cy + ')', tabindex: '-1', role: 'button', 'data-id': s.id, style: '--band:' + (band.color || '#7b8794') }, parent);
		if (this.d.shape === 'round') {
			el('circle', { class: 'sc-seats__f', r: 11 }, g);
		} else {
			el('rect', { class: 'sc-seats__f', x: -11, y: -12, width: 22, height: 6, rx: 2.5 }, g);
			el('rect', { class: 'sc-seats__f', x: -11, y: -4, width: 22, height: 15, rx: 3.5 }, g);
		}
		if (s.kind === 'wheelchair') {
			el('path', { class: 'sc-seats__mark', d: 'M-1.5 -6.5a1.6 1.6 0 1 0 0.01 0M-2 -3.2v4.4h4.6l1.9 4M-2 -0.8h3.4M-3.6 -1.6a4.3 4.3 0 1 0 5.2 5.6' }, g);
		} else if (s.kind === 'companion') {
			el('circle', { class: 'sc-seats__mark', r: 3.6, cy: 2 }, g);
		}
		if (s.restricted) {
			el('circle', { class: 'sc-seats__restr', r: 2.6, cx: 8, cy: -9 }, g);
		}
		if (this.d.numbers) {
			var n = el('text', { class: 'sc-seats__num', y: s.kind === 'seat' ? 6 : 13, 'text-anchor': 'middle', 'aria-hidden': 'true' }, g);
			n.textContent = s.n;
		}
		// Ticks for a picked seat (shown by CSS).
		el('path', { class: 'sc-seats__tick', d: 'M-5 2l3.4 3.4L5.5 -3' }, g);
		var seat = { s: s, el: g, band: band, state: s.state };
		this.paint(seat);
		return seat;
	};

	Seats.prototype.label = function (seat) {
		var s = seat.s, t = this.t, bits = [s.label];
		if (seat.band.name) { bits.push(seat.band.name); }
		if (s.price !== null && s.price !== undefined && this.d.money) { bits.push(money(this.d.money, s.price)); }
		if (s.kind === 'wheelchair') { bits.push(t.wheel); }
		if (s.kind === 'companion') { bits.push(t.comp); }
		if (s.restricted) { bits.push(t.restr); }
		var state = this.picked.indexOf(s.id) > -1 ? t.picked : (seat.state === 'mine' ? t.mine : (seat.state === 'taken' ? t.taken : (seat.state === 'house' ? t.house : t.free)));
		bits.push(state);
		return bits.join(', ');
	};

	Seats.prototype.paint = function (seat) {
		var g = seat.el, on = this.picked.indexOf(seat.s.id) > -1;
		g.classList.toggle('is-taken', seat.state === 'taken');
		g.classList.toggle('is-house', seat.state === 'house');
		g.classList.toggle('is-mine', seat.state === 'mine');
		g.classList.toggle('is-picked', on);
		g.setAttribute('aria-pressed', on ? 'true' : 'false');
		if (seat.state === 'free') { g.removeAttribute('aria-disabled'); } else { g.setAttribute('aria-disabled', 'true'); }
		g.setAttribute('aria-label', this.label(seat));
		this.roomSync();
	};

	Seats.prototype.paintKey = function () {
		var key = this.root.querySelector('.sc-seats__key');
		if (!key) { return; }
		[].forEach.call(key.querySelectorAll('li:not(.sc-seats__key-state)'), function (li) { li.parentNode.removeChild(li); });
		var first = key.firstChild;
		this.d.map.bands.forEach(function (b) {
			var li = document.createElement('li');
			var i = document.createElement('i');
			i.style.background = b.color || '#7b8794';
			li.appendChild(i);
			li.appendChild(document.createTextNode(b.name));
			if (b.price_html) {
				var bb = document.createElement('b');
				bb.innerHTML = b.price_html; // the Shop's own price HTML
				li.appendChild(document.createTextNode(' '));
				li.appendChild(bb);
			}
			key.insertBefore(li, first);
		});
	};

	Seats.prototype.paintStanding = function () {
		var box = this.root.querySelector('[data-standing]'), m = this.d.map, self = this, t = this.t;
		if (!box) { return; }
		if (!m.standing) { box.hidden = true; box.innerHTML = ''; this.standing = 0; return; }
		box.hidden = false;
		var left = m.standing.left;
		this.standing = Math.min(this.standing, left);
		box.innerHTML = '';
		var lab = document.createElement('span');
		lab.className = 'sc-seats__st-name';
		lab.innerHTML = '';
		lab.appendChild(document.createTextNode(m.standing.name + ' '));
		if (m.standing.price_html) { var b = document.createElement('b'); b.innerHTML = m.standing.price_html; lab.appendChild(b); }
		var info = document.createElement('small');
		info.textContent = left > 0 ? fmt(t.standing, left) : t.soldOut;
		lab.appendChild(document.createTextNode(' '));
		lab.appendChild(info);
		box.appendChild(lab);
		var minus = document.createElement('button'), plus = document.createElement('button'), out = document.createElement('output');
		minus.type = plus.type = 'button';
		minus.className = plus.className = 'sc-seats__step';
		minus.textContent = '\u2212';
		plus.textContent = '+';
		minus.setAttribute('aria-label', '\u2212 ' + m.standing.name);
		plus.setAttribute('aria-label', '+ ' + m.standing.name);
		out.textContent = this.standing;
		minus.disabled = this.standing <= 0;
		plus.disabled = left <= this.standing || this.full();
		minus.addEventListener('click', function () { if (self.standing > 0) { self.standing--; self.paintStanding(); self.sum(); } });
		plus.addEventListener('click', function () {
			if (self.full()) { self.say(fmt(t.limit, m.limit), true); return; }
			if (self.standing < left) { self.standing++; self.paintStanding(); self.sum(); }
		});
		box.appendChild(minus);
		box.appendChild(out);
		box.appendChild(plus);
	};

	Seats.prototype.count = function () {
		var c = this.root.querySelector('.sc-seats__count'), m = this.d.map;
		if (c) { c.textContent = fmt(this.t.left, m.free, m.total); }
	};

	/* ------------------------------------------------------------------ Picking */

	Seats.prototype.mine = function () {
		var n = 0, self = this;
		Object.keys(this.byId).forEach(function (id) { if (self.byId[id].state === 'mine') { n++; } });
		return n;
	};

	Seats.prototype.full = function () {
		var lim = this.d.map.limit;
		return lim > 0 && this.picked.length + this.standing + this.mine() >= lim;
	};

	Seats.prototype.toggle = function (seat) {
		var id = seat.s.id, at = this.picked.indexOf(id);
		if (at > -1) {
			this.picked.splice(at, 1);
		} else {
			if (seat.state !== 'free') { return; }
			if (this.full()) { this.say(fmt(this.t.limit, this.d.map.limit), true); return; }
			this.picked.push(id);
			this.roomFly(id);
		}
		this.paint(seat);
		this.sum();
		this.paintStanding();
		this.showTip(seat);
	};

	Seats.prototype.clear = function () {
		var self = this, was = this.picked.slice();
		this.picked = [];
		this.standing = 0;
		was.forEach(function (id) { if (self.byId[id]) { self.paint(self.byId[id]); } });
		this.paintStanding();
		this.sum();
	};

	Seats.prototype.sum = function () {
		var self = this, t = this.t, total = 0, names = [];
		this.picked.forEach(function (id) {
			var seat = self.byId[id];
			if (seat) { names.push(seat.s.label); total += +seat.s.price || 0; }
		});
		var st = this.d.map.standing;
		if (this.standing && st) { names.push(this.standing + ' \u00d7 ' + st.name); total += this.standing * (+st.price || 0); }
		var n = this.picked.length + this.standing;
		var p = this.root.querySelector('[data-picked]'), tot = this.root.querySelector('[data-total]');
		if (p) { p.textContent = n ? (n === 1 ? t.seat : fmt(t.seats, n)) + ': ' + names.join(', ') : t.none; }
		if (tot) { tot.textContent = n && this.d.money ? t.total + ' ' + money(this.d.money, total) : ''; }
		var add = this.root.querySelector('[data-add]'), clr = this.root.querySelector('[data-clear]');
		if (add) { add.disabled = !n; }
		if (clr) { clr.hidden = !n; }
	};

	Seats.prototype.say = function (msg, bad, link) {
		var n = this.note;
		if (!n) { return; }
		n.textContent = msg;
		n.classList.toggle('is-err', !!bad);
		n.classList.toggle('is-ok', !bad && !!msg);
		if (link && this.d.cart) {
			var a = document.createElement('a');
			a.href = this.d.cart;
			a.textContent = this.t.view;
			n.appendChild(document.createTextNode(' '));
			n.appendChild(a);
		}
	};

	/** The best N free seats side by side: rows a third of the way back first, then the middle of the row. */
	Seats.prototype.best = function (n) {
		var rows = this.rows, ideal = Math.round((rows.length - 1) * 0.35), best = null, orphan = this.d.orphan, mid = null;
		var lo = Infinity, hi = -Infinity;
		rows.forEach(function (r) { r.seats.forEach(function (s) { lo = Math.min(lo, s.s.x); hi = Math.max(hi, s.s.x); }); });
		mid = (lo + hi) / 2;
		rows.forEach(function (r, ri) {
			// Runs of free, ordinary seats with no aisle between them.
			var runs = [], cur = [];
			r.seats.forEach(function (s, i) {
				var ok = s.state === 'free' && s.s.kind === 'seat';
				var joined = cur.length && Math.abs(s.s.x - cur[cur.length - 1].s.x) === 1;
				if (ok && (joined || !cur.length)) { cur.push(s); } else { if (cur.length) { runs.push(cur); } cur = ok ? [s] : []; }
				if (i === r.seats.length - 1 && cur.length) { runs.push(cur); }
			});
			runs.forEach(function (run) {
				for (var a = 0; a + n <= run.length; a++) {
					var left = a, right = run.length - a - n;
					if (orphan && (left === 1 || right === 1)) { continue; }
					var win = run.slice(a, a + n), cx = (win[0].s.x + win[n - 1].s.x) / 2, restr = 0;
					win.forEach(function (s) { if (s.s.restricted) { restr++; } });
					var score = Math.abs(ri - ideal) * 1.2 + Math.abs(cx - mid) * 0.35 + restr * 4;
					if (!best || score < best.score) { best = { score: score, seats: win }; }
				}
			});
		});
		return best ? best.seats : null;
	};

	/* ------------------------------------------------------------------ Keyboard and pointer */

	Seats.prototype.focusFirst = function () {
		var first = null, self = this;
		this.rows.some(function (r) { return r.seats.some(function (s) { if (s.state === 'free') { first = s; return true; } return false; }); });
		if (!first && this.rows.length) { first = this.rows[0].seats[0]; }
		Object.keys(this.byId).forEach(function (id) { self.byId[id].el.setAttribute('tabindex', '-1'); });
		if (first) { first.el.setAttribute('tabindex', '0'); }
		this.cur = first;
	};

	Seats.prototype.move = function (seat) {
		if (!seat) { return; }
		if (this.cur) { this.cur.el.setAttribute('tabindex', '-1'); }
		seat.el.setAttribute('tabindex', '0');
		seat.el.focus({ preventScroll: false });
		this.cur = seat;
	};

	Seats.prototype.near = function (row, x) {
		var best = null;
		row.seats.forEach(function (s) { if (!best || Math.abs(s.s.x - x) < Math.abs(best.s.x - x)) { best = s; } });
		return best;
	};

	Seats.prototype.showTip = function (seat) {
		var tip = this.tip;
		if (!tip || !seat) { return; }
		tip.textContent = this.label(seat);
		tip.hidden = false;
		var r = seat.el.getBoundingClientRect(), box = this.root.getBoundingClientRect();
		var x = r.left + r.width / 2 - box.left, y = r.top - box.top;
		tip.style.left = Math.round(x) + 'px';
		tip.style.top = Math.round(y) + 'px';
		var tw = tip.offsetWidth, room = box.width;
		var shift = Math.max(8 - (x - tw / 2), Math.min(0, room - 8 - (x + tw / 2)));
		tip.style.setProperty('--tip-shift', Math.round(shift) + 'px');
	};

	Seats.prototype.hideTip = function () { if (this.tip) { this.tip.hidden = true; } };

	Seats.prototype.seatOf = function (node) {
		var g = node && node.closest ? node.closest('.sc-seats__seat') : null;
		return g ? this.byId[g.getAttribute('data-id')] : null;
	};

	Seats.prototype.bind = function () {
		var self = this, root = this.root, t = this.t;
		this.plan.addEventListener('click', function (e) {
			var seat = self.seatOf(e.target);
			if (seat) { self.move(seat); self.toggle(seat); }
		});
		this.plan.addEventListener('mouseover', function (e) { var s = self.seatOf(e.target); if (s) { self.showTip(s); } });
		this.plan.addEventListener('mouseleave', function () { self.hideTip(); });
		this.plan.addEventListener('focusin', function (e) { var s = self.seatOf(e.target); if (s) { self.cur = s; self.showTip(s); } });
		this.plan.addEventListener('focusout', function () { self.hideTip(); });
		this.plan.addEventListener('keydown', function (e) {
			var s = self.seatOf(e.target);
			if (!s) { return; }
			var row = s.row, k = e.key, go = null;
			if (k === 'ArrowLeft') { go = row.seats[s.si - 1]; }
			else if (k === 'ArrowRight') { go = row.seats[s.si + 1]; }
			else if (k === 'ArrowUp' && self.rows[row.i - 1]) { go = self.near(self.rows[row.i - 1], s.s.x); }
			else if (k === 'ArrowDown' && self.rows[row.i + 1]) { go = self.near(self.rows[row.i + 1], s.s.x); }
			else if (k === 'Home') { go = row.seats[0]; }
			else if (k === 'End') { go = row.seats[row.seats.length - 1]; }
			else if (k === 'Enter' || k === ' ') { e.preventDefault(); self.toggle(s); return; }
			else if (k === 'Escape') { self.hideTip(); return; }
			else { return; }
			e.preventDefault();
			if (go) { self.move(go); }
		});

		var clr = root.querySelector('[data-clear]');
		if (clr) { clr.addEventListener('click', function () { self.clear(); self.say(''); }); }
		var add = root.querySelector('[data-add]');
		if (add) { add.addEventListener('click', function () { self.add(add); }); }

		var form = root.querySelector('[data-best]');
		if (form) {
			form.addEventListener('submit', function (e) {
				e.preventDefault();
				var input = form.querySelector('input'), n = Math.max(1, parseInt(input.value, 10) || 1), lim = self.d.map.limit;
				if (lim && n + self.mine() > lim) { self.say(fmt(t.limit, lim), true); return; }
				var win = self.best(n);
				if (!win) { self.say(fmt(t.noRun, n), true); return; }
				self.clear();
				win.forEach(function (s) { self.picked.push(s.s.id); self.paint(s); });
				self.sum();
				self.paintStanding();
				self.say(fmt(t.found, win.map(function (s) { return s.s.label; }).join(', ')));
				self.move(win[0]);
				self.roomFly(win[0].s.id);
				var r = win[0].el.getBoundingClientRect(), pr = self.plan.getBoundingClientRect();
				if (r.left < pr.left || r.right > pr.right) { self.plan.scrollLeft += r.left - pr.left - pr.width / 2; }
			});
		}

		[].forEach.call(root.querySelectorAll('[data-show]'), function (a) {
			a.addEventListener('click', function (e) {
				e.preventDefault();
				[].forEach.call(root.querySelectorAll('[data-show]'), function (b) { b.classList.remove('is-on'); b.removeAttribute('aria-current'); });
				a.classList.add('is-on');
				a.setAttribute('aria-current', 'true');
				self.clear();
				self.say('');
				var see = root.querySelector('[data-see]');
				if (see) { see.href = a.href; }
				self.load(+a.getAttribute('data-show'), false);
			});
		});
	};

	/* ------------------------------------------------------------------ Talking to the shop */

	Seats.prototype.headers = function (json) {
		var d = this.d;
		return nonce(d.ajax).then(function (n) {
			var h = { Accept: 'application/json' };
			if (json) { h['Content-Type'] = 'application/json'; }
			if (n) { h['X-WP-Nonce'] = n; }
			return h;
		});
	};

	/** Read the plan again. Same performance: only the states change. Another one: draw it. */
	Seats.prototype.load = function (id, same) {
		var self = this, d = this.d, ticket = (this.ticket = (this.ticket || 0) + 1);
		if (!same) { this.root.classList.add('is-loading'); this.want = id; }
		return this.headers(false).then(function (h) {
			return fetch(d.api + 'seats?product=' + encodeURIComponent(id) + '&_=' + Date.now(), { credentials: 'same-origin', headers: h });
		}).then(function (r) { return r.json(); }).then(function (m) {
			// Only the newest answer counts: a refresh still on its way for the performance just left is dropped.
			if (ticket !== self.ticket) { return; }
			self.root.classList.remove('is-loading');
			if (!m || !m.ok || (self.want && m.product !== self.want)) { return; }
			if (!same || m.product !== self.d.map.product) {
				self.draw(m);
				self.mark(m.in_cart || []);
				var title = self.root.querySelector('.sc-seats__title');
				if (title && !d.heading) { title.textContent = m.show || m.title; }
				return;
			}
			self.update(m);
		}).catch(function () { self.root.classList.remove('is-loading'); });
	};

	Seats.prototype.mark = function (mine) {
		var self = this;
		mine.forEach(function (id) { var s = self.byId[id]; if (s) { s.state = 'mine'; self.paint(s); } });
	};

	Seats.prototype.update = function (m) {
		var self = this, gone = [], mine = {};
		(m.in_cart || []).forEach(function (id) { mine[id] = true; });
		m.sections.forEach(function (sec) {
			sec.rows.forEach(function (r) {
				r.seats.forEach(function (s) {
					var seat = self.byId[s.id];
					if (!seat) { return; }
					var state = mine[s.id] ? 'mine' : s.state;
					if (state !== seat.state) {
						seat.state = state;
						seat.s.price = s.price;
						var at = self.picked.indexOf(s.id);
						if (at > -1 && state !== 'free') { self.picked.splice(at, 1); gone.push(s.label); }
						seat.el.classList.add('is-fresh');
						self.paint(seat);
					}
				});
			});
		});
		this.d.map.free = m.free;
		this.d.map.total = m.total;
		this.d.map.standing = m.standing;
		this.d.map.limit = m.limit;
		this.count();
		this.paintStanding();
		this.sum();
		if (gone.length) { this.say(gone.length === 1 ? fmt(this.t.gone, gone[0]) : fmt(this.t.goneN, gone.join(', ')), true); }
	};

	Seats.prototype.add = function (btn) {
		var self = this, d = this.d, t = this.t;
		if (!this.picked.length && !this.standing) { return; }
		btn.disabled = true;
		btn.classList.add('is-busy');
		var label = btn.textContent;
		btn.textContent = t.adding;
		// window.fwShopCart (Shop 1.0.16+) sends it with the Shop's key, sets the cart count and bumps the header's cart.
		var cart = window.fwShopCart, body = { product: d.map.product, seats: self.picked, standing: self.standing };
		(cart ? cart.post('seats/add', body) : this.headers(true).then(function (h) {
			return fetch(d.api + 'seats/add', { method: 'POST', credentials: 'same-origin', headers: h, body: JSON.stringify(body) });
		}).then(function (r) { return r.json(); })).then(function (j) {
			btn.classList.remove('is-busy');
			btn.textContent = label;
			if (!j) { throw new Error('empty'); }
			(j.added || []).forEach(function (id) { var s = self.byId[id]; if (s) { s.state = 'mine'; } });
			(j.taken || []).forEach(function (id) { var s = self.byId[id]; if (s) { s.state = 'taken'; } });
			if ((j.added || []).length) {
				var picked = self.picked.slice();
				self.picked = [];
				self.standing = 0;
				picked.forEach(function (id) { if (self.byId[id]) { self.paint(self.byId[id]); } });
				if (cart) { cart.count(j.count); cart.bump(); } else {
					[].forEach.call(document.querySelectorAll('[data-fw-shop-count]'), function (c) { c.textContent = j.count; c.setAttribute('data-n', j.count); });
					try { document.dispatchEvent(new CustomEvent('fw-shop-cart-changed', { detail: { count: j.count } })); } catch (e) {}
				}
				try { self.root.dispatchEvent(new CustomEvent('fw-shop-cart-added', { bubbles: true, detail: { line: '', count: j.count, variant: j.added[0] } })); } catch (e) {}
			} else {
				(j.taken || []).forEach(function (id) { var at = self.picked.indexOf(id); if (at > -1) { self.picked.splice(at, 1); } if (self.byId[id]) { self.paint(self.byId[id]); } });
			}
			self.say(j.message || (j.ok ? t.added : t.failed), !j.ok, !!(j.added || []).length);
			self.sum();
			self.load(d.map.product, true);
		}).catch(function () {
			btn.classList.remove('is-busy');
			btn.textContent = label;
			self.say(t.failed, true);
			self.sum();
		});
	};

	/* ------------------------------------------------------------------ The room in 3D */

	Seats.prototype.roomInit = function () {
		var self = this, host = this.root.querySelector('[data-room]'), r = this.d.room, cfg = window.upwSeatCfg || {};
		if (!host || !r || !cfg.room) { if (r) { this.fold(false, true); } return; }
		var gl = false;
		try { var c = document.createElement('canvas'); gl = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) {}
		if (!gl) { host.hidden = true; this.fold(false, true); return; }
		var phone = window.matchMedia && window.matchMedia('(max-width: 760px)').matches;
		if (phone && r.phone === 'none') { host.hidden = true; this.fold(false, true); return; }
		this.roomHost = host;
		host.classList.add('is-room-on');
		var fb = this.root.querySelector('[data-fold]');
		if (fb) { fb.addEventListener('click', function () { self.fold(fb.getAttribute('aria-expanded') === 'true'); }); }
		var back = host.querySelector('[data-room-back]');
		if (back) { back.addEventListener('click', function () { if (self.room) { self.room.overview(); } }); }
		var start = function () { self.roomStart(); };
		if (phone && r.phone === 'tap') {
			host.classList.add('is-room-closed');
			var open = host.querySelector('[data-room-open]');
			if (open) { open.addEventListener('click', function () { host.classList.remove('is-room-closed'); start(); }); }
			return;
		}
		host.classList.remove('is-room-tap');
		if (!window.IntersectionObserver) { start(); return; }
		var io = new IntersectionObserver(function (en) {
			if (en[0].isIntersecting) { io.disconnect(); start(); }
		}, { rootMargin: '300px 0px' });
		io.observe(host);
	};

	var roomScript = null;
	Seats.prototype.roomStart = function () {
		var self = this, cfg = window.upwSeatCfg || {}, r = this.d.room, host = this.roomHost;
		if (this.roomStarted) { return; }
		this.roomStarted = true;
		host.classList.add('is-loading');
		if (!roomScript) {
			roomScript = new Promise(function (res, rej) {
				if (window.UPWSeats3D) { res(); return; }
				var s = document.createElement('script');
				s.src = cfg.room;
				s.async = true;
				s.onload = function () { window.UPWSeats3D ? res() : rej(); };
				s.onerror = rej;
				document.head.appendChild(s);
			});
		}
		var cs = getComputedStyle(this.root);
		roomScript.then(function () {
			self.room = new window.UPWSeats3D(host, {
				map: self.d.map,
				t: self.t,
				three: cfg.three,
				backdrop: r.backdrop,
				curtains: r.curtains,
				curve: r.curve,
				look: r.look,
				seats: r.seats,
				light: r.light,
				chandelier: r.chandelier,
				boxes: r.boxes,
				finish: r.finish,
				view: r.view,
				curtainStart: r.curtainStart,
				assets: String(cfg.three || '').replace(/js\/vendor\/[^\/?]*(\?.*)?$/, 'img/room/'),
				reduced: !!cfg.reducedMotion && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
				colours: {
					wall: r.colours.wall, curtain: r.colours.curtain, trim: r.colours.trim, seat: r.colours.seat, free: r.colours.free,
					pick: r.colours.pick || cs.getPropertyValue('--seats-pick').trim() || '#00b295'
				},
				state: function (id) { var s = self.byId[id]; return { state: s ? s.state : 'taken', picked: self.picked.indexOf(id) > -1 }; },
				label: function (id) { return self.byId[id] ? self.label(self.byId[id]) : ''; },
				onPick: function (id) { var s = self.byId[id]; if (s) { self.toggle(s); } },
				onView: function (s) {
					var v = host.querySelector('[data-room-view]');
					if (v) { v.textContent = s ? fmt(self.t.viewFrom, s.label) : ''; }
				},
				onReady: function () { self.fold(true); },
				onFail: function () { host.classList.add('is-failed'); self.fold(false, true); }
			});
		}).catch(function () { host.classList.remove('is-loading'); host.classList.add('is-failed'); self.fold(false, true); });
	};

	/**
	 * "The seating plan: behind a button": once the room is up, the plan folds away behind a button that opens it again.
	 * It never folds while the room cannot be used (a phone that opens it on a tap, no 3D, an error): then it is the way in.
	 */
	Seats.prototype.fold = function (shut, gone) {
		var btn = this.root.querySelector('[data-fold]'), plan = this.root.querySelector('[data-plan]');
		if (!btn || !plan) { return; }
		if (gone) { btn.parentNode.hidden = true; plan.hidden = false; this.root.classList.remove('is-plan-folded'); return; }
		plan.hidden = !!shut;
		btn.setAttribute('aria-expanded', shut ? 'false' : 'true');
		btn.textContent = btn.getAttribute(shut ? 'data-open' : 'data-close');
		this.root.classList.toggle('is-plan-folded', !!shut);
	};

	Seats.prototype.roomSync = function () {
		var self = this;
		if (!this.room || this.roomQueued) { return; }
		this.roomQueued = requestAnimationFrame(function () { self.roomQueued = 0; if (self.room) { self.room.sync(); } });
	};

	Seats.prototype.roomFly = function (id) {
		if (this.room && this.d.room && this.d.room.fly) { this.room.flyTo(id); }
	};

	function boot() {
		[].forEach.call(document.querySelectorAll('.sc-seats[data-seats]:not(.is-seats-js)'), function (root) { root.upwSeats = new Seats(root); });
	}
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }
	document.addEventListener('fw-live-editor:render', boot);
}());
