/* App Card: a feature card with a small working product picture. The page holds the picture's final state; this
   script puts it back to the start and plays it when the card comes into view (the log keeps going while on screen). */
(function () {
	'use strict';
	var cfg = window.upwApcCfg || {};
	var reduce = cfg.reducedMotion !== false && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	function Card(root) {
		var self = this;
		this.root = root;
		root.upwAppCard = this;
		try { this.d = JSON.parse(root.getAttribute('data-apc')) || {}; } catch (e) { this.d = {}; }
		if (reduce || this.d.still) { return; }
		this.timers = [];
		this.played = false;
		var q = function (s) { return root.querySelector(s); };

		// What each picture needs
		this.num = q('.sc-apc__stat [data-to]');
		this.flipRow = q('.sc-apc__rows li[data-flip]');
		this.flip = this.flipRow && this.flipRow.querySelector('.sc-apc__toggle');
		this.go = q('.sc-apc__grid i.is-go');
		this.log = q('.sc-apc__log');
		if (this.log) {
			this.lines = [].slice.call(this.log.children).map(function (li) { return li.innerHTML; });
			this.show = Math.max(2, this.d.show || 4);
			this.at = 0;
		}

		root.classList.add('is-js');
		this.reset();

		if (!('IntersectionObserver' in window)) { this.play(); return; }
		new IntersectionObserver(function (es) {
			var on = es[0].isIntersecting;
			if (on && (!self.played || self.d.replay)) { self.play(); }
			else if (!on && self.played && self.d.replay) { self.reset(); }
			if (self.log) { self.loop(on); }
		}, { threshold: 0.35 }).observe(root);
	}

	Card.prototype.later = function (fn, ms) { this.timers.push(setTimeout(fn, ms)); };

	Card.prototype.reset = function () {
		this.timers.forEach(clearTimeout);
		this.timers = [];
		this.played = false;
		this.root.classList.remove('is-play', 'is-done');
		if (this.num) { this.num.textContent = this.fmt(0); }
		if (this.flip) { this.flip.classList.remove('is-on'); this.flipRow.classList.remove('is-go'); }
		if (this.go) { this.go.classList.remove('is-go'); }
		if (this.log) { this.at = 0; this.draw(1, false); }
	};

	Card.prototype.fmt = function (v) {
		var to = this.num.getAttribute('data-to'), dec = (to.split('.')[1] || '').length;
		return v.toFixed(dec);
	};

	Card.prototype.play = function () {
		var self = this;
		this.played = true;
		// one frame in the start state, so the transitions run
		requestAnimationFrame(function () { requestAnimationFrame(function () { self.root.classList.add('is-play'); }); });
		if (this.num) {
			var to = parseFloat(this.num.getAttribute('data-to')) || 0, t0 = 0;
			var tick = function (t) {
				t0 = t0 || t;
				var k = Math.min(1, (t - t0) / 1300), e = 1 - Math.pow(1 - k, 3);
				self.num.textContent = self.fmt(to * e);
				if (k < 1 && self.played) { requestAnimationFrame(tick); }
			};
			this.later(function () { requestAnimationFrame(tick); }, 250);
			this.later(function () { self.root.classList.add('is-done'); }, 1500);
		}
		if (this.flip) {
			this.later(function () { self.flip.classList.add('is-on'); self.flipRow.classList.add('is-go'); }, 900);
			this.later(function () { self.root.classList.add('is-done'); }, 1400);
		}
		if (this.go) {
			this.later(function () { self.go.classList.add('is-go'); self.root.classList.add('is-done'); }, 1000);
		}
	};

	// The log: up to `show` lines, newest at the bottom; a new one arrives every few seconds and the oldest leaves.
	Card.prototype.draw = function (count, animate) {
		var n = this.lines.length, out = [], start = Math.max(0, count - this.show);
		for (var k = start; k < count; k++) {
			var cls = k === count - 1 ? 'is-new' + (animate ? ' is-in' : '') : '';
			out.push('<li' + (cls ? ' class="' + cls + '"' : '') + '>' + this.lines[k % n] + '</li>');
		}
		this.log.innerHTML = out.join('');
	};
	Card.prototype.loop = function (on) {
		var self = this;
		clearInterval(this.iv);
		if (!on) { return; }
		if (!this.at) { this.at = 1; }
		var n = this.lines.length;
		this.iv = setInterval(function () {
			// Without more lines than fit, stop once all have arrived.
			if (n <= self.show && self.at >= n) { clearInterval(self.iv); return; }
			self.at += 1;
			self.draw(self.at, true);
			// keep the count small but on the same place in the cycle
			if (self.at > n * 4) { self.at -= n * 2; }
		}, Math.max(600, (this.d.every || 1.8) * 1000));
	};

	function boot() {
		[].forEach.call(document.querySelectorAll('.sc-apc[data-apc]'), function (el) { if (!el.upwAppCard) { new Card(el); } });
	}
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }
	window.UPWAppCard = { boot: boot };
}());
