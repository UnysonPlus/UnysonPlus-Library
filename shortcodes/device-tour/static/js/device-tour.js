/**
 * Device Tour — keeps the frame on screen while the page scrolls the screenshot inside it (or scrolls it by itself,
 * or lets the visitor scroll it), switches screens, and lights the callout nearest the middle of the screen.
 * Without this script the frame is a box the visitor scrolls, with every mark showing.
 */
(function () {
	'use strict';

	var cfg = window.upwDvtCfg || {};
	var reduce = cfg.reducedMotion !== false && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
	function ease(t) { return 0.5 - Math.cos(Math.PI * t) / 2; }

	function init(el) {
		if (el.__dvt) {
			return;
		}
		el.__dvt = true;

		var mode = el.getAttribute('data-mode') || 'scroll';
		if (reduce || ['scroll', 'auto', 'still'].indexOf(mode) < 0) {
			mode = 'still';
		}
		var scrs = [].slice.call(el.querySelectorAll('.sc-dvt__scr'));
		var n = scrs.length;
		if (!n) {
			return;
		}
		var views = scrs.map(function (s) { return s.querySelector('.sc-dvt__view'); });
		var pages = scrs.map(function (s) { return s.querySelector('.sc-dvt__page'); });
		var marks = [].slice.call(el.querySelectorAll('.sc-dvt__mark'));
		var steps = [].slice.call(el.querySelectorAll('.sc-dvt__step'));
		var tabs = [].slice.call(el.querySelectorAll('.sc-dvt__tab'));
		var url = el.querySelector('.sc-dvt__url');
		var cap = el.querySelector('.sc-dvt__cap');
		var track = el.querySelector('.sc-dvt__track');
		var stick = el.querySelector('.sc-dvt__stick');
		var dev = el.querySelector('.sc-dvt__dev');

		// The callouts of each screen: number, how far down (0-1), list item.
		var calls = scrs.map(function () { return []; });
		steps.forEach(function (st) {
			var s = +st.getAttribute('data-s');
			if (calls[s]) {
				calls[s].push({ k: +st.getAttribute('data-k'), y: (+st.getAttribute('data-y')) / 100, el: st });
			}
		});

		var si = -1, cur = -1, offs = scrs.map(function () { return 0; });

		el.classList.add('is-js', mode === 'scroll' ? 'is-pin' : (mode === 'auto' ? 'is-auto' : 'is-still'));

		// Screens after the first wait in data- attributes; put one in place.
		function load(i) {
			var im = pages[i] && pages[i].querySelector('img[data-defer]');
			if (!im) {
				return;
			}
			['sizes', 'srcset', 'src'].forEach(function (a) {
				var v = im.getAttribute('data-' + a);
				if (v !== null) {
					im.setAttribute(a, v);
					im.removeAttribute('data-' + a);
				}
			});
			im.removeAttribute('data-defer');
			im.addEventListener('load', update);
		}

		function geom(i) {
			var sh = views[i].clientHeight, ih = pages[i].offsetHeight;
			return { sh: sh, ih: ih, max: Math.max(0, ih - sh) };
		}

		function setScreen(i) {
			i = clamp(i, 0, n - 1);
			if (i === si) {
				return;
			}
			si = i;
			load(i);
			scrs.forEach(function (s, k) {
				s.classList.toggle('is-on', k === i);
				s.setAttribute('aria-hidden', k === i ? 'false' : 'true');
			});
			tabs.forEach(function (t, k) {
				t.classList.toggle('is-on', k === i);
				if (k === i) { t.setAttribute('aria-current', 'true'); } else { t.removeAttribute('aria-current'); }
			});
			if (url) {
				url.textContent = scrs[i].getAttribute('data-address') || url.textContent;
			}
		}

		function setActive(k) {
			if (k === cur) {
				return;
			}
			cur = k;
			marks.forEach(function (m) { m.classList.toggle('is-on', +m.getAttribute('data-k') === k); });
			steps.forEach(function (st) {
				var on = +st.getAttribute('data-k') === k;
				st.classList.toggle('is-on', on);
				var a = st.querySelector('.sc-dvt__go');
				if (a) {
					if (on) { a.setAttribute('aria-current', 'step'); } else { a.removeAttribute('aria-current'); }
				}
				if (on && cap) {
					var name = st.querySelector('.sc-dvt__name'), words = st.querySelector('.sc-dvt__words');
					cap.textContent = '';
					var b = document.createElement('b');
					b.textContent = (k + 1) + ' · ' + (name ? name.textContent : '');
					cap.appendChild(b);
					if (words) {
						cap.appendChild(document.createTextNode(' ' + words.textContent));
					}
				}
			});
		}

		// The callout nearest the middle of what the screen shows.
		function pick(i, o) {
			var list = calls[i];
			if (!list.length) {
				return;
			}
			var g = geom(i), mid = o + g.sh * 0.45, best = list[0], bd = Infinity;
			list.forEach(function (c) {
				var d = Math.abs(c.y * g.ih - mid);
				if (d < bd) { bd = d; best = c; }
			});
			setActive(best.k);
		}

		function place(i, t) {
			var g = geom(i), o = clamp(t, 0, 1) * g.max;
			offs[i] = o;
			pages[i].style.transform = 'translate3d(0,' + (-o) + 'px,0)';
			pick(i, o);
		}

		// How far down a callout's screen needs to be to put it in the middle (0-1).
		function tFor(c, i) {
			var g = geom(i);
			return g.max ? clamp((c.y * g.ih - g.sh * 0.45) / g.max, 0, 1) : 0;
		}

		function stepOf(a) {
			var st = a.closest('.sc-dvt__step');
			var k = +st.getAttribute('data-k'), s = +st.getAttribute('data-s');
			var c = null;
			calls[s].forEach(function (x) { if (x.k === k) { c = x; } });
			return { s: s, c: c };
		}

		var update = function () {};
		var lazyAll = false;
		function loadAll() {
			if (lazyAll) {
				return;
			}
			lazyAll = true;
			setTimeout(function () { scrs.forEach(function (s, k) { load(k); }); }, 1500);
		}

		if (mode === 'scroll') {
			// The page's scroll drives the screens one after another; each one scrolls from its top to its bottom.
			var span = function () { return Math.max(1, track.offsetHeight - stick.offsetHeight); };
			var raf = 0;
			var onScroll = function () {
				raf = 0;
				var r = track.getBoundingClientRect();
				if (r.bottom < -200 || r.top > window.innerHeight + 200) {
					return;
				}
				loadAll();
				var p = clamp(-r.top / span(), 0, 1);
				var seg = Math.min(n - 1, Math.floor(p * n));
				var t = clamp((p * n - seg - 0.06) / 0.88, 0, 1);
				setScreen(seg);
				place(seg, t);
			};
			update = function () { if (!raf) { raf = requestAnimationFrame(onScroll); } };
			window.addEventListener('scroll', update, { passive: true });
			window.addEventListener('resize', update);
			var goTo = function (s, t, e) {
				e.preventDefault();
				e.stopPropagation(); // a theme's smooth scroll for # links would scroll to the screen instead
				var r = track.getBoundingClientRect();
				var p = (s + 0.06 + t * 0.88) / n;
				window.scrollTo({ top: window.pageYOffset + r.top + p * span() + 1, behavior: 'smooth' });
			};
			steps.forEach(function (st) {
				var a = st.querySelector('.sc-dvt__go');
				a.addEventListener('click', function (e) { var x = stepOf(a); load(x.s); goTo(x.s, x.c ? tFor(x.c, x.s) : 0, e); });
			});
			tabs.forEach(function (tb, k) { tb.addEventListener('click', function (e) { load(k); goTo(k, 0, e); }); });
			setScreen(0);
			place(0, 0);
			onScroll();
		} else if (mode === 'auto') {
			// Scrolls each screen slowly from top to bottom, waits, then the next; stops while pointed at or out of view.
			var T = parseFloat(getComputedStyle(el).getPropertyValue('--dvt-t')) || 12000;
			var t = 0, phase = 'top', wait = 1200, last = 0, rafA = 0, seen = false, hover = false, held = false, tween = null;
			var running = function () { return seen && !hover && !held && !document.hidden; };
			var frame = function (now) {
				rafA = 0;
				var dt = last ? Math.min(64, now - last) : 16;
				last = now;
				if (tween) {
					var q = clamp((now - tween.t0) / 650, 0, 1);
					t = tween.from + (tween.to - tween.from) * ease(q);
					place(si, t);
					if (q < 1) { rafA = requestAnimationFrame(frame); } else { tween = null; last = 0; }
					return;
				}
				if (!running()) {
					last = 0;
					return;
				}
				if (phase === 'top' || phase === 'end') {
					wait -= dt;
					if (wait <= 0) {
						if (phase === 'top') {
							phase = 'move';
						} else {
							setScreen((si + 1) % n);
							t = 0;
							place(si, 0);
							phase = 'top';
							wait = 1200;
						}
					}
				} else {
					t = Math.min(1, t + dt / T);
					place(si, ease(t));
					if (t >= 1) { phase = 'end'; wait = 2200; }
				}
				rafA = requestAnimationFrame(frame);
			};
			var kick = function () { if (!rafA) { rafA = requestAnimationFrame(frame); } };
			update = function () { place(si, tween ? t : ease(t)); };
			if ('IntersectionObserver' in window) {
				new IntersectionObserver(function (es) {
					seen = es[0].isIntersecting;
					if (seen) { loadAll(); kick(); }
				}, { threshold: 0.3 }).observe(dev);
			} else {
				seen = true;
				loadAll();
			}
			dev.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') { hover = true; } });
			dev.addEventListener('pointerleave', function () { hover = false; kick(); });
			document.addEventListener('visibilitychange', kick);
			var hold = function () { held = true; el.classList.add('is-held'); };
			steps.forEach(function (st) {
				var a = st.querySelector('.sc-dvt__go');
				a.addEventListener('click', function (e) {
					e.preventDefault();
				e.stopPropagation(); // a theme's smooth scroll for # links would scroll to the screen instead
					hold();
					var x = stepOf(a);
					var from = x.s === si ? ease(t) : 0;
					setScreen(x.s);
					tween = { from: from, to: x.c ? tFor(x.c, x.s) : 0, t0: performance.now() };
					kick();
				});
			});
			tabs.forEach(function (tb, k) {
				tb.addEventListener('click', function (e) {
					e.preventDefault();
				e.stopPropagation(); // a theme's smooth scroll for # links would scroll to the screen instead
					hold();
					setScreen(k);
					t = 0;
					place(k, 0);
				});
			});
			setScreen(0);
			place(0, 0);
		} else {
			// The visitor scrolls the frame; the callout nearest its middle lights up.
			views.forEach(function (v, i) {
				v.addEventListener('scroll', function () { if (i === si) { pick(i, v.scrollTop); } }, { passive: true });
			});
			update = function () { pick(si, views[si].scrollTop); };
			steps.forEach(function (st) {
				var a = st.querySelector('.sc-dvt__go');
				a.addEventListener('click', function (e) {
					e.preventDefault();
				e.stopPropagation(); // a theme's smooth scroll for # links would scroll to the screen instead
					var x = stepOf(a);
					setScreen(x.s);
					var g = geom(x.s);
					if (x.c) {
						views[x.s].scrollTo({ top: Math.max(0, x.c.y * g.ih - g.sh * 0.45), behavior: reduce ? 'auto' : 'smooth' });
					}
					setActive(x.c ? x.c.k : cur);
				});
			});
			tabs.forEach(function (tb, k) {
				tb.addEventListener('click', function (e) {
					e.preventDefault();
				e.stopPropagation(); // a theme's smooth scroll for # links would scroll to the screen instead
					setScreen(k);
					pick(k, views[k].scrollTop);
				});
			});
			var start = 0;
			if (location.hash) {
				scrs.forEach(function (s, k) { if ('#' + s.id === location.hash) { start = k; } });
			}
			setScreen(start);
			pick(start, 0);
			if ('IntersectionObserver' in window) {
				new IntersectionObserver(function (es) { if (es[0].isIntersecting) { loadAll(); } }, { rootMargin: '200px' }).observe(el);
			} else {
				loadAll();
			}
		}

		var first = pages[0].querySelector('img');
		if (first && !first.complete) {
			first.addEventListener('load', update);
		}
		if ('ResizeObserver' in window) {
			new ResizeObserver(function () { update(); }).observe(dev);
		}
	}

	function boot() {
		[].forEach.call(document.querySelectorAll('.sc-dvt'), init);
	}
	window.UPWDeviceTour = { boot: boot };

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', boot);
	} else {
		boot();
	}
})();
