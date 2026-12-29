/**
 * Seat Map, the room in 3D (roadmap 15c; the looks, 15d). Loaded by seat-map.js only when a room is wanted and near the screen.
 *
 * Builds the room from the same plan the 2D map draws (FW_Shop_Seats::map()): a raked, curved stalls, any further
 * section as a balcony above and behind it, a stage with a backdrop and curtains that part. The seats are ONE
 * InstancedMesh, coloured per seat (band colour when free, dark when taken), so three hundred cost one draw call.
 * Clicking a seat picks it through the 2D plan (which owns the selection, the limits and the cart) and flies the camera
 * to that seat's eye height, so the visitor sees the stage from there. The 2D plan stays under it and remains the
 * accessible way to book; the canvas is a picture with a label.
 *
 *   var room = new UPWSeats3D(host, { map, t, three, assets, backdrop, curtains, curve, fly, reduced, colours,
 *                                    look: theatre|cinema|hall, seats: band|velvet, light: lit|flat, chandelier, boxes,
 *                                    finish: simple|rich, view: close|house, curtainStart: part|closed,
 *                                    state(id) -> {state, picked}, onPick(id) -> bool picked });
 *
 * The Rich finish (1.0.5) adds photo-scanned fabric, wood and carpet (CC0, static/img/room/), gilt with relief, soft
 * shadows, lamps with halos and a bloom pass, a carved proscenium, and curtains that can wait closed under a follow
 * spot. The light count never changes after start-up (a change would recompile every shader): lights are dimmed, the
 * meshes round them are hidden.
 *   room.sync();         // recolour every seat from state()
 *   room.flyTo(id);      // camera to that seat
 *   room.overview();     // camera back
 *   room.setMap(map);    // another performance
 */
