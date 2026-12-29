/**
 * Animation Engine — Load-up Scene. This small script owns what is picked, the sum and the words on the page, so the
 * price works with or without 3D. The 3D part (static/js/src/, built into vendor/load-up-3d.min.js) is fetched only
 * where it will run; without it the visitor gets the still picture and the things as ordinary buttons.
 *
 * On <html>: upw-loadup-on (3D wanted, set before the first paint by the view), upw-loadup-live (3D is drawing),
 * upw-loadup-ready (things can be picked up), upw-loadup-picked (something is picked), upw-loadup-end (the last part).
 */
(function () {
	'use strict';
	if (typeof window === 'undefined' || typeof document === 'undefined') { return; }
	var html = document.documentElement, editing = /[?&]fw-live-editor(-frame)?=/.test(location.search);
	var TOKENS = { '{total}': 'total', '{last thing}': 'last', '{things}': 'things', '{load}': 'load' };
	// A token is written as itself when a backslash comes before it (\{total}), or inside code, kbd, pre or samp, or
	// inside anything with the class no-loadup: so a page can explain the tokens.
	var SPLIT = /(\\?\{(?:total|last thing|things|load)\})/;
	function skip(el) { return !el || /^(SCRIPT|STYLE|TEXTAREA)$/.test(el.nodeName) || !!(el.closest && el.closest('code,kbd,pre,samp,.no-loadup')); }
	function literal(p) { return p.charAt(0) === '\\' ? p.slice(1) : null; }
	function ss(a, b, v) { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); }
	function each(q, root, f) { Array.prototype.forEach.call((root || document).querySelectorAll(q), f); }

	function setup(el) {
		if (el.__loadup) { return; }
		el.__loadup = true;
		var cfg; try { cfg = JSON.parse(el.getAttribute('data-load-up')); } catch (e) { return; }
		var layer = el.querySelector('.sc-loadup__layer'), cv = layer.querySelector('canvas'), tag = layer.querySelector('.sc-loadup__tag'), live = el.querySelector('.sc-loadup__say');
		var calm = cfg.calm && window.upwReduceMotion(), root = el.closest('.fw-page-builder-content') || el.closest('main') || document.body;
		var parts = {}, by = {}, T = cfg.text;
		cfg.things.forEach(function (t) { by[t.k] = t; });
		Object.keys(cfg.parts).forEach(function (k) { parts[k] = cfg.parts[k] ? document.getElementById(cfg.parts[k]) : null; });

		if (editing) { html.classList.add('upw-loadup-edit'); preview(root); } else {
			root.classList.add('upw-depth');
			root.insertBefore(layer, root.firstChild); // behind the whole page, where no section can trap it
			words(root);
		}

		// ---- placeholders the server did not reach (content printed outside the page's own text)
		function words(box) {
			var w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), n, todo = [];
			while ((n = w.nextNode())) { if (/\{(total|last thing|things|load)\}/.test(n.nodeValue) && !skip(n.parentNode)) { todo.push(n); } }
			todo.forEach(function (n) {
				var f = document.createDocumentFragment();
				n.nodeValue.split(SPLIT).forEach(function (p) {
					var lit = literal(p);
					if (lit !== null) { var k = document.createElement('span'); k.className = 'no-loadup'; k.textContent = lit; f.appendChild(k); return; }
					if (!TOKENS[p]) { f.appendChild(document.createTextNode(p)); return; }
					var s = document.createElement('span'); s.setAttribute('data-loadup', TOKENS[p]); f.appendChild(s);
				});
				n.parentNode.replaceChild(f, n);
			});
		}
		// ---- in the editor: what a visitor first reads, on screen only. A text that is opened for typing gets its braces
		// back before the first key, so they are what is saved; closed again, it shows the words again.
		function preview(box) {
			var ZERO = { '{total}': cfg.after ? '0' + cfg.currency : cfg.currency + '0', '{things}': T.none, '{last thing}': T.last0, '{load}': T.load0 };
			function show(n) {
				if (n.nodeType === 1) {
					var w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), t, all = [];
					while ((t = w.nextNode())) { all.push(t); }
					all.forEach(show); return;
				}
				var up = n.parentNode;
				if (n.nodeType !== 3 || !up || !/\{(total|last thing|things|load)\}/.test(n.nodeValue) || skip(up) || up.closest('[contenteditable="true"]')) { return; }
				var f = document.createDocumentFragment();
				n.nodeValue.split(SPLIT).forEach(function (p) {
					if (p.charAt(0) === '\\' || !ZERO[p]) { if (p) { f.appendChild(document.createTextNode(p)); } return; }
					var s = document.createElement('span'); s.setAttribute('data-loadup-word', p); s.textContent = ZERO[p]; f.appendChild(s);
				});
				up.replaceChild(f, n);
			}
			function braces(n) {
				each('[data-loadup-word]', n, function (s) { s.parentNode.replaceChild(document.createTextNode(s.getAttribute('data-loadup-word')), s); });
				n.normalize();
			}
			var o = new MutationObserver(function (list) {
				list.forEach(function (m) {
					if (m.type === 'attributes') { if (m.target.getAttribute('contenteditable') === 'true') { braces(m.target); } else { show(m.target); } return; }
					Array.prototype.forEach.call(m.addedNodes, show); // a text drawn again by the editor
				});
				o.takeRecords(); // our own changes
			});
			show(box);
			o.observe(box, { subtree: true, childList: true, attributes: true, attributeFilter: ['contenteditable'] });
		}
		function spans(name, climbing, f) {
			each('[data-loadup="' + name + '"]', document, function (s) { if (climbing === null || !!(parts.climb && parts.climb.contains(s)) === climbing) { f(s); } });
		}
		function text(name, climbing, v) { spans(name, climbing, function (s) { if (s.textContent !== v) { s.textContent = v; } }); }

		// ---- the sum
		function money(v) { var n = v.toLocaleString(html.lang || undefined, { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }); return cfg.after ? n + cfg.currency : cfg.currency + n; }
		function sum(list) { return list.length ? list.reduce(function (a, k) { return a + by[k].price; }, cfg.base) : 0; }
		function count(s, to) {
			if (s.__to === to) { return; }
			var a = s.__v || 0, t0 = performance.now(); s.__to = to; cancelAnimationFrame(s.__r);
			(function f() {
				var p = calm ? 1 : Math.min(1, (performance.now() - t0) / 500);
				s.__v = p < 1 ? Math.round(a + (to - a) * (1 - Math.pow(1 - p, 3))) : to; s.textContent = money(s.__v);
				if (p < 1) { s.__r = requestAnimationFrame(f); }
			})();
			if (!calm && s.animate && s.offsetWidth) { s.animate([{ transform: 'none' }, { transform: 'scale(1.07,.93)', offset: 0.25 }, { transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.16,1,.3,1)' }); }
		}
		function low(n) { return /^de/.test(html.lang) || /^[A-Z]{2}/.test(n) ? n : n.charAt(0).toLowerCase() + n.slice(1); }
		function list(keys) {
			var n = keys.map(function (k) { return by[k].name; });
			if (n.length > 3) { return T.more.replace('%1$s', n[n.length - 1]).replace('%2$s', n.length - 1); }
			n = n.map(function (x, i) { return i ? low(x) : x; });
			return n.length > 1 ? n.slice(0, -1).join(', ') + ' ' + T.and + ' ' + n[n.length - 1] : n[0] || '';
		}
		function loadWord(n) { var f = n / cfg.things.length; return !n ? T.load0 : f < 0.3 ? T.load1 : f < 0.75 ? T.load2 : T.load3; }

		var S = {
			picked: [],
			add: function (k) { if (S.picked.indexOf(k) < 0) { S.picked.push(k); ui(); } },
			drop: function (k) { S.picked = S.picked.filter(function (x) { return x !== k; }); ui(); }
		}, sayT = 0, first = true;
		function ui() {
			var p = S.picked, n = p.length, things = !n ? T.none : n === cfg.things.length ? T.every : T.some.replace('{list}', list(p));
			spans('total', false, function (s) { count(s, sum(p)); });
			text('things', null, things); text('load', false, loadWord(n));
			text('last', false, n ? by[p[n - 1]].name + ', ' + money(by[p[n - 1]].price) : T.last0);
			html.classList.toggle('upw-loadup-picked', n > 0);
			each('.sc-loadup__keys button', el, function (b) { b.setAttribute('aria-pressed', p.indexOf(b.getAttribute('data-k')) >= 0 ? 'true' : 'false'); });
			if (!first && live) { clearTimeout(sayT); sayT = setTimeout(function () { live.textContent = money(sum(p)) + '. ' + things; }, 700); } // said once, after the last change
			first = false;
		}
		function climb(seq, land, got) {
			spans('total', true, function (s) { count(s, sum(seq.slice(0, land))); });
			text('load', true, loadWord(land));
			var l = by[seq[land - 1]];
			text('last', true, land > got ? '+ ' + l.name + ', ' + money(l.price) : got && got === seq.length ? T.lastAll : got ? T.lastPicked : T.last0);
		}

		// ---- picking without 3D; the scene replaces these three
		var act = {
			toggle: function (k) { if (S.picked.indexOf(k) < 0) { S.add(k); } else { S.drop(k); } },
			all: function () { cfg.things.forEach(function (t) { S.add(t.k); }); },
			none: function () { S.picked = []; ui(); }
		};
		var ctx = {
			cfg: cfg, cv: cv, taps: [], tag: tag, root: root, calm: calm, parts: parts, S: S, act: act, climb: climb,
			mark: function (n, on) { html.classList.toggle('upw-loadup-' + n, on); },
			label: function (k, x, y) {
				if (!k) { if (tag.className !== 'sc-loadup__tag') { tag.className = 'sc-loadup__tag'; } return; }
				var v = k + (S.picked.indexOf(k) >= 0);
				if (tag.__v !== v) { tag.__v = v; tag.textContent = by[k].name; var s = document.createElement('span'); s.textContent = S.picked.indexOf(k) >= 0 ? T.back : money(by[k].price); tag.appendChild(s); }
				tag.className = 'sc-loadup__tag is-on'; tag.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-100%)';
			},
			// the last part: its words make room for the painted words, then its buttons come
			css: function (end, go) {
				if (parts.end) { var a = (1 - ss(0.3, 0.55, end)).toFixed(3); if (cfg.paint.length && parts.end.__a !== a) { parts.end.__a = a; parts.end.style.setProperty('--loadup-words', a); } var b = (cfg.paint.length ? ss(0.72, 0.9, end) : 1).toFixed(3); if (parts.end.__b !== b) { parts.end.__b = b; parts.end.style.setProperty('--loadup-buttons', b); parts.end.classList.toggle('upw-loadup-wait', b < 0.02); } }
				if (parts.drive) { var c = ss(0.07, 0.12, go).toFixed(3); if (parts.drive.__c !== c) { parts.drive.__c = c; parts.drive.style.setProperty('--loadup-words', c); } }
			},
			fail: plain
		};
		each('.sc-loadup__keys button', el, function (b) {
			var k = b.getAttribute('data-k');
			b.addEventListener('click', function () { act.toggle(k); });
			b.addEventListener('focus', function () { if (ctx.hover && b.matches(':focus-visible')) { ctx.hover(k); } });
			b.addEventListener('blur', function () { if (ctx.hover) { ctx.hover(null); } });
		});
		document.addEventListener('click', function (e) {
			var a = e.target.closest ? e.target.closest('a[href$="#load-all"],a[href$="#load-none"]') : null;
			if (!a || editing) { return; }
			e.preventDefault(); act[/#load-all$/.test(a.getAttribute('href')) ? 'all' : 'none']();
		});
		ui();
		el.upwLoadUp = { state: S, act: act, sum: function () { return sum(S.picked); } };

		// ---- room at the top: a followed part's own section padding (cleared so the part can be followed) moves onto
		// the content that stays on screen, so its heading keeps clear of the site header. Content that has its
		// own padding keeps it.
		function kids(p) { return Array.prototype.filter.call(p.children, function (c) { return !c.classList.contains('fs-background-container') && !c.classList.contains('sc-shape-divider'); }); }
		function room() {
			var f = ['climb', 'drive', 'end'].filter(function (k) { return parts[k]; }), seen = [];
			if (!f.length || !html.classList.contains('upw-loadup-on')) { return; }
			f.forEach(function (k) { kids(parts[k]).forEach(function (c) { if (c.__luPad) { c.style.paddingTop = ''; c.style.paddingBottom = ''; } }); });
			html.classList.remove('upw-loadup-on');
			f.forEach(function (k) { var st = getComputedStyle(parts[k]); seen.push([st.paddingTop, st.paddingBottom]); });
			html.classList.add('upw-loadup-on');
			f.forEach(function (k, i) {
				kids(parts[k]).forEach(function (c) {
					var cs = getComputedStyle(c);
					c.__luPad = parseFloat(cs.paddingTop) === 0 && parseFloat(cs.paddingBottom) === 0;
					if (c.__luPad) { c.style.paddingTop = seen[i][0]; c.style.paddingBottom = seen[i][1]; }
				});
			});
		}
		// ---- the still picture instead of 3D
		function plain(e) {
			if (e) { window.console && console.warn('Load-up Scene: showing the still picture.', e); }
			html.classList.remove('upw-loadup-on', 'upw-loadup-live', 'upw-loadup-ready', 'upw-loadup-end');
			Object.keys(parts).forEach(function (k) { if (parts[k]) { kids(parts[k]).forEach(function (c) { if (c.__luPad) { c.__luPad = false; c.style.paddingTop = ''; c.style.paddingBottom = ''; } }); parts[k].classList.remove('upw-loadup-part', 'upw-loadup-wait'); parts[k].style.removeProperty('--loadup-words'); parts[k].style.removeProperty('--loadup-buttons'); } });
			act.toggle = function (k) { if (S.picked.indexOf(k) < 0) { S.add(k); } else { S.drop(k); } };
			act.all = function () { cfg.things.forEach(function (t) { S.add(t.k); }); };
			act.none = function () { S.picked = []; ui(); };
			climb(cfg.things.map(function (t) { return t.k; }), cfg.things.length, 0); text('last', true, T.lastAll);
		}
		if (editing || !html.classList.contains('upw-loadup-on')) { plain(); return; }
		climb(cfg.things.map(function (t) { return t.k; }), 0, 0);
		room(); window.addEventListener('resize', function () { clearTimeout(room.t); room.t = setTimeout(room, 200); });

		// The scene lies behind the page: the parts it follows let the pointer through, except to what can be used.
		Object.keys(parts).forEach(function (k) {
			var p = parts[k]; if (!p) { return; }
			p.classList.add('upw-loadup-part');
			for (var n = p.parentNode; n && n !== root && n !== document.body; n = n.parentNode) { n.classList.add('upw-loadup-through'); }
		});
		var h = (parts.grab || root).querySelector('h1,h2') || root.querySelector('h1,h2,h3') || document.body, st = getComputedStyle(h);
		ctx.font = { family: st.fontFamily, weight: st.fontWeight };
		// after the page itself: its pictures and fonts come first
		var page = new Promise(function (r) { if (document.readyState === 'complete') { r(); } else { window.addEventListener('load', function () { setTimeout(r); }); } });
		if (cfg.start === 'action') { // the still picture waits for the visitor; what they click on it is done once the scene is there
			if (parts.drive) { parts.drive.style.setProperty('--loadup-words', 0); } // written for the sky, so not before there is one
			page = Promise.all([page, new Promise(function (r) {
				var on = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'scroll', 'keydown'], o = { passive: true, capture: true };
				function go() { on.forEach(function (n) { window.removeEventListener(n, go, o); }); cv.style.cursor = 'progress'; r(); }
				if (window.scrollY > 0) { go(); } else { on.forEach(function (n) { window.addEventListener(n, go, o); }); }
			})]);
			cv.addEventListener('click', function tap(e) {
				if (el.upwLoadUp.scene && el.upwLoadUp.scene.isDrawn()) { cv.removeEventListener('click', tap); return; }
				if (window.scrollY < window.innerHeight * 0.4) { var b = cv.getBoundingClientRect(); ctx.taps.push([(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]); }
			});
		}
		var loaded = page.then(function () { return import(/* webpackIgnore: true */ cfg.app); }).then(function (m) { return m.start(ctx); }).then(function (s) {
			el.upwLoadUp.scene = s; ctx.scene = s; return s;
		});
		var begin = function () { loaded.then(function (s) { s.run(); (function live() { if (s.isDrawn()) { cv.style.cursor = ''; html.classList.add('upw-loadup-live'); } else { requestAnimationFrame(live); } })(); }).catch(plain); };
		if (cfg.opening && window.upwArrival) { window.upwArrival.join(loaded.catch(function () {})); window.upwArrival.go(begin); } else { begin(); }
	}

	function run() { each('.sc-loadup[data-load-up]', document, setup); }
	if (document.readyState !== 'loading') { run(); } else { document.addEventListener('DOMContentLoaded', run); }
	if (editing && window.MutationObserver) {
		var t; new MutationObserver(function () { clearTimeout(t); t = setTimeout(run, 60); }).observe(document.documentElement, { childList: true, subtree: true });
	}
	window.fwShortcodeInit = window.fwShortcodeInit || [];
	window.fwShortcodeInit.push(function () { run(); });
})();
