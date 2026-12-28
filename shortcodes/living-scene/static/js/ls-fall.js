/**
 * Living Scene — falling things: rain, snow, petals or leaves; or, under water, bubbles that rise.
 *
 * Drawn in the scene's top layer (in front of everything). Each piece has a depth (0.35 near the back .. 1 in front)
 * that sets its size, speed and strength, so the fall has depth without any blur. The wind leans the fall; the pointer
 * pushes snow, petals and leaves aside as it moves through them.
 *   Rain: thin streaks, and a small splash ring where a drop meets the ground (below the surface line, if there is one).
 *   Snow: soft round flakes that drift from side to side.
 *   Petals and leaves: they tumble (they turn, and flip over as they fall). On a scene with water they land on it,
 *   leave a ring, float a while (pushed by the ripples) and fade.
 */
(function () {
	'use strict';
	var LS = window.upwLiving;
	if (!LS || !LS.define) { return; }

	var LEAF_COLOURS = ['#d9531e', '#e8a33c', '#b8361f', '#c97a2b', '#f0c75a', '#a8471c'];

	function hexRgb(h, d) {
		var m = /^#?([0-9a-f]{6})$/i.exec(h || '');
		if (!m) { return d; }
		var v = parseInt(m[1], 16);
		return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
	}

	// Small pictures drawn once: a soft flake, a petal, a few leaves. Drawn at 64px and scaled.
	function flake() {
		var c = document.createElement('canvas'); c.width = c.height = 32;
		var x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
		g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
		x.fillStyle = g; x.fillRect(0, 0, 32, 32);
		return c;
	}
	// A bubble: a thin bright rim, a clear middle and a small highlight.
	function bubble() {
		var c = document.createElement('canvas'); c.width = c.height = 48;
		var x = c.getContext('2d'), g = x.createRadialGradient(24, 24, 10, 24, 24, 23);
		g.addColorStop(0, 'rgba(210,240,255,.06)'); g.addColorStop(0.78, 'rgba(210,240,255,.16)'); g.addColorStop(0.95, 'rgba(235,250,255,.75)'); g.addColorStop(1, 'rgba(235,250,255,0)');
		x.fillStyle = g; x.beginPath(); x.arc(24, 24, 23, 0, 6.283); x.fill();
		x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.ellipse(17, 16, 5, 3, -0.7, 0, 6.283); x.fill();
		return c;
	}
	function petal(rgb) {
		var c = document.createElement('canvas'); c.width = c.height = 64;
		var x = c.getContext('2d');
		x.translate(32, 32);
		x.beginPath();
		x.moveTo(0, 26);
		x.bezierCurveTo(-20, 12, -18, -18, -5, -24);
		x.quadraticCurveTo(0, -18, 5, -24);
		x.bezierCurveTo(18, -18, 20, 12, 0, 26);
		var g = x.createLinearGradient(0, -24, 0, 26);
		g.addColorStop(0, 'rgb(' + Math.min(255, rgb[0] + 14) + ',' + Math.min(255, rgb[1] + 26) + ',' + Math.min(255, rgb[2] + 22) + ')');
		g.addColorStop(1, 'rgb(' + Math.max(0, rgb[0] - 30) + ',' + Math.max(0, rgb[1] - 45) + ',' + Math.max(0, rgb[2] - 35) + ')');
		x.fillStyle = g; x.fill();
		x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, 22); x.lineTo(0, -14); x.stroke();
		return c;
	}
	function leaf(hex, kind) {
		var c = document.createElement('canvas'); c.width = c.height = 64;
		var x = c.getContext('2d');
		x.translate(32, 32);
		x.beginPath();
		if (kind === 0) {
			// A maple-like leaf: five points.
			var pts = [[0, -28], [7, -12], [22, -18], [15, -2], [27, 6], [11, 9], [9, 24], [0, 14], [-9, 24], [-11, 9], [-27, 6], [-15, -2], [-22, -18], [-7, -12]];
			x.moveTo(pts[0][0], pts[0][1]);
			for (var i = 1; i < pts.length; i++) { x.lineTo(pts[i][0], pts[i][1]); }
			x.closePath();
		} else {
			// A plain oval leaf with a point.
			x.moveTo(0, -28);
			x.bezierCurveTo(18, -14, 16, 16, 0, 26);
			x.bezierCurveTo(-16, 16, -18, -14, 0, -28);
		}
		var rgb = hexRgb(hex, [200, 90, 30]);
		var g = x.createLinearGradient(-20, -24, 20, 24);
		g.addColorStop(0, 'rgb(' + Math.min(255, rgb[0] + 30) + ',' + Math.min(255, rgb[1] + 30) + ',' + rgb[2] + ')');
		g.addColorStop(1, 'rgb(' + Math.max(0, rgb[0] - 40) + ',' + Math.max(0, rgb[1] - 30) + ',' + Math.max(0, rgb[2] - 10) + ')');
		x.fillStyle = g; x.fill();
		x.strokeStyle = 'rgba(60,25,5,.35)'; x.lineWidth = 1.2;
		x.beginPath(); x.moveTo(0, 28); x.lineTo(0, -20); x.stroke();
		return c;
	}

	LS.define('fall', function (scene, o) {
		var kind = o.kind, rnd = scene.rand;
		var parts = [], splashes = [];
		var size = o.size || 1, speed = o.speed || 1, amount = o.amount || 1;
		var wind = typeof scene.cfg.wind === 'number' ? scene.cfg.wind : 0;
		var pics = [];
		if (kind === 'snow') { pics = [flake()]; }
		else if (kind === 'bubbles') { pics = [bubble()]; }
		else if (kind === 'petals') { var pc = hexRgb(o.colour, [247, 198, 212]); pics = [petal(pc), petal([Math.min(255, pc[0] + 6), Math.min(255, pc[1] + 20), Math.min(255, pc[2] + 16)])]; }
		else if (kind === 'leaves') {
			var cols = o.colour ? [o.colour, o.colour] : LEAF_COLOURS;
			for (var li = 0; li < cols.length; li++) { pics.push(leaf(cols[li], li % 2)); }
		}
		var BASE = { rain: 300, snow: 170, petals: 34, leaves: 22, bubbles: 36 };
		var rainRgb = hexRgb(o.colour, [205, 220, 255]);
		var vents = [0.12 + rnd() * 0.2, 0.45 + rnd() * 0.15, 0.72 + rnd() * 0.2];

		function lineY() { return scene.lineY ? scene.lineY() : 0; }

		function spawn(p, first) {
			var W = scene.W, H = scene.H;
			p.z = 0.35 + rnd() * 0.65;
			p.x = (rnd() * 1.3 - 0.15) * W;
			p.y = first ? rnd() * H : -20 - rnd() * H * 0.2;
			if (kind === 'bubbles') {
				// Most rise in a few streams (from vents on the floor); the rest anywhere.
				p.x = rnd() < 0.7 ? vents[Math.floor(rnd() * vents.length)] * W + (rnd() - 0.5) * scene.unit * 0.35 : rnd() * W;
				p.y = first ? rnd() * H : H + 20 + rnd() * H * 0.15;
				p.z = 0.3 + rnd() * 0.7;
				p.r = (0.35 + Math.pow(rnd(), 2.5) * 1.3);
			}
			p.ph = rnd() * 6.283;
			p.rot = rnd() * 6.283;
			p.spin = (rnd() - 0.5) * 3;
			p.flip = rnd() * 6.283;
			p.flipS = 1.5 + rnd() * 3;
			p.pic = pics.length ? pics[Math.floor(rnd() * pics.length)] : null;
			p.vx = 0; p.vy = 0;
			p.landed = false; p.life = 0;
			// Where it stops: rain meets the ground; petals and leaves may land on water.
			var ly = lineY();
			p.stop = Infinity;
			if (kind === 'rain' && ly > 0) { p.stop = ly + (H - ly) * Math.pow(rnd(), 0.8); }
			else if ((kind === 'petals' || kind === 'leaves') && scene.wet && o.land !== false && rnd() < 0.7) {
				var top = ly > 0 ? ly + (H - ly) * 0.05 : H * 0.1;
				p.stop = top + (H - top) * rnd();
			}
			return p;
		}

		// As many as suit the scene's size; on a resize, add or drop the difference (a phone's toolbar hiding is no restart).
		function build() {
			var area = (scene.W * scene.H) / (1440 * 700);
			var n = Math.round((BASE[kind] || 40) * amount * Math.max(0.25, Math.min(2, area)) * (scene.mobile ? 0.6 : 1));
			n = Math.max(1, Math.min(kind === 'rain' ? 900 : 400, n));
			while (parts.length < n) { parts.push(spawn({}, true)); }
			if (parts.length > n) { parts.length = n; }
		}
		build();

		function push(p, dt) {
			var ptr = scene.pointer;
			if (!ptr.on || kind === 'rain') { return; }
			if (kind === 'bubbles') { var bx = p.x - ptr.x, by = p.y - ptr.y, bR = scene.unit * 0.8, b2 = bx * bx + by * by; if (b2 < bR * bR) { var bd = Math.sqrt(b2) + 0.01; p.vx += bx / bd * (1 - bd / bR) * 900 * dt; } return; }
			var dx = p.x - ptr.x, dy = p.y - ptr.y, R = scene.unit * 1.1, d2 = dx * dx + dy * dy;
			if (d2 > R * R) { return; }
			var d = Math.sqrt(d2) + 0.01, f = (1 - d / R) * (60 + ptr.speed * 260) * dt * 8;
			p.vx += dx / d * f; p.vy += dy / d * f * 0.6;
		}

		function update(dt) {
			var W = scene.W, H = scene.H, t = scene.t;
			for (var i = 0; i < parts.length; i++) {
				var p = parts[i];
				if (p.landed) {
					// Floating: ridden by the rings, drifting slowly, then gone.
					p.life += dt;
					var rp = scene.ripplePush(p.x, p.y);
					p.vx = p.vx * 0.96 + rp.x * 30 * dt + wind * 3 * dt; p.vy = p.vy * 0.96 + rp.y * 30 * dt;
					p.x += p.vx * dt * 10; p.y += p.vy * dt * 10;
					p.rot += p.spin * 0.05 * dt;
					p.flat = Math.min(1, p.flat + dt * 2);
					if (p.life > p.ttl) { spawn(p, false); }
					continue;
				}
				push(p, dt);
				p.vx *= 0.95; p.vy *= 0.95;
				if (kind === 'bubbles') {
					// Rising, faster the bigger; wobbling from side to side.
					p.x += (Math.sin(t * (2.2 + p.r) + p.ph) * 22 * p.r + wind * 20) * speed * dt + p.vx * dt;
					p.y -= (45 + 70 * p.r) * (0.6 + p.z * 0.4) * speed * dt;
					if (p.y < -30) { spawn(p, false); }
					continue;
				}
				if (kind === 'rain') {
					p.x += (wind * 320 * p.z) * speed * dt + p.vx * dt;
					p.y += (900 + 500 * p.z) * speed * dt;
				} else if (kind === 'snow') {
					p.x += (wind * 45 + Math.sin(t * 0.8 + p.ph) * 16) * p.z * speed * dt + p.vx * dt;
					p.y += (22 + 46 * p.z) * speed * dt + p.vy * dt;
				} else {
					var flutter = Math.sin(t * 1.1 + p.ph);
					p.x += (wind * 70 + flutter * 34) * p.z * speed * dt + p.vx * dt;
					p.y += (30 + 50 * p.z) * (0.75 + Math.abs(Math.cos(p.flip)) * 0.5) * speed * dt + p.vy * dt;
					p.rot += p.spin * dt * speed;
					p.flip += p.flipS * dt * speed;
				}
				if (p.y >= p.stop) {
					if (kind === 'rain') {
						if (splashes.length < 80) { splashes.push({ x: p.x, y: p.stop, t: t, z: p.z }); }
						spawn(p, false);
					} else {
						p.landed = true; p.life = 0; p.ttl = 6 + rnd() * 6; p.vx = 0; p.vy = 0; p.flat = 0;
						scene.addRipple(p.x, p.y, 0.18 + p.z * 0.15);
					}
					continue;
				}
				if (p.y > H + 30 || p.x < -W * 0.3 || p.x > W * 1.3) { spawn(p, false); }
			}
			for (var s = splashes.length - 1; s >= 0; s--) { if (t - splashes[s].t > 0.4) { splashes.splice(s, 1); } }
		}

		function draw(c) {
			var t = scene.t;
			if (kind === 'rain') {
				c.lineCap = 'round';
				var lean = wind * 320 / 1200;
				for (var i = 0; i < parts.length; i++) {
					var p = parts[i], L = (14 + 22 * p.z) * size;
					c.strokeStyle = 'rgba(' + rainRgb[0] + ',' + rainRgb[1] + ',' + rainRgb[2] + ',' + (0.12 + p.z * 0.28).toFixed(3) + ')';
					c.lineWidth = (0.6 + p.z * 0.9) * size;
					c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - lean * L, p.y - L); c.stroke();
				}
				c.lineWidth = 1;
				for (var s = 0; s < splashes.length; s++) {
					var sp = splashes[s], a = (t - sp.t) / 0.4, r = (2 + a * 10) * sp.z * size;
					c.strokeStyle = 'rgba(' + rainRgb[0] + ',' + rainRgb[1] + ',' + rainRgb[2] + ',' + ((1 - a) * 0.5 * sp.z).toFixed(3) + ')';
					c.beginPath(); c.ellipse(sp.x, sp.y, r, r * 0.3, 0, 0, 6.283); c.stroke();
				}
				return;
			}
			for (var j = 0; j < parts.length; j++) {
				var q = parts[j];
				if (!q.pic) { continue; }
				if (kind === 'bubbles') {
					var rb = (3 + 7 * q.r) * (0.55 + q.z * 0.45) * size;
					c.globalAlpha = 0.35 + q.z * 0.55;
					c.drawImage(q.pic, q.x - rb, q.y - rb * (1 + Math.sin(scene.t * 6 + q.ph) * 0.06), rb * 2, rb * 2);
					continue;
				}
				if (kind === 'snow') {
					var r2 = (1.2 + 2.6 * q.z) * size * 2;
					c.globalAlpha = 0.45 + q.z * 0.5;
					c.drawImage(q.pic, q.x - r2, q.y - r2, r2 * 2, r2 * 2);
					continue;
				}
				var sz = (kind === 'leaves' ? 24 : 12) * (0.5 + q.z * 0.6) * size * Math.max(0.7, Math.min(1.4, scene.unit / 160));
				var sx = q.landed ? (Math.abs(Math.cos(q.flip)) * (1 - q.flat) + q.flat) : Math.cos(q.flip);
				c.globalAlpha = q.landed ? Math.max(0, Math.min(1, (q.ttl - q.life) / 1.5)) * 0.95 : 0.65 + q.z * 0.35;
				c.save();
				c.translate(q.x, q.y); c.rotate(q.rot); c.scale(Math.max(0.12, Math.abs(sx)) * (sx < 0 ? -1 : 1), 1);
				c.drawImage(q.pic, -sz, -sz, sz * 2, sz * 2);
				c.restore();
			}
			c.globalAlpha = 1;
		}

		return { update: update, draw: draw, resize: build };
	});
})();