(function () {
	'use strict';

	var P = 0.56;      // seat pitch, metres
	var ROW = 0.95;    // row depth
	var EYE = 1.12;    // seated eye height above the tread
	var STAGE_H = 1.05;

	// The looks (roadmap 15d): each has its own room, light and materials; the owner's colours still win.
	var LOOKS = {
		theatre: { wall: '#24161b', curtain: '#7a0f1a', trim: '#c9a24a', floor: '#4a1d24', tread: '#3a1b20', stage: '#5a3b26',
			d0: 3.4, rake: 0.14, straight: false, sky: 0xffe7cf, ground: 0x1a0c10, hemi: 0.55, env: 0.32, bg: 0.55, lamp: 0xffd9a0, exposure: 1.05 },
		cinema: { wall: '#16181e', curtain: '#3b1c24', trim: '#8c929e', floor: '#1c1f26', tread: '#22252d', stage: '#111318',
			d0: 5.6, rake: 0.34, straight: true, sky: 0xd3ddff, ground: 0x07080b, hemi: 0.42, env: 0.16, bg: 0.6, lamp: 0x9cc0ff, exposure: 1.1 },
		hall: { wall: '#d9cfc0', curtain: '#4d5a66', trim: '#b8995f', floor: '#8b6b4a', tread: '#7a5d40', stage: '#6e5236',
			d0: 3.2, rake: 0, straight: true, sky: 0xfff6e6, ground: 0x6b5944, hemi: 1.0, env: 0.4, bg: 0.82, lamp: 0xfff0d2, exposure: 1.0 }
	};

	var threeP = null;
	function loadThree(url, progress) {
		if (window.UPW_SEATS_THREE) { return Promise.resolve(window.UPW_SEATS_THREE); }
		if (threeP) { return threeP; }
		function tag(src) {
			return new Promise(function (res, rej) {
				var s = document.createElement('script');
				s.src = src;
				s.async = true;
				s.onload = function () { window.UPW_SEATS_THREE ? res(window.UPW_SEATS_THREE) : rej(new Error('three')); };
				s.onerror = function () { rej(new Error('three')); };
				document.head.appendChild(s);
			});
		}
		// Fetch with progress where the browser allows it, then run the same file through a script tag (cached).
		threeP = fetch(url, { credentials: 'same-origin' }).then(function (r) {
			if (!r.ok || !r.body || !r.body.getReader) { return tag(url); }
			var total = +r.headers.get('Content-Length') || 0, got = 0, reader = r.body.getReader();
			function pump() {
				return reader.read().then(function (c) {
					if (c.done) { return null; }
					got += c.value.length;
					if (total && progress) { progress(got / total); }
					return pump();
				});
			}
			return pump().then(function () { return tag(url); });
		}).catch(function () { return tag(url); });
		threeP.catch(function () { threeP = null; });
		return threeP;
	}

	function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

	function Room(host, o) {
		this.host = host;
		this.o = o;
		this.t = o.t || {};
		this.ready = false;
		this.dirty = true;
		this.anims = [];
		this.yaw = 0;
		this.pitch = 0;
		this.mode = 'room';
		this.visible = true;
		this.lookName = LOOKS[o.look] ? o.look : 'theatre';
		this.lk = LOOKS[this.lookName];
		this.rich = o.finish === 'rich';
		this.flat = o.light === 'flat' && !this.rich;
		this.loads = [];
		this.open = 0;     // the curtains: 0 closed, 1 open
		var self = this;
		host.classList.add('is-loading');
		this.bar = host.querySelector('[data-room-bar]');
		var share = this.rich ? 0.5 : 0.7;
		loadThree(o.three, function (f) { self.progress(f * share); }).then(function (lib) {
			self.progress(share + 0.03);
			return self.build(lib);
		}).then(function () {
			self.progress(1);
			host.classList.remove('is-loading');
			host.classList.add('is-ready');
			self.ready = true;
			if (o.curtainStart !== 'closed') { self.openCurtains(); }
			if (o.onReady) { o.onReady(self); }
		}).catch(function (e) {
			host.classList.remove('is-loading');
			host.classList.add('is-failed');
			if (o.onFail) { o.onFail(e); }
		});
	}

	Room.prototype.progress = function (f) {
		if (this.bar) { this.bar.style.transform = 'scaleX(' + Math.max(0.04, Math.min(1, f)).toFixed(3) + ')'; }
	};

	/* ------------------------------------------------------------------ Build */

	/** A material in the room's light: standard and lit, or flat-shaded and matte for the painted look. */
	Room.prototype.mat = function (p) {
		if (this.flat) { p.flatShading = true; p.roughness = 1; p.metalness = 0; }
		return new this.T.MeshStandardMaterial(p);
	};

	/** The owner's colour when set, else the look's own. */
	Room.prototype.hue = function (k) { var c = this.o.colours || {}; return new this.T.Color(c[k] || this.lk[k]); };

	/* ------------------------------------------------------------------ Rich finish: materials, glow, bloom */

	/** A warm, mostly dark room for reflections: gilt and brass pick up the stage and the house lights. */
	Room.prototype.warmRoom = function () {
		var T = this.T, es = new T.Scene(), cool = this.lookName !== 'theatre';
		es.add(new T.Mesh(new T.BoxGeometry(40, 20, 40), new T.MeshBasicMaterial({ color: cool ? 0x14161c : 0x1c100c, side: T.BackSide })));
		[[0, 9.5, 2, 16, 0.4, 10, cool ? 0xd8e0ff : 0xffd39c], [-15, 5, 6, 0.4, 5, 22, 0x9a5432], [15, 5, 6, 0.4, 5, 22, 0x9a5432], [0, 4, -19, 18, 6, 0.4, 0xffe6bc], [0, 1, 18, 26, 3, 0.4, 0x5a2a1c]].forEach(function (p) {
			var m = new T.Mesh(new T.BoxGeometry(p[3], p[4], p[5]), new T.MeshBasicMaterial({ color: p[6] }));
			m.position.set(p[0], p[1], p[2]);
			es.add(m);
		});
		return es;
	};

	/** Load one file, counted by the preloader. A failed file resolves too: the room opens without it. */
	Room.prototype.fetchTex = function (url, srgb, rx, ry) {
		var T = this.T, self = this, tex, done;
		this.loads.push(new Promise(function (res) { done = res; }));
		tex = new T.TextureLoader().load(url, function () {
			// Copies made for other surfaces share the picture: tell them it is here.
			(self.pend || []).forEach(function (pc) { if (pc[0] === tex) { pc[1].needsUpdate = true; } });
			done();
			self.dirty = true;
		}, undefined, function () { done(); });
		tex.wrapS = tex.wrapT = T.RepeatWrapping;
		tex.repeat.set(rx, ry);
		tex.anisotropy = this.aniso || 4;
		if (srgb) { tex.colorSpace = T.SRGBColorSpace; }
		return tex;
	};

	/** A photo-scanned material's maps (colour, relief, roughness), repeated rx × ry over the surface's UVs. */
	Room.prototype.photo = function (name, rx, ry, noMap) {
		var base = this.o.assets + name, o = {
			normalMap: this.fetchTex(base + '-nor.jpg', false, rx, ry),
			roughnessMap: this.fetchTex(base + '-rough.jpg', false, rx, ry)
		};
		if (!noMap) { o.map = this.fetchTex(base + '-diff.jpg', true, rx, ry); }
		return o;
	};

	/** The fabric's weave without its own colour, so the seat's (or the curtain's) colour shows through. */
	Room.prototype.pale = function (mat, name, rx, ry) {
		var T = this.T, self = this, done, img = new Image();
		this.loads.push(new Promise(function (res) { done = res; }));
		img.crossOrigin = 'anonymous';
		img.onload = function () {
			try {
				var c = document.createElement('canvas'), w = 512, h = Math.round(512 * img.height / img.width);
				c.width = w;
				c.height = h;
				var g = c.getContext('2d');
				g.drawImage(img, 0, 0, w, h);
				var d = g.getImageData(0, 0, w, h), p = d.data, i, sum = 0;
				for (i = 0; i < p.length; i += 4) { sum += p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11; }
				var mean = sum / (p.length / 4) || 1;
				for (i = 0; i < p.length; i += 4) { var v = Math.min(255, 220 * Math.pow((p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) / mean, 0.8)); p[i] = p[i + 1] = p[i + 2] = v; }
				g.putImageData(d, 0, 0);
				var t = new T.CanvasTexture(c);
				t.colorSpace = T.SRGBColorSpace;
				t.wrapS = t.wrapT = T.RepeatWrapping;
				t.repeat.set(rx, ry);
				t.anisotropy = self.aniso || 4;
				mat.map = t;
				mat.needsUpdate = true;
				(mat.upwCopies || []).forEach(function (cp) { var tt = t.clone(); tt.repeat.set(cp[1], cp[2]); tt.needsUpdate = true; cp[0].map = tt; cp[0].needsUpdate = true; });
			} catch (e) { /* a picture from another address: keep the plain colour */ }
			done();
		};
		img.onerror = function () { done(); };
		img.src = this.o.assets + name + '-diff.jpg';
	};

	/** A texture painted in code. */
	Room.prototype.paint = function (w, h, draw, rx, ry, linear) {
		var T = this.T, c = document.createElement('canvas');
		c.width = w;
		c.height = h;
		draw(c.getContext('2d'), w, h);
		var t = new T.CanvasTexture(c);
		if (!linear) { t.colorSpace = T.SRGBColorSpace; }
		t.anisotropy = this.aniso || 4;
		if (rx) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry || rx); }
		return t;
	};

	function rand(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
	function grain(g, w, h, amt, seed) {
		var d = g.getImageData(0, 0, w, h), p = d.data, r = rand(seed || 7);
		for (var i = 0; i < p.length; i += 4) { var n = (r() - 0.5) * amt; p[i] += n; p[i + 1] += n; p[i + 2] += n; }
		g.putImageData(d, 0, 0);
	}

	/** The rich materials, made once: carpet, wall silk, wood, boards, gilt with relief, velvet. */
	Room.prototype.richMats = function () {
		if (this.R) { return this.R; }
		var T = this.T, look = this.lookName, self = this, c = this.o.colours || {}, R = rand(4242);
		var std = function (o) { return new T.MeshStandardMaterial(Object.assign({ color: 0xffffff, roughness: 0.85, metalness: 0 }, o)); };
		var gold = new T.Color(c.trim || '#c0913f');
		var giltT = this.paint(256, 256, function (g, w, h) { // gold leaf: warm, uneven, a little worn
			g.fillStyle = '#' + gold.getHexString(); g.fillRect(0, 0, w, h);
			for (var i = 0; i < 340; i++) { g.fillStyle = 'rgba(' + (R() > 0.5 ? '255,226,160' : '84,54,18') + ',' + (R() * 0.25) + ')'; var s = 2 + R() * 12; g.fillRect(R() * w, R() * h, s, s * 0.45); }
			grain(g, w, h, 34, 13);
		}, 1, 1);
		var ornT = this.paint(256, 256, function (g, w, h) { // raised scrollwork, a bump map
			g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8e8e8'; g.lineWidth = 7; g.lineCap = 'round';
			for (var y = 0; y < 2; y++) {
				for (var x = 0; x < 2; x++) {
					var cx = x * 128 + 64, cy = y * 128 + 64;
					g.beginPath(); g.arc(cx - 22, cy, 22, Math.PI * 0.2, Math.PI * 1.8); g.stroke();
					g.beginPath(); g.arc(cx + 22, cy, 22, Math.PI * 1.2, Math.PI * 0.8); g.stroke();
					g.beginPath(); g.arc(cx, cy, 6, 0, 7); g.fillStyle = '#f0f0f0'; g.fill();
				}
			}
			g.strokeStyle = '#3a3a3a'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8);
		}, 1.6, 1.6, true);
		var wallC = c.wall ? new T.Color(c.wall).multiplyScalar(2.4) : new T.Color({ theatre: 0x9a5550, cinema: 0x2a2d36, hall: 0xd9cfc0 }[look]);
		var M = {
			gilt: std({ map: giltT, bumpMap: giltT, bumpScale: 0.6, metalness: 0.85, roughness: 0.32, envMapIntensity: 1.5 }),
			ornate: std({ map: giltT, bumpMap: ornT, bumpScale: 3, metalness: 0.8, roughness: 0.36, envMapIntensity: 1.4 }),
			brass: std({ color: 0xb08640, metalness: 0.9, roughness: 0.28, envMapIntensity: 1.3 }),
			iron: std({ color: 0x120c0a, metalness: 0.6, roughness: 0.45 }),
			dark: std({ color: 0x140b0a, roughness: 0.9 }),
			wall: std(Object.assign(this.photo('quatrefoil_jacquard_fabric', 1, 1), { color: wallC, roughness: 1, envMapIntensity: 0.3 })),
			wood: std(Object.assign(this.photo('lacquered_cherry_wood', 1, 1), { color: 0x9a6a58, roughness: 0.9, envMapIntensity: 0.9 })),
			boards: std(Object.assign(this.photo('old_wooden_floor_01', 1, 1), { color: look === 'hall' ? 0xb59a80 : 0x9c7c66, roughness: 1, envMapIntensity: 0.5 })),
			carpet: std(Object.assign(this.photo('floral_jacquard', 1, 1), { color: new T.Color(look === 'cinema' ? 0x3a2a34 : 0x9c2634).multiplyScalar(look === 'cinema' ? 1.2 : 1.9), roughness: 1, normalScale: new T.Vector2(0.7, 0.7), envMapIntensity: 0.2 })),
			shade: std({ color: 0xfff1d6, emissive: 0xffb466, emissiveIntensity: 1.1, roughness: 0.6 })
		};
		// The silk is red in the photo: outside the theatre use its weave alone, in the look's wall colour.
		if (look !== 'theatre') { this.pale(M.wall, 'quatrefoil_jacquard_fabric', 1, 1); M.wall.color = (c.wall ? new T.Color(c.wall) : new T.Color({ cinema: 0x2a2d36, hall: 0xd9cfc0 }[look])).multiplyScalar(1.1); }
		// Velvet: its weave made pale and tinted with the curtain colour, with a soft sheen.
		var curtC = new T.Color(c.curtain || this.lk.curtain);
		M.velvet = new T.MeshPhysicalMaterial(Object.assign(this.photo('velour_velvet', 5, 4, true), { color: curtC.clone().multiplyScalar(1.9), normalScale: new T.Vector2(0.8, 0.8), roughness: 1, sheen: 1, sheenRoughness: 0.45, sheenColor: curtC.clone().multiplyScalar(1.3), side: T.DoubleSide, envMapIntensity: 0.3 }));
		this.pale(M.velvet, 'velour_velvet', 5, 4);
		M.glowT = this.paint(128, 128, function (g) { // a soft halo for every lamp
			var gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
			gr.addColorStop(0, 'rgba(255,244,220,1)'); gr.addColorStop(0.18, 'rgba(255,206,140,.5)'); gr.addColorStop(0.5, 'rgba(255,170,90,.12)'); gr.addColorStop(1, 'rgba(255,150,70,0)');
			g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
		});
		Object.keys(M).forEach(function (k) { if (M[k] && M[k].isMaterial) { M[k].userData.keep = true; } });
		this.R = M;
		return M;
	};

	/** A copy of a rich material with its maps repeated to suit a surface of w × h metres (one tile per `size` m). */
	Room.prototype.tiled = function (m, w, h, size) {
		var c = m.clone(), rx = w / size, ry = h / size, self = this;
		['map', 'normalMap', 'roughnessMap'].forEach(function (k) {
			if (!m[k]) { return; }
			var t = m[k].clone();
			t.repeat.set(rx, ry);
			if (m[k].image && (m[k].image.width || m[k].image.naturalWidth)) { t.needsUpdate = true; } else { (self.pend = self.pend || []).push([m[k], t]); }
			c[k] = t;
		});
		(m.upwCopies = m.upwCopies || []).push([c, rx, ry]); // pale() swaps the map in later
		return c;
	};

	/** A soft halo round a lamp: an additive sprite the bloom pass makes glow. */
	Room.prototype.halo = function (x, y, z, s, parent, op) {
		var T = this.T, m = new T.Sprite(new T.SpriteMaterial({ map: this.richMats().glowT, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: op || 0.85, fog: false }));
		m.position.set(x, y, z);
		m.scale.set(s, s, s);
		m.userData.op = op || 0.85;
		(parent || this.roomGroup).add(m);
		(this.halos = this.halos || []).push(m);
		return m;
	};

	/** UVs in metres for a list of triangles: from above for floors, from the front or side for walls and risers. */
	function planarUV(pos) {
		var uv = [], i, j;
		for (i = 0; i < pos.length; i += 9) {
			var ax = pos[i + 3] - pos[i], ay = pos[i + 4] - pos[i + 1], az = pos[i + 5] - pos[i + 2];
			var bx = pos[i + 6] - pos[i], by = pos[i + 7] - pos[i + 1], bz = pos[i + 8] - pos[i + 2];
			var nx = Math.abs(ay * bz - az * by), ny = Math.abs(az * bx - ax * bz), nz = Math.abs(ax * by - ay * bx);
			for (j = 0; j < 9; j += 3) {
				var x = pos[i + j], y = pos[i + j + 1], z = pos[i + j + 2];
				if (ny >= nx && ny >= nz) { uv.push(x, z); } else if (nz >= nx) { uv.push(x, y); } else { uv.push(z, y); }
			}
		}
		return uv;
	}

	/**
	 * Bloom: the room is drawn into a multisampled half-float target, its bright parts blurred at two sizes and added
	 * back, then tone-mapped (ACES, as the plain finish) and turned into sRGB in one last pass.
	 */
	Room.prototype.bloom = function () {
		var T = this.T, self = this, ty = T.HalfFloatType;
		var rtS = new T.WebGLRenderTarget(1, 1, { type: ty, samples: 4 }), o = { type: ty, depthBuffer: false };
		var rA = new T.WebGLRenderTarget(1, 1, o), rB = new T.WebGLRenderTarget(1, 1, o), rC = new T.WebGLRenderTarget(1, 1, o), rD = new T.WebGLRenderTarget(1, 1, o);
		var qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2));
		quad.frustumCulled = false;
		qs.add(quad);
		var vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
		var sm = function (u, fs) { return new T.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, depthTest: false, depthWrite: false }); };
		var bright = sm({ t: { value: null }, thr: { value: 0.85 } }, 'uniform sampler2D t; uniform float thr; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb; float l = dot(c, vec3(.2126,.7152,.0722)); gl_FragColor = vec4(c * smoothstep(thr, thr + .35, l), 1.0); }');
		var blur = sm({ t: { value: null }, dir: { value: new T.Vector2() } }, 'uniform sampler2D t; uniform vec2 dir; varying vec2 vUv; void main(){ vec3 s = texture2D(t, vUv).rgb * .2270; s += (texture2D(t, vUv + dir * 1.3846).rgb + texture2D(t, vUv - dir * 1.3846).rgb) * .3162; s += (texture2D(t, vUv + dir * 3.2308).rgb + texture2D(t, vUv - dir * 3.2308).rgb) * .0703; gl_FragColor = vec4(s, 1.0); }');
		var comp = sm({ s: { value: rtS.texture }, b1: { value: rA.texture }, b2: { value: rD.texture }, k: { value: 1 }, ex: { value: this.lk.exposure } },
			'uniform sampler2D s, b1, b2; uniform float k, ex; varying vec2 vUv;' +
			'vec3 fit(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }' +
			'vec3 aces(vec3 c){ const mat3 IN = mat3(vec3(0.59719,0.07600,0.02840), vec3(0.35458,0.90834,0.13383), vec3(0.04823,0.01566,0.83777));' +
			' const mat3 OUT = mat3(vec3(1.60475,-0.10208,-0.00327), vec3(-0.53108,1.10813,-0.07276), vec3(-0.07367,-0.00605,1.07602));' +
			' c *= ex / 0.6; c = IN * c; c = fit(c); c = OUT * c; return clamp(c, 0.0, 1.0); }' +
			'vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - .055, step(.0031308, c)); }' +
			'void main(){ vec3 c = texture2D(s, vUv).rgb + (texture2D(b1, vUv).rgb * .55 + texture2D(b2, vUv).rgb * .8) * k; c = srgb(aces(c));' +
			' c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233))) * 43758.5453) - .5) / 255.0; gl_FragColor = vec4(c, 1.0); }');
		var go = function (mat, src, dst, dx, dy) {
			var r = self.renderer;
			quad.material = mat;
			mat.uniforms.t.value = src.texture;
			if (dx !== undefined) { mat.uniforms.dir.value.set(dx, dy); }
			r.setRenderTarget(dst);
			r.render(qs, qc);
		};
		return {
			target: rtS,
			size: function (w, h) {
				rtS.setSize(w, h);
				[rA, rB].forEach(function (r) { r.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1)); });
				[rC, rD].forEach(function (r) { r.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2)); });
			},
			render: function (scene, cam) {
				var r = self.renderer;
				r.setRenderTarget(rtS);
				r.render(scene, cam);
				var aw = 1 / rA.width, ah = 1 / rA.height, cw = 1 / rC.width, ch = 1 / rC.height;
				go(bright, rtS, rA); go(blur, rA, rB, aw, 0); go(blur, rB, rA, 0, ah);
				go(blur, rA, rC, cw, 0); go(blur, rC, rD, 0, ch); go(blur, rD, rC, cw * 2, 0); go(blur, rC, rD, 0, ch * 2);
				quad.material = comp;
				r.setRenderTarget(null);
				r.render(qs, qc);
			}
		};
	};

	Room.prototype.build = function (lib) {
		var T = lib.THREE, self = this, o = this.o;
		this.T = T;
		this.hold = true; // no frames until the files are in and the shaders are ready
		var canvas = document.createElement('canvas');
		canvas.className = 'sc-seats__canvas';
		canvas.setAttribute('role', 'img');
		canvas.setAttribute('aria-label', this.t.roomLabel || '');
		var renderer;
		try {
			// Rich: anti-aliasing happens in the bloom pass's multisampled target instead.
			renderer = new T.WebGLRenderer({ canvas: canvas, antialias: !this.rich, alpha: false, powerPreference: 'high-performance' });
		} catch (e) {
			return Promise.reject(e);
		}
		this.small = Math.min(window.innerWidth, window.innerHeight) < 700;
		renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.small ? 1.5 : 1.75));
		renderer.outputColorSpace = T.SRGBColorSpace;
		renderer.toneMapping = T.ACESFilmicToneMapping;
		renderer.toneMappingExposure = this.lk.exposure;
		if (this.rich) {
			renderer.shadowMap.enabled = true;
			renderer.shadowMap.type = T.PCFShadowMap; // soft in r186 (PCFSoft was folded into it)
			this.aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4);
			this.post = this.bloom();
		}
		this.renderer = renderer;
		this.host.querySelector('[data-room-stage]').appendChild(canvas);
		this.canvas = canvas;

		var scene = new T.Scene();
		this.scene = scene;
		var lk = this.lk;
		this.cWall = this.hue('wall');
		scene.background = this.cWall.clone().multiplyScalar(lk.bg);
		scene.fog = new T.Fog(scene.background.getHex(), 30, 70);
		if (!this.flat) {
			var pm = new T.PMREMGenerator(renderer);
			scene.environment = pm.fromScene(this.rich ? this.warmRoom() : new lib.RoomEnvironment(), 0.04).texture;
			scene.environmentIntensity = this.rich ? 1 : lk.env;
			pm.dispose();
		}

		this.camera = new T.PerspectiveCamera(42, 1, 0.1, 140);
		// Flat: an even light from above and one soft key, no lamps or reflections, so the colours read plainly.
		this.hemi = new T.HemisphereLight(lk.sky, lk.ground, this.flat ? Math.max(1.3, lk.hemi * 1.6) : this.rich ? lk.hemi * 0.55 : lk.hemi);
		scene.add(this.hemi);
		if (this.flat) {
			var key = new T.DirectionalLight(0xffffff, 0.9);
			key.position.set(-6, 14, 10);
			scene.add(key);
		}

		this.buildSeats(o.map);
		this.buildRoom();
		this.stageLights();
		this.overview(true);
		this.resize();
		this.bind();

		// Rich: wait for the textures (a failed one leaves its material in plain colour), then prepare every shader for
		// where the room is really drawn (the bloom pass's target), so the first frame does not stutter.
		var files = Promise.all(this.loads.map(function (p) { return p.then(function () { self.progress(0.55 + 0.25 * (++self.got / self.loads.length)); }); }));
		this.got = 0;
		return files.then(function () {
			if (self.post) { renderer.setRenderTarget(self.post.target); }
			var compile = renderer.compileAsync ? renderer.compileAsync(scene, self.camera) : Promise.resolve();
			renderer.setRenderTarget(null);
			return compile;
		}).then(function () { self.hold = false; self.dirty = true; self.loop(); });
	};

	/** Where every seat stands, from the plan's sections, rows and seat columns. */
	Room.prototype.layout = function (map) {
		var curve = Math.max(0, Math.min(1, (this.o.curve === undefined ? 60 : this.o.curve) / 100));
		var focus = curve > 0.02 && !this.lk.straight ? 44 - curve * 34 : 0; // radius of the rows' circle at the stage front; 0 = straight
		var out = [], minX = Infinity, maxX = -Infinity;
		map.sections.forEach(function (s) { s.rows.forEach(function (r) { r.seats.forEach(function (x) { minX = Math.min(minX, x.x); maxX = Math.max(maxX, x.x); }); }); });
		var mid = (minX + maxX) / 2;
		var d0 = this.lk.d0, elev0 = 0, rake0 = this.lk.rake, stallsEnd = d0, stallsTop = 0;
		map.sections.forEach(function (sec, si) {
			var rows = sec.rows, start, elev, rake;
			if (si === 0) { start = d0; elev = elev0; rake = rake0; }
			else {
				// A balcony: above the back of the stalls, overhanging them, steeper.
				start = d0 + (stallsEnd - d0) * 0.72 + (si - 1) * 2.4;
				elev = stallsTop + 3.1 + (si - 1) * 2.7;
				rake = 0.36;
			}
			var ri = 0;
			rows.forEach(function (r) {
				var d = start + ri * ROW, y = elev + ri * rake;
				r.seats.forEach(function (s) {
					var u = (s.x - mid) * P, x, z, rot;
					if (focus) {
						var rad = focus + d, th = u / rad;
						x = rad * Math.sin(th);
						z = -focus + rad * Math.cos(th);
						rot = -th;
					} else { x = u; z = d; rot = 0; }
					out.push({ s: s, x: x, y: y, z: z, rot: rot, d: d, sec: si, row: r.name });
				});
				if (si === 0) { stallsEnd = d; stallsTop = y; }
				ri++;
			});
			if (si === 0) { stallsEnd = start + Math.max(0, ri - 1) * ROW; }
		});
		var w = (maxX - minX + 1) * P;
		return { seats: out, focus: focus, width: w, mid: mid, minX: minX, maxX: maxX };
	};

	/** One chair, facing the stage (-z), its feet at the origin: base, cushion, back, two arms. */
	Room.prototype.chair = function () {
		var T = this.T;
		if (this.rich && this.lookName === 'theatre') {
			// A rounded cushion and a curved back (velvet); the wooden arms and iron standards are their own meshes.
			var cushion = extrude(T, rrect(T, 0.46, 0.4, 0.08), 0.06, 0.045);
			cushion.rotateX(-Math.PI / 2);
			cushion.translate(0, 0.38, 0.04);
			var bs = new T.Shape();
			bs.moveTo(-0.24, 0); bs.lineTo(0.24, 0); bs.lineTo(0.24, 0.48); bs.quadraticCurveTo(0.24, 0.6, 0, 0.62); bs.quadraticCurveTo(-0.24, 0.6, -0.24, 0.48); bs.lineTo(-0.24, 0);
			var back = extrude(T, bs, 0.06, 0.04);
			back.translate(0, 0, -0.03);
			back.rotateX(0.14);
			back.translate(0, 0.46, 0.3);
			return merge(T, [cushion, back]);
		}
		var parts = {
			// Theatre: a velvet tip-up with arms.
			theatre: [
				[0.46, 0.34, 0.34, 0, 0.17, 0.02, 0],
				[0.5, 0.11, 0.48, 0, 0.42, 0, 0],
				[0.5, 0.6, 0.1, 0, 0.74, 0.24, -0.12],
				[0.06, 0.07, 0.44, -0.28, 0.62, 0.03, 0],
				[0.06, 0.07, 0.44, 0.28, 0.62, 0.03, 0]
			],
			// Cinema: a deep armchair, high back, broad arms.
			cinema: [
				[0.5, 0.3, 0.42, 0, 0.15, 0.04, 0],
				[0.52, 0.16, 0.52, 0, 0.38, 0.02, 0],
				[0.54, 0.82, 0.16, 0, 0.82, 0.27, -0.16],
				[0.1, 0.32, 0.56, -0.31, 0.52, 0.05, 0],
				[0.1, 0.32, 0.56, 0.31, 0.52, 0.05, 0]
			],
			// Hall: a stacking chair, thin seat and back, legs.
			hall: [
				[0.46, 0.05, 0.44, 0, 0.45, 0, 0],
				[0.46, 0.34, 0.04, 0, 0.72, 0.21, -0.08],
				[0.03, 0.45, 0.03, -0.21, 0.22, -0.19, 0],
				[0.03, 0.45, 0.03, 0.21, 0.22, -0.19, 0],
				[0.03, 0.88, 0.03, -0.21, 0.44, 0.2, -0.04],
				[0.03, 0.88, 0.03, 0.21, 0.44, 0.2, -0.04]
			]
		}[this.lookName];
		var pos = [], nor = [], m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
		parts.forEach(function (p) {
			var g = new T.BoxGeometry(p[0], p[1], p[2]).toNonIndexed();
			e.set(p[6], 0, 0);
			q.setFromEuler(e);
			m.compose(new T.Vector3(p[3], p[4], p[5]), q, new T.Vector3(1, 1, 1));
			g.applyMatrix4(m);
			pos.push.apply(pos, g.attributes.position.array);
			nor.push.apply(nor, g.attributes.normal.array);
			g.dispose();
		});
		var geo = new T.BufferGeometry();
		geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
		geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
		return geo;
	};

	function rrect(T, w, d, r) {
		var s = new T.Shape(), x = -w / 2, y = -d / 2;
		s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r);
		s.quadraticCurveTo(x + w, y + d, x + w - r, y + d); s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
		s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
		return s;
	}
	function extrude(T, shape, depth, bev, seg) {
		return new T.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: seg || 3, curveSegments: 6 });
	}
	/** Merge geometries into one non-indexed geometry with position, normal and uv. */
	function merge(T, list) {
		var pos = [], nor = [], uv = [];
		list.forEach(function (g) {
			g = g.index ? g.toNonIndexed() : g;
			var p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv ? g.attributes.uv.array : new Float32Array(p.length / 3 * 2), i;
			for (i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n[i]); }
			for (i = 0; i < u.length; i++) { uv.push(u[i]); }
		});
		var o = new T.BufferGeometry();
		o.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
		o.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
		o.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
		return o;
	}
	/** A mesh from loose triangles, with UVs in metres. */
	Room.prototype.tris = function (pos, mat) {
		var T = this.T, g = new T.BufferGeometry();
		g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
		g.setAttribute('uv', new T.Float32BufferAttribute(planarUV(pos), 2));
		g.computeVertexNormals();
		return new T.Mesh(g, mat);
	};

	Room.prototype.buildSeats = function (map) {
		var T = this.T, self = this;
		if (this.seatGroup) { this.dispose(this.seatGroup); this.scene.remove(this.seatGroup); }
		this.map = map;
		this.L = this.layout(map);
		var n = this.L.seats.length;
		var g = new T.Group();
		this.seatGroup = g;
		this.scene.add(g);

		var geo = this.chair();
		this.glow = new Float32Array(n);
		this.glowCol = new Float32Array(n * 3);
		geo.setAttribute('aGlow', new T.InstancedBufferAttribute(this.glow, 1).setUsage(T.DynamicDrawUsage));
		geo.setAttribute('aGlowCol', new T.InstancedBufferAttribute(this.glowCol, 3).setUsage(T.DynamicDrawUsage));
		var mat;
		if (this.rich) {
			// Velvet (theatre, cinema) or a woven seat (hall): the fabric's weave, pale, under each seat's own colour.
			mat = this.seatMat;
			if (!mat) {
				mat = new T.MeshPhysicalMaterial({ color: 0xffffff, normalMap: this.photo('velour_velvet', 3, 3, true).normalMap, roughness: 0.9, sheen: 0.8, sheenRoughness: 0.5, sheenColor: new T.Color(0x3a2418), envMapIntensity: 0.35 });
				this.pale(mat, 'velour_velvet', 3, 3);
				mat.userData.keep = true;
				this.seatMat = mat;
			}
		} else {
			mat = this.mat({ roughness: this.lookName === 'hall' ? 0.55 : 0.78, metalness: 0.0 });
		}
		// Free seats glow faintly (in their own colour, or gold for velvet seats), picked ones more: an emissive term
		// fed per instance, so a pick changes two attributes and never recompiles a shader.
		mat.onBeforeCompile = function (sh) {
			sh.vertexShader = 'attribute float aGlow;\nattribute vec3 aGlowCol;\nvarying float vGlow;\nvarying vec3 vGlowCol;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;\nvGlowCol = aGlowCol;');
			sh.fragmentShader = 'varying float vGlow;\nvarying vec3 vGlowCol;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlowCol * vGlow;');
		};
		var mesh = new T.InstancedMesh(geo, mat, n);
		mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
		var arms = null, stands = null;
		if (this.rich) {
			mesh.castShadow = mesh.receiveShadow = true;
			if (this.lookName === 'theatre') {
				var R = this.richMats(), armG = extrude(T, rrect(T, 0.075, 0.46, 0.03), 0.03, 0.015, 2);
				armG.rotateX(-Math.PI / 2);
				armG.translate(0.31, 0.6, 0.06);
				arms = new T.InstancedMesh(armG, R.wood, n);
				arms.castShadow = arms.receiveShadow = true;
				stands = new T.InstancedMesh(merge(T, [new T.BoxGeometry(0.045, 0.6, 0.34).translate(0.31, 0.3, 0.08), new T.BoxGeometry(0.06, 0.05, 0.4).translate(0.31, 0.03, 0.08)]), R.iron, n);
				stands.receiveShadow = true;
			}
		}
		var m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), one = new T.Vector3(1, 1, 1), flat = new T.Vector3(1.1, 0.16, 1.1), white = new T.Color(1, 1, 1);
		this.index = {};
		this.L.seats.forEach(function (p, i) {
			e.set(0, p.rot, 0);
			q.setFromEuler(e);
			// A wheelchair space is an open spot, not a chair: a low platform in the band's colour.
			m.compose(new T.Vector3(p.x, p.y, p.z), q, p.s.kind === 'wheelchair' ? flat : one);
			mesh.setMatrixAt(i, m);
			if (arms && p.s.kind !== 'wheelchair') { arms.setMatrixAt(i, m); stands.setMatrixAt(i, m); }
			else if (arms) { m.makeScale(0, 0, 0); arms.setMatrixAt(i, m); stands.setMatrixAt(i, m); }
			mesh.setColorAt(i, white);
			self.index[p.s.id] = i;
		});
		this.seats = mesh;
		g.add(mesh);
		if (arms) { g.add(arms); g.add(stands); }

		// The treads the rows stand on: one merged strip per row, curved like the row.
		var tread = [], nose = [], self2 = this;
		var byRow = {};
		this.L.seats.forEach(function (p) {
			var k = p.sec + ':' + p.row;
			(byRow[k] = byRow[k] || []).push(p);
		});
		Object.keys(byRow).forEach(function (k) { self2.treadRow(byRow[k], tread, self2.rich ? nose : null); });
		if (this.rich) {
			// Carpet on every step, a brass nosing on its edge. Hall: the boards of the floor.
			var R2 = this.richMats(), tm = this.lookName === 'hall' ? this.tiled(R2.boards, 1, 1, 2.4) : this.tiled(R2.carpet, 1, 1, 1.4);
			var tmesh = this.tris(tread, tm);
			tmesh.receiveShadow = true;
			g.add(tmesh);
			if (nose.length) { g.add(this.tris(nose, R2.brass)); }
		} else {
			var tg = new T.BufferGeometry();
			tg.setAttribute('position', new T.Float32BufferAttribute(tread, 3));
			tg.computeVertexNormals();
			g.add(new T.Mesh(tg, this.mat({ color: this.cWall.clone().lerp(new T.Color(this.lk.tread), 0.6), roughness: 0.95 })));
		}

		// Balcony fronts: a curved parapet with a gilt rail before each section above the stalls.
		var trim = this.hue('trim');
		map.sections.forEach(function (sec, si) {
			if (!si) { return; }
			var first = self.L.seats.filter(function (p) { return p.sec === si; });
			if (!first.length) { return; }
			var d = Math.min.apply(null, first.map(function (p) { return p.d; })) - ROW * 0.75;
			var y = Math.min.apply(null, first.map(function (p) { return p.y; }));
			var wall = [], rail = [];
			self.arcStrip(d, y - 1.4, y + 0.78, self.L.width / 2 + 0.8, wall);
			self.arcStrip(d - 0.04, y + 0.74, y + 0.86, self.L.width / 2 + 0.8, rail);
			if (self.rich) {
				var R3 = self.richMats(), fm = self.tiled(R3.wall, 1, 1, 1.2);
				fm.side = T.DoubleSide;
				fm.emissive = fm.color.clone().multiplyScalar(0.12); // its back, seen from the rows behind, is out of the wash
				g.add(self.tris(wall, fm));
				var gm = R3.gilt.clone();
				gm.side = T.DoubleSide;
				g.add(self.tris(rail, gm));
				return;
			}
			var wg = new T.BufferGeometry();
			wg.setAttribute('position', new T.Float32BufferAttribute(wall, 3));
			wg.computeVertexNormals();
			g.add(new T.Mesh(wg, self.mat({ color: self.cWall.clone().multiplyScalar(self.lookName === 'hall' ? 0.92 : 1.25), roughness: 0.8, side: T.DoubleSide })));
			var rg = new T.BufferGeometry();
			rg.setAttribute('position', new T.Float32BufferAttribute(rail, 3));
			rg.computeVertexNormals();
			g.add(new T.Mesh(rg, self.mat({ color: trim, roughness: 0.35, metalness: 0.8, side: T.DoubleSide })));
		});
		this.sync();
	};

	/** Points on the rows' circle (or a straight line) at depth d, lateral u. */
	Room.prototype.at = function (d, u) {
		var f = this.L.focus;
		if (!f) { return [u, d]; }
		var rad = f + d, th = u / rad;
		return [rad * Math.sin(th), -f + rad * Math.cos(th)];
	};

	Room.prototype.arcStrip = function (d, y0, y1, half, out) {
		var steps = 28;
		for (var i = 0; i < steps; i++) {
			var a = this.at(d, -half + (2 * half) * i / steps), b = this.at(d, -half + (2 * half) * (i + 1) / steps);
			out.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y0, a[1], b[0], y1, b[1], a[0], y1, a[1]);
		}
	};

	Room.prototype.treadRow = function (row, out, nose) {
		var self = this, y = row[0].y, d = row[0].d, us = row.map(function (p) { return (p.s.x - self.L.mid) * P; });
		var u0 = Math.min.apply(null, us) - P * 0.7, u1 = Math.max.apply(null, us) + P * 0.7, steps = Math.max(2, Math.round((u1 - u0) / 0.6));
		var dn = d - ROW / 2, df = d + ROW / 2;
		for (var i = 0; i < steps; i++) {
			var ua = u0 + (u1 - u0) * i / steps, ub = u0 + (u1 - u0) * (i + 1) / steps;
			var an = this.at(dn, ua), bn = this.at(dn, ub), af = this.at(df, ua), bf = this.at(df, ub);
			// top (not on a flat floor, where it would fight the floor for the same pixels)
			if (y > 0.01) out.push(an[0], y, an[1], af[0], y, af[1], bf[0], y, bf[1], an[0], y, an[1], bf[0], y, bf[1], bn[0], y, bn[1]);
			// the riser at the front, down to the floor
			if (y > 0.01) {
				out.push(an[0], 0, an[1], an[0], y, an[1], bn[0], y, bn[1], an[0], 0, an[1], bn[0], y, bn[1], bn[0], 0, bn[1]);
				if (nose) {
					var y0 = y - 0.035, y1 = y + 0.006, k = 0.012; // a thin brass strip on the step's edge, just proud of it
					var an2 = this.at(dn - k, ua), bn2 = this.at(dn - k, ub);
					nose.push(an2[0], y0, an2[1], an2[0], y1, an2[1], bn2[0], y1, bn2[1], an2[0], y0, an2[1], bn2[0], y1, bn2[1], bn2[0], y0, bn2[1]);
				}
			}
		}
	};

	Room.prototype.buildRoom = function () {
		var T = this.T, o = this.o, scene = this.scene, L = this.L, lk = this.lk, look = this.lookName, self = this;
		var g = new T.Group();
		this.roomGroup = g;
		scene.add(g);
		var back = 0, top = 0;
		L.seats.forEach(function (p) { back = Math.max(back, p.z); top = Math.max(top, p.y); });
		var half = Math.max(L.width / 2 + 3, 8);
		var depth = back + 4, height = Math.max(top + 5, look === 'hall' ? 8 : 10);
		this.bounds = { back: back, top: top, half: half };
		this.height = height;
		var wallM = this.mat({ color: this.cWall, roughness: 0.92 });
		var floorM = this.mat({ color: look === 'hall' ? this.hue('floor') : this.cWall.clone().lerp(new T.Color(lk.floor), 0.55), roughness: look === 'hall' ? 0.6 : 1 });
		var trim = this.mat({ color: this.hue('trim'), roughness: 0.35, metalness: 0.85 });
		this.trimM = trim;
		this.lampG = new T.SphereGeometry(0.12, 12, 8);
		this.lampM = new T.MeshBasicMaterial({ color: lk.lamp, toneMapped: false });

		// From the back of the house the camera rises above the walls: run the side walls up past it, or the black
		// outside the room shows in the top corners. (The ceiling faces down, so from above it is not drawn.)
		var wallH = this.o.view === 'house' ? height * 2.5 : height;
		var R = this.rich ? this.richMats() : null, sideM = wallM;
		if (R) {
			// Carpet (boards in the hall), silk walls, a dark ceiling; the arch and stage get their own below.
			floorM = this.tiled(look === 'hall' ? R.boards : R.carpet, half * 2 + 4, depth + 14, look === 'hall' ? 2.4 : 1.4);
			sideM = this.tiled(R.wall, depth + 14, wallH, 1.6);
			wallM = this.tiled(R.wall, half * 2 + 4, height, 1.6);
			trim = R.gilt;
			this.trimM = trim;
		}
		var floor = new T.Mesh(new T.PlaneGeometry(half * 2 + 4, depth + 14), floorM);
		floor.rotation.x = -Math.PI / 2;
		floor.position.set(0, 0, depth / 2 - 6);
		floor.receiveShadow = !!R;
		g.add(floor);
		[-1, 1].forEach(function (sgn) {
			var w = new T.Mesh(new T.PlaneGeometry(depth + 14, wallH), sideM);
			w.receiveShadow = !!R;
			w.position.set(sgn * (half + 1.5), wallH / 2, depth / 2 - 6);
			w.rotation.y = -sgn * Math.PI / 2;
			g.add(w);
			if (look === 'hall') { return; }
			// Wall lamps: small glows, no real lights (they would cost every frame).
			for (var i = 0; i < 4; i++) {
				var lamp = new T.Mesh(self.lampG, self.lampM);
				lamp.position.set(sgn * (half + 1.38), (look === 'cinema' ? 2.4 : 3.2) + (i % 2) * 0.2, 3 + i * (depth / 4));
				g.add(lamp);
				if (R) { self.halo(lamp.position.x, lamp.position.y, lamp.position.z, 1.5, g, 0.75); }
			}
		});
		var bw = new T.Mesh(new T.PlaneGeometry(half * 2 + 4, height), wallM);
		bw.position.set(0, height / 2, depth);
		bw.rotation.y = Math.PI;
		g.add(bw);
		var ceil = new T.Mesh(new T.PlaneGeometry(half * 2 + 4, depth + 14), R ? R.dark : wallM);
		ceil.rotation.x = Math.PI / 2;
		ceil.position.set(0, height, depth / 2 - 6);
		g.add(ceil);

		this.curtains = [];
		if (look === 'cinema') { this.buildCinema(g, half, height, wallM, trim); }
		else if (look === 'hall') { this.buildHall(g, half, height, depth, wallM, trim); }
		else if (R) { this.buildTheatreRich(g, half, height, back); }
		else { this.buildTheatre(g, half, height, back, wallM, trim); }
		if (R) { this.richLights(half, height, back, depth); }
	};

	/** Theatre: a proscenium arch with gilt, curtains that part, a painted backdrop, a chandelier and side boxes. */
	Room.prototype.buildTheatre = function (g, half, height, back, wallM, trim) {
		var T = this.T, o = this.o, L = this.L, self = this;
		var openW = Math.min(half * 2 - 1, Math.max(9, L.width * 0.82)), openH = Math.min(height - STAGE_H - 1, 6.4);
		this.openW = openW;
		this.openH = openH;
		var stage = new T.Mesh(new T.BoxGeometry(openW + 2, STAGE_H, 7), this.mat({ color: new T.Color(this.lk.stage), roughness: 0.55 }));
		stage.position.set(0, STAGE_H / 2, -3.5);
		g.add(stage);
		var lip = new T.Mesh(new T.BoxGeometry(openW + 2.1, 0.08, 0.1), trim);
		lip.position.set(0, STAGE_H, 0.02);
		g.add(lip);
		var sideW = half + 1.5 - openW / 2;
		[-1, 1].forEach(function (sgn) {
			var side = new T.Mesh(new T.BoxGeometry(sideW, height, 0.6), wallM);
			side.position.set(sgn * (openW / 2 + sideW / 2), height / 2, -0.6);
			g.add(side);
			var col = new T.Mesh(new T.BoxGeometry(0.28, STAGE_H + openH + 0.3, 0.7), trim);
			col.position.set(sgn * (openW / 2 + 0.14), (STAGE_H + openH + 0.3) / 2, -0.55);
			g.add(col);
		});
		var lintel = new T.Mesh(new T.BoxGeometry(openW + 0.6, height - STAGE_H - openH, 0.6), wallM);
		lintel.position.set(0, STAGE_H + openH + (height - STAGE_H - openH) / 2, -0.6);
		g.add(lintel);
		var arch = new T.Mesh(new T.BoxGeometry(openW + 0.56, 0.3, 0.7), trim);
		arch.position.set(0, STAGE_H + openH + 0.15, -0.55);
		g.add(arch);

		var drop = new T.Mesh(new T.PlaneGeometry(openW, openH), new T.MeshBasicMaterial({ map: this.backdropTexture(), toneMapped: false }));
		drop.position.set(0, STAGE_H + openH / 2, -6.8);
		g.add(drop);

		// Curtains: two folded halves that slide to the sides, and a fixed pelmet.
		var velvet = this.mat({ color: this.hue('curtain'), roughness: 0.82, side: T.DoubleSide });
		this.velvetM = velvet;
		if (o.curtains !== false) {
			var hw = openW / 2 + 0.25, cg = new T.PlaneGeometry(hw, openH, 64, 1), pa = cg.attributes.position;
			for (var i = 0; i < pa.count; i++) {
				var x = pa.getX(i);
				pa.setZ(i, Math.sin((x + hw / 2) * 9) * 0.09);
				pa.setX(i, x + hw / 2); // pivot at the left edge
			}
			cg.computeVertexNormals();
			[-1, 1].forEach(function (sgn) {
				var piv = new T.Group();
				piv.position.set(sgn * (openW / 2 + 0.25), STAGE_H + openH / 2, -1.1);
				var mesh = new T.Mesh(cg, velvet);
				mesh.rotation.y = sgn < 0 ? 0 : Math.PI; // the right half mirrors round its pivot
				piv.add(mesh);
				g.add(piv);
				self.curtains.push(piv);
			});
		}
		var pel = new T.Mesh(new T.BoxGeometry(openW + 0.5, 0.9, 0.3), velvet);
		pel.position.set(0, STAGE_H + openH - 0.45, -0.95);
		g.add(pel);

		if (o.boxes !== false) { this.buildBoxes(g, half, height, wallM, trim, velvet); }
		if (o.chandelier !== false) { this.buildChandelier(g, height, back); }

		// Light: one warm spot on the stage, a soft wash over the seats (flat: the even light set up in build()).
		if (!this.flat) {
			var spot = new T.SpotLight(0xffe2b8, 60, 0, 0.5, 0.65, 1.2);
			spot.position.set(0, STAGE_H + openH + 3, 7);
			spot.target.position.set(0, STAGE_H + 1.4, -3.4);
			g.add(spot);
			g.add(spot.target);
			var wash = new T.DirectionalLight(0xffeedd, 0.6);
			wash.position.set(-4, 12, back + 6);
			g.add(wash);
		}
		this.stageLook = new T.Vector3(0, STAGE_H + openH * 0.38, -3.6);
	};

	/**
	 * Theatre, Rich finish: a carved gilt proscenium with a segmental arch, fluted columns, an entablature and a crest;
	 * a boarded stage with a wooden apron and footlights; velvet curtains with a gold fringe under a swagged valance.
	 */
	Room.prototype.buildTheatreRich = function (g, half, height, back) {
		var T = this.T, o = this.o, L = this.L, self = this, R = this.richMats();
		var openW = Math.min(half * 2 - 3, Math.max(9, L.width * 0.82)), openH = Math.min(height - STAGE_H - 2.4, 6.4);
		this.openW = openW;
		this.openH = openH;
		var hw = openW / 2, F = 1.3, rise = Math.min(1.6, openH * 0.22), y0 = STAGE_H, ySp = STAGE_H + openH - rise, yTop = STAGE_H + openH;
		var add = function (m, cast) { m.castShadow = !!cast; m.receiveShadow = true; g.add(m); return m; };
		var box = function (w, h, d, m, x, y, z, cast) { var me = new T.Mesh(new T.BoxGeometry(w, h, d), m); me.position.set(x, y, z); return add(me, cast); };
		// The opening's outline: straight sides, a shallow arch over them.
		var outline = function (path, w, r, bottom) {
			path.moveTo(-w, bottom);
			path.lineTo(-w, ySp);
			for (var i = 0; i <= 40; i++) { var t = Math.PI - i / 40 * Math.PI; path.lineTo(Math.cos(t) * w, ySp + Math.sin(t) * r); }
			path.lineTo(w, bottom);
			path.lineTo(-w, bottom);
			return path;
		};

		// The stage: dark sides, boards on top, a wooden apron in front, a brass lip.
		box(openW + 2, STAGE_H, 7, R.dark, 0, STAGE_H / 2, -3.5);
		var top = new T.Mesh(new T.PlaneGeometry(openW + 2, 7), this.tiled(R.boards, openW + 2, 7, 2.2));
		top.rotation.x = -Math.PI / 2;
		top.position.set(0, STAGE_H + 0.003, -3.5);
		add(top);
		var apron = new T.Mesh(new T.PlaneGeometry(openW + 2, STAGE_H), this.tiled(R.wood, openW + 2, STAGE_H, 1.2));
		apron.position.set(0, STAGE_H / 2, 0.003);
		add(apron);
		box(openW + 2.06, 0.05, 0.08, R.brass, 0, STAGE_H + 0.01, 0.02);

		// The proscenium: the carved frame round the opening, a raised gilt moulding, the silk wall beyond it.
		var frame = new T.Shape();
		frame.moveTo(-hw - F, 0); frame.lineTo(hw + F, 0); frame.lineTo(hw + F, yTop + F * 0.9); frame.lineTo(-hw - F, yTop + F * 0.9); frame.lineTo(-hw - F, 0);
		frame.holes.push(outline(new T.Path(), hw, rise, y0 - 0.01));
		var fm = new T.Mesh(extrude(T, frame, 0.5, 0.1, 2), R.ornate);
		fm.position.z = -1.0;
		add(fm, true);
		// The moulding is one U-shaped band (up the outside, over the arch, down; back up the inside): a hole that
		// touched the outline's bottom edge would not triangulate.
		var mould = new T.Shape(), mi, mt;
		mould.moveTo(-hw - 0.34, y0);
		mould.lineTo(-hw - 0.34, ySp);
		for (mi = 0; mi <= 40; mi++) { mt = Math.PI - mi / 40 * Math.PI; mould.lineTo(Math.cos(mt) * (hw + 0.34), ySp + Math.sin(mt) * (rise + 0.3)); }
		mould.lineTo(hw + 0.34, y0);
		mould.lineTo(hw, y0);
		for (mi = 0; mi <= 40; mi++) { mt = mi / 40 * Math.PI; mould.lineTo(Math.cos(mt) * hw, ySp + Math.sin(mt) * rise); }
		mould.lineTo(-hw, y0);
		var mm = new T.Mesh(extrude(T, mould, 0.16, 0.06, 3), R.gilt);
		mm.position.z = -0.44;
		add(mm, true);
		var sideW = half + 1.5 - (hw + F), wallM = this.tiled(R.wall, Math.max(1, sideW), height, 1.6);
		[-1, 1].forEach(function (sgn) { box(sideW, height, 0.5, wallM, sgn * (hw + F + sideW / 2), height / 2, -0.75); });
		var lint = height - (yTop + F * 0.9);
		if (lint > 0.05) { box((hw + F) * 2, lint, 0.5, this.tiled(R.wall, (hw + F) * 2, lint, 1.6), 0, height - lint / 2, -0.75); }

		// Fluted columns on wooden plinths, gilt capitals, the entablature across them and a crest over the arch.
		var cx = hw + 0.78, colH = ySp - 0.1 - (STAGE_H + 0.14);
		[-1, 1].forEach(function (sgn) {
			var x = sgn * cx;
			box(0.95, STAGE_H, 0.95, R.wood, x, STAGE_H / 2, 0.12, true);
			box(1.02, 0.1, 1.02, R.gilt, x, STAGE_H + 0.05, 0.12);
			var cg = new T.CylinderGeometry(0.29, 0.33, colH, 48, 6), p = cg.attributes.position;
			for (var k = 0; k < p.count; k++) { var ang = Math.atan2(p.getZ(k), p.getX(k)), f = 1 + 0.07 * Math.max(0, Math.cos(ang * 14)); p.setX(k, p.getX(k) * f); p.setZ(k, p.getZ(k) * f); }
			cg.computeVertexNormals();
			var col = new T.Mesh(cg, R.gilt);
			col.position.set(x, STAGE_H + 0.14 + colH / 2, 0.12);
			add(col, true);
			var cap = new T.Mesh(new T.CylinderGeometry(0.46, 0.31, 0.36, 32), R.ornate);
			cap.position.set(x, STAGE_H + 0.14 + colH + 0.18, 0.12);
			add(cap, true);
			box(1.0, 0.18, 1.0, R.gilt, x, STAGE_H + 0.14 + colH + 0.45, 0.12);
		});
		var entY = Math.max(yTop + 0.5, STAGE_H + 0.14 + colH + 0.75);
		box(cx * 2 + 1.2, 0.46, 0.9, R.gilt, 0, entY, -0.05, true);
		box(cx * 2 + 1.0, 0.24, 0.8, R.ornate, 0, entY - 0.34, -0.06);
		if (entY + 1.4 < height) {
			var crest = new T.Group();
			crest.position.set(0, entY + 0.85, 0.05);
			g.add(crest);
			var plate = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 0.14, 40), R.ornate);
			plate.rotation.x = Math.PI / 2;
			plate.scale.set(1, 1, 1.25);
			crest.add(plate);
			var rim = new T.Mesh(new T.TorusGeometry(0.57, 0.06, 10, 40), R.gilt);
			rim.scale.set(1, 1.25, 1);
			rim.position.z = 0.08;
			crest.add(rim);
			[-1, 1].forEach(function (s3) {
				var sc = new T.Mesh(new T.TorusGeometry(0.32, 0.06, 8, 24, Math.PI * 1.4), R.gilt);
				sc.position.set(s3 * 0.82, -0.12, 0.05);
				sc.rotation.z = s3 > 0 ? Math.PI * 0.9 : -Math.PI * 0.3;
				crest.add(sc);
			});
		}

		// Footlights along the front of the stage.
		var nf = Math.max(8, Math.round(openW / 0.75)), bulbs = new T.InstancedMesh(new T.SphereGeometry(0.045, 10, 6), new T.MeshBasicMaterial({ color: new T.Color(0xffe6b8).multiplyScalar(3), toneMapped: false }), nf), mx = new T.Matrix4();
		for (var i = 0; i < nf; i++) {
			var fx = -hw + 0.3 + (openW - 0.6) * i / (nf - 1);
			mx.makeTranslation(fx, STAGE_H + 0.05, -0.16);
			bulbs.setMatrixAt(i, mx);
			this.halo(fx, STAGE_H + 0.08, -0.12, 0.5, g, 0.55);
		}
		g.add(bulbs);

		// The backdrop, behind the curtains.
		var drop = new T.Mesh(new T.PlaneGeometry(openW, openH), new T.MeshBasicMaterial({ map: this.backdropTexture(), toneMapped: false }));
		drop.position.set(0, STAGE_H + openH / 2, -6.8);
		g.add(drop);

		// Curtains: two halves of deep folds, a gold fringe, hung from their outer edges so they draw to the sides.
		var velvet = R.velvet;
		this.velvetM = velvet;
		if (o.curtains !== false) {
			var cw = hw + 0.4, ch = openH + 0.3, folds = Math.max(6, Math.round(cw / 0.55)), cg2 = new T.PlaneGeometry(cw, ch, folds * 12, 6), pa = cg2.attributes.position;
			for (var j = 0; j < pa.count; j++) {
				var xx = pa.getX(j), yy = pa.getY(j);
				pa.setZ(j, Math.sin((xx + cw / 2) / cw * folds * Math.PI * 2) * (0.13 + 0.04 * (yy / ch)) + Math.sin(xx * 1.3) * 0.06);
				pa.setX(j, xx + cw / 2); // pivot at the outer edge
			}
			cg2.computeVertexNormals();
			[-1, 1].forEach(function (sgn) {
				var piv = new T.Group();
				piv.position.set(sgn * (hw + 0.3), STAGE_H + 0.03 + ch / 2, -1.35);
				var mesh = new T.Mesh(cg2, velvet);
				mesh.rotation.y = sgn < 0 ? 0 : Math.PI;
				mesh.castShadow = true;
				mesh.receiveShadow = true;
				var fr = new T.Mesh(new T.BoxGeometry(cw, 0.16, 0.3), R.gilt);
				fr.position.set(cw / 2, -ch / 2 + 0.08, 0);
				mesh.add(fr);
				piv.add(mesh);
				g.add(piv);
				self.curtains.push(piv);
			});
		}
		// The valance: swags across the top of the opening, a gilt rope along their hems and tassels between them.
		var W = openW + 0.9, H = Math.min(1.5, openH * 0.24), sw = Math.max(3, Math.round(openW / 3.2)), per = W / sw;
		var vg = new T.PlaneGeometry(W, H, sw * 40, 8), vp = vg.attributes.position, pts = [];
		var dropAt = function (x) { return Math.abs(Math.sin(Math.PI * (x + W / 2) / per)); };
		for (var v = 0; v < vp.count; v++) {
			var vx = vp.getX(v), vy = vp.getY(v), tt = (vy + H / 2) / H, d = dropAt(vx);
			vp.setY(v, vy + (1 - tt) * 0.55 * (1 - d));
			vp.setZ(v, Math.sin(vx * 5.3) * 0.08 * (0.3 + 0.7 * (1 - tt)) + (1 - tt) * 0.22 * d);
		}
		vg.computeVertexNormals();
		var val = new T.Mesh(vg, velvet), vy0 = yTop - H / 2 + 0.2;
		val.position.set(0, vy0, -1.15);
		add(val, true);
		for (var xx2 = -W / 2; xx2 <= W / 2 + 0.01; xx2 += 0.15) { var dd = dropAt(xx2); pts.push(new T.Vector3(xx2, vy0 - H / 2 + 0.55 * (1 - dd), -1.15 + 0.22 * dd + 0.05)); }
		add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 200, 0.045, 8), R.gilt));
		for (var q = 0; q <= sw; q++) {
			var tx = -W / 2 + q * per, ts = new T.Mesh(new T.ConeGeometry(0.09, 0.4, 12), R.gilt);
			ts.position.set(tx, vy0 - H / 2 + 0.33, -1.05);
			ts.rotation.x = Math.PI;
			add(ts);
		}

		if (o.boxes !== false) { this.buildBoxes(g, half, height, this.tiled(R.wall, 2, 2, 1.6), R.gilt, velvet); }
		if (o.chandelier !== false) { this.buildChandelier(g, height, back); }

		// A warm wash on the stage from inside the arch (the house lights and the follow spot come from richLights()).
		var sl = new T.SpotLight(0xffe2b8, 40, 0, 0.75, 0.7, 1.4);
		sl.position.set(0, yTop + 1.5, -1.6);
		sl.target.position.set(0, STAGE_H, -4.2);
		g.add(sl);
		g.add(sl.target);
		this.stageLight = sl;
		this.stageLook = new T.Vector3(0, STAGE_H + openH * 0.38, -3.6);
		this.curtainAim = new T.Vector3(0, STAGE_H + openH * 0.42, -1.4);
		this.stageAim = new T.Vector3(0, STAGE_H + 1.2, -3.6);
	};

	/**
	 * Rich finish, every look: pools of warm light from the ceiling, one shadow-casting wash over the seats, and (in the
	 * theatre) a follow spot from the back of the house on the closed curtain, which moves to the stage as it opens.
	 * Always the same lights: they are dimmed, never added or removed (that would recompile every shader).
	 */
	Room.prototype.richLights = function (half, height, back, depth) {
		var T = this.T, g = this.roomGroup, lk = this.lk, look = this.lookName, warm = look === 'cinema' ? 0x9cb8ff : 0xffb36b;
		this.house = [];
		for (var i = 0; i < 4; i++) {
			var z = lk.d0 + (back - lk.d0) * (i / 3), pl = new T.PointLight(warm, look === 'hall' ? 180 : 150, 0, 2);
			pl.position.set((i % 2 ? 1 : -1) * half * 0.42, height - 1.3, z);
			pl.userData.i = pl.intensity;
			g.add(pl);
			this.house.push(pl);
		}
		var wash = new T.SpotLight(look === 'cinema' ? 0xd8e2ff : 0xffe2b0, look === 'hall' ? 1400 : 1000, 0, 0.9, 0.65, 2);
		wash.position.set(0, height - 0.4, Math.min(lk.d0 - 1, 2));
		wash.target.position.set(0, 0, back * 0.62 + 1);
		wash.castShadow = true;
		var sh = this.small ? 512 : 1024;
		wash.shadow.mapSize.set(sh, sh);
		wash.shadow.bias = -0.0006;
		wash.shadow.normalBias = 0.02;
		wash.shadow.camera.near = 1;
		wash.shadow.camera.far = depth + 20;
		wash.userData.i = wash.intensity;
		g.add(wash);
		g.add(wash.target);
		this.house.push(wash);
		var b = this.bounds, fs = new T.SpotLight(0xfff0d8, look === 'theatre' ? 1100 : 0, 0, 0.09, 0.5, 2);
		fs.position.set(0, b.top + 7, back + 3.5);
		fs.target.position.copy(this.curtainAim || new T.Vector3(0, 3, -2));
		g.add(fs);
		g.add(fs.target);
		this.follow = fs;
		if (this.curtainAim) {
			// Wide enough for a pool of light on the middle of the closed curtain.
			fs.angle = Math.atan((this.openH * 0.36) / fs.position.distanceTo(this.curtainAim));
		}
		if (this.lampM) { this.lampM.color.multiplyScalar(2.4); }
	};

	/** The curtains and the light with them: 0 closed (house lights up, the follow spot on the curtain), 1 open. */
	Room.prototype.stageLights = function () {
		var k = this.open;
		this.curtains.forEach(function (p) { p.scale.x = 1 - 0.84 * k; });
		if (!this.rich) { return; }
		var dim = 1 - k * 0.45;
		(this.house || []).forEach(function (l) { l.intensity = l.userData.i * dim; });
		(this.halos || []).forEach(function (h) { h.material.opacity = h.userData.op * (0.5 + 0.5 * dim); });
		if (this.follow && this.curtainAim) {
			this.follow.target.position.lerpVectors(this.curtainAim, this.stageAim, k);
			this.follow.target.updateMatrixWorld();
		}
		if (this.stageLight) { this.stageLight.intensity = 14 + 36 * k; }
	};

	/** Move the curtains to v (0 closed, 1 open). */
	Room.prototype.curtainTo = function (v, ms) {
		var self = this, from = this.open;
		if (!this.curtains.length || from === v) { this.open = v; this.stageLights(); return; }
		if (this.o.reduced || !ms) { this.open = v; this.stageLights(); this.dirty = true; this.loop(); return; }
		this.tween(ms, function (k) { self.open = from + (v - from) * k; self.stageLights(); });
	};

	/** Side boxes: two tiers of two on each side wall, between the arch and the stalls. Part of the room, not for sale. */
	Room.prototype.buildBoxes = function (g, half, height, wallM, trim, velvet) {
		var T = this.T, self = this, x0 = half + 1.5, deep = 1.35, len = 1.55;
		var tiers = height >= 8.5 ? [2.7, 5.1] : [2.7];
		var front = this.mat({ color: this.cWall.clone().multiplyScalar(1.3), roughness: 0.8 });
		var sc = (this.o.colours || {}).seat, seat = this.chair();
		var seatM = this.mat({ color: (sc ? new T.Color(sc) : this.o.seats === 'velvet' ? new T.Color('#8a1424') : this.hue('curtain')).multiplyScalar(0.85), roughness: 0.8 });
		[-1, 1].forEach(function (sgn) {
			tiers.forEach(function (y) {
				[0.55, 0.55 + len + 0.25].forEach(function (z0) {
					var zc = z0 + len / 2, xc = sgn * (x0 - deep / 2);
					var slab = new T.Mesh(new T.BoxGeometry(deep, 0.2, len), front);
					slab.position.set(xc, y - 0.1, zc);
					g.add(slab);
					var par = new T.Mesh(new T.BoxGeometry(0.12, 0.85, len), front);
					par.position.set(sgn * (x0 - deep), y + 0.42, zc);
					g.add(par);
					var rail = new T.Mesh(new T.BoxGeometry(0.16, 0.07, len + 0.04), trim);
					rail.position.set(sgn * (x0 - deep), y + 0.88, zc);
					g.add(rail);
					var swag = new T.Mesh(new T.BoxGeometry(0.1, 0.4, len), velvet);
					swag.position.set(sgn * (x0 - deep + 0.04), y + 2.05, zc);
					g.add(swag);
					[-0.35, 0.35].forEach(function (dz) {
						var c = new T.Mesh(seat, seatM);
						c.position.set(sgn * (x0 - deep / 2 - 0.05), y, zc + dz);
						c.rotation.y = sgn < 0 ? -0.9 : 0.9; // turned towards the stage
						g.add(c);
					});
				});
			});
		});
	};

	/** A chandelier over the stalls: two gilt rings of candle lights and a crystal drop, one warm point light. */
	Room.prototype.buildChandelier = function (g, height, back) {
		// Over the middle of the stalls: seen from the balcony and the back rows, clear of the stage in the overview.
		var T = this.T, st = this.L.seats.filter(function (p) { return p.sec === 0; });
		var d1 = st.length ? Math.max.apply(null, st.map(function (p) { return p.z; })) : back;
		var y = height - 1.5, z = (this.lk.d0 + d1) / 2 + 0.6;
		var c = new T.Group();
		c.position.set(0, y, z);
		var chain = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 1.5, 6), this.trimM);
		chain.position.y = 0.75;
		c.add(chain);
		[[1.0, 0], [0.62, -0.42]].forEach(function (r) {
			var ring = new T.Mesh(new T.TorusGeometry(r[0], 0.045, 8, 48), this.trimM);
			ring.rotation.x = Math.PI / 2;
			ring.position.y = r[1];
			c.add(ring);
		}, this);
		var n1 = 14, n2 = 9, lights = new T.InstancedMesh(new T.SphereGeometry(0.07, 10, 6), new T.MeshBasicMaterial({ color: 0xffe6b8, toneMapped: false }), n1 + n2);
		var m = new T.Matrix4();
		for (var i = 0; i < n1 + n2; i++) {
			var outer = i < n1, a = (outer ? i / n1 : (i - n1) / n2) * Math.PI * 2, rr = outer ? 1.0 : 0.62;
			m.makeTranslation(Math.cos(a) * rr, (outer ? 0 : -0.42) + 0.1, Math.sin(a) * rr);
			lights.setMatrixAt(i, m);
		}
		c.add(lights);
		var drop = new T.Mesh(new T.SphereGeometry(0.22, 12, 10), new T.MeshBasicMaterial({ color: 0xfff1d6, toneMapped: false, transparent: true, opacity: 0.85 }));
		drop.scale.y = 1.6;
		drop.position.y = -0.85;
		c.add(drop);
		if (this.rich) { for (var hi = 0; hi < n1 + n2; hi += 2) { var hm = new T.Matrix4(); lights.getMatrixAt(hi, hm); var hp = new T.Vector3().setFromMatrixPosition(hm); this.halo(hp.x, hp.y, hp.z, 0.55, c, 0.5); } }
		if (!this.flat) {
			// The light stays when the chandelier is hidden: a change in the number of lights recompiles every shader.
			var pl = new T.PointLight(0xffd59a, 14, 16, 1.6);
			pl.position.set(0, y - 0.3, z);
			g.add(pl);
		}
		// Hidden in the overview: the camera looks in from above the cut-away ceiling, where a hanging chandelier
		// would sit right over the stage. It shows in a seat's view.
		c.visible = this.mode === 'seat';
		this.chand = c;
		g.add(c);
	};

	/** Cinema: a big screen on a dark front wall, masking round it, side drapes, steps lit at the row ends. */
	Room.prototype.buildCinema = function (g, half, height, wallM, trim) {
		var T = this.T, o = this.o, L = this.L, self = this;
		var sw = Math.min(half * 2 - 1.5, Math.max(10, L.width * 1.02)), sh = Math.min(height - 2.6, sw / 2.2), sy = 1.5;
		this.openW = sw;
		this.openH = sh;
		var front = new T.Mesh(new T.PlaneGeometry(half * 2 + 4, height), wallM);
		front.position.set(0, height / 2, -1.3);
		g.add(front);
		var screen = new T.Mesh(new T.PlaneGeometry(sw, sh), new T.MeshBasicMaterial({ map: this.backdropTexture(), toneMapped: false }));
		screen.position.set(0, sy + sh / 2, -1.2);
		g.add(screen);
		var mask = new T.MeshBasicMaterial({ color: 0x050507 });
		[[sw + 0.6, 0.3, 0, sy + sh + 0.15], [sw + 0.6, 0.3, 0, sy - 0.15], [0.3, sh, -sw / 2 - 0.15, sy + sh / 2], [0.3, sh, sw / 2 + 0.15, sy + sh / 2]].forEach(function (b) {
			var f = new T.Mesh(new T.BoxGeometry(b[0], b[1], 0.08), mask);
			f.position.set(b[2], b[3], -1.18);
			g.add(f);
		});
		var stage = new T.Mesh(new T.BoxGeometry(sw + 2, 0.5, 2.2), this.mat({ color: new T.Color(this.lk.stage), roughness: 0.9 }));
		stage.position.set(0, 0.25, -0.2);
		g.add(stage);
		if (o.curtains !== false) {
			var drape = this.mat({ color: this.hue('curtain'), roughness: 0.85, side: T.DoubleSide });
			var dg = new T.PlaneGeometry(1.4, height - 0.4, 24, 1), pa = dg.attributes.position;
			for (var i = 0; i < pa.count; i++) { pa.setZ(i, Math.sin(pa.getX(i) * 11) * 0.08); }
			dg.computeVertexNormals();
			[-1, 1].forEach(function (sgn) {
				var d = new T.Mesh(dg, drape);
				d.position.set(sgn * (sw / 2 + 1.1), (height - 0.4) / 2, -1.0);
				g.add(d);
			});
		}
		// Step lights: a small glow at each end of every row, as in a dark auditorium. One draw call.
		var ends = [], rows = {};
		L.seats.forEach(function (p) { var k = p.sec + ':' + p.row; (rows[k] = rows[k] || []).push(p); });
		Object.keys(rows).forEach(function (k) {
			var r = rows[k], us = r.map(function (p) { return (p.s.x - L.mid) * P; });
			ends.push([Math.min.apply(null, us) - P * 0.9, r[0].y, r[0].d], [Math.max.apply(null, us) + P * 0.9, r[0].y, r[0].d]);
		});
		if (ends.length) {
			var steps = new T.InstancedMesh(new T.BoxGeometry(0.16, 0.05, 0.08), new T.MeshBasicMaterial({ color: this.lk.lamp, toneMapped: false }), ends.length), m = new T.Matrix4();
			ends.forEach(function (e, i) { m.makeTranslation(e[0], e[1] + 0.04, e[2] - ROW / 2 + 0.06); steps.setMatrixAt(i, m); });
			g.add(steps);
		}
		if (!this.flat) {
			// The screen's light falls on the rows: cool, from the front.
			var spill = new T.DirectionalLight(0xc8d8ff, 0.9);
			spill.position.set(0, sy + sh * 0.6, -1);
			spill.target.position.set(0, 0, 12);
			g.add(spill);
			g.add(spill.target);
		}
		this.stageLook = new T.Vector3(0, sy + sh * 0.46, -1.2);
	};

	/** Hall: a flat floor, a low platform with a lectern, a hanging screen or banner, pendant lights. */
	Room.prototype.buildHall = function (g, half, height, depth, wallM, trim) {
		var T = this.T, L = this.L, self = this;
		var pw = Math.min(half * 2 - 1, Math.max(8, L.width * 0.8)), ph = 0.6;
		this.openW = Math.min(pw * 0.62, 7.5);
		this.openH = this.openW * 9 / 16;
		var front = new T.Mesh(new T.PlaneGeometry(half * 2 + 4, height), wallM);
		front.position.set(0, height / 2, -5.2);
		g.add(front);
		var wood = this.mat({ color: new T.Color(this.lk.stage), roughness: 0.6 });
		var plat = new T.Mesh(new T.BoxGeometry(pw, ph, 4.6), wood);
		plat.position.set(0, ph / 2, -2.9);
		g.add(plat);
		var edge = new T.Mesh(new T.BoxGeometry(pw + 0.04, 0.06, 0.06), trim);
		edge.position.set(0, ph, -0.6);
		g.add(edge);
		var lect = new T.Mesh(new T.BoxGeometry(0.7, 1.1, 0.5), wood);
		lect.position.set(pw * 0.28, ph + 0.55, -2.2);
		lect.rotation.y = -0.25;
		g.add(lect);
		var sy = ph + 1.6;
		var banner = new T.Mesh(new T.PlaneGeometry(this.openW, this.openH), new T.MeshBasicMaterial({ map: this.backdropTexture(), toneMapped: false }));
		banner.position.set(0, sy + this.openH / 2, -5.1);
		g.add(banner);
		var frame = new T.Mesh(new T.BoxGeometry(this.openW + 0.16, this.openH + 0.16, 0.04), this.mat({ color: this.hue('curtain'), roughness: 0.8 }));
		frame.position.set(0, sy + this.openH / 2, -5.14);
		g.add(frame);
		// Pendant lights in two lines down the hall.
		var cord = new T.CylinderGeometry(0.012, 0.012, 1.2, 4), cordM = new T.MeshBasicMaterial({ color: 0x2a2622 });
		var shade = new T.CylinderGeometry(0.12, 0.34, 0.3, 16, 1, true), shadeM = this.mat({ color: this.hue('trim'), roughness: 0.4, metalness: 0.6, side: T.DoubleSide });
		var n = Math.max(2, Math.round(depth / 4.5)), hang = new T.Group();
		[-1, 1].forEach(function (sgn) {
			for (var i = 0; i < n; i++) {
				var z = 0.8 + i * (depth / n), x = sgn * Math.max(2.4, half * 0.42);
				var c = new T.Mesh(cord, cordM); c.position.set(x, height - 0.6, z); hang.add(c);
				var s = new T.Mesh(shade, shadeM); s.position.set(x, height - 1.35, z); hang.add(s);
				var b = new T.Mesh(self.lampG, self.lampM); b.position.set(x, height - 1.45, z); hang.add(b);
			}
		});
		// Like the chandelier: hidden in the overview (they would hang over the seats), shown in a seat's view.
		hang.visible = this.mode === 'seat';
		this.chand = hang;
		g.add(hang);
		if (!this.flat) {
			var sun = new T.DirectionalLight(0xfff4e0, 1.1);
			sun.position.set(-8, height + 4, depth * 0.6);
			g.add(sun);
			var spot = new T.SpotLight(0xfff0d8, 30, 0, 0.6, 0.7, 1.2);
			spot.position.set(0, height - 0.3, 3);
			spot.target.position.set(0, ph + 1, -2.6);
			g.add(spot);
			g.add(spot.target);
		}
		this.stageLook = new T.Vector3(0, ph + 1.5, -3.2);
	};

	Room.prototype.backdropTexture = function () {
		var T = this.T, self = this, look = this.lookName;
		var cv = document.createElement('canvas');
		cv.width = 1024;
		cv.height = 576;
		var x = cv.getContext('2d');
		var stops = look === 'cinema' ? [['#0f2a4a', 0], ['#3c6a92', 0.55], ['#e0a46a', 1]] : look === 'hall' ? [['#26333f', 0], ['#3d5466', 1]] : [['#141b2f', 0], ['#3b2c3e', 0.65], ['#6b4632', 1]];
		var gr = x.createLinearGradient(0, 0, 0, 576);
		stops.forEach(function (st) { gr.addColorStop(st[1], st[0]); });
		x.fillStyle = gr;
		x.fillRect(0, 0, 1024, 576);
		var rg = x.createRadialGradient(512, look === 'cinema' ? 400 : 330, 10, 512, 330, look === 'cinema' ? 520 : 380);
		rg.addColorStop(0, look === 'hall' ? 'rgba(255,255,255,.18)' : 'rgba(255,214,160,.55)');
		rg.addColorStop(1, 'rgba(255,214,160,0)');
		x.fillStyle = rg;
		x.fillRect(0, 0, 1024, 576);
		var tex = new T.CanvasTexture(cv);
		tex.colorSpace = T.SRGBColorSpace;
		if (this.o.backdrop) {
			new T.TextureLoader().load(this.o.backdrop, function (img) {
				img.colorSpace = T.SRGBColorSpace;
				// Cover the opening without stretching.
				var a = img.image.width / img.image.height, b = self.openW / self.openH;
				if (a > b) { img.repeat.set(b / a, 1); img.offset.set((1 - b / a) / 2, 0); }
				else { img.repeat.set(1, a / b); img.offset.set(0, (1 - a / b) / 2); }
				self.roomGroup.traverse(function (m) { if (m.material && m.material.map === tex) { m.material.map = img; m.material.needsUpdate = true; } });
				tex.dispose();
				self.dirty = true;
			});
		}
		return tex;
	};

	/* ------------------------------------------------------------------ Colours */

	Room.prototype.sync = function () {
		if (!this.seats) { return; }
		var T = this.T, o = this.o, c = o.colours || {}, mesh = this.seats, glow = this.glow, gc = this.glowCol, self = this;
		var pick = new T.Color(c.pick || '#00b295'), taken = new T.Color(c.taken3d || '#2b2d33'), house = new T.Color('#1d1e22');
		var velvet = o.seats === 'velvet', seat = new T.Color(c.seat || '#8a1424'), gold = new T.Color(c.free || '#e2b04a');
		var bands = {};
		this.map.bands.forEach(function (b) { bands[b.key] = new T.Color(b.color || '#7b8794'); });
		var col = new T.Color(), lit = new T.Color();
		this.L.seats.forEach(function (p, i) {
			var st = o.state(p.s.id), g = 0;
			lit.setRGB(0, 0, 0);
			if (st.picked) { col.copy(pick); lit.copy(pick); g = 0.55; }
			else if (st.state === 'mine') { col.copy(pick).multiplyScalar(0.55); lit.copy(col); g = 0.2; }
			else if (st.state === 'taken') { col.copy(velvet ? seat.clone().multiplyScalar(0.55) : taken); }
			else if (st.state === 'house') { col.copy(velvet ? seat.clone().multiplyScalar(0.3) : house); }
			else if (velvet) { col.copy(gold); lit.copy(gold); g = 0.06; } // a free seat is gold: the seat colour is for taken ones
			else { col.copy(bands[p.s.band] || bands[Object.keys(bands)[0]] || pick); lit.copy(col); g = 0.14; }
			if (self.hover === i && (st.state === 'free' || st.picked)) { col.offsetHSL(0, 0, 0.12); g += 0.25; }
			mesh.setColorAt(i, col);
			glow[i] = g;
			gc[i * 3] = lit.r; gc[i * 3 + 1] = lit.g; gc[i * 3 + 2] = lit.b;
		});
		mesh.instanceColor.needsUpdate = true;
		mesh.geometry.attributes.aGlow.needsUpdate = true;
		mesh.geometry.attributes.aGlowCol.needsUpdate = true;
		this.dirty = true;
	};

	/* ------------------------------------------------------------------ Camera */

	Room.prototype.overviewPose = function () {
		if (this.o.view === 'house') { return this.housePose(); }
		// High at the back, looking down over every section to the stage: the whole house in one view.
		var T = this.T, b = this.bounds, aspect = this.aspect || 1.6;
		var fit = (b.half * 1.05) / Math.tan(this.camera.fov * Math.PI / 360) / Math.min(aspect, 2);
		// The walls and ceiling face inwards, so from outside the room they are not drawn: a cutaway.
		if (aspect < 1) {
			// Portrait (phones): closer and higher, looking down, so the room fills the tall frame.
			return { pos: new T.Vector3(0, b.top + 8 + b.half * 1.4, b.back + 2), look: new T.Vector3(0, 0, b.back * 0.36) };
		}
		var z = Math.max(b.back + 4.5, fit * 0.72);
		return { pos: new T.Vector3(0, b.top + 12, z), look: new T.Vector3(0, 0, b.back * 0.3) };
	};

	/**
	 * From the back of the house, high up: the whole arch (or screen) and every row in the frame. The camera backs away
	 * along a fixed slope until every key point (the top of the arch, the stage corners, the back row's ends) fits.
	 */
	Room.prototype.housePose = function () {
		var T = this.T, b = this.bounds, cam = this.camera, L = this.L, hw = (this.openW || 9) / 2 + (this.rich ? 2.1 : 0.6);
		var topY = STAGE_H + (this.openH || 6) + (this.rich ? 1.6 : 0.5);
		if (this.lookName !== 'theatre') { topY = Math.max(STAGE_H, 1.5) + (this.openH || 5) + 0.4; }
		var pts = [new T.Vector3(-hw, topY, -0.6), new T.Vector3(hw, topY, -0.6), new T.Vector3(-hw, 0.2, 0.2), new T.Vector3(hw, 0.2, 0.2)];
		L.seats.forEach(function (p) { if (p.z > b.back - 1.2) { pts.push(new T.Vector3(p.x, p.y, p.z + 0.4), new T.Vector3(p.x, p.y + 1.1, p.z + 0.2)); } });
		var minX = 0, maxX = 0;
		L.seats.forEach(function (p) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); });
		pts.push(new T.Vector3(minX - 0.4, 0, b.back * 0.5), new T.Vector3(maxX + 0.4, 0, b.back * 0.5));
		var look = new T.Vector3(0, topY * 0.32, b.back * 0.34);
		var portrait = (this.aspect || 1.6) < 1, slope = portrait ? 0.95 : 0.72; // rise over run of the line of sight
		var dir = new T.Vector3(0, slope, 1).normalize(), pos = new T.Vector3(), lo = 4, hi = 160, v = new T.Vector3();
		cam.aspect = this.aspect || 1.6;
		cam.updateProjectionMatrix();
		var fits = function (d) {
			pos.copy(look).addScaledVector(dir, d);
			cam.position.copy(pos);
			cam.lookAt(look);
			cam.updateMatrixWorld();
			for (var i = 0; i < pts.length; i++) {
				v.copy(pts[i]).project(cam);
				if (Math.abs(v.x) > 0.94 || Math.abs(v.y) > 0.92 || v.z > 1) { return false; }
			}
			return true;
		};
		for (var it = 0; it < 22; it++) { var mid = (lo + hi) / 2; if (fits(mid)) { hi = mid; } else { lo = mid; } }
		fits(hi);
		return { pos: pos.clone(), look: look };
	};

	Room.prototype.seatPose = function (i) {
		var T = this.T, p = this.L.seats[i];
		var fwd = new T.Vector3(Math.sin(p.rot) * -0.08, 0, -0.08 * Math.cos(p.rot));
		return { pos: new T.Vector3(p.x, p.y + EYE, p.z).add(fwd), look: this.stageLook.clone() };
	};

	Room.prototype.go = function (pose, ms) {
		var self = this, T = this.T;
		this.yaw = 0;
		this.pitch = 0;
		if (!this.pos || this.o.reduced || !ms) {
			this.pos = pose.pos.clone();
			this.look = pose.look.clone();
			this.dirty = true;
			this.loop();
			return;
		}
		var p0 = this.pos.clone(), l0 = this.look.clone(), lift = Math.min(2.2, p0.distanceTo(pose.pos) * 0.12);
		this.tween(ms, function (k) {
			self.pos.lerpVectors(p0, pose.pos, k);
			self.pos.y += Math.sin(Math.PI * k) * lift;
			self.look.lerpVectors(l0, pose.look, k);
		});
	};

	Room.prototype.overview = function (instant) {
		this.mode = 'room';
		if (this.o.curtainStart === 'closed' && this.ready) { this.curtainTo(0, instant ? 0 : 1800); }
		this.go(this.overviewPose(), instant ? 0 : 1300);
		if (this.chand) { this.chand.visible = false; }
		this.host.classList.remove('is-seat-view');
		if (this.o.onView) { this.o.onView(null); }
	};

	Room.prototype.flyTo = function (id) {
		var i = this.index[id];
		if (i === undefined || !this.ready) { return; }
		this.mode = 'seat';
		this.seatId = id;
		this.go(this.seatPose(i), 1600);
		if (this.open < 1) { this.curtainTo(1, 2200); } // the curtain goes up as the visitor sits down
		if (this.chand) { this.chand.visible = true; }
		this.host.classList.add('is-seat-view');
		if (this.o.onView) { this.o.onView(this.L.seats[i].s); }
	};

	Room.prototype.tween = function (ms, step, done) {
		this.anims.push({ t0: performance.now(), ms: ms, step: step, done: done });
		this.loop();
	};

	Room.prototype.openCurtains = function () {
		var self = this;
		if (!this.curtains.length) { return; }
		if (this.o.reduced) { this.curtainTo(1); return; }
		setTimeout(function () { self.curtainTo(1, 2400); }, 350);
	};

	/* ------------------------------------------------------------------ Frame loop */

	Room.prototype.loop = function () {
		if (this.raf || !this.renderer || this.hold) { return; }
		var self = this;
		this.raf = requestAnimationFrame(function () { self.raf = 0; self.frame(); });
	};

	Room.prototype.frame = function () {
		var now = performance.now(), T = this.T;
		this.anims = this.anims.filter(function (a) {
			var k = Math.min(1, (now - a.t0) / a.ms);
			a.step(ease(k));
			if (k >= 1 && a.done) { a.done(); }
			return k < 1;
		});
		if (this.anims.length) { this.dirty = true; }
		if (this.dirty && this.visible) {
			var cam = this.camera;
			cam.position.copy(this.pos);
			var dir = new T.Vector3().subVectors(this.look, this.pos);
			var len = dir.length();
			var sph = { th: Math.atan2(dir.x, dir.z) + this.yaw, ph: Math.asin(Math.max(-1, Math.min(1, dir.y / len))) + this.pitch };
			var tgt = new T.Vector3(Math.sin(sph.th) * Math.cos(sph.ph), Math.sin(sph.ph), Math.cos(sph.th) * Math.cos(sph.ph)).multiplyScalar(len).add(this.pos);
			cam.lookAt(tgt);
			if (this.post) { this.post.render(this.scene, cam); } else { this.renderer.render(this.scene, cam); }
			this.dirty = false;
		}
		if (this.anims.length) { this.loop(); }
	};

	Room.prototype.resize = function () {
		if (!this.renderer) { return; }
		var r = this.host.querySelector('[data-room-stage]').getBoundingClientRect();
		var w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
		this.renderer.setSize(w, h, false);
		if (this.post) { var db = this.renderer.getDrawingBufferSize(new this.T.Vector2()); this.post.size(db.x, db.y); }
		this.camera.aspect = this.aspect = w / h;
		this.camera.updateProjectionMatrix();
		if (this.mode === 'room' && this.pos && !this.anims.length) { var p = this.overviewPose(); this.pos = p.pos; this.look = p.look; }
		this.dirty = true;
		this.loop();
	};

	/* ------------------------------------------------------------------ Pointer */

	Room.prototype.hit = function (e) {
		var T = this.T, r = this.canvas.getBoundingClientRect();
		var v = new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
		this.ray = this.ray || new T.Raycaster();
		this.ray.setFromCamera(v, this.camera);
		var h = this.ray.intersectObject(this.seats, false)[0];
		return h ? h.instanceId : -1;
	};

	Room.prototype.bind = function () {
		var self = this, cv = this.canvas, down = null, tip = this.host.querySelector('[data-room-tip]');
		cv.addEventListener('pointerdown', function (e) {
			down = { x: e.clientX, y: e.clientY, yaw: self.yaw, pitch: self.pitch, moved: false };
			cv.setPointerCapture(e.pointerId);
		});
		cv.addEventListener('pointermove', function (e) {
			if (down) {
				var dx = e.clientX - down.x, dy = e.clientY - down.y;
				if (Math.abs(dx) + Math.abs(dy) > 6) { down.moved = true; }
				if (down.moved) {
					// Look around, within limits: the stage stays the point of the room.
					self.yaw = Math.max(-0.6, Math.min(0.6, down.yaw - dx * 0.004));
					self.pitch = Math.max(-0.25, Math.min(0.25, down.pitch + dy * 0.003));
					self.dirty = true;
					self.loop();
				}
				return;
			}
			if (e.pointerType !== 'mouse') { return; }
			var i = self.hit(e);
			if (i !== self.hover) {
				self.hover = i;
				self.sync();
				self.loop();
			}
			cv.style.cursor = i > -1 ? 'pointer' : 'grab';
			if (tip) {
				if (i > -1 && self.o.label) {
					tip.textContent = self.o.label(self.L.seats[i].s.id);
					tip.hidden = false;
					var r = self.host.getBoundingClientRect();
					tip.style.left = Math.round(e.clientX - r.left) + 'px';
					tip.style.top = Math.round(e.clientY - r.top) + 'px';
				} else { tip.hidden = true; }
			}
		});
		cv.addEventListener('pointerleave', function () { if (tip) { tip.hidden = true; } if (self.hover > -1) { self.hover = -1; self.sync(); self.loop(); } });
		cv.addEventListener('pointerup', function (e) {
			var d = down;
			down = null;
			if (!d || d.moved) { return; }
			var i = self.hit(e);
			if (i < 0) { return; }
			if (tip) { tip.hidden = true; }
			self.o.onPick(self.L.seats[i].s.id); // the plan picks it, and flies here when it was picked
		});
		if (window.ResizeObserver) {
			this.ro = new ResizeObserver(function () { self.resize(); });
			this.ro.observe(this.host);
		} else { window.addEventListener('resize', function () { self.resize(); }); }
		if (window.IntersectionObserver) {
			this.io = new IntersectionObserver(function (en) { self.visible = en[0].isIntersecting; if (self.visible) { self.dirty = true; self.loop(); } });
			this.io.observe(this.host);
		}
	};

	/* ------------------------------------------------------------------ Another performance */

	Room.prototype.setMap = function (map) {
		if (!this.ready) { this.o.map = map; return; }
		this.hover = -1;
		this.buildSeats(map);
		if (this.mode === 'seat') { this.overview(true); }
		this.dirty = true;
		this.loop();
	};

	Room.prototype.dispose = function (obj) {
		obj.traverse(function (m) {
			if (m.geometry) { m.geometry.dispose(); }
			if (m.material) { (Array.isArray(m.material) ? m.material : [m.material]).forEach(function (x) { if (!x.userData.keep) { x.dispose(); } }); }
		});
	};

	window.UPWSeats3D = Room;
}());
