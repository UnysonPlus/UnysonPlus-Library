/**
 * Integrations Hub — plays the entrance and starts the pulses when the hub comes into view (pausing them off screen),
 * and lights a logo's line while it is hovered or focused. Everything else is in the markup and the CSS.
 */
(function () {
	'use strict';

	var CFG = window.upwIhubCfg || {};

	function setup(el) {
		if (el.__ihub) { return; }
		el.__ihub = true;
		var reduce = CFG.reducedMotion !== false && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (reduce) { el.classList.add('is-in'); } else { el.classList.add('is-js'); }

		function lit(i, on) {
			var ls = el.querySelectorAll('.sc-ihub__line[data-i="' + i + '"]');
			for (var k = 0; k < ls.length; k++) { ls[k].classList.toggle('is-lit', on); }
		}
		var tiles = el.querySelectorAll('.sc-ihub__tile');
		for (var t = 0; t < tiles.length; t++) {
			(function (tile) {
				var i = tile.getAttribute('data-i');
				tile.addEventListener('mouseenter', function () { lit(i, true); });
				tile.addEventListener('mouseleave', function () { lit(i, false); });
				tile.addEventListener('focus', function () { lit(i, true); });
				tile.addEventListener('blur', function () { lit(i, false); });
			})(tiles[t]);
		}

		if (reduce || !window.IntersectionObserver) { el.classList.add('is-in'); return; }
		new IntersectionObserver(function (es) {
			var e = es[es.length - 1];
			if (e.isIntersecting) {
				el.classList.add('is-in', 'is-on');
				el.classList.remove('is-paused');
			} else if (el.classList.contains('is-on')) {
				el.classList.add('is-paused');
			}
		}, { threshold: 0.3 }).observe(el);
	}

	function boot(root) {
		var list = (root || document).querySelectorAll('.sc-ihub');
		for (var i = 0; i < list.length; i++) { setup(list[i]); }
	}
	window.UPWIntegrationsHub = { boot: boot };
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', function () { boot(); }); } else { boot(); }
})();
