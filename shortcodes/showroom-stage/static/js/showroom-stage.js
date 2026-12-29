/**
 * Showroom Stage — turns the pick links into tabs, moves the stage on by itself until the visitor picks, plays a
 * pick's clip, pauses off screen and in a hidden tab, and runs the opening (settle, or the count and the doors).
 */
(function () {
	'use strict';

	var cfg = window.upwShstCfg || {};
	var reduce = cfg.reducedMotion !== false && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
	var wide = window.matchMedia ? matchMedia('(min-width: 821px)') : { matches: true };

	// The full-width stage leaves room for a real scrollbar.
	function sbw() {
		var w = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
		document.documentElement.style.setProperty('--upw-sbw', w + 'px');
	}

	function init(el) {
		if (el.__shst) {
			return;
		}
		el.__shst = true;

		var shots = [].slice.call(el.querySelectorAll('.sc-shst__shot'));
		var picks = [].slice.call(el.querySelectorAll('.sc-shst__pick'));
		var picker = el.querySelector('.sc-shst__picker');
		var T = parseFloat(getComputedStyle(el).getPropertyValue('--shst-t')) || 7000;
		var auto = el.getAttribute('data-auto') !== '0' && !reduce && shots.length > 1;
		var idx = 0, held = false, paused = false, seen = true, remain = T, started = 0, tid = 0;
		var uid = el.id || ('shst' + Math.random().toString(36).slice(2, 8));

		if (!auto) {
			el.classList.add('is-still');
		}

		// Photos after the first wait in data- attributes (so a phone fetches one photo first); put one in place.
		function load(i) {
			var s = shots[(i + shots.length) % shots.length];
			var pic = s && s.querySelector('picture[data-defer]');
			if (!pic) {
				return;
			}
			[].forEach.call(pic.querySelectorAll('source, img'), function (m) {
				['sizes', 'srcset', 'src'].forEach(function (a) {
					var v = m.getAttribute('data-' + a);
					if (v !== null) {
						m.setAttribute(a, v);
						m.removeAttribute('data-' + a);
					}
				});
			});
			pic.removeAttribute('data-defer');
		}

		// Tabs.
		if (picker) {
			picker.setAttribute('role', 'tablist');
			picks.forEach(function (p, i) {
				var shot = shots[i];
				p.id = uid + '-t' + (i + 1);
				p.setAttribute('role', 'tab');
				if (shot) {
					p.setAttribute('aria-controls', shot.id);
					shot.setAttribute('role', 'tabpanel');
					shot.setAttribute('aria-labelledby', p.id);
				}
				p.addEventListener('pointerenter', function () { load(i); });
				p.addEventListener('focus', function () { load(i); });
				p.addEventListener('click', function (e) {
					e.preventDefault();
					hold();
					show(i);
				});
			});
			picker.addEventListener('keydown', function (e) {
				var k = e.key, n = idx;
				if (k === 'ArrowRight' || k === 'ArrowDown') { n = idx + 1; }
				else if (k === 'ArrowLeft' || k === 'ArrowUp') { n = idx - 1; }
				else if (k === 'Home') { n = 0; }
				else if (k === 'End') { n = shots.length - 1; }
				else if (k === ' ' || k === 'Spacebar') { n = picks.indexOf(document.activeElement); if (n < 0) { return; } }
				else { return; }
				e.preventDefault();
				hold();
				show(n);
				if (picks[idx]) { picks[idx].focus(); }
			});
		}

		function hold() {
			held = true;
			el.classList.add('is-held');
			clearTimeout(tid);
		}

		function arm() {
			clearTimeout(tid);
			if (!auto || held || paused) {
				return;
			}
			started = performance.now();
			var next = idx + 1;
			setTimeout(function () { load(next); }, Math.max(0, remain - 1000));
			tid = setTimeout(function () { show(idx + 1); }, Math.max(0, remain));
		}

		function clip(on) {
			shots.forEach(function (s, i) {
				var v = s.querySelector('video');
				if (!v) {
					return;
				}
				if (i === on && wide.matches && !reduce && !paused) {
					if (!v.getAttribute('src')) {
						v.setAttribute('src', v.getAttribute('data-src'));
						v.preload = 'auto';
					}
					if (i !== v.__shown) {
						try { v.currentTime = 0; } catch (err) { /* not loaded yet */ }
					}
					v.__shown = i;
					var p = v.play();
					if (p && p.then) {
						p.then(function () { v.classList.add('is-playing'); }, function () {});
					} else {
						v.classList.add('is-playing');
					}
				} else {
					v.pause();
					if (i !== on) {
						v.classList.remove('is-playing');
						v.__shown = -1;
					}
				}
			});
		}

		function show(i) {
			idx = (i + shots.length) % shots.length;
			load(idx);
			remain = T;
			shots.forEach(function (s, k) {
				var on = k === idx;
				s.classList.toggle('is-on', on);
				s.setAttribute('aria-hidden', on ? 'false' : 'true');
				var a = s.querySelector('.sc-shst__link');
				if (a) {
					a.tabIndex = on ? 0 : -1;
				}
			});
			picks.forEach(function (p, k) {
				var on = k === idx;
				p.setAttribute('aria-selected', on ? 'true' : 'false');
				p.tabIndex = on ? 0 : -1;
				// Restart the progress line.
				var f = p.querySelector('.sc-shst__fill');
				if (f && on) {
					f.style.display = 'none';
					void f.offsetWidth;
					f.style.display = '';
				}
			});
			clip(idx);
			arm();
		}

		function setPaused(v) {
			if (v === paused) {
				return;
			}
			paused = v;
			el.classList.toggle('is-paused', v);
			if (v) {
				clearTimeout(tid);
				remain -= performance.now() - started;
			}
			clip(idx);
			if (!v) {
				arm();
			}
		}
		function check() {
			setPaused(!seen || document.hidden);
		}
		document.addEventListener('visibilitychange', check);
		if ('IntersectionObserver' in window) {
			new IntersectionObserver(function (es) {
				seen = es[0].isIntersecting;
				check();
			}, { threshold: 0.15 }).observe(el);
		}
		if (wide.addEventListener) {
			wide.addEventListener('change', function () { clip(idx); });
		}

		// A pick asked for in the address (the links without the script).
		var start = 0;
		if (location.hash) {
			shots.forEach(function (s, k) { if ('#' + s.id === location.hash) { start = k; held = true; el.classList.add('is-held'); } });
		}

		function go() {
			el.classList.add('is-ready');
			show(start);
			// The rest once the stage has opened and the first photo is drawn.
			setTimeout(function () { shots.forEach(function (s, k) { load(k); }); }, quick ? 1100 : 1700);
		}

		var doors = el.classList.contains('sc-shst--doors');
		var quick = el.classList.contains('sc-shst--quick');
		var settle = el.classList.contains('sc-shst--settle');
		var veil = el.__veil || el.querySelector('.sc-shst__veil');
		function open() {
			el.classList.add('is-open');
			el.classList.remove('is-wait');
			if (veil) {
				veil.classList.add('is-open');
				setTimeout(function () { veil.classList.add('is-gone'); }, quick ? 900 : 1650);
			}
		}

		if (doors && !reduce) {
			var count = veil && veil.querySelector('.sc-shst__count span');
			var bar = veil && veil.querySelector('.sc-shst__bar i');
			var img = shots[0] && shots[0].querySelector('img');
			// Ready once the first photo can be drawn (decoded), so the doors open on a finished picture at once.
			var ready = !img;
			if (img) {
				var done = function () { ready = true; };
				if (img.decode) { img.decode().then(done, done); }
				else if (img.complete) { done(); }
				else { img.addEventListener('load', done); img.addEventListener('error', done); }
			}
			var t0 = performance.now(), shown = 0;
			(function tick(now) {
				if (el.classList.contains('is-open')) {
					go();
					return;
				}
				var goal = ready ? 100 : Math.min(90, (now - t0) / 18);
				shown += (goal - shown) * (ready ? (quick ? 0.6 : 0.3) : 0.08);
				var v = Math.min(100, Math.round(shown + (ready && goal - shown < 0.6 ? 1 : 0)));
				if (count) { count.textContent = v; }
				if (bar) { bar.style.transform = 'scaleX(' + v / 100 + ')'; }
				if (v >= 100) {
					open(); go();
					return;
				}
				requestAnimationFrame(tick);
			})(t0);
		} else if (settle && !reduce) {
			go();
			requestAnimationFrame(function () { requestAnimationFrame(open); });
		} else {
			open();
			go();
		}
	}

	function boot() {
		var els = document.querySelectorAll('.sc-shst');
		if (!els.length) {
			return;
		}
		if (document.querySelector('.sc-shst--full') && !window.__upwSbw) {
			sbw();
			window.addEventListener('resize', sbw);
		}
		[].forEach.call(els, init);
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', boot);
	} else {
		boot();
	}
})();
