/**
 * Living Scene — your own flying creature: any cut-out picture, seen from above (a gull, an eagle, a dragon, a kite),
 * that flies over the scene, banks into its turns, beats its wings and glides, and casts a shadow.
 *
 * The picture is turned to lie head-right and trimmed (window.upwLiving.upright). A flyer's head is taken to point UP
 * in its picture unless set otherwise (a bird's wingspan is longer than its body, so its long axis is no guide). It is
 * drawn in the top layer, turned to its heading: a wing beat folds the picture across the body and springs back,
 * through a turn the inner wing shortens as the creature banks, and between bursts of beats it glides. (A creature
 * that swims bends along its body instead: see ls-koi.) The shadow is the same shape in black on the shadow layer,
 * offset as if the sun were high to the upper left.
 * The pointer turns them away ("Dart away") or draws them in ("Come"); a pebble scatters them.
 */
(function () {
	'use strict';
	var LS = window.upwLiving;
	if (!LS || !LS.define) { return; }

	LS.define('glide', function (scene, o) {
		var rnd = scene.rand, size = o.size || 1, speed = o.speed || 1;
		// "How many" 5 = three creatures.
		var count = Math.max(1, Math.min(8, Math.round((o.count || 5) * 0.6)));
		var pic = null, sil = null, aspect = 0.8, flapAmt = o.flap == null ? 0.4 : o.flap;
		function react() { return (scene.cfg.pointer || {}).reaction || 'flee'; }
		// The creature's body length: its longest side (a gull's wingspan) is about a fifth of the scene.
		function len() { return Math.max(70, Math.min(scene.W, scene.H * 1.6) * 0.2) * size / Math.max(1, aspect); }

		if (o.picture) {
			var img = new Image();
			img.crossOrigin = 'anonymous';
			img.onload = function () {
				try {
					var u = LS.upright ? LS.upright(img, o.head || 'up') : null;
					pic = u || img;
					aspect = (pic.naturalHeight || pic.height) / (pic.naturalWidth || pic.width);
					// The shadow: the same shape in black.
					var c = document.createElement('canvas'); c.width = pic.width || pic.naturalWidth; c.height = pic.height || pic.naturalHeight;
					var x = c.getContext('2d'); x.drawImage(pic, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
					sil = c;
				} catch (e) { pic = null; }
			};
			img.src = o.picture;
		}

		var gs = [];
		for (var i = 0; i < count; i++) {
			var a = rnd() * 6.283, g = { x: scene.W * (0.2 + rnd() * 0.6), y: scene.H * (0.2 + rnd() * 0.6), a: a, turn: 0, ph: rnd() * 6.283,
				beat: rnd() * 3, gliding: rnd() < 0.5, tx: 0, ty: 0, tt: 0, sc: 0.85 + rnd() * 0.3 };
			gs.push(g);
		}
		function newTarget(g) {
			var W = scene.W, H = scene.H;
			g.tx = W * (0.12 + rnd() * 0.76); g.ty = H * (0.12 + rnd() * 0.76); g.tt = 4 + rnd() * 5;
		}
		gs.forEach(newTarget);

		function angDiff(a, b) { return Math.atan2(Math.sin(b - a), Math.cos(b - a)); }

		// The whole creature, turned to its heading, each half (one wing, the other wing) drawn on its own: the beat
		// folds both, and through a turn the inner wing shortens as it banks. Two draws a creature, no seams.
		function paint(ctx, g, src, dx, dy, alpha) {
			if (!src) { return; }
			var L = len() * g.sc, hh = L * aspect / 2, sw = src.width || src.naturalWidth, sh = src.height || src.naturalHeight;
			var beat = g.gliding ? 0.06 * Math.sin(g.ph * 0.5) : Math.sin(g.ph);
			var sq = 1 - flapAmt * (0.5 + 0.5 * beat), bank = Math.max(-1, Math.min(1, g.turn)) * 0.3;
			ctx.save();
			ctx.globalAlpha = alpha;
			ctx.translate(g.x + dx, g.y + dy); ctx.rotate(g.a);
			// Left of the heading (the picture's upper half) and right of it (the lower half).
			var up = sq * (1 - Math.max(0, -bank)), dn = sq * (1 - Math.max(0, bank));
			ctx.drawImage(src, 0, 0, sw, sh / 2, -L / 2, -hh * up, L, hh * up + 0.5);
			ctx.drawImage(src, 0, sh / 2, sw, sh / 2, -L / 2, 0, L, hh * dn);
			ctx.restore();
		}

		return {
			update: function (dt) {
				var W = scene.W, H = scene.H, ptr = scene.pointer, rc = react(), L = len();
				for (var i = 0; i < gs.length; i++) {
					var g = gs[i];
					g.tt -= dt; if (g.tt <= 0) { newTarget(g); }
					var want = Math.atan2(g.ty - g.y, g.tx - g.x), m = Math.min(W, H) * 0.08;
					// Turn back in near the edges.
					if (g.x < m || g.x > W - m || g.y < m || g.y > H - m) { want = Math.atan2(H / 2 - g.y, W / 2 - g.x); }
					if (ptr.on && rc !== 'ignore') {
						var px = g.x - ptr.x, py = g.y - ptr.y, pd = Math.sqrt(px * px + py * py);
						if (rc === 'flee' && pd < scene.unit * 1.6) { want = Math.atan2(py, px); g.gliding = false; }
						else if (rc === 'follow' && pd > scene.unit * 0.6) { want = Math.atan2(-py, -px); }
					}
					for (var pb = 0; pb < scene.pebbles.length; pb++) {
						var e = scene.pebbles[pb]; if (Math.abs(g.x - e.x) + Math.abs(g.y - e.y) < scene.unit * 3) { want = Math.atan2(g.y - e.y, g.x - e.x); g.gliding = false; g.beat = 2; }
					}
					var turn = Math.max(-1, Math.min(1, angDiff(g.a, want) * 1.4));
					g.turn += (turn - g.turn) * Math.min(1, dt * 2.5);
					g.a += g.turn * dt * 1.1 * speed;
					var v = L * (g.gliding ? 0.7 : 0.95) * speed;
					g.x += Math.cos(g.a) * v * dt; g.y += Math.sin(g.a) * v * dt;
					// Beats for a while, then glides.
					g.beat -= dt; if (g.beat <= 0) { g.gliding = !g.gliding; g.beat = g.gliding ? 1.8 + rnd() * 2.5 : 1 + rnd() * 1.4; }
					g.ph += dt * (g.gliding ? 2 : 9) * speed;
				}
			},
			shadow: function (ctx) {
				if (!sil) { return; }
				var off = scene.unit * 0.55;
				for (var i = 0; i < gs.length; i++) { paint(ctx, gs[i], sil, off * 0.6, off, 0.4); }
			},
			draw: function (ctx) {
				if (!pic) { return; }
				for (var i = 0; i < gs.length; i++) { paint(ctx, gs[i], pic, 0, 0, 1); }
			},
			resize: function () {}
		};
	});
})();
