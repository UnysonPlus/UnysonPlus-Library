/* Quote Estimator (Unyson+ Animation Engine download).
   The page arrives with the starting estimate already worked out by views/view.php; this script recomputes it as the
   visitor picks, counts the figures to each new price, shows only the extras that belong to the picked service,
   renumbers the questions and keeps the button's link carrying the choices. The sums mirror view.php. */
(function () {
	'use strict';

	var cfg = window.upwQeCfg || {};
	var reduce = cfg.reducedMotion !== false && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	function money(n, c) {
		var whole = Math.abs(n - Math.round(n)) < 0.005;
		var s = (whole ? Math.round(n) : n).toLocaleString('en-US', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 });
		return c.after ? s + ' ' + c.cur : c.cur + s;
	}
	function range(lo, hi, c) {
		return Math.abs(hi - lo) < 0.005 ? money(lo, c) : money(lo, c) + ' \u2013 ' + money(hi, c);
	}
	function sizeText(v, s) {
		return (+v) + ' ' + (+v === 1 ? s.u1 : s.u2);
	}

	function init(root) {
		var c;
		try { c = JSON.parse(root.getAttribute('data-qe') || '{}'); } catch (e) { return; }
		if (!c.s || !c.s.length) return;
		c.round = c.round || 1;

		var radios = root.querySelectorAll('.sc-qe__radio');
		var sizeBox = root.querySelector('.sc-qe__size');
		var slider = root.querySelector('.sc-qe__range');
		var sizeOut = root.querySelector('.sc-qe__size-val');
		var extrasBox = root.querySelector('.sc-qe__extras');
		var ticks = root.querySelectorAll('.sc-qe__tick');
		var est = root.querySelector('.sc-qe__est');
		var loEl = root.querySelector('.sc-qe__lo');
		var hiEl = root.querySelector('.sc-qe__hi');
		var toEl = root.querySelector('.sc-qe__to');
		var lines = root.querySelector('.sc-qe__lines');
		var btn = root.querySelector('.sc-qe__btn');
		var live = root.querySelector('.sc-qe__live');
		var count = root.classList.contains('sc-qe--count') && !reduce;

		var sizes = c.s.map(function (s) { return s.start; });   // each service keeps its own size
		var picked = 0;
		var shown = { lo: 0, hi: 0 };
		var anim = 0;
		var liveTimer = 0;

		function current() {
			for (var i = 0; i < radios.length; i++) if (radios[i].checked) return +radios[i].value;
			return 0;
		}

		function compute() {
			var s = c.s[picked];
			var hasU = !!s.u1;
			var size = sizes[picked];
			var mult = hasU ? size : 1;
			var lo = s.bf + (hasU ? s.uf * size : 0);
			var hi = s.bt + (hasU ? s.ut * size : 0);
			var out = [[s.n + (hasU ? ', ' + sizeText(size, s) : ''), lo, hi]];
			for (var j = 0; j < ticks.length; j++) {
				var x = c.x[j];
				var box = ticks[j].querySelector('input');
				if (ticks[j].hidden || !box.checked) continue;
				var m = x.pu ? mult : 1;
				lo += x.f * m;
				hi += x.t * m;
				out.push([x.n, x.f * m, x.t * m]);
			}
			lo = Math.max(c.min, Math.round(lo / c.round) * c.round);
			hi = Math.max(c.min, Math.round(hi / c.round) * c.round);
			return { lo: lo, hi: Math.max(lo, hi), lines: out };
		}

		var peek = root.querySelector('.sc-qe__peek b');
		function paint(lo, hi) {
			loEl.textContent = money(lo, c);
			if (hiEl) hiEl.textContent = money(hi, c);
			if (peek) peek.textContent = range(lo, hi, c);
		}

		function show(r, from) {
			if (toEl) toEl.hidden = Math.abs(r.hi - r.lo) < 0.005;
			cancelAnimationFrame(anim);
			if (!count) {
				paint(r.lo, r.hi);
			} else {
				var a = from || { lo: shown.lo, hi: shown.hi };
				var t0 = performance.now();
				var dur = from ? 900 : 420;
				var step = function (now) {
					var k = Math.min(1, (now - t0) / dur);
					var e = 1 - Math.pow(1 - k, 3);
					var lo = a.lo + (r.lo - a.lo) * e;
					var hi = a.hi + (r.hi - a.hi) * e;
					paint(k < 1 ? Math.round(lo) : r.lo, k < 1 ? Math.round(hi) : r.hi);
					if (k < 1) anim = requestAnimationFrame(step);
				};
				anim = requestAnimationFrame(step);
				if (!from) {
					est.classList.remove('is-tick');
					void est.offsetWidth;
					est.classList.add('is-tick');
				}
			}
			shown = { lo: r.lo, hi: r.hi };

			if (lines) {
				lines.textContent = '';
				r.lines.forEach(function (l) {
					var li = document.createElement('li');
					var a1 = document.createElement('span');
					var a2 = document.createElement('span');
					a1.textContent = l[0];
					a2.textContent = range(l[1], l[2], c);
					li.appendChild(a1);
					li.appendChild(a2);
					lines.appendChild(li);
				});
			}

			var text = r.lines.map(function (l) { return l[0]; }).join(', ') + '. ' + c.label + ': ' + range(r.lo, r.hi, c);
			if (btn && c.field && c.link && c.link.charAt(0) !== '#') {
				try {
					var u = new URL(c.link, window.location.href);
					u.searchParams.set(c.field, text);
					btn.href = u.toString();
				} catch (e) { /* keep the link as it is */ }
			}
			if (live) {
				clearTimeout(liveTimer);
				liveTimer = setTimeout(function () { live.textContent = c.label + ': ' + range(r.lo, r.hi, c); }, 600);
			}
		}

		function layout() {
			var s = c.s[picked];
			var hasU = !!s.u1;
			var n = 2;
			if (sizeBox) {
				sizeBox.hidden = !hasU;
				if (hasU) {
					slider.min = s.min;
					slider.max = s.max;
					slider.step = s.step;
					slider.value = sizes[picked];
					sizes[picked] = +slider.value;
					fill();
					sizeBox.querySelector('.sc-qe__n').textContent = n++;
				}
			}
			var any = false;
			for (var j = 0; j < ticks.length; j++) {
				var x = c.x[j];
				var here = !x.only || x.only.indexOf(picked) !== -1;
				ticks[j].hidden = !here;
				if (!here) ticks[j].querySelector('input').checked = false;
				any = any || here;
				var per = ticks[j].querySelector('.sc-qe__per');
				if (per) per.textContent = x.pu && hasU ? ' ' + (c.per || 'per %s').replace('%s', s.u1) : '';
			}
			if (extrasBox) {
				extrasBox.hidden = !any;
				extrasBox.querySelector('.sc-qe__n').textContent = n;
			}
		}

		function fill() {
			var s = c.s[picked];
			var p = s.max > s.min ? (sizes[picked] - s.min) / (s.max - s.min) * 100 : 0;
			slider.style.setProperty('--qe-fill', p.toFixed(2) + '%');
			sizeOut.textContent = sizeText(sizes[picked], s);
		}

		root.addEventListener('change', function (ev) {
			if (ev.target.classList.contains('sc-qe__radio')) {
				picked = current();
				layout();
			}
			if (ev.target.classList.contains('sc-qe__radio') || ev.target.classList.contains('sc-qe__box')) show(compute());
		});
		if (slider) {
			slider.addEventListener('input', function () {
				sizes[picked] = +slider.value;
				fill();
				show(compute());
			});
		}

		picked = current();
		var first = compute();
		shown = { lo: first.lo, hi: first.hi };
		root.classList.add('is-js');

		// The phone bar steps aside while the real estimate is on screen, so the figure is never shown twice.
		var panel = root.querySelector('.sc-qe__panel');
		if (panel && 'IntersectionObserver' in window) {
			new IntersectionObserver(function (es) {
				root.classList.toggle('is-near', es[0].isIntersecting);
			}).observe(panel);
		}

		// Count up from zero only when it starts out of sight, so a visitor never sees a real price turn into 0.
		var below = root.getBoundingClientRect().top > (window.innerHeight || 0);
		if (count && below) paint(0, 0);
		var arrive = function () {
			root.classList.add('is-in');
			if (count && below) show(compute(), { lo: 0, hi: 0 });
		};
		if (reduce || !('IntersectionObserver' in window)) {
			root.classList.add('is-in');
			return;
		}
		var io = new IntersectionObserver(function (es) {
			es.forEach(function (e) {
				if (e.isIntersecting) {
					io.disconnect();
					arrive();
				}
			});
		}, { threshold: 0.3 });
		io.observe(root);
	}

	function boot() {
		var all = document.querySelectorAll('.sc-qe[data-qe]');
		for (var i = 0; i < all.length; i++) {
			if (!all[i].__qe) {
				all[i].__qe = 1;
				init(all[i]);
			}
		}
	}
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
	else boot();
	document.addEventListener('fw:builder:preview', boot);
})();
