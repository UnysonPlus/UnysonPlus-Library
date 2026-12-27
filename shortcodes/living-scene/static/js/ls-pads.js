/**
 * Living Scene — floating: lily pads.
 *
 * Real lily pad pictures in three shades (and a water lily picture on some), drawn pads until the pictures load, placed round the edges of the scene so the middle
 * stays clear for a heading. They bob and turn slowly, ride the rings of the pointer's ripples away from where they
 * started and drift back, and keep apart. Their shadows fall on the floor through the scene's shadow layer.
 */
(function () {
	'use strict';
	var LS = window.upwLiving;
	if (!LS || !LS.define) { return; }

	// Places round the edges, as fractions of the scene (x, y, relative size).
	var SPOTS = [[0.06, 0.12, 1.15], [0.15, 0.9, 1], [0.03, 0.55, 0.7], [0.95, 0.18, 0.9], [0.88, 0.8, 1.1], [0.97, 0.55, 0.65], [0.72, 0.95, 0.7],
		[0.32, 0.04, 0.75], [0.6, 0.06, 0.6], [0.42, 0.97, 0.8], [0.8, 0.42, 0.55], [0.2, 0.35, 0.6], [0.52, 0.9, 0.5], [0.9, 0.06, 0.5], [0.1, 0.72, 0.55], [0.68, 0.22, 0.5]];

	var CFG = window.upwLivingCfg || {};
	var IMG = (CFG.base || '').replace(/js\/?$/, 'img/');
	var Q = CFG.ver ? '?ver=' + encodeURIComponent(CFG.ver) : '';
	var DEFAULT_FLOWER = '#f6b8cf';

	function load(src, done) {
		var im = new Image();
		im.decoding = 'async';
		im.onload = function () {
			if (!im.naturalWidth) { return; }
			if (im.decode) { im.decode().then(function () { done(im); }, function () { done(im); }); } else { done(im); }
		};
		im.src = src;
	}
	// The picture drawn once into a canvas through a filter (or a colour), never per frame.
	function baked(im, fn) {
		var c = document.createElement('canvas');
		c.width = im.naturalWidth; c.height = im.naturalHeight;
		fn(c.getContext('2d'), c);
		return c;
	}

	function shade(hex, f) {
		var v = parseInt(hex.slice(1), 16), r = (v >> 16) & 255, g = (v >> 8) & 255, b = v & 255;
		var m = function (c) { return Math.round(f > 0 ? c + (255 - c) * f : c * (1 + f)); };
		return 'rgb(' + m(r) + ',' + m(g) + ',' + m(b) + ')';
	}

	LS.define('pads', function (scene, o) {
		var rnd = scene.rand;
		var pads = [];
		var petal = [shade(o.flower, -0.12), o.flower, shade(o.flower, 0.35)];
		var shades = [], bloom = null;
		if (IMG) {
			load(IMG + 'pad.webp' + Q, function (im) {
				// One shade per task: each is a filtered full-size copy, and three at once was a long stall.
				var fs = ['brightness(1.3) saturate(1.2)', 'hue-rotate(-12deg) brightness(1.18) saturate(1.15)', 'hue-rotate(12deg) brightness(1.38) saturate(1.05)'];
				var next = function () {
					if (!fs.length) { return; }
					var f = fs.shift();
					shades.push(baked(im, function (x) { x.filter = f; x.drawImage(im, 0, 0); }));
					setTimeout(next, 16);
				};
				next();
			});
			load(IMG + 'bloom.webp' + Q, function (im) {
				bloom = baked(im, function (x, c) {
					x.drawImage(im, 0, 0);
					// Another flower colour: keep the picture's light and shade, take the chosen hue.
					if (o.flower && o.flower.toLowerCase() !== DEFAULT_FLOWER) {
						x.globalCompositeOperation = 'color'; x.fillStyle = o.flower; x.fillRect(0, 0, c.width, c.height);
						x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0);
					}
				});
			});
		}

		var lastW = 0, lastH = 0;
		function build() {
			lastW = scene.W; lastH = scene.H;
			var W = scene.W, H = scene.H, count = scene.mobile ? Math.max(1, Math.ceil(o.count * 0.7)) : o.count;
			var base = Math.min(Math.max(W, H * 1.3) * 0.085, Math.min(W, H) * 0.19) * o.size;
			pads = [];
			for (var i = 0; i < Math.min(count, SPOTS.length); i++) {
				var s = SPOTS[i], x = s[0] * W, y = s[1] * H;
				pads.push({ x: x, y: y, bx: x, by: y, r: base * s[2] * (0.85 + rnd() * 0.3), a: rnd() * 6.28, spin: (rnd() - 0.5) * 0.04, vx: 0, vy: 0, ph: rnd() * 6.28, flower: o.flowers && (i === 0 || i === 4 || i === 9) });
			}
		}
		build();

		function drawPad(c, p, t, i) {
			var bob = 1 + Math.sin(t * 1.1 + p.ph) * 0.012;
			c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.scale(bob, bob);
			var r = p.r;
			if (shades.length) {
				c.drawImage(shades[i % shades.length], -r, -r, r * 2, r * 2);
				if (p.flower && bloom) { var f = r * 0.95; c.rotate(-p.a * 1.6); c.drawImage(bloom, -f / 2 + r * 0.08, -f / 2 - r * 0.05, f, f); }
				c.restore();
				return;
			}
			var g = c.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
			g.addColorStop(0, '#7fae4e'); g.addColorStop(0.7, '#4f8a35'); g.addColorStop(1, '#3a6f2a');
			c.fillStyle = g;
			c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, 0.17, 6.263); c.closePath(); c.fill();
			c.strokeStyle = 'rgba(214,240,170,.35)'; c.lineWidth = Math.max(1, r * 0.018);
			for (var i = 0; i < 11; i++) { var a = 0.35 + i * 0.54; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92); c.stroke(); }
			c.strokeStyle = 'rgba(40,70,25,.5)'; c.lineWidth = Math.max(1, r * 0.03);
			c.beginPath(); c.arc(0, 0, r - c.lineWidth / 2, 0.17, 6.263); c.stroke();
			// A wet glint on the side facing the light.
			c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = Math.max(1, r * 0.025);
			c.beginPath(); c.arc(0, 0, r * 0.93, 3.6, 4.6); c.stroke();
			if (p.flower) {
				var fr = r * 0.42;
				c.rotate(-p.a * 0.5);
				for (var ring = 0; ring < 3; ring++) {
					var n = 8, rr = fr * (1 - ring * 0.28);
					c.fillStyle = petal[ring];
					for (var j = 0; j < n; j++) {
						c.save(); c.rotate(j / n * 6.283 + ring * 0.4);
						c.beginPath(); c.ellipse(rr * 0.55, 0, rr * 0.55, rr * 0.2, 0, 0, 6.283); c.fill(); c.restore();
					}
				}
				c.fillStyle = '#f2c94c'; c.beginPath(); c.arc(0, 0, fr * 0.18, 0, 6.283); c.fill();
			}
			c.restore();
		}

		return {
			update: function (dt) {
				for (var i = 0; i < pads.length; i++) {
					var p = pads[i], push = scene.ripplePush(p.x, p.y);
					p.vx += push.x * scene.unit * 3.2 * dt; p.vy += push.y * scene.unit * 3.2 * dt;
					p.vx += (p.bx - p.x) * 0.25 * dt; p.vy += (p.by - p.y) * 0.25 * dt;
					for (var j = i + 1; j < pads.length; j++) {
						var q = pads[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || 1, min = (p.r + q.r) * 0.95;
						if (d < min) { var f = (min - d) * 0.5 * dt * 4; p.vx -= dx / d * f; p.vy -= dy / d * f; q.vx += dx / d * f; q.vy += dy / d * f; }
					}
					var damp = Math.pow(0.35, dt);
					p.vx *= damp; p.vy *= damp;
					p.x += p.vx * dt; p.y += p.vy * dt;
					p.a += p.spin * dt + (push.x * 0.3 - push.y * 0.2) * dt;
				}
			},
			draw: function (c) { for (var i = 0; i < pads.length; i++) { drawPad(c, pads[i], scene.t, i); } },
			shadow: function (c) {
				c.fillStyle = 'rgba(0,0,0,.75)';
				for (var i = 0; i < pads.length; i++) { var p = pads[i]; c.beginPath(); c.arc(p.x + p.r * 0.12, p.y + p.r * 0.22, p.r, 0, 6.283); c.fill(); }
			},
			resize: function () { if (Math.abs(scene.W - lastW) > 2 || Math.abs(scene.H - lastH) > 2) { build(); } }
		};
	});
})();
