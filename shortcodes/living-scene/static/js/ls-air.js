/**
 * Living Scene — what flies: a flock of birds, butterflies or fireflies.
 *
 * All are drawn in code into the scene's top layer, in front of the picture and unbent by any water.
 *   Birds: dark shapes against the sky that fly as one flock (each keeps apart from its neighbours, flies the way they
 *   fly and stays with them, and the flock follows a slow wandering point), beating their wings and gliding. They keep
 *   above the surface line. The pointer splits the flock.
 *   Butterflies: flutter in short hops with quick beats, drift with the wind, and now and then settle on the field
 *   below the line, slowly opening and closing their wings, before taking off again. The pointer startles them.
 *   Fireflies: small lights that drift and blink, each on its own rhythm, and light the ground under them a little.
 *   The pointer gathers them (with "Follow") or scatters them.
 * Phones show about 60% as many birds and fireflies. "How many" 5 = each one's usual number.
 */
(function () {
	'use strict';
	var LS = window.upwLiving;
	if (!LS || !LS.define) { return; }

	function hexRgb(h, d) {
		var m = /^#?([0-9a-f]{6})$/i.exec(h || '');
		if (!m) { return d; }
		var v = parseInt(m[1], 16);
		return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
	}
	function rgba(c, a, k) { k = k || 0; return 'rgba(' + Math.max(0, Math.min(255, Math.round(c[0] + k))) + ',' + Math.max(0, Math.min(255, Math.round(c[1] + k))) + ',' + Math.max(0, Math.min(255, Math.round(c[2] + k))) + ',' + a.toFixed(3) + ')'; }
	var BASE = { birds: 46, butterflies: 7, fireflies: 34 };
	var WINGS = [[232, 120, 32], [86, 150, 230], [246, 212, 70], [244, 244, 236], [226, 96, 140]];

	LS.define('air', function (scene, o) {
		var kind = o.kind, rnd = scene.rand;
		var n = Math.round(BASE[kind] * (o.count || 5) / 5 * (scene.mobile && kind !== 'butterflies' ? 0.6 : 1));
		n = Math.max(1, Math.min(kind === 'butterflies' ? 24 : 160, n));
		var size = o.size || 1, speed = o.speed || 1;
		function us() { return Math.max(0.65, Math.min(1.5, scene.unit / 160)) * size; }
		function react() { return (scene.cfg.pointer || {}).reaction || 'flee'; }
		// The sky ends at the surface line (when there is one); the field or the water is below it.
		function skyBottom() { var l = scene.lineY(); return l > scene.H * 0.15 ? l : scene.H; }

		// ---- Birds --------------------------------------------------------------------------------------------------
		if (kind === 'birds') {
			var ink = hexRgb(o.colour, [24, 20, 26]);
			var birds = [], tgt = { x: 0, y: 0 }, tph = rnd() * 10;
			for (var i = 0; i < n; i++) {
				birds.push({ x: scene.W * (0.3 + rnd() * 0.4), y: skyBottom() * (0.25 + rnd() * 0.35), vx: (rnd() < 0.5 ? -1 : 1) * (50 + rnd() * 20), vy: (rnd() - 0.5) * 20, z: 0.35 + rnd() * 0.65, ph: rnd() * 6.283, glide: 0, scare: 0 });
			}
			return {
				update: function (dt) {
					var W = scene.W, top = scene.H * 0.06, bot = skyBottom() * 0.86, ptr = scene.pointer, rc = react();
					tph += dt * 0.09 * speed;
					tgt.x = W * (0.5 + 0.38 * Math.sin(tph) + 0.07 * Math.sin(tph * 2.3));
					tgt.y = top + (bot - top) * (0.42 + 0.3 * Math.sin(tph * 1.7 + 0.8));
					var sep = 16 * us(), view = 85 * us();
					for (var i = 0; i < birds.length; i++) {
						var b = birds[i], ax = 0, ay = 0, cx = 0, cy = 0, vx = 0, vy = 0, k = 0;
						for (var j = 0; j < birds.length; j++) {
							if (j === i) { continue; }
							var q = birds[j], dx = q.x - b.x, dy = q.y - b.y;
							if (dx > view || dx < -view || dy > view || dy < -view) { continue; }
							var d2 = dx * dx + dy * dy;
							if (d2 > view * view) { continue; }
							k++; cx += q.x; cy += q.y; vx += q.vx; vy += q.vy;
							if (d2 < sep * sep) { var d = Math.sqrt(d2) + 0.01; ax -= dx / d * (sep - d) * 8; ay -= dy / d * (sep - d) * 8; }
						}
						if (k) {
							ax += (cx / k - b.x) * 0.6 + (vx / k - b.vx) * 1.3;
							ay += (cy / k - b.y) * 0.6 + (vy / k - b.vy) * 1.3;
						}
						ax += (tgt.x - b.x) * 0.25; ay += (tgt.y - b.y) * 0.25;
						var m = W * 0.04;
						if (b.x < m) { ax += (m - b.x) * 5; } else if (b.x > W - m) { ax -= (b.x - W + m) * 5; }
						if (b.y < top) { ay += (top - b.y) * 6; } else if (b.y > bot) { ay -= (b.y - bot) * 8; }
						if (ptr.on && rc !== 'ignore') {
							var px = b.x - ptr.x, py = b.y - ptr.y, pd = Math.sqrt(px * px + py * py) + 0.01, R = scene.unit * 1.3;
							if (rc === 'flee' && pd < R) { var p = 1 - pd / R; ax += px / pd * p * 2600; ay += py / pd * p * 2600; b.scare = Math.min(1, b.scare + dt * 5); }
							else if (rc === 'follow') { ax -= px * 0.4; ay -= py * 0.4; }
						}
						for (var pb = 0; pb < scene.pebbles.length; pb++) {
							var e = scene.pebbles[pb], ex = b.x - e.x, ey = b.y - e.y, ed = Math.sqrt(ex * ex + ey * ey) + 0.01;
							if (ed < scene.unit * 2.5) { b.vx += ex / ed * 300; b.vy += ey / ed * 300; b.scare = 1; }
						}
						b.vx += ax * dt; b.vy += ay * dt;
						var sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy) + 0.01, lo = 45 * speed * us(), hi = (105 + b.scare * 160) * speed * us();
						if (sp > hi) { b.vx *= hi / sp; b.vy *= hi / sp; } else if (sp < lo) { b.vx *= lo / sp; b.vy *= lo / sp; }
						b.x += b.vx * dt; b.y += b.vy * dt;
						// Beat, then glide a while; climbing and fright mean more beats.
						if (b.glide > 0) { b.glide -= dt; b.ph += (Math.PI * 0.5 - (b.ph % 6.283)) * dt * 3; }
						else {
							b.ph += dt * (9 + b.scare * 8 + Math.max(0, -b.vy) * 0.05) * Math.sqrt(speed);
							if (rnd() < dt * 0.35 && b.scare < 0.2) { b.glide = 0.6 + rnd() * 1.4; }
						}
						b.scare = Math.max(0, b.scare - dt * 0.7);
					}
				},
				draw: function (c) {
					var u = us();
					c.fillStyle = rgba(ink, 1);
					for (var i = 0; i < birds.length; i++) {
						var b = birds[i], L = (5 + 9 * b.z) * u * 0.8, a = Math.atan2(b.vy, b.vx);
						var f = Math.sin(b.ph), span = L * 1.7, tipY = -f * L * 0.9, midY = -f * L * 0.25 - L * 0.12;
						c.globalAlpha = 0.45 + b.z * 0.55;
						// Seen from the side and a little behind: the wings are an M that beats up and down.
						var fx = Math.cos(a) * 0.35;
						c.beginPath();
						c.moveTo(b.x - span, b.y + tipY);
						c.quadraticCurveTo(b.x - span * 0.45, b.y + midY - L * 0.1, b.x - L * 0.12 + fx * L, b.y - L * 0.05);
						c.lineTo(b.x + L * 0.12 + fx * L, b.y - L * 0.05);
						c.quadraticCurveTo(b.x + span * 0.45, b.y + midY - L * 0.1, b.x + span, b.y + tipY);
						c.quadraticCurveTo(b.x + span * 0.45, b.y + midY + L * 0.22, b.x + fx * L, b.y + L * 0.22);
						c.quadraticCurveTo(b.x - span * 0.45, b.y + midY + L * 0.22, b.x - span, b.y + tipY);
						c.fill();
						// The body, pointing the way it flies.
						c.beginPath(); c.ellipse(b.x + fx * L * 0.6, b.y + L * 0.06, L * 0.42, L * 0.14, Math.max(-0.5, Math.min(0.5, a > Math.PI / 2 || a < -Math.PI / 2 ? Math.PI - a : a)) * (Math.cos(a) < 0 ? -1 : 1), 0, 6.283); c.fill();
					}
					c.globalAlpha = 1;
				},
				resize: function () { for (var i = 0; i < birds.length; i++) { birds[i].x = Math.min(Math.max(birds[i].x, 0), scene.W); birds[i].y = Math.min(Math.max(birds[i].y, 0), skyBottom()); } }
			};
		}

		// ---- Butterflies --------------------------------------------------------------------------------------------
		if (kind === 'butterflies') {
			var own = hexRgb(o.colour, null), flies = [];
			function spot() {
				var l = scene.lineY(), top = l > scene.H * 0.15 ? l : scene.H * 0.55;
				return { x: scene.W * (0.08 + rnd() * 0.84), y: top + (scene.H - top) * (0.15 + rnd() * 0.7) };
			}
			for (var bi = 0; bi < n; bi++) {
				var st = spot();
				flies.push({ x: st.x, y: st.y - scene.H * (0.1 + rnd() * 0.3), vx: 0, vy: 0, z: 0.5 + rnd() * 0.5, ph: rnd() * 6.283, hop: 0, rest: 0, land: null, col: own || WINGS[bi % WINGS.length], tilt: 0, face: rnd() < 0.5 ? -1 : 1 });
			}
			function wing(c, w, h, fore, col, k) {
				c.beginPath();
				if (fore) { c.moveTo(0, 0); c.bezierCurveTo(w * 0.2, -h * 1.05, w * 1.05, -h * 1.1, w, -h * 0.35); c.quadraticCurveTo(w * 0.7, h * 0.05, 0, h * 0.08); }
				else { c.moveTo(0, h * 0.02); c.bezierCurveTo(w * 0.55, -h * 0.05, w * 0.85, h * 0.45, w * 0.55, h * 0.78); c.quadraticCurveTo(w * 0.2, h * 0.75, 0, h * 0.18); }
				c.closePath();
				var g = c.createLinearGradient(0, 0, w, 0);
				g.addColorStop(0, rgba(col, 1, -40 * k)); g.addColorStop(0.65, rgba(col, 1)); g.addColorStop(1, rgba(col, 1, -90));
				c.fillStyle = g; c.fill();
				c.strokeStyle = 'rgba(25,18,12,.75)'; c.lineWidth = Math.max(0.8, w * 0.07); c.stroke();
				if (fore) { c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(w * 0.78, -h * 0.55, w * 0.07, 0, 6.283); c.arc(w * 0.62, -h * 0.72, w * 0.05, 0, 6.283); c.fill(); }
			}
			return {
				update: function (dt) {
					var ptr = scene.pointer, rc = react(), W = scene.W, H = scene.H, wind = scene.cfg.wind || 0;
					for (var i = 0; i < flies.length; i++) {
						var f = flies[i], S = (22 + 16 * f.z) * us();
						if (ptr.on && rc !== 'ignore') {
							var px = f.x - ptr.x, py = f.y - ptr.y, pd = Math.sqrt(px * px + py * py) + 0.01;
							if (pd < S * 4) {
								if (rc === 'flee') { f.rest = 0; f.land = null; f.vx += px / pd * 260 * dt * 4; f.vy += (py / pd - 0.6) * 260 * dt * 4; }
								else if (rc === 'follow' && !f.rest) { f.vx -= px * dt * 0.8; f.vy -= py * dt * 0.8; }
							}
						}
						for (var pb = 0; pb < scene.pebbles.length; pb++) { var e = scene.pebbles[pb]; if (Math.abs(f.x - e.x) < S * 6 && Math.abs(f.y - e.y) < S * 6) { f.rest = 0; f.land = null; f.vy -= 200; } }
						if (f.rest > 0) {
							// Settled: the wings open and close slowly.
							f.rest -= dt; f.ph += dt * 1.6; f.vx = 0; f.vy = 0;
							if (f.rest <= 0) { f.land = null; f.vy = -120 * us(); f.hop = 0; }
							continue;
						}
						f.ph += dt * (24 + rnd() * 6) * Math.sqrt(speed);
						// Short hops: each beat bout lifts it and pushes it a new way; between, it drifts down a little.
						f.hop -= dt;
						if (f.hop <= 0) {
							f.hop = 0.25 + rnd() * 0.5;
							var a = (rnd() - 0.5) * 2.4 + (f.face > 0 ? 0 : Math.PI);
							f.vx += Math.cos(a) * 90 * speed * us(); f.vy += (Math.sin(a) * 50 - 55) * speed * us();
							if (rnd() < 0.15) { f.face = -f.face; }
							if (!f.land && rnd() < 0.06) { f.land = spot(); }
						}
						if (f.land) { f.vx += (f.land.x - f.x) * dt * 2.2; f.vy += (f.land.y - f.y) * dt * 2.2; if (Math.abs(f.land.x - f.x) < S * 0.4 && Math.abs(f.land.y - f.y) < S * 0.4) { f.rest = 2.5 + rnd() * 4; f.x = f.land.x; f.y = f.land.y; } }
						f.vy += 42 * dt * us();
						f.vx += wind * 20 * dt;
						// Keep in the scene.
						var m = S * 1.5;
						if (f.x < m) { f.vx += 200 * dt; f.face = 1; } else if (f.x > W - m) { f.vx -= 200 * dt; f.face = -1; }
						if (f.y < H * 0.08) { f.vy += 260 * dt; } else if (f.y > H - m) { f.vy -= 300 * dt; }
						f.vx *= Math.pow(0.35, dt); f.vy *= Math.pow(0.35, dt);
						f.x += f.vx * dt; f.y += f.vy * dt;
						f.tilt += (Math.max(-0.5, Math.min(0.5, f.vx / 160)) - f.tilt) * dt * 4;
						if (Math.abs(f.vx) > 15) { f.face = f.vx > 0 ? 1 : -1; }
					}
				},
				draw: function (c) {
					for (var i = 0; i < flies.length; i++) {
						var f = flies[i], S = (22 + 16 * f.z) * us(), open = f.rest > 0 ? 0.55 + 0.45 * Math.sin(f.ph) : Math.abs(Math.sin(f.ph));
						open = Math.max(0.08, open);
						c.save(); c.translate(f.x, f.y); c.rotate(f.tilt); c.scale(f.face, 1);
						c.globalAlpha = 0.75 + f.z * 0.25;
						// Seen from a little above: each side folds towards the body as the wings close.
						for (var side = -1; side <= 1; side += 2) {
							c.save(); c.scale(side * open, 1);
							wing(c, S * 0.95, S * 0.75, false, f.col, 1);
							wing(c, S, S * 0.85, true, f.col, 1);
							c.restore();
						}
						c.fillStyle = 'rgba(30,22,14,.95)';
						c.beginPath(); c.ellipse(0, S * 0.12, S * 0.06, S * 0.38, 0, 0, 6.283); c.fill();
						c.strokeStyle = 'rgba(30,22,14,.8)'; c.lineWidth = Math.max(0.6, S * 0.025);
						c.beginPath(); c.moveTo(0, -S * 0.22); c.quadraticCurveTo(-S * 0.1, -S * 0.42, -S * 0.16, -S * 0.5); c.moveTo(0, -S * 0.22); c.quadraticCurveTo(S * 0.1, -S * 0.42, S * 0.16, -S * 0.5); c.stroke();
						c.restore();
					}
					c.globalAlpha = 1;
				},
				resize: function () { for (var i = 0; i < flies.length; i++) { flies[i].land = null; flies[i].rest = 0; flies[i].x = Math.min(Math.max(flies[i].x, 0), scene.W); flies[i].y = Math.min(Math.max(flies[i].y, 0), scene.H); } }
			};
		}

		// ---- Fireflies ----------------------------------------------------------------------------------------------
		var glow = hexRgb(o.colour, [206, 255, 110]);
		var dots = [];
		// One soft light, drawn once and stamped.
		var spr = document.createElement('canvas'); spr.width = spr.height = 64;
		var sx = spr.getContext('2d'), sg = sx.createRadialGradient(32, 32, 0, 32, 32, 32);
		sg.addColorStop(0, 'rgba(255,255,240,1)'); sg.addColorStop(0.12, rgba(glow, 0.95)); sg.addColorStop(0.35, rgba(glow, 0.28)); sg.addColorStop(1, rgba(glow, 0));
		sx.fillStyle = sg; sx.fillRect(0, 0, 64, 64);
		for (var di = 0; di < n; di++) {
			dots.push({ x: rnd() * scene.W, y: scene.H * (0.15 + rnd() * 0.8), vx: 0, vy: 0, z: 0.35 + rnd() * 0.65, t: rnd() * 4, per: 2.2 + rnd() * 2.8, on: 0.5 + rnd() * 0.5, ph: rnd() * 6.283 });
		}
		function lit(d) { var p = d.t % d.per; return p < d.on ? Math.sin(p / d.on * Math.PI) : 0; }
		return {
			update: function (dt) {
				var ptr = scene.pointer, rc = react(), W = scene.W, H = scene.H;
				for (var i = 0; i < dots.length; i++) {
					var d = dots[i];
					d.t += dt * speed; d.ph += dt * 0.7;
					d.vx += (Math.sin(d.ph * 1.3 + i) * 18 + (scene.cfg.wind || 0) * 10) * dt * us();
					d.vy += Math.cos(d.ph + i * 0.7) * 14 * dt * us();
					if (ptr.on && rc !== 'ignore') {
						var px = d.x - ptr.x, py = d.y - ptr.y, pd = Math.sqrt(px * px + py * py) + 0.01, R = scene.unit * 1.6;
						if (rc === 'follow') { if (pd > R * 0.25) { d.vx -= px / pd * 60 * dt; d.vy -= py / pd * 60 * dt; } }
						else if (pd < R) { d.vx += px / pd * (1 - pd / R) * 260 * dt; d.vy += py / pd * (1 - pd / R) * 260 * dt; d.t = Math.floor(d.t / d.per) * d.per; }
					}
					d.vx *= Math.pow(0.5, dt); d.vy *= Math.pow(0.5, dt);
					d.x += d.vx * dt * speed; d.y += d.vy * dt * speed;
					if (d.x < -20) { d.x = W + 20; } else if (d.x > W + 20) { d.x = -20; }
					if (d.y < H * 0.05) { d.vy += 40 * dt; } else if (d.y > H * 0.97) { d.vy -= 40 * dt; }
				}
			},
			draw: function (c) {
				var u = us();
				c.globalCompositeOperation = 'lighter';
				for (var i = 0; i < dots.length; i++) {
					var d = dots[i], l = lit(d), R = (14 + 22 * d.z) * u * 0.8;
					var a = 0.18 + l * 0.82;
					c.globalAlpha = Math.min(1, a * (0.65 + d.z * 0.45));
					var r = R * (0.55 + l * 0.75);
					c.drawImage(spr, d.x - r, d.y - r, r * 2, r * 2);
					// The ground or the water under it catches a little of its light.
					if (l > 0.3) { c.globalAlpha = (l - 0.3) * 0.2 * d.z; c.drawImage(spr, d.x - R * 3, d.y + R * 2.2 - R * 1.2, R * 6, R * 2.4); }
				}
				c.globalAlpha = 1;
				c.globalCompositeOperation = 'source-over';
			},
			resize: function () {}
		};
	});
})();
