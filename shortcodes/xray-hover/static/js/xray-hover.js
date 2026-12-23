/*
 * X-ray Hover: the picture underneath shows through a window that follows the pointer.
 * Sets --xr-x / --xr-y on each .sc-xray (percent of its box). The window eases after the pointer (Follow), goes back to
 * where it waits when the pointer leaves, drifts slowly on touch screens until the first touch, moves with the arrow
 * keys, and only runs while the picture is on screen. With less motion it becomes a button or two pictures side by side.
 */
(function () {
	'use strict';

	var cfg = window.upwXrayCfg || {};

	function reduced() {
		if (cfg.reducedMotion === false) { return false; }
		if (typeof window.upwReduceMotion === 'function') { return !!window.upwReduceMotion(); }
		return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
	}
	var coarse = !!(window.matchMedia && window.matchMedia('(hover: none), (pointer: coarse)').matches);

	function readData(el) {
		try { return JSON.parse(el.getAttribute('data-xray') || '{}') || {}; } catch (e) { return {}; }
	}

	function still(el, d) {
		el.classList.add('is-xray-still');
		if (d.still === 'side') {
			el.classList.add('sc-xray--side');
			var under = el.querySelector('.sc-xray__under');
			if (under) { under.removeAttribute('aria-hidden'); }
			return;
		}
		el.classList.add('sc-xray--switch');
		var btn = el.querySelector('.sc-xray__switch');
		if (!btn) { return; }
		btn.hidden = false;
		btn.addEventListener('click', function () {
			var on = !el.classList.contains('is-xray-inside');
			el.classList.toggle('is-xray-inside', on);
			btn.setAttribute('aria-pressed', on ? 'true' : 'false');
		});
	}

	function live(el, d) {
		var stage = el.querySelector('.sc-xray__stage');
		if (!stage) { return; }
		el.classList.add('is-xray-live');

		var home = { x: clamp(+d.sx || .5), y: clamp(d.sy == null ? .5 : +d.sy) };
		var pos = { x: home.x, y: home.y }, aim = { x: home.x, y: home.y };
		var f = Math.max(.1, Math.min(1, +d.follow || .7)), k = f >= .99 ? 1 : .04 + f * f * .5;
		var drifting = coarse && d.drift !== false, inside = false, onScreen = false, running = false, t0 = 0;

		function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
		function write() {
			el.style.setProperty('--xr-x', (pos.x * 100).toFixed(2) + '%');
			el.style.setProperty('--xr-y', (pos.y * 100).toFixed(2) + '%');
		}
		function frame(now) {
			if (!onScreen) { running = false; return false; }
			if (drifting && !inside) {
				var s = (now - t0) / 1000;
				aim.x = home.x + Math.sin(s * .55) * .28;
				aim.y = home.y + Math.sin(s * .8 + 1.2) * .22;
				aim.x = clamp(aim.x); aim.y = clamp(aim.y);
			}
			var dx = aim.x - pos.x, dy = aim.y - pos.y;
			if (Math.abs(dx) < .0005 && Math.abs(dy) < .0005 && !(drifting && !inside)) {
				pos.x = aim.x; pos.y = aim.y; write(); running = false; return false;
			}
			pos.x += dx * k; pos.y += dy * k; write();
			return true;
		}
		function start() {
			if (running || !onScreen) { return; }
			running = true;
			if (window.upwAnimRaf && typeof window.upwAnimRaf.add === 'function') {
				window.upwAnimRaf.add(frame);
			} else {
				(function loop(now) { if (frame(now) !== false) { requestAnimationFrame(loop); } })(performance.now());
			}
		}
		function point(e) {
			var r = stage.getBoundingClientRect();
			if (!r.width || !r.height) { return; }
			aim.x = clamp((e.clientX - r.left) / r.width);
			aim.y = clamp((e.clientY - r.top) / r.height);
			start();
		}

		stage.addEventListener('pointerenter', function (e) { inside = true; drifting = false; point(e); });
		stage.addEventListener('pointermove', function (e) { inside = true; drifting = false; point(e); });
		stage.addEventListener('pointerdown', function (e) { inside = true; drifting = false; point(e); });
		stage.addEventListener('pointerleave', function (e) {
			inside = false;
			if (e.pointerType === 'mouse' || e.pointerType === 'pen') { aim.x = home.x; aim.y = home.y; start(); }
		});
		stage.addEventListener('keydown', function (e) {
			var step = e.shiftKey ? .15 : .05, used = true;
			if (e.key === 'ArrowLeft') { aim.x = clamp(aim.x - step); }
			else if (e.key === 'ArrowRight') { aim.x = clamp(aim.x + step); }
			else if (e.key === 'ArrowUp') { aim.y = clamp(aim.y - step); }
			else if (e.key === 'ArrowDown') { aim.y = clamp(aim.y + step); }
			else if (e.key === 'Home') { aim.x = home.x; aim.y = home.y; }
			else { used = false; }
			if (used) { e.preventDefault(); drifting = false; inside = true; start(); }
		});

		var watch = function (on) { onScreen = on; if (on) { t0 = t0 || performance.now(); start(); } };
		if (typeof window.upwInView === 'function') {
			window.upwInView(el, function (on) { watch(!!on); }, { threshold: 0, once: false });
		} else if ('IntersectionObserver' in window) {
			new IntersectionObserver(function (en) { watch(en[0].isIntersecting); }).observe(el);
		} else {
			watch(true);
		}
	}

	function init(el) {
		if (el.__xray) { return; }
		el.__xray = true;
		var d = readData(el);
		if (d.editor) { return; }
		var under = el.querySelector('.sc-xray__under');
		if (reduced()) { still(el, d); return; }
		if (under) { under.setAttribute('aria-hidden', 'true'); }
		live(el, d);
	}

	function scan(root) {
		var list = (root || document).querySelectorAll('.sc-xray');
		for (var i = 0; i < list.length; i++) { init(list[i]); }
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', function () { scan(); });
	} else {
		scan();
	}
	if ('MutationObserver' in window) {
		new MutationObserver(function (m) {
			for (var i = 0; i < m.length; i++) { if (m[i].addedNodes.length) { scan(); return; } }
		}).observe(document.documentElement, { childList: true, subtree: true });
	}
})();
