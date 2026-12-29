/**
 * Release Notes Feed — plays the arrival: when the list comes into view, the newest release opens at the top and
 * pushes the others down. Everything else is plain markup, so without the script the whole list simply shows.
 */
(function () {
	'use strict';

	var CFG = window.upwRnfCfg || {};

	function setup(el) {
		if (el.__rnf) { return; }
		el.__rnf = true;
		if (!el.classList.contains('sc-rnf--slide') || !window.IntersectionObserver) { return; }
		if (CFG.reducedMotion !== false && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { return; }
		var first = el.querySelector('.sc-rnf__entry--first');
		if (!first) { return; }
		var second = first.nextElementSibling;
		function measure() { if (second) { el.style.setProperty('--rnf-shift', (second.offsetTop - first.offsetTop) + 'px'); } }
		measure();
		el.classList.add('is-js');
		addEventListener('resize', function () { if (!el.classList.contains('is-in')) { measure(); } }, { passive: true });
		var io = new IntersectionObserver(function (es) {
			if (!es[es.length - 1].isIntersecting) { return; }
			io.disconnect();
			setTimeout(function () { el.classList.add('is-in'); }, 350);
		}, { threshold: 0.5 });
		io.observe(el);
	}

	function boot(root) {
		var l = (root || document).querySelectorAll('.sc-rnf');
		for (var i = 0; i < l.length; i++) { setup(l[i]); }
	}
	window.UPWReleaseNotes = { boot: boot };
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', function () { boot(); }); } else { boot(); }
})();
