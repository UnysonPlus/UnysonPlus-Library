/**
 * Cover Reveal — the button lifts the cover, the product brightens, and the caption is put in its live region so it
 * is read out. Focus moves to the caption (or stays on the box) once the button has gone.
 */
(function () {
	'use strict';

	function init(el) {
		if (el.__cvr) {
			return;
		}
		el.__cvr = true;
		el.classList.add('is-js');
		var btn = el.querySelector('.sc-cvr__btn');
		var cap = el.querySelector('.sc-cvr__caption');
		if (cap) {
			cap.innerHTML = '';
		}
		if (!btn) {
			return;
		}
		btn.addEventListener('click', function () {
			if (el.classList.contains('is-open')) {
				return;
			}
			var hadFocus = document.activeElement === btn;
			btn.setAttribute('aria-pressed', 'true');
			el.classList.add('is-open');
			if (cap) {
				cap.innerHTML = cap.getAttribute('data-caption') || '';
			}
			setTimeout(function () {
				el.classList.add('is-done');
				if (hadFocus) {
					var to = cap || el;
					if (!cap) {
						el.tabIndex = -1;
					}
					to.focus({ preventScroll: true });
				}
			}, 1700);
		});
	}

	function boot() {
		[].forEach.call(document.querySelectorAll('.sc-cvr'), init);
	}
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', boot);
	} else {
		boot();
	}
})();
