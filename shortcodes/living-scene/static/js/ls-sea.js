/**
 * Living Scene — sea creatures: a shoal, turtles, jellyfish or manta rays.
 *
 * All are drawn in code into the scene's "under" layer, so the water bends them with the picture.
 *   Shoal: small silver fish seen from the side that move as one (each keeps apart from its neighbours, swims the way
 *   they swim and stays with them, and the whole shoal follows a slow wandering point). The pointer parts it.
 *   Turtle: a sea turtle seen from above in the shallows, rowing with its front flippers and gliding, with its shadow
 *   on the sand. It turns away from the pointer and rows faster.
 *   Jellyfish: see-through bells that pulse (each pulse lifts them, then they sink slowly), trailing tentacles that
 *   follow every move. The pointer pushes them gently aside.
 *   Manta rays: seen from a little below, gliding across with slow beats of their wings; they come back from the other
 *   side. The pointer makes them rise and beat faster.
 * Phones show about half as many fish and jellyfish (the turtles and manta rays, being few, all stay). "How many" 5 = each creature's usual number.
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
	function angDiff(a, b) { return Math.atan2(Math.sin(b - a), Math.cos(b - a)); }
	var BASE = { shoal: 70, turtle: 2, jellyfish: 7, manta: 2 };

	LS.define('sea', function (scene, o) {
		var kind = o.kind, rnd = scene.rand;
		var n = Math.max(1, Math.round(BASE[kind] * (o.count || 5) / 5 * (scene.mobile ? (kind === 'shoal' ? 0.55 : (kind === 'jellyfish' ? 0.6 : 1)) : 1)));
		if (kind !== 'shoal') { n = Math.max(1, Math.min(kind === 'jellyfish' ? 20 : 8, n)); } else { n = Math.min(220, n); }
		var size = o.size || 1, speed = o.speed || 1;
		// Sizes follow the scene's size (a phone gets smaller creatures), within limits.
		function us() { return Math.max(0.65, Math.min(1.5, scene.unit / 160)) * size; }
		var react = function () { return (scene.cfg.pointer || {}).reaction || 'flee'; };

		// ---- Shoal --------------------------------------------------------------------------------------------------
		if (kind === 'shoal') {
			var back = hexRgb(o.colour, [58, 92, 110]);
			// One small fish, head right, in four tail positions: drawn once, stamped for every fish.
			var frames = [];
			for (var fi = 0; fi < 4; fi++) {
				var fc = document.createElement('canvas'); fc.width = 72; fc.height = 32;
				var x = fc.getContext('2d'), wag = Math.sin(fi / 4 * 6.283) * 5;
				x.translate(36, 16);
				var g = x.createLinearGradient(0, -9, 0, 9);
				g.addColorStop(0, rgba(back, 1)); g.addColorStop(0.45, rgba(back, 1, 70)); g.addColorStop(0.6, 'rgba(226,236,240,1)'); g.addColorStop(1, 'rgba(200,214,220,1)');
				x.fillStyle = g;
				x.beginPath();
				x.moveTo(30, 0);
				x.bezierCurveTo(24, -9, 2, -10, -16, -4);
				x.quadraticCurveTo(-24, -1 + wag * 0.3, -26, wag * 0.35);
				x.lineTo(-33, -8 + wag); x.quadraticCurveTo(-29, wag, -33, 8 + wag);
				x.lineTo(-26, wag * 0.35);
				x.quadraticCurveTo(-24, 1 + wag * 0.3, -16, 4);
				x.bezierCurveTo(2, 10, 24, 8, 30, 0);
				x.fill();
				x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(24, -1); x.lineTo(-14, -1); x.stroke();
				x.fillStyle = 'rgba(10,16,20,.85)'; x.beginPath(); x.arc(22, -2, 1.8, 0, 6.283); x.fill();
				frames.push(fc);
			}
			var fish = [], tgt = { x: 0, y: 0 }, tph = rnd() * 10;
			for (var i = 0; i < n; i++) {
				fish.push({ x: scene.W * (0.35 + rnd() * 0.3), y: scene.H * (0.35 + rnd() * 0.3), vx: 60 + rnd() * 20, vy: (rnd() - 0.5) * 20, z: 0.45 + rnd() * 0.55, ph: rnd() * 6.283, scare: 0 });
			}
			return {
				update: function (dt) {
					var W = scene.W, H = scene.H, t = scene.t, ptr = scene.pointer, rc = react();
					tph += dt * 0.11 * speed;
					// The point the whole shoal follows: a slow loop over the scene.
					tgt.x = W * (0.5 + 0.36 * Math.sin(tph) + 0.06 * Math.sin(tph * 2.7));
					tgt.y = H * (0.48 + 0.2 * Math.sin(tph * 1.6 + 1.1));
					var sep = 13 * us(), view = 70 * us();
					for (var i = 0; i < fish.length; i++) {
						var f = fish[i], ax = 0, ay = 0, cx = 0, cy = 0, vx = 0, vy = 0, k = 0;
						for (var j = 0; j < fish.length; j++) {
							if (j === i) { continue; }
							var q = fish[j], dx = q.x - f.x, dy = q.y - f.y;
							if (dx > view || dx < -view || dy > view || dy < -view) { continue; }
							var d2 = dx * dx + dy * dy;
							if (d2 > view * view) { continue; }
							k++; cx += q.x; cy += q.y; vx += q.vx; vy += q.vy;
							if (d2 < sep * sep) { var d = Math.sqrt(d2) + 0.01; ax -= dx / d * (sep - d) * 9; ay -= dy / d * (sep - d) * 9; }
						}
						if (k) {
							ax += (cx / k - f.x) * 0.9 + (vx / k - f.vx) * 1.6;
							ay += (cy / k - f.y) * 0.9 + (vy / k - f.vy) * 1.6;
						}
						ax += (tgt.x - f.x) * 0.35; ay += (tgt.y - f.y) * 0.35;
						// Stay inside the scene.
						var m = Math.min(W, H) * 0.08;
						if (f.x < m) { ax += (m - f.x) * 6; } else if (f.x > W - m) { ax -= (f.x - W + m) * 6; }
						if (f.y < m) { ay += (m - f.y) * 6; } else if (f.y > H - m) { ay -= (f.y - H + m) * 6; }
						// The pointer parts the shoal (or draws it in).
						if (ptr.on && rc !== 'ignore') {
							var px = f.x - ptr.x, py = f.y - ptr.y, pd = Math.sqrt(px * px + py * py) + 0.01, R = scene.unit * 1.15;
							if (rc === 'flee' && pd < R) { var p = (1 - pd / R); ax += px / pd * p * 2400; ay += py / pd * p * 2400; f.scare = Math.min(1, f.scare + dt * 5); }
							else if (rc === 'follow') { ax -= px * 0.5; ay -= py * 0.5; }
						}
						for (var b = 0; b < scene.pebbles.length; b++) {
							var pb = scene.pebbles[b], bx = f.x - pb.x, by = f.y - pb.y, bd = Math.sqrt(bx * bx + by * by) + 0.01;
							if (bd < scene.unit * 2.2) { f.vx += bx / bd * 320; f.vy += by / bd * 320; f.scare = 1; }
						}
						f.vx += ax * dt; f.vy += ay * dt;
						var sp = Math.sqrt(f.vx * f.vx + f.vy * f.vy) + 0.01, lo = 38 * speed * us(), hi = (95 + f.scare * 200) * speed * us();
						if (sp > hi) { f.vx *= hi / sp; f.vy *= hi / sp; } else if (sp < lo) { f.vx *= lo / sp; f.vy *= lo / sp; }
						// Fish swim more across than up and down.
						f.vy *= 0.985;
						f.x += f.vx * dt; f.y += f.vy * dt;
						f.ph += dt * (7 + sp / us() * 0.05 + f.scare * 8);
						f.scare = Math.max(0, f.scare - dt * 0.8);
					}
				},
				draw: function (c) {
					var u = us();
					for (var i = 0; i < fish.length; i++) {
						var f = fish[i], a = Math.atan2(f.vy, f.vx), L = (0.5 + f.z * 0.5) * u * 0.62;
						var left = Math.cos(a) < 0;
						// A fish turned side-on catches the light for a moment.
						c.globalAlpha = 0.35 + f.z * 0.6;
						c.setTransform(scene.dpr, 0, 0, scene.dpr, 0, 0);
						c.translate(f.x, f.y); c.rotate(a); if (left) { c.scale(1, -1); }
						c.drawImage(frames[Math.floor(((f.ph % 6.283) + 6.283) % 6.283 / 6.283 * 4) % 4], -36 * L, -16 * L, 72 * L, 32 * L);
					}
					c.setTransform(scene.dpr, 0, 0, scene.dpr, 0, 0);
					c.globalAlpha = 1;
				},
				resize: function () {
					for (var i = 0; i < fish.length; i++) { fish[i].x = Math.min(Math.max(fish[i].x, 0), scene.W); fish[i].y = Math.min(Math.max(fish[i].y, 0), scene.H); }
				}
			};
		}

		// ---- Turtle (seen from above) -------------------------------------------------------------------------------
		if (kind === 'turtle') {
			var shellC = hexRgb(o.colour, [116, 84, 46]);
			var turtles = [];
			for (var ti = 0; ti < n; ti++) {
				turtles.push({ x: scene.W * (0.25 + rnd() * 0.5), y: scene.H * (0.25 + rnd() * 0.5), a: rnd() * 6.283, turn: 0, ph: rnd() * 6.283, v: 0, scare: 0, s: 0.85 + rnd() * 0.3 });
			}
			// The flipper angles at a moment of the stroke (0..1 of a stroke): a slow forward sweep, a strong back stroke.
			function strokeAt(ph) {
				var p = (ph / 6.283) % 1;
				return p < 0.6 ? -0.9 + (p / 0.6) * 1.7 : 0.8 - ((p - 0.6) / 0.4) * 1.7;
			}
			function flipper(c, len, wid, ang, side) {
				c.save(); c.rotate(side * (1.25 + ang)); c.scale(1, side);
				c.beginPath(); c.moveTo(0, -wid * 0.5);
				c.bezierCurveTo(len * 0.4, -wid * 0.9, len * 0.85, -wid * 0.4, len, wid * 0.15);
				c.bezierCurveTo(len * 0.7, wid * 0.55, len * 0.3, wid * 0.6, 0, wid * 0.5);
				c.closePath(); c.fill(); c.restore();
			}
			function body(c, tt, S, ink) {
				var st = strokeAt(tt.ph), rear = Math.sin(tt.ph) * 0.25;
				c.save(); c.translate(tt.x, tt.y); c.rotate(tt.a);
				c.fillStyle = ink || '#7f8a5e';
				// Front flippers at the shoulders, rear ones at the hips.
				c.save(); c.translate(S * 0.18, -S * 0.22); flipper(c, S * 0.62, S * 0.2, st, -1); c.restore();
				c.save(); c.translate(S * 0.18, S * 0.22); flipper(c, S * 0.62, S * 0.2, st, 1); c.restore();
				c.save(); c.translate(-S * 0.34, -S * 0.2); c.rotate(-2.3 + rear); c.beginPath(); c.ellipse(S * 0.1, 0, S * 0.14, S * 0.07, 0, 0, 6.283); c.fill(); c.restore();
				c.save(); c.translate(-S * 0.34, S * 0.2); c.rotate(2.3 - rear); c.beginPath(); c.ellipse(S * 0.1, 0, S * 0.14, S * 0.07, 0, 0, 6.283); c.fill(); c.restore();
				// Head and tail.
				var hs = Math.sin(tt.ph * 0.5) * 0.06;
				c.save(); c.translate(S * 0.48, 0); c.rotate(hs); c.beginPath(); c.ellipse(S * 0.1, 0, S * 0.15, S * 0.11, 0, 0, 6.283); c.fill();
				if (!ink) { c.fillStyle = 'rgba(25,22,15,.85)'; c.beginPath(); c.arc(S * 0.14, -S * 0.07, S * 0.018, 0, 6.283); c.arc(S * 0.14, S * 0.07, S * 0.018, 0, 6.283); c.fill(); }
				c.restore();
				c.beginPath(); c.moveTo(-S * 0.42, -S * 0.04); c.lineTo(-S * 0.58, 0); c.lineTo(-S * 0.42, S * 0.04); c.fill();
				// The shell.
				c.beginPath(); c.ellipse(0, 0, S * 0.47, S * 0.36, 0, 0, 6.283);
				if (ink) { c.fill(); c.restore(); return; }
				var g = c.createRadialGradient(-S * 0.05, -S * 0.08, S * 0.05, 0, 0, S * 0.48);
				g.addColorStop(0, rgba(shellC, 1, 45)); g.addColorStop(0.7, rgba(shellC, 1)); g.addColorStop(1, rgba(shellC, 1, -45));
				c.fillStyle = g; c.fill();
				// Its plates: a row down the middle, two rows beside it, and the rim.
				c.strokeStyle = rgba(shellC, 0.9, -60); c.lineWidth = Math.max(1, S * 0.012);
				c.beginPath(); c.ellipse(0, 0, S * 0.4, S * 0.29, 0, 0, 6.283); c.stroke();
				c.beginPath();
				for (var k = -2; k <= 2; k++) {
					var cx = k * S * 0.135, w = S * 0.068, h = S * 0.12;
					c.moveTo(cx - w, -h * 0.5); c.lineTo(cx - w * 0.5, -h); c.lineTo(cx + w * 0.5, -h); c.lineTo(cx + w, -h * 0.5); c.lineTo(cx + w, h * 0.5); c.lineTo(cx + w * 0.5, h); c.lineTo(cx - w * 0.5, h); c.lineTo(cx - w, h * 0.5); c.closePath();
				}
				for (var e = -1; e <= 1; e += 2) { for (var k2 = -1.5; k2 <= 1.5; k2 += 1) { c.moveTo(k2 * S * 0.135, e * S * 0.12); c.lineTo(k2 * S * 0.15, e * S * 0.28); } }
				c.stroke();
				c.fillStyle = 'rgba(255,240,200,.12)'; c.beginPath(); c.ellipse(-S * 0.04, -S * 0.1, S * 0.24, S * 0.1, 0, 0, 6.283); c.fill();
				c.restore();
			}
			return {
				update: function (dt) {
					var W = scene.W, H = scene.H, ptr = scene.pointer, rc = react();
					for (var i = 0; i < turtles.length; i++) {
						var tt = turtles[i], S = 150 * us() * tt.s;
						tt.turn += (rnd() * 2 - 1) * dt * 0.8; tt.turn *= 0.97;
						var want = tt.a + tt.turn * dt;
						var m = Math.min(W, H) * 0.18;
						if (tt.x < m || tt.x > W - m || tt.y < m || tt.y > H - m) { want = tt.a + angDiff(tt.a, Math.atan2(H / 2 - tt.y, W / 2 - tt.x)) * 0.08; }
						for (var j = 0; j < turtles.length; j++) {
							var q = turtles[j]; if (q === tt) { continue; }
							var dx = tt.x - q.x, dy = tt.y - q.y, d = Math.sqrt(dx * dx + dy * dy);
							if (d < S * 1.4 && d > 0) { want += angDiff(tt.a, Math.atan2(dy, dx)) * 0.05; }
						}
						if (ptr.on && rc !== 'ignore') {
							var px = tt.x - ptr.x, py = tt.y - ptr.y, pd = Math.sqrt(px * px + py * py);
							if (rc === 'flee' && pd < S * 1.6) { want = tt.a + angDiff(tt.a, Math.atan2(py, px)) * 0.3; tt.scare = Math.min(1, tt.scare + dt * 3); }
							else if (rc === 'follow' && pd > S * 0.6) { want = tt.a + angDiff(tt.a, Math.atan2(-py, -px)) * 0.04; }
						}
						for (var b = 0; b < scene.pebbles.length; b++) {
							var pb = scene.pebbles[b], qx = tt.x - pb.x, qy = tt.y - pb.y;
							if (qx * qx + qy * qy < Math.pow(S * 2.4, 2)) { want = tt.a + angDiff(tt.a, Math.atan2(qy, qx)); tt.scare = 1; }
						}
						var lim = (0.55 + tt.scare * 1.2) * dt;
						tt.a += Math.max(-lim, Math.min(lim, angDiff(tt.a, want)));
						// Each back stroke pushes it on; between strokes it glides.
						var rate = (1.6 + tt.scare * 2.6) * Math.sqrt(speed);
						tt.ph += dt * rate;
						var p = (tt.ph / 6.283) % 1, push = p >= 0.6 ? Math.sin((p - 0.6) / 0.4 * Math.PI) : 0;
						tt.v += push * S * (0.9 + tt.scare) * dt * speed;
						tt.v *= Math.pow(0.55, dt);
						tt.x += Math.cos(tt.a) * tt.v * dt; tt.y += Math.sin(tt.a) * tt.v * dt;
						tt.scare = Math.max(0, tt.scare - dt * 0.4);
					}
				},
				draw: function (c) { c.globalAlpha = 1 - (o.depth || 0) * 0.3; for (var i = 0; i < turtles.length; i++) { body(c, turtles[i], 150 * us() * turtles[i].s); } c.globalAlpha = 1; },
				shadow: function (c) { for (var i = 0; i < turtles.length; i++) { body(c, turtles[i], 150 * us() * turtles[i].s, 'rgba(0,0,0,.85)'); } },
				resize: function () { for (var i = 0; i < turtles.length; i++) { turtles[i].x = Math.min(Math.max(turtles[i].x, 0), scene.W); turtles[i].y = Math.min(Math.max(turtles[i].y, 0), scene.H); } }
			};
		}

		// ---- Jellyfish (seen from the side) -------------------------------------------------------------------------
		if (kind === 'jellyfish') {
			var jc = hexRgb(o.colour, [150, 205, 255]);
			var TN = 10, jellies = [];
			function makeJelly(first) {
				var z = 0.35 + rnd() * 0.65, j = { x: rnd() * scene.W, y: first ? scene.H * (0.1 + rnd() * 0.85) : scene.H + 60 + rnd() * 80, z: z, vx: 0, vy: 0, ph: rnd() * 6.283, f: 0.55 + rnd() * 0.35, tilt: 0, tent: [] };
				var R = (16 + 26 * z) * us();
				for (var k = 0; k < 7; k++) {
					var chain = [], ox = (k / 6 - 0.5) * R * 1.6, len = R * (k % 3 === 1 ? 3.6 : 2.4) * (0.8 + rnd() * 0.4);
					for (var s = 0; s < TN; s++) { chain.push({ x: j.x + ox, y: j.y + s * len / TN, px: j.x + ox, py: j.y + s * len / TN }); }
					j.tent.push({ ox: ox, seg: len / TN, pts: chain, arm: k % 3 === 1 });
				}
				return j;
			}
			for (var ji = 0; ji < n; ji++) { jellies.push(makeJelly(true)); }
			function bellR(j) { return (16 + 26 * j.z) * us(); }
			return {
				update: function (dt) {
					var ptr = scene.pointer, W = scene.W, H = scene.H;
					for (var i = 0; i < jellies.length; i++) {
						var j = jellies[i], R = bellR(j);
						j.ph += dt * j.f * 6.283 * Math.sqrt(speed);
						var c = Math.max(0, Math.sin(j.ph));
						// A pulse lifts it; between pulses it sinks a little; it drifts slowly sideways.
						j.vy += (-c * c * 70 * (0.6 + j.z * 0.6) + 9) * dt * speed;
						j.vx += (Math.sin(scene.t * 0.2 + i) * 4 + (scene.cfg.wind || 0) * 8) * dt;
						if (ptr.on && react() !== 'ignore') {
							var px = j.x - ptr.x, py = j.y - ptr.y, pd = Math.sqrt(px * px + py * py) + 0.01, PR = R * 2.6 + 50;
							if (pd < PR) { var sgn = react() === 'follow' ? -0.3 : 1; j.vx += px / pd * (1 - pd / PR) * 260 * dt * sgn; j.vy += py / pd * (1 - pd / PR) * 260 * dt * sgn; }
						}
						for (var b = 0; b < scene.pebbles.length; b++) {
							var pb = scene.pebbles[b], bx = j.x - pb.x, by = j.y - pb.y, bd = Math.sqrt(bx * bx + by * by) + 0.01;
							if (bd < scene.unit * 2) { j.vx += bx / bd * 60; j.vy += by / bd * 60; }
						}
						j.vx *= Math.pow(0.4, dt); j.vy *= Math.pow(0.45, dt);
						j.x += j.vx * dt; j.y += j.vy * dt;
						j.tilt += (Math.max(-0.5, Math.min(0.5, j.vx / 60)) - j.tilt) * dt * 2;
						if (j.x < -R * 2) { j.x = W + R * 2; } else if (j.x > W + R * 2) { j.x = -R * 2; }
						if (j.y < -R * 5) { var nj = makeJelly(false); nj.x = j.x; jellies[i] = nj; continue; }
						if (j.y > H + R * 6) { j.y = -R * 4; }
						// The tentacles: each point keeps its distance from the one above and trails behind.
						var ct = Math.cos(j.tilt), stt = Math.sin(j.tilt);
						for (var k = 0; k < j.tent.length; k++) {
							var tn = j.tent[k], pts = tn.pts, rim = R * (0.42 - 0.08 * c);
							var ox2 = tn.ox * (1 - 0.18 * c); pts[0].x = j.x + ox2 * ct - rim * stt; pts[0].y = j.y + ox2 * stt + rim * ct;
							for (var s2 = 1; s2 < pts.length; s2++) {
								var p = pts[s2], vx = (p.x - p.px) * 0.9, vy = (p.y - p.py) * 0.9;
								p.px = p.x; p.py = p.y;
								p.x += vx + Math.sin(scene.t * 1.3 + s2 * 0.6 + k) * 0.08; p.y += vy + 0.35 * dt * 60;
								var q = pts[s2 - 1], dx = p.x - q.x, dy = p.y - q.y, d = Math.sqrt(dx * dx + dy * dy) + 0.001;
								p.x = q.x + dx / d * tn.seg; p.y = q.y + dy / d * tn.seg;
							}
						}
					}
				},
				draw: function (c) {
					jellies.sort(function (a, b) { return a.z - b.z; });
					for (var i = 0; i < jellies.length; i++) {
						var j = jellies[i], R = bellR(j), cc = Math.max(0, Math.sin(j.ph)), a = 0.45 + j.z * 0.55;
						// Tentacles first (behind the bell); the frilly arms thicker.
						c.lineCap = 'round';
						for (var k = 0; k < j.tent.length; k++) {
							var tn = j.tent[k], pts = tn.pts;
							c.strokeStyle = rgba(jc, (tn.arm ? 0.38 : 0.28) * a, 40); c.lineWidth = (tn.arm ? 2.6 : 0.9) * us() * (0.6 + j.z * 0.4);
							c.beginPath(); c.moveTo(pts[0].x, pts[0].y);
							for (var s = 1; s < pts.length - 1; s++) { c.quadraticCurveTo(pts[s].x, pts[s].y, (pts[s].x + pts[s + 1].x) / 2, (pts[s].y + pts[s + 1].y) / 2); }
							c.stroke();
						}
						// The bell: wider and flatter at rest, narrower and taller as it pulses.
						var bw = R * (1 - 0.2 * cc), bh = R * (0.78 + 0.2 * cc);
						c.save(); c.translate(j.x, j.y); c.rotate(j.tilt);
						var g = c.createRadialGradient(0, -bh * 0.35, R * 0.05, 0, -bh * 0.2, R * 1.05);
						g.addColorStop(0, rgba(jc, 0.55 * a, 80)); g.addColorStop(0.55, rgba(jc, 0.3 * a, 20)); g.addColorStop(1, rgba(jc, 0.12 * a));
						c.fillStyle = g;
						c.beginPath(); c.moveTo(-bw, bh * 0.38);
						c.bezierCurveTo(-bw * 1.05, -bh * 0.7, bw * 1.05, -bh * 0.7, bw, bh * 0.38);
						// A scalloped rim.
						for (var sc = 6; sc >= 0; sc--) { var sx = -bw + (sc / 6) * bw * 2; c.quadraticCurveTo(sx + bw / 6, bh * 0.52, sx, bh * 0.38); }
						c.closePath(); c.fill();
						c.strokeStyle = rgba(jc, 0.55 * a, 90); c.lineWidth = 1.2 * us(); c.stroke();
						// The soft glow of its four rings inside, seen from the side, and a sheen at the top.
						c.fillStyle = rgba(jc, 0.22 * a, 90);
						c.beginPath(); c.ellipse(-bw * 0.22, -bh * 0.02, bw * 0.24, bh * 0.15, 0.25, 0, 6.283); c.fill();
						c.beginPath(); c.ellipse(bw * 0.22, -bh * 0.02, bw * 0.24, bh * 0.15, -0.25, 0, 6.283); c.fill();
						c.fillStyle = rgba(jc, 0.22 * a, 110); c.beginPath(); c.ellipse(-bw * 0.2, -bh * 0.42, bw * 0.38, bh * 0.14, -0.2, 0, 6.283); c.fill();
						c.restore();
					}
				},
				resize: function () {}
			};
		}

		// ---- Manta rays (seen from a little below) ------------------------------------------------------------------
		var mc = hexRgb(o.colour, [34, 48, 58]);
		var rays = [];
		function makeRay(first, i) {
			var dir = rnd() < 0.5 ? -1 : 1, z = 0.45 + rnd() * 0.55;
			var Wd = (190 + 150 * z) * us();
			// The first is in view at once; the others follow at intervals along its way, so the scene is never empty for long.
			var x0 = first ? scene.W * (0.35 + rnd() * 0.3) - dir * i * (scene.W + Wd * 1.2) / Math.max(1, n) : (dir > 0 ? -Wd * 0.3 : scene.W + Wd * 0.3);
			return { dir: dir, z: z, Wd: Wd, x: x0, y: scene.H * (0.32 + rnd() * 0.45), ph: rnd() * 6.283, vy: 0, bank: 0, rise: 0 };
		}
		for (var mi = 0; mi < n; mi++) { rays.push(makeRay(true, mi)); }
		rays.sort(function (a, b) { return a.z - b.z; });
		return {
			update: function (dt) {
				var ptr = scene.pointer, H = scene.H, W = scene.W;
				for (var i = 0; i < rays.length; i++) {
					var r = rays[i];
					var near = 0;
					if (ptr.on && react() !== 'ignore') {
						var px = r.x - ptr.x, py = r.y - ptr.y, pd = Math.sqrt(px * px + py * py);
						if (pd < r.Wd * 1.2) { near = 1 - pd / (r.Wd * 1.2); r.vy += (react() === 'follow' ? py * 0.6 : (py < 0 ? -1 : 1) * 70) * near * dt; }
					}
					for (var b = 0; b < scene.pebbles.length; b++) { var pb = scene.pebbles[b]; if (Math.abs(r.x - pb.x) < r.Wd * 1.5 && Math.abs(r.y - pb.y) < r.Wd) { r.rise = 1; r.vy -= 60; } }
					r.rise = Math.max(near, r.rise - dt * 0.4);
					r.ph += dt * (1.15 + r.rise * 2.2) * Math.sqrt(speed);
					// Rise on the down-beat, sink a little between; a slow wave up and down besides.
					r.vy += (Math.sin(r.ph) * 10 + Math.sin(scene.t * 0.25 + i * 2) * 4) * dt;
					var mid = H * 0.5; r.vy += (mid - r.y) * 0.02 * dt;
					r.vy *= Math.pow(0.5, dt);
					r.y += r.vy * dt;
					r.x += r.dir * r.Wd * (0.2 + r.rise * 0.25) * speed * dt;
					r.bank += ((r.vy / 60) - r.bank) * dt;
					if ((r.dir > 0 && r.x > W + r.Wd * 0.7) || (r.dir < 0 && r.x < -r.Wd * 0.7)) { rays[i] = makeRay(false, i); }
				}
			},
			draw: function (c) {
				for (var i = 0; i < rays.length; i++) {
					var r = rays[i], Wd = r.Wd, f = 0.36, flap = Math.sin(r.ph) * Wd * 0.17, a = 0.55 + r.z * 0.45;
					c.save(); c.translate(r.x, r.y); c.scale(r.dir, 1); c.rotate(Math.max(-0.25, Math.min(0.25, r.bank)) * r.dir);
					var tipF = { x: -Wd * 0.12, y: -Wd * f * 0.5 + flap }, tipN = { x: -Wd * 0.1, y: Wd * f * 0.5 + flap };
					var bend = flap * 0.45;
					// The tail first.
					c.strokeStyle = rgba(mc, a * 0.9); c.lineWidth = Math.max(1, Wd * 0.012); c.lineCap = 'round';
					c.beginPath(); c.moveTo(-Wd * 0.2, 0); c.quadraticCurveTo(-Wd * 0.45, Math.sin(r.ph - 1) * Wd * 0.03, -Wd * 0.62, Math.sin(r.ph - 2) * Wd * 0.05); c.stroke();
					// The body and wings in one outline: the nose, the far wing, the tail root, the near wing.
					var g = c.createLinearGradient(0, tipF.y, 0, tipN.y);
					g.addColorStop(0, rgba(mc, a)); g.addColorStop(0.42, rgba(mc, a, 30)); g.addColorStop(0.62, rgba(mc, a, 150)); g.addColorStop(1, rgba(mc, a, 80));
					c.fillStyle = g;
					c.beginPath();
					c.moveTo(Wd * 0.24, -Wd * 0.035);
					c.quadraticCurveTo(Wd * 0.12, -Wd * f * 0.25 + bend, tipF.x, tipF.y);
					c.quadraticCurveTo(-Wd * 0.12, -Wd * f * 0.12 + bend * 0.6, -Wd * 0.21, -Wd * 0.03);
					c.lineTo(-Wd * 0.21, Wd * 0.03);
					c.quadraticCurveTo(-Wd * 0.1, Wd * f * 0.18 + bend * 0.6, tipN.x, tipN.y);
					c.quadraticCurveTo(Wd * 0.13, Wd * f * 0.28 + bend, Wd * 0.24, Wd * 0.035);
					c.closePath(); c.fill();
					// The two horn-like fins at the head.
					c.fillStyle = rgba(mc, a);
					c.beginPath(); c.ellipse(Wd * 0.26, -Wd * 0.03, Wd * 0.045, Wd * 0.013, 0.35, 0, 6.283); c.fill();
					c.beginPath(); c.ellipse(Wd * 0.26, Wd * 0.03, Wd * 0.045, Wd * 0.013, -0.35, 0, 6.283); c.fill();
					// The gill slits on the pale underside.
					c.strokeStyle = rgba(mc, a * 0.45, 60); c.lineWidth = Math.max(0.8, Wd * 0.005);
					for (var k = 0; k < 4; k++) { var gx = Wd * (0.1 - k * 0.03); c.beginPath(); c.moveTo(gx, Wd * 0.02); c.lineTo(gx - Wd * 0.01, Wd * 0.055); c.stroke(); }
					c.restore();
				}
			},
			resize: function () {}
		};
	});
})();
