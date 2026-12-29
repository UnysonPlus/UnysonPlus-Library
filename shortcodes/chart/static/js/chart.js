/* Chart: the page holds the finished chart; this script puts it back to the start and draws it in when it comes
   into view (the line traces, the bars grow, the donut sweeps), and shows the values under the pointer. */
(function () {
	'use strict';
	var cfg = window.upwChartCfg || {};
	var reduce = cfg.reducedMotion !== false && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

	function Chart(root) {
		var self = this;
		this.root = root;
		root.upwChart = this;
		try { this.d = JSON.parse(root.getAttribute('data-chart')) || {}; } catch (e) { this.d = {}; }
		this.rows = this.d.rows || [];
		this.n = this.rows.length;
		this.plot = root.querySelector('.sc-chart__plot') || root.querySelector('.sc-chart__donut');
		this.area = root.querySelector('.sc-chart__area');
		this.tip = root.querySelector('.sc-chart__tip');
		this.guide = root.querySelector('.sc-chart__guide');
		this.hot = -1;
		if (this.plot && this.tip) { this.pointer(); }
		// numbers on the bars only while the bars are wide enough to hold them
		var bar = root.querySelector('.sc-chart__bar b') && root.querySelector('.sc-chart__bar');
		if (bar) {
			var fit = function () { root.classList.toggle('is-tight', bar.getBoundingClientRect().width < 26); };
			fit();
			if ('ResizeObserver' in window) { new ResizeObserver(fit).observe(root); }
		}
		// line and area labels: show every one that fits, every second, third... (measured, so long labels thin out sooner)
		var xs = (this.d.type === 'line' || this.d.type === 'area') ? [].slice.call(root.querySelectorAll('.sc-chart__x span')) : [];
		if (xs.length > 1) {
			var thin = function () {
				var w = xs.map(function (s) { return s.getBoundingClientRect().width; });
				var gap = (xs[1].getBoundingClientRect().left + w[1] / 2) - (xs[0].getBoundingClientRect().left + w[0] / 2);
				var step = 1;
				for (; step < xs.length; step++) {
					var ok = true;
					for (var i = step; i < xs.length; i += step) {
						if ((w[i - step] + w[i]) / 2 + 8 > gap * step) { ok = false; break; }
					}
					if (ok) { break; }
				}
				xs.forEach(function (s, i) { s.classList.toggle('is-skip', i % step !== 0); });
				root.classList.add('is-fit');
			};
			thin();
			if ('ResizeObserver' in window) { new ResizeObserver(thin).observe(root); }
		}
		if (reduce || this.d.still) { return; }

		// to the start at once (not by running the transitions backwards), then draw in when seen
		root.classList.add('is-instant', 'is-js');
		void root.offsetWidth;
		root.classList.remove('is-instant');
		this.played = false;
		if (!('IntersectionObserver' in window)) { this.play(); return; }
		new IntersectionObserver(function (es) {
			var on = es[0].isIntersecting;
			if (on && !self.played) { self.play(); }
			else if (!on && self.played && self.d.replay) { self.reset(); }
		}, { threshold: 0.3 }).observe(root);
	}

	Chart.prototype.play = function () {
		var root = this.root;
		this.played = true;
		// one frame in the start state, so the transitions run
		requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('is-play'); }); });
	};

	Chart.prototype.reset = function () {
		var root = this.root;
		this.played = false;
		root.classList.add('is-instant');
		root.classList.remove('is-play');
		void root.offsetWidth;
		root.classList.remove('is-instant');
	};

	// ---- the values under the pointer
	Chart.prototype.pointer = function () {
		var self = this, type = this.d.type;
		var at = function (e) {
			if (type === 'donut') {
				var sl = e.target.closest && e.target.closest('.sc-chart__slice');
				return sl ? +sl.getAttribute('data-i') : -1;
			}
			if (type === 'bars' || type === 'stacked') {
				var g = e.target.closest && e.target.closest('.sc-chart__group');
				return g ? +g.getAttribute('data-i') : -1;
			}
			var b = self.area.getBoundingClientRect();
			if (!b.width || e.clientX < b.left - 16 || e.clientX > b.right + 16) { return -1; }
			var f = (e.clientX - b.left) / b.width;
			return self.n > 1 ? Math.max(0, Math.min(self.n - 1, Math.round(f * (self.n - 1)))) : 0;
		};
		var move = function (e) { self.show(at(e), e); };
		this.plot.addEventListener('pointermove', move);
		this.plot.addEventListener('pointerdown', move);
		this.plot.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { self.show(-1); } });
		document.addEventListener('pointerdown', function (e) { if (self.hot >= 0 && !self.plot.contains(e.target)) { self.show(-1); } });
	};

	Chart.prototype.show = function (i, e) {
		var root = this.root, type = this.d.type, tip = this.tip;
		if (i === this.hot && i < 0) { return; }
		[].forEach.call(root.querySelectorAll('.is-hot'), function (el) { el.classList.remove('is-hot'); });
		this.hot = i;
		if (i < 0 || !this.rows[i]) { tip.hidden = true; root.classList.remove('is-tip'); return; }

		var self = this, row = this.rows[i], names = this.d.names || [], html = '<strong>' + esc(row[0]) + '</strong>';
		row[1].forEach(function (v, s) {
			var colour = (type !== 'donut' && s < (self.d.ns || 1)) ? 'var(--c' + (s + 1) + ')' : '';
			var label = (type === 'donut' || names.length < 2) ? '' : esc(names[s] || '') + ': ';
			html += '<div>' + (colour ? '<i style="--c:' + colour + '"></i>' : '') + label + esc(v) + '</div>';
		});
		tip.innerHTML = html;
		tip.hidden = false;
		root.classList.add('is-tip');

		var pb = this.plot.getBoundingClientRect(), left, top;
		if (type === 'donut') {
			var sl = root.querySelector('.sc-chart__slice[data-i="' + i + '"]');
			if (sl) { sl.classList.add('is-hot'); }
			left = (e ? e.clientX : pb.left + pb.width / 2) - pb.left;
			top = (e ? e.clientY : pb.top + pb.height / 2) - pb.top;
		} else {
			var ab = this.area.getBoundingClientRect(), fx;
			if (type === 'bars' || type === 'stacked') {
				var g = root.querySelector('.sc-chart__group[data-i="' + i + '"]');
				if (g) { g.classList.add('is-hot'); }
				fx = (i + 0.5) / this.n;
			} else {
				fx = this.n > 1 ? i / (this.n - 1) : 0.5;
				[].forEach.call(root.querySelectorAll('.sc-chart__dot[data-i="' + i + '"]'), function (d) { d.classList.add('is-hot'); });
				if (this.guide) { this.guide.style.left = (fx * 100) + '%'; }
			}
			left = ab.left - pb.left + fx * ab.width;
			top = ab.top - pb.top + (1 - (row[2] || 0)) * ab.height;
		}
		// keep the tip inside the chart
		var w = tip.offsetWidth, h = tip.offsetHeight;
		left = Math.max(w / 2, Math.min(pb.width - w / 2, left));
		top = Math.max(h + 12 - 8, top);
		tip.style.left = left + 'px';
		tip.style.top = top + 'px';
	};

	function boot() {
		[].forEach.call(document.querySelectorAll('.sc-chart[data-chart]'), function (el) { if (!el.upwChart) { new Chart(el); } });
	}
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }
	window.UPWChart = { boot: boot };
}());
