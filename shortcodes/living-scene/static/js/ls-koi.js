/**
 * Living Scene — creatures: koi.
 *
 * Each koi is a real koi picture (seen from straight above, head on the right) drawn in thin slices along a
 * 24-point spine, so the picture itself bends and the tail sweeps. Until its picture has loaded (or if it cannot load)
 * a koi is drawn instead. Each koi has a spine that follows its head (follow-the-leader), so it bends round every turn. The swim
 * wave, which grows towards the tail, is added only to the points that are DRAWN, never fed back into the spine
 * (otherwise the body smears). The body is an outline round the drawn spine with a width profile (round head,
 * widest at the shoulders, a thin tail stem), patches clipped to it, pectoral fins and a forked tail that swing with
 * the stroke, and a darker shadow drawn into the scene's shadow layer.
 *
 * They wander, keep inside the scene, keep apart, and dart away from the pointer (or come to it), and scatter from a
 * pebble.
 */
(function () {
	'use strict';
	var LS = window.upwLiving;
	if (!LS || !LS.define) { return; }

	var N = 24;
	var CFG = window.upwLivingCfg || {};
	var IMG = (CFG.base || '').replace(/js\/?$/, 'img/koi/');
	// The pictures for each colour set, in the order the koi take them.
	var PICS = {
		mixed: ['kohaku', 'showa', 'yamabuki', 'sanke', 'kohaku2', 'showa2', 'sanke2', 'kohaku3'],
		red: ['kohaku', 'kohaku2', 'kohaku3'],
		gold: ['yamabuki'],
		white: ['kohaku3', 'sanke', 'sanke2']
	};
	var cache = {};
	// One picture per file for the whole page, with its dark copy for the shadow.
	function picture(url) {
		if (cache[url]) { return cache[url]; }
		var e = { img: new Image(), ok: false, dark: null };
		e.img.decoding = 'async';
		// The scene's layers go into WebGL, so a picture from another address must allow it (CORS), or it is skipped.
		e.img.crossOrigin = 'anonymous';
		e.img.onload = function () {
			var c = document.createElement('canvas');
			c.width = e.img.naturalWidth; c.height = e.img.naturalHeight;
			var x = c.getContext('2d');
			x.drawImage(e.img, 0, 0);
			x.globalCompositeOperation = 'source-in';
			x.fillStyle = '#000';
			x.fillRect(0, 0, c.width, c.height);
			e.dark = c;
			e.ok = e.img.naturalWidth > 0;
		};
		e.img.src = url;
		cache[url] = e;
		return e;
	}
	var STYLES = {
		kohaku: { base: '#f3efe7', belly: '#e6ded2', spots: ['#d8442b'], fins: 'rgba(245,240,232,.72)' },
		showa: { base: '#1d1c1e', belly: '#2a2829', spots: ['#d34a2a', '#f1ece3'], fins: 'rgba(40,38,40,.66)' },
		yamabuki: { base: '#eeb43a', belly: '#f4cc63', spots: ['#f7dc86'], fins: 'rgba(246,206,110,.68)' },
		ochiba: { base: '#e9e3d6', belly: '#d9cfbd', spots: ['#9a8a74', '#c9692e'], fins: 'rgba(220,210,190,.68)' },
		hi: { base: '#ee7a2c', belly: '#f39a4e', spots: ['#f6efe4'], fins: 'rgba(244,150,80,.68)' },
		tancho: { base: '#f5f2ec', belly: '#ebe4d8', spots: [], fins: 'rgba(245,240,232,.72)', crown: '#d6372a' },
		ogon: { base: '#e3a72c', belly: '#f0c457', spots: ['#f3d27a'], fins: 'rgba(240,196,90,.68)' },
		utsuri: { base: '#f1eee8', belly: '#e2dbd0', spots: ['#1c1b1d'], fins: 'rgba(235,232,226,.7)' },
		bekko: { base: '#f4f1eb', belly: '#e7e1d6', spots: ['#232224'], fins: 'rgba(240,236,228,.7)' }
	};
	var SETS = {
		mixed: ['kohaku', 'showa', 'yamabuki', 'ochiba', 'hi', 'tancho'],
		red: ['kohaku', 'hi', 'tancho', 'kohaku'],
		gold: ['yamabuki', 'ogon', 'yamabuki'],
		white: ['utsuri', 'bekko', 'utsuri']
	};

	// Body width along the spine, 0 head .. 1 tail.
	function width(s) { return s < 0.22 ? 0.5 + 2.2 * s - 3.5 * s * s : Math.max(0.03, 0.62 * Math.pow(1 - (s - 0.22) / 0.78, 1.25)); }
	function angDiff(a, b) { return Math.atan2(Math.sin(b - a), Math.cos(b - a)); }

	LS.define('koi', function (scene, o) {
		var rnd = scene.rand;
		var fish = [];
		var set = SETS[o.colours] || SETS.mixed;
		var pics = PICS[o.colours] || PICS.mixed;

		function make(i) {
			var W = scene.W, H = scene.H;
			var style = STYLES[set[i % set.length]];
			var len = Math.max(80, Math.min(W, H * 1.6) * 0.19) * o.size * (0.8 + rnd() * 0.3);
			var url = o.picture ? o.picture : (IMG ? IMG + pics[i % pics.length] + '.webp' + (CFG.ver ? '?ver=' + encodeURIComponent(CFG.ver) : '') : '');
			var k = { pic: url ? picture(url) : null, style: style, len: len, x: (0.15 + rnd() * 0.7) * W, y: (0.15 + rnd() * 0.7) * H, a: rnd() * 6.283, v: 0.55 + rnd() * 0.25, turn: 0, phase: rnd() * 6, scare: 0, pts: [], dp: [], patches: [] };
			for (var j = 0; j < N; j++) {
				k.pts.push({ x: k.x - Math.cos(k.a) * j * len / (N - 1), y: k.y - Math.sin(k.a) * j * len / (N - 1) });
				k.dp.push({ x: k.pts[j].x, y: k.pts[j].y });
			}
			var n = style.spots.length ? (style === STYLES.yamabuki || style === STYLES.ogon ? 3 : 6) : 0;
			for (var p = 0; p < n; p++) {
				k.patches.push({ s: 0.05 + rnd() * 0.7, o: (rnd() - 0.5) * 1.2, r: (0.07 + rnd() * 0.09) * len, c: style.spots[p % style.spots.length] });
			}
			return k;
		}

		function build() {
			var count = scene.mobile ? Math.max(1, Math.ceil(o.count * 0.6)) : o.count;
			fish = [];
			for (var i = 0; i < count; i++) { fish.push(make(i)); }
		}
		build();

		function steer(k, dt) {
			var W = scene.W, H = scene.H, ptr = scene.pointer, react = (scene.cfg.pointer || {}).reaction || 'flee';
			k.turn += (rnd() * 2 - 1) * dt * 1.4;
			k.turn *= 0.96;
			var want = k.a + k.turn * dt * 2;
			// Keep inside: turn towards the middle more firmly the closer the edge.
			var m = Math.min(W, H) * 0.14;
			var ex = k.x < m ? (m - k.x) / m : (k.x > W - m ? -(k.x - (W - m)) / m : 0);
			var ey = k.y < m ? (m - k.y) / m : (k.y > H - m ? -(k.y - (H - m)) / m : 0);
			if (ex || ey) {
				var home = Math.atan2(H / 2 - k.y, W / 2 - k.x);
				want = k.a + angDiff(k.a, home) * Math.min(0.12, (Math.abs(ex) + Math.abs(ey)) * 0.1);
			}
			// Keep apart.
			for (var i = 0; i < fish.length; i++) {
				var f = fish[i];
				if (f === k) { continue; }
				var dx = k.x - f.x, dy = k.y - f.y, d = Math.sqrt(dx * dx + dy * dy);
				var r = (k.len + f.len) * 0.45;
				if (d < r && d > 0) { want += angDiff(k.a, Math.atan2(dy, dx)) * 0.05 * (1 - d / r); }
			}
			// The pointer.
			if (ptr.on && react !== 'ignore') {
				var px = k.x - ptr.x, py = k.y - ptr.y, pd = Math.sqrt(px * px + py * py), R = k.len * 1.3 + 70;
				if (react === 'flee' && pd < R) {
					want = k.a + angDiff(k.a, Math.atan2(py, px)) * 0.35;
					k.scare = Math.min(1, k.scare + dt * 6);
				} else if (react === 'follow' && pd > k.len * 0.5 && pd < Math.max(W, H)) {
					want = k.a + angDiff(k.a, Math.atan2(-py, -px)) * 0.05;
				}
			}
			// A pebble scatters every koi near it.
			for (var b = 0; b < scene.pebbles.length; b++) {
				var pb = scene.pebbles[b], qx = k.x - pb.x, qy = k.y - pb.y;
				if (qx * qx + qy * qy < Math.pow(k.len * 2.6 + 120, 2)) {
					k.a += angDiff(k.a, Math.atan2(qy, qx)) * 0.7;
					want = k.a;
					k.scare = 1;
				}
			}
			k.a = want;
			k.scare = Math.max(0, k.scare - dt * 0.6);
			var sp = (k.v + k.scare * 2.6) * k.len * 0.55 * o.speed;
			k.x += Math.cos(k.a) * sp * dt;
			k.y += Math.sin(k.a) * sp * dt;
			k.phase += dt * (2.2 + k.scare * 6) * Math.sqrt(o.speed);
			// The spine follows the head.
			k.pts[0].x = k.x; k.pts[0].y = k.y;
			var seg = k.len / (N - 1);
			for (var j = 1; j < N; j++) {
				var p = k.pts[j], q = k.pts[j - 1], ddx = p.x - q.x, ddy = p.y - q.y, dd = Math.sqrt(ddx * ddx + ddy * ddy) || 1;
				p.x = q.x + ddx / dd * seg; p.y = q.y + ddy / dd * seg;
			}
			// What is drawn: the spine plus the swim wave, growing towards the tail (never fed back into the spine).
			for (var n = 0; n < N; n++) {
				var s = n / (N - 1), pp = k.pts[n], nx = k.pts[Math.min(n + 1, N - 1)], pv = k.pts[Math.max(n - 1, 0)];
				var tx = nx.x - pv.x, ty = nx.y - pv.y, td = Math.sqrt(tx * tx + ty * ty) || 1;
				var wag = Math.sin(k.phase - n * 0.3) * k.len * 0.035 * (0.06 + s * s * 1.45) * (1 + k.scare * 0.6);
				k.dp[n].x = pp.x - ty / td * wag; k.dp[n].y = pp.y + tx / td * wag;
			}
		}

		function outline(k) {
			var L = [], R = [];
			for (var i = 0; i < N; i++) {
				var p = k.dp[i], q = k.dp[Math.min(i + 1, N - 1)], o2 = k.dp[Math.max(i - 1, 0)];
				var dx = q.x - o2.x, dy = q.y - o2.y, d = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / d, ny = dx / d;
				var w = width(i / (N - 1)) * k.len * 0.19;
				L.push([p.x + nx * w, p.y + ny * w]); R.push([p.x - nx * w, p.y - ny * w]);
			}
			return { L: L, R: R };
		}

		function bodyPath(c, k, ol) {
			var h = k.dp[0], n = k.dp[1], a = Math.atan2(h.y - n.y, h.x - n.x), w = width(0) * k.len * 0.19;
			c.beginPath();
			c.moveTo(ol.L[0][0], ol.L[0][1]);
			for (var i = 1; i < N; i++) { c.lineTo(ol.L[i][0], ol.L[i][1]); }
			for (var j = N - 1; j >= 0; j--) { c.lineTo(ol.R[j][0], ol.R[j][1]); }
			c.arc(h.x, h.y, w, a + Math.PI / 2, a - Math.PI / 2, true);
			c.closePath();
		}

		function tail(c, k) {
			var t = k.dp[N - 1], u = k.dp[N - 3], a = Math.atan2(t.y - u.y, t.x - u.x), f = Math.sin(k.phase * 1.3) * 0.35, L = k.len;
			c.save(); c.translate(t.x, t.y); c.rotate(a + f);
			c.beginPath(); c.moveTo(-L * 0.03, 0);
			c.quadraticCurveTo(L * 0.14, -L * 0.02, L * 0.2, -L * 0.13); c.quadraticCurveTo(L * 0.12, -L * 0.01, L * 0.13, 0);
			c.quadraticCurveTo(L * 0.12, L * 0.01, L * 0.2, L * 0.13); c.quadraticCurveTo(L * 0.14, L * 0.02, -L * 0.03, 0);
			c.fill(); c.restore();
		}

		function fins(c, k) {
			c.fillStyle = k.style.fins;
			tail(c, k);
			var p = k.dp[3], q = k.dp[2], b = Math.atan2(p.y - q.y, p.x - q.x), sw = Math.sin(k.phase) * 0.3;
			for (var side = -1; side <= 1; side += 2) {
				c.save(); c.translate(p.x, p.y); c.rotate(b + side * (1.15 + sw * side));
				c.beginPath(); c.ellipse(k.len * 0.07, 0, k.len * 0.085, k.len * 0.035, 0, 0, 6.283); c.fill(); c.restore();
			}
		}

		// One slice of the picture per spine segment, turned to its segment, overlapping the next a little.
		function slices(c, k, img) {
			var w = k.pic.img.naturalWidth, h = k.pic.img.naturalHeight, sw = w / (N - 1), dh = h * k.len / w;
			for (var i = 0; i < N - 1; i++) {
				var p = k.dp[i], q = k.dp[i + 1], dx = p.x - q.x, dy = p.y - q.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
				var sx = Math.max(0, w - (i + 1) * sw - 1);
				c.save(); c.translate(p.x, p.y); c.rotate(Math.atan2(dy, dx));
				c.drawImage(img, sx, 0, Math.min(sw + 2, w - sx), h, -d - 1, -dh / 2, d + 2.2, dh);
				c.restore();
			}
		}

		function drawKoi(c, k) {
			if (k.pic && k.pic.ok) { slices(c, k, k.pic.img); return; }
			var ol = outline(k);
			fins(c, k);
			bodyPath(c, k, ol);
			var h = k.dp[0], t = k.dp[N - 1];
			var g = c.createLinearGradient(h.x, h.y, t.x, t.y);
			g.addColorStop(0, k.style.base); g.addColorStop(1, k.style.belly);
			c.fillStyle = g; c.fill();
			c.save(); c.clip();
			for (var i = 0; i < k.patches.length; i++) {
				var s = k.patches[i], ix = Math.round(s.s * (N - 1)), p = k.dp[ix], q = k.dp[Math.min(ix + 1, N - 1)];
				var dx = q.x - p.x, dy = q.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || 1, w = width(s.s) * k.len * 0.19;
				c.fillStyle = s.c; c.beginPath(); c.arc(p.x - dy / d * w * s.o, p.y + dx / d * w * s.o, s.r, 0, 6.283); c.fill();
			}
			if (k.style.crown) {
				c.fillStyle = k.style.crown; c.beginPath(); c.arc(k.dp[1].x, k.dp[1].y, k.len * 0.06, 0, 6.283); c.fill();
			}
			// A soft highlight down the back.
			c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = k.len * 0.05;
			c.beginPath(); c.moveTo(k.dp[1].x, k.dp[1].y);
			for (var j = 2; j < N - 4; j++) { c.lineTo(k.dp[j].x, k.dp[j].y); }
			c.stroke();
			c.restore();
			bodyPath(c, k, ol);
			c.strokeStyle = 'rgba(0,0,0,.14)'; c.lineWidth = 1.2; c.stroke();
			var a = Math.atan2(h.y - k.dp[1].y, h.x - k.dp[1].x), e = k.len * 0.055;
			c.fillStyle = 'rgba(20,16,14,.7)';
			for (var sd = -1; sd <= 1; sd += 2) { c.beginPath(); c.arc(h.x + Math.cos(a + sd * 1.1) * e, h.y + Math.sin(a + sd * 1.1) * e, k.len * 0.01, 0, 6.283); c.fill(); }
		}

		return {
			update: function (dt) { for (var i = 0; i < fish.length; i++) { steer(fish[i], dt); } },
			draw: function (c) {
				c.globalAlpha = 1 - o.depth * 0.35;
				for (var i = 0; i < fish.length; i++) { drawKoi(c, fish[i]); }
				c.globalAlpha = 1;
			},
			shadow: function (c) {
				c.fillStyle = 'rgba(0,0,0,.85)';
				for (var i = 0; i < fish.length; i++) {
					var k = fish[i];
					if (k.pic && k.pic.ok) { c.globalAlpha = 0.85; slices(c, k, k.pic.dark); c.globalAlpha = 1; continue; }
					bodyPath(c, k, outline(k)); c.fill();
					tail(c, k);
				}
			},
			resize: function () {
				// Keep every koi inside a scene that got smaller.
				for (var i = 0; i < fish.length; i++) {
					var k = fish[i];
					k.x = Math.min(Math.max(k.x, 0), scene.W); k.y = Math.min(Math.max(k.y, 0), scene.H);
				}
			}
		};
	});
})();
