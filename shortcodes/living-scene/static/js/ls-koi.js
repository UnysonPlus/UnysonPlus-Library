/**
 * Living Scene — creatures: koi.
 *
 * Each koi is a real koi picture (seen from straight above, head on the right) laid on ONE strip of triangles that
 * follows a 24-point spine, drawn in WebGL: the picture bends in one smooth curve, the inner side of a turn compresses
 * and the outer side stretches, with no slices and no seams. Its shadow is the same strip, wider and longer, with a
 * blurred black copy of the picture. Until its picture has loaded (or if it cannot be used) a koi wears a picture drawn
 * in code. The spine follows the head (follow-the-leader); each joint may bend only a little (the head hardly at all),
 * so a koi curves but never folds, and it turns at a fish's pace. The swim wave, which grows towards the tail, is added
 * only to the points that are DRAWN, never fed back into the spine (otherwise the body smears).
 *
 * They wander, keep inside the scene, keep apart, and dart away from the pointer (or come to it), and scatter from a
 * pebble.
 * A picture of your own ("Your own creature", or Koi with a picture) is first turned to lie head-right and trimmed by
 * window.upwLiving.upright (o.head: 'auto' finds the long axis and takes the fuller end as the head).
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
	function picture(url, head) {
		var key = url + (head ? '#' + head : '');
		if (cache[key]) { return cache[key]; }
		var e = { img: new Image(), ok: false };
		e.img.decoding = 'async';
		// The scene's layers go into WebGL, so a picture from another address must allow it (CORS), or it is skipped.
		e.img.crossOrigin = 'anonymous';
		// Decoded before use (off the main thread), so building its texture never waits on the decode.
		e.img.onload = function () {
			var ok = function () {
				if (head && e.img.naturalWidth > 0) {
					try { var u = LS.upright ? LS.upright(e.img, head) : null; if (u) { u.src = key; e.img = u; } } catch (er) {}
				}
				e.ok = e.img.naturalWidth > 0;
			};
			if (e.img.decode) { e.img.decode().then(ok, ok); } else { ok(); }
		};
		e.img.src = url;
		cache[key] = e;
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
			var k = { pic: url ? picture(url, o.picture ? (o.head || 'auto') : '') : null, tex: null, stex: null, own: false, style: style, len: len, x: (0.15 + rnd() * 0.7) * W, y: (0.15 + rnd() * 0.7) * H, a: rnd() * 6.283, v: 0.55 + rnd() * 0.25, turn: 0, phase: rnd() * 6, scare: 0, pts: [], dp: [], patches: [] };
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
					want = k.a + angDiff(k.a, Math.atan2(qy, qx));
					k.scare = 1;
				}
			}
			// A koi turns at a fish's pace, never on the spot.
			var lim = (1.5 + k.scare * 2.5) * dt, da = angDiff(k.a, want);
			k.a += Math.max(-lim, Math.min(lim, da));
			k.scare = Math.max(0, k.scare - dt * 0.6);
			var sp = (k.v + k.scare * 2.6) * k.len * 0.55 * o.speed;
			k.x += Math.cos(k.a) * sp * dt;
			k.y += Math.sin(k.a) * sp * dt;
			k.phase += dt * (2.2 + k.scare * 6) * Math.sqrt(o.speed);
			// The spine follows the head.
			k.pts[0].x = k.x; k.pts[0].y = k.y;
			// Each joint may bend only a little against the one before (the head and the front hardly at all), so the bend
			// stays wider than the body and the inner side never folds.
			var seg = k.len / (N - 1), pa = k.a + Math.PI;
			for (var j = 1; j < N; j++) {
				var p = k.pts[j], q = k.pts[j - 1], ja = Math.atan2(p.y - q.y, p.x - q.x);
				var mx = j < 6 ? 0.015 : (j < 12 ? 0.05 : 0.085), jd = angDiff(pa, ja);
				if (jd > mx) { ja = pa + mx; } else if (jd < -mx) { ja = pa - mx; }
				p.x = q.x + Math.cos(ja) * seg; p.y = q.y + Math.sin(ja) * seg; pa = ja;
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

		function drawKoi(c, k) {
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

		// ---- WebGL: the strips -------------------------------------------------------------------------------------
		var gl = scene.gl, G = gl.__lsKoi;
		var KVS = 'attribute vec4 q;uniform vec2 R;varying vec2 uv;void main(){uv=q.zw;gl_Position=vec4(q.x/R.x*2.-1.,1.-q.y/R.y*2.,0.,1.);}';
		var KFS = 'precision mediump float;varying vec2 uv;uniform sampler2D S;uniform float uA,uSh;uniform vec3 uT;' +
			'void main(){vec4 c=texture2D(S,uv);' +
			'if(uSh>0.){gl_FragColor=vec4(0.,0.,0.,c.a*uSh);return;}' +
			'gl_FragColor=vec4(mix(c.rgb,uT*c.a,.2),c.a)*uA;}';
		if (!G) {
			var sh = function (type, src) { var x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return gl.getShaderParameter(x, gl.COMPILE_STATUS) ? x : null; };
			var v = sh(gl.VERTEX_SHADER, KVS), f = sh(gl.FRAGMENT_SHADER, KFS);
			if (v && f) {
				var pr = gl.createProgram();
				gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr);
				if (gl.getProgramParameter(pr, gl.LINK_STATUS)) {
					G = gl.__lsKoi = { pr: pr, q: gl.getAttribLocation(pr, 'q'), R: gl.getUniformLocation(pr, 'R'), A: gl.getUniformLocation(pr, 'uA'),
						Sh: gl.getUniformLocation(pr, 'uSh'), T: gl.getUniformLocation(pr, 'uT'), S: gl.getUniformLocation(pr, 'S'), buf: gl.createBuffer(), sprites: {} };
				}
			}
		}
		// A picture into a power-of-two texture with mipmaps (crisp when small), premultiplied for clean edges.
		var SM = 0.1, SV = 0.25;
		function texOf(src) {
			var c = document.createElement('canvas'); c.width = 512; c.height = 256;
			c.getContext('2d').drawImage(src, 0, 0, 512, 256);
			var t = gl.createTexture();
			gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, t);
			gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
			gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
			gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
			gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
			gl.generateMipmap(gl.TEXTURE_2D);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			return t;
		}
		// The shadow picture: the outline, blurred, inside a margin so the blur has room.
		function shadowOf(src) {
			var c = document.createElement('canvas'); c.width = 512; c.height = 256;
			var x = c.getContext('2d');
			if ('filter' in x) { x.filter = 'blur(7px)'; }
			x.drawImage(src, 512 * SM, 256 * SV, 512 * (1 - 2 * SM), 256 * (1 - 2 * SV));
			if ('filter' in x) { x.filter = 'none'; }
			x.globalCompositeOperation = 'source-in'; x.fillStyle = '#000'; x.fillRect(0, 0, 512, 256);
			return texOf(c);
		}
		// The koi drawn in code, straight, as a picture of the same shape: worn until a real picture is ready.
		function sprite(k) {
			var key = k.style.base + k.style.spots.join('');
			if (G.sprites[key]) { return G.sprites[key]; }
			var c = document.createElement('canvas'); c.width = 512; c.height = 256;
			var L = 400, saveDp = k.dp, saveLen = k.len;
			k.len = L; k.dp = [];
			for (var i = 0; i < N; i++) { k.dp.push({ x: 490 - i * (L * 0.8) / (N - 1), y: 128 }); }
			drawKoi(c.getContext('2d'), k);
			k.dp = saveDp; k.len = saveLen;
			G.sprites[key] = { tex: texOf(c), stex: shadowOf(c) };
			return G.sprites[key];
		}
		function wear(k) {
			if (k.own) { return; }
			if (k.pic && k.pic.ok) {
				// One texture per picture for the whole page, and at most one new one a frame (each is a texture, mipmaps
				// and a blurred shadow): a pond of koi upgrading at once was one long stall.
				// (Kept per WebGL context: two scenes on a page cannot share textures.)
				var P = k.pic, own = G.pics || (G.pics = {}), T = own[P.img.src];
				if (!T && performance.now() - (G.lastBuild || 0) > 50) {
					try { T = own[P.img.src] = { tex: texOf(P.img), stex: shadowOf(P.img) }; G.lastBuild = performance.now(); } catch (e) { k.pic = null; }
				}
				if (T) { k.tex = T.tex; k.stex = T.stex; k.own = true; k.hh = k.len * P.img.naturalHeight / P.img.naturalWidth / 2; return; }
			}
			if (!k.tex) { var sp = sprite(k); k.tex = sp.tex; k.stex = sp.stex; k.hh = k.len * 0.25; }
		}

		// Two points per spine point, one either side; the shadow's strip is wider and longer for its blurred margin.
		var strip = new Float32Array((N + 2) * 8);
		function mesh(k, wide) {
			var P = k.dp, hh = k.hh * (wide ? 1 / (1 - 2 * SV) : 1), e = wide ? k.len * SM / (1 - 2 * SM) : 0, n = 0;
			function put(x, y, tx, ty, u) {
				var l = Math.sqrt(tx * tx + ty * ty) || 1, nx = ty / l * hh, ny = -tx / l * hh;
				strip[n] = x + nx; strip[n + 1] = y + ny; strip[n + 2] = u; strip[n + 3] = 0;
				strip[n + 4] = x - nx; strip[n + 5] = y - ny; strip[n + 6] = u; strip[n + 7] = 1;
				n += 8;
			}
			var t0x = P[0].x - P[1].x, t0y = P[0].y - P[1].y, l0 = Math.sqrt(t0x * t0x + t0y * t0y) || 1;
			var tnx = P[N - 2].x - P[N - 1].x, tny = P[N - 2].y - P[N - 1].y, ln = Math.sqrt(tnx * tnx + tny * tny) || 1;
			if (wide) { put(P[0].x + t0x / l0 * e, P[0].y + t0y / l0 * e, t0x, t0y, 1); }
			for (var i = 0; i < N; i++) {
				var a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)], s = i / (N - 1);
				put(P[i].x, P[i].y, a.x - b.x, a.y - b.y, wide ? 1 - SM - s * (1 - 2 * SM) : 1 - s);
			}
			if (wide) { put(P[N - 1].x - tnx / ln * e, P[N - 1].y - tny / ln * e, tnx, tny, 0); }
			return n / 4;
		}
		var tint = (function (h) { var m = /^#?([0-9a-f]{6})$/i.exec(h || ''), v = m ? parseInt(m[1], 16) : 0x1e5b57; return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255]; })(scene.cfg.tint);

		var api = {
			update: function (dt) { for (var i = 0; i < fish.length; i++) { steer(fish[i], dt); } },
			resize: function () {
				// Keep every koi inside a scene that got smaller.
				for (var i = 0; i < fish.length; i++) {
					var k = fish[i];
					k.x = Math.min(Math.max(k.x, 0), scene.W); k.y = Math.min(Math.max(k.y, 0), scene.H);
				}
			}
		};
		if (G) {
			api.drawGL = function (g, shadow) {
				g.useProgram(G.pr);
				g.uniform2f(G.R, scene.W, scene.H);
				g.uniform1f(G.A, 1 - o.depth * 0.35);
				g.uniform1f(G.Sh, shadow ? 0.85 : 0);
				g.uniform3f(G.T, tint[0], tint[1], tint[2]);
				g.uniform1i(G.S, 4);
				g.activeTexture(g.TEXTURE4);
				g.bindBuffer(g.ARRAY_BUFFER, G.buf);
				g.enableVertexAttribArray(G.q);
				g.vertexAttribPointer(G.q, 4, g.FLOAT, false, 0, 0);
				g.enable(g.BLEND);
				g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
				for (var i = 0; i < fish.length; i++) {
					var k = fish[i];
					wear(k);
					var cnt = mesh(k, shadow);
					g.bindTexture(g.TEXTURE_2D, shadow ? k.stex : k.tex);
					g.bufferData(g.ARRAY_BUFFER, strip.subarray(0, cnt * 4), g.DYNAMIC_DRAW);
					g.drawArrays(g.TRIANGLE_STRIP, 0, cnt);
				}
				g.disable(g.BLEND);
			};
		} else {
			// No WebGL program: the koi drawn in code, in the scene's 2D layers.
			api.draw = function (c) {
				c.globalAlpha = 1 - o.depth * 0.35;
				for (var i = 0; i < fish.length; i++) { drawKoi(c, fish[i]); }
				c.globalAlpha = 1;
			};
			api.shadow = function (c) {
				c.fillStyle = 'rgba(0,0,0,.85)';
				for (var i = 0; i < fish.length; i++) { bodyPath(c, fish[i], outline(fish[i])); c.fill(); tail(c, fish[i]); }
			};
		}
		return api;
	});
})();
