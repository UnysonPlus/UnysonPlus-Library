/**
 * Command Palette — filters the results as letters are typed (matching the letters in order, so "inv" finds
 * "Invoices" and "New invoice"), shows the matches one by one, and moves the chosen row with the arrow keys.
 * While it is on screen it types its own queries in turn; that stops for good the moment the visitor clicks into it
 * or types. The list is plain markup, so without the script it is a still window with every result.
 */
(function () {
	'use strict';

	var CFG = window.upwCmdkCfg || {};

	function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

	// The letters of q in order inside s: the positions, or null. Prefers a run that starts a word.
	function match(s, q) {
		if (!q) { return []; }
		var low = s.toLowerCase(), at = [], from = 0, i;
		var whole = low.indexOf(q);
		if (whole >= 0) { for (i = 0; i < q.length; i++) { at.push(whole + i); } return at; }
		for (i = 0; i < q.length; i++) {
			if (q[i] === ' ') { continue; }
			var k = low.indexOf(q[i], from);
			if (k < 0) { return null; }
			at.push(k); from = k + 1;
		}
		return at;
	}

	function setup(el) {
		if (el.__cmdk) { return; }
		el.__cmdk = true;
		var o; try { o = JSON.parse(el.getAttribute('data-cmdk')) || {}; } catch (e) { o = {}; }
		var input = el.querySelector('.sc-cmdk__in'), echo = el.querySelector('.sc-cmdk__echo'), list = el.querySelector('.sc-cmdk__list');
		var none = el.querySelector('.sc-cmdk__none');
		if (!input || !list) { return; }
		var items = [].slice.call(el.querySelectorAll('.sc-cmdk__item')).map(function (li) {
			var lab = li.querySelector('.sc-cmdk__label');
			return { li: li, lab: lab, text: lab ? lab.textContent : '', g: li.getAttribute('data-g') || '' };
		});
		var groups = [].slice.call(el.querySelectorAll('.sc-cmdk__group'));
		var reduce = CFG.reducedMotion !== false && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
		el.classList.add('is-js');
		if (echo) { echo.setAttribute('data-ph', input.getAttribute('placeholder') || ''); }

		var shown = [], sel = -1, last = null;
		function render(q, quiet) {
			q = (q || '').toLowerCase().trim();
			if (q === last) { return; }
			last = q;
			shown = [];
			var n = 0, seenG = {};
			items.forEach(function (it) {
				var at = match(it.text, q), on = at !== null;
				it.li.hidden = !on;
				it.li.classList.remove('is-new');
				if (!on) { return; }
				shown.push(it);
				var h = '', set = {};
				at.forEach(function (k) { set[k] = 1; });
				for (var i = 0; i < it.text.length; i++) { h += set[i] ? '<mark>' + esc(it.text[i]) + '</mark>' : esc(it.text[i]); }
				it.lab.innerHTML = h;
				seenG[it.g] = 1;
			});
			groups.forEach(function (g) { var on = !!seenG[g.textContent]; g.hidden = !on; g.classList.remove('is-new'); });
			if (none) { none.hidden = shown.length > 0; }
			if (!quiet) { void list.offsetWidth; } // restart the arrival animation
			[].forEach.call(list.children, function (li) { if (!quiet && !li.hidden && li !== none) { li.style.setProperty('--n', Math.min(n++, 10)); li.classList.add('is-new'); } });
			list.scrollTop = 0;
			choose(shown.length ? 0 : -1);
		}
		function choose(i) {
			var was = list.querySelector('.is-sel');
			if (was) { was.classList.remove('is-sel'); was.setAttribute('aria-selected', 'false'); }
			sel = i;
			if (i < 0 || !shown[i]) { input.removeAttribute('aria-activedescendant'); return; }
			var li = shown[i].li;
			li.classList.add('is-sel'); li.setAttribute('aria-selected', 'true');
			input.setAttribute('aria-activedescendant', li.id);
			// keep the row in view inside the list, never by scrolling the page
			var top = li.offsetTop, bot = top + li.offsetHeight;
			if (top - 30 < list.scrollTop) { list.scrollTop = Math.max(0, top - 30); } else if (bot > list.scrollTop + list.clientHeight) { list.scrollTop = bot - list.clientHeight + 6; }
		}
		function open() {
			var row = sel >= 0 && shown[sel] && shown[sel].li.querySelector('a.sc-cmdk__row');
			if (row) { row.click(); }
		}
		function show(v) {
			if (echo) { echo.textContent = v; el.classList.toggle('is-blank', v === ''); }
			input.value = v;
			render(v);
		}

		// ---- the visitor ----
		var stopped = false;
		function stop() {
			if (stopped) { return; }
			stopped = true; el.classList.remove('is-auto', 'is-blank');
		}
		if (o.type) {
			input.addEventListener('focus', stop);
			input.addEventListener('pointerdown', stop);
			input.addEventListener('input', function () { stop(); render(input.value); });
			input.addEventListener('keydown', function (e) {
				stop();
				if (e.key === 'ArrowDown') { e.preventDefault(); if (shown.length) { choose((sel + 1) % shown.length); } }
				else if (e.key === 'ArrowUp') { e.preventDefault(); if (shown.length) { choose((sel - 1 + shown.length) % shown.length); } }
				else if (e.key === 'Enter') { e.preventDefault(); open(); }
				else if (e.key === 'Escape') { if (input.value) { e.preventDefault(); input.value = ''; render(''); } }
			});
			list.addEventListener('mousemove', function (e) {
				var li = e.target.closest && e.target.closest('.sc-cmdk__item');
				if (!li) { return; }
				for (var i = 0; i < shown.length; i++) { if (shown[i].li === li && i !== sel) { choose(i); break; } }
			});
			list.addEventListener('pointerdown', stop);
		}
		// The theme takes over clicks on "#" links; a result's own link should simply go where it points.
		list.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a.sc-cmdk__row')) { e.stopPropagation(); } });

		render('', true);

		// ---- typing by itself ----
		var Q = o.q || [];
		if (!o.auto || reduce || !Q.length || !window.IntersectionObserver) { return; }
		var live = false, wakeUp = null, started = false;
		new IntersectionObserver(function (es) {
			live = es[es.length - 1].isIntersecting;
			if (live && wakeUp) { var w = wakeUp; wakeUp = null; w(); }
			if (live && !started) { started = true; play(); }
		}, { threshold: 0.35 }).observe(el);

		function wait(ms) {
			return new Promise(function (res) {
				setTimeout(function () { if (live || stopped) { res(); } else { wakeUp = res; } }, ms);
			});
		}
		var per = 1000 / Math.max(3, o.speed || 9), hold = (o.hold || 2.2) * 1000;
		el.classList.add('is-auto', 'is-blank');
		function play() {
			var qi = 0;
			function next() {
				if (stopped) { return; }
				var q = Q[qi % Q.length], typed = '';
				qi++;
				var p = wait(700);
				q.split('').forEach(function (ch) {
					p = p.then(function () { if (stopped) { return; } typed += ch; show(typed); return wait(per * (0.7 + Math.random() * 0.6)); });
				});
				// step down the results, as a person would with the arrow keys
				[1, 2].forEach(function (s) {
					p = p.then(function () { return wait(hold / 3); }).then(function () { if (!stopped && shown.length > s) { choose(s); } });
				});
				p = p.then(function () { return wait(hold / 3); });
				q.split('').forEach(function () {
					p = p.then(function () { if (stopped) { return; } typed = typed.slice(0, -1); show(typed); return wait(45); });
				});
				p.then(function () { if (!stopped) { next(); } });
			}
			next();
		}
	}

	function boot(root) {
		var l = (root || document).querySelectorAll('.sc-cmdk[data-cmdk]');
		for (var i = 0; i < l.length; i++) { setup(l[i]); }
	}
	window.UPWCommandPalette = { boot: boot };
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', function () { boot(); }); } else { boot(); }
})();
