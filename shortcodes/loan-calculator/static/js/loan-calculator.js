/*!
 * Loan Calculator (Unyson+ Shortcodes Library). No dependencies.
 *
 * The page arrives with the first result already rendered by the server; this only keeps the figures
 * in step with the sliders. The formula MIRRORS fw_sc_lc_calc() in views/view.php — change one, change
 * the other, or the number will jump the moment a visitor touches a slider.
 */
(function () {
	'use strict';

	function calc(cfg, amount, deposit, apr, term) {
		var perYear = cfg.unit === 'weeks' ? 52 : 12;
		var n = Math.max(1, Math.round(cfg.unit === 'years' ? term * 12 : term));
		var p = Math.max(0, amount - deposit);
		var r = Math.max(0, apr) / 100 / perYear;
		var fin = 0, payment;

		if (cfg.formula === 'flat') {
			var interest = p * (Math.max(0, apr) / 100) * (n / perYear);
			payment = (p + interest) / n;
		} else if (cfg.formula === 'balloon') {
			fin = Math.min(p, Math.max(0, amount * cfg.balloon / 100));
			payment = r > 0
				? (p - fin / Math.pow(1 + r, n)) * r / (1 - Math.pow(1 + r, -n))
				: (p - fin) / n;
		} else {
			payment = r > 0 ? p * r / (1 - Math.pow(1 + r, -n)) : p / n;
		}
		var total = payment * n + fin;
		return { payment: payment, total: total, interest: Math.max(0, total - p), final: fin };
	}

	function money(cfg, n, decimals) {
		var s = Number(n).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
		return cfg.position === 'after' ? s + cfg.symbol : cfg.symbol + s;
	}

	function init(root) {
		if (root.__lcReady) { return; }
		var cfg;
		try { cfg = JSON.parse(root.getAttribute('data-loan-calc')); } catch (e) { return; }
		if (!cfg) { return; }
		root.__lcReady = true;

		var q = function (sel) { return root.querySelector(sel); };
		var inputs = {
			amount: q('[name="amount"]'), term: q('[name="term"]'),
			deposit: q('[name="deposit"]'), rate: q('[name="rate"]')
		};
		var btn = q('[data-lc-btn]');
		var baseHref = btn ? btn.getAttribute('href') : '';

		function val(el, fallback) {
			if (!el) { return fallback; }
			var v = parseFloat(el.value);
			return isNaN(v) ? fallback : v;
		}

		function update() {
			var amount = val(inputs.amount, 0);
			var term = val(inputs.term, 1);
			var deposit = Math.min(val(inputs.deposit, 0), amount);
			var apr = val(inputs.rate, cfg.rate);
			var res = calc(cfg, amount, deposit, apr, term);

			var shown = {
				amount: money(cfg, amount, 0),
				term: term + ' ' + (term === 1 ? cfg.words[0] : cfg.words[1]),
				deposit: money(cfg, deposit, 0),
				rate: (Math.round(apr * 10) / 10) + '%'
			};
			Object.keys(inputs).forEach(function (k) {
				var el = inputs[k];
				if (!el) { return; }
				if (el.type === 'range') {
					var min = parseFloat(el.min) || 0, max = parseFloat(el.max) || 0;
					el.style.setProperty('--lc-fill', (max > min ? (el.value - min) / (max - min) * 100 : 0) + '%');
				}
				var out = q('[data-lc-out="' + k + '"]');
				if (out) { out.textContent = shown[k]; }
			});

			['payment', 'total', 'interest', 'final'].forEach(function (k) {
				var node = q('[data-lc="' + k + '"]');
				if (node) { node.textContent = money(cfg, res[k], 2); }
			});

			// Carry the figures into the application link, so a form there can start filled in.
			if (btn && cfg.pass && baseHref && baseHref !== '#') {
				try {
					var u = new URL(baseHref, window.location.href);
					u.searchParams.set('amount', amount);
					u.searchParams.set('term', term);
					if (inputs.deposit) { u.searchParams.set('deposit', deposit); }
					if (inputs.rate) { u.searchParams.set('rate', apr); }
					btn.setAttribute('href', u.toString());
				} catch (e) { /* a link that is not a URL is left alone */ }
			}
		}

		Object.keys(inputs).forEach(function (k) {
			if (inputs[k]) {
				inputs[k].addEventListener('input', update);
				inputs[k].addEventListener('change', update);
			}
		});
		update();
	}

	function boot() {
		var nodes = document.querySelectorAll('[data-loan-calc]');
		for (var i = 0; i < nodes.length; i++) { init(nodes[i]); }
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', boot);
	} else {
		boot();
	}
	// The page builder's live preview swaps element markup in after load.
	document.addEventListener('fw:shortcode:rendered', boot);
	window.fwLoanCalcInit = boot;
})();
