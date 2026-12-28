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
 *   var room = new UPWSeats3D(host, { map, t, three, backdrop, curtains, curve, fly, reduced, colours,
 *                                    look: theatre|cinema|hall, seats: band|velvet, light: lit|flat, chandelier, boxes,
 *                                    state(id) -> {state, picked}, onPick(id) -> bool picked });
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
		this.flat = o.light === 'flat';
		var self = this;
		host.classList.add('is-loading');
		this.bar = host.querySelector('[data-room-bar]');
		loadThree(o.three, function (f) { self.progress(f * 0.7); }).then(function (lib) {
			self.progress(0.75);
			return self.build(lib);
		}).then(function () {
			self.progress(1);
			host.classList.remove('is-loading');
			host.classList.add('is-ready');
			self.ready = true;
			self.openCurtains();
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

	Room.prototype.build = function (lib) {
		var T = lib.THREE, self = this, o = this.o;
		this.T = T;
		var canvas = document.createElement('canvas');
		canvas.className = 'sc-seats__canvas';
		canvas.setAttribute('role', 'img');
		canvas.setAttribute('aria-label', this.t.roomLabel || '');
		var renderer;
		try {
			renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
		} catch (e) {
			return Promise.reject(e);
		}
		this.small = Math.min(window.innerWidth, window.innerHeight) < 700;
		renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.small ? 1.5 : 1.75));
		renderer.outputColorSpace = T.SRGBColorSpace;
		renderer.toneMapping = T.ACESFilmicToneMapping;
		renderer.toneMappingExposure = this.lk.exposure;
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
			scene.environment = pm.fromScene(new lib.RoomEnvironment(), 0.04).texture;
			scene.environmentIntensity = lk.env;
			pm.dispose();
		}

		this.camera = new T.PerspectiveCamera(42, 1, 0.1, 140);
		// Flat: an even light from above and one soft key, no lamps or reflections, so the colours read plainly.
		scene.add(new T.HemisphereLight(lk.sky, lk.ground, this.flat ? Math.max(1.3, lk.hemi * 1.6) : lk.hemi));
		if (this.flat) {
			var key = new T.DirectionalLight(0xffffff, 0.9);
			key.position.set(-6, 14, 10);
			scene.add(key);
		}

		this.buildSeats(o.map);
		this.buildRoom();
		this.overview(true);
		this.resize();
		this.bind();

		// Prepare every shader before the room shows, so the first frame does not stutter.
		var compile = renderer.compileAsync ? renderer.compileAsync(scene, this.camera) : Promise.resolve();
		return compile.then(function () { self.dirty = true; self.loop(); });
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
		var T = this.T, parts = {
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
		var mat = this.mat({ roughness: this.lookName === 'hall' ? 0.55 : 0.78, metalness: 0.0 });
		// Free seats glow faintly (in their own colour, or gold for velvet seats), picked ones more: an emissive term
		// fed per instance, so a pick changes two attributes and never recompiles a shader.
		mat.onBeforeCompile = function (sh) {
			sh.vertexShader = 'attribute float aGlow;\nattribute vec3 aGlowCol;\nvarying float vGlow;\nvarying vec3 vGlowCol;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;\nvGlowCol = aGlowCol;');
			sh.fragmentShader = 'varying float vGlow;\nvarying vec3 vGlowCol;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlowCol * vGlow;');
		};
		var mesh = new T.InstancedMesh(geo, mat, n);
		mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
		var m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), one = new T.Vector3(1, 1, 1), flat = new T.Vector3(1.1, 0.16, 1.1), white = new T.Color(1, 1, 1);
		this.index = {};
		this.L.seats.forEach(function (p, i) {
			e.set(0, p.rot, 0);
			q.setFromEuler(e);
			// A wheelchair space is an open spot, not a chair: a low platform in the band's colour.
			m.compose(new T.Vector3(p.x, p.y, p.z), q, p.s.kind === 'wheelchair' ? flat : one);
			mesh.setMatrixAt(i, m);
			mesh.setColorAt(i, white);
			self.index[p.s.id] = i;
		});
		this.seats = mesh;
		g.add(mesh);

		// The treads the rows stand on: one merged strip per row, curved like the row.
		var tread = [], self2 = this;
		var byRow = {};
		this.L.seats.forEach(function (p) {
			var k = p.sec + ':' + p.row;
			(byRow[k] = byRow[k] || []).push(p);
		});
		Object.keys(byRow).forEach(function (k) { self2.treadRow(byRow[k], tread); });
		var tg = new T.BufferGeometry();
		tg.setAttribute('position', new T.Float32BufferAttribute(tread, 3));
		tg.computeVertexNormals();
		g.add(new T.Mesh(tg, this.mat({ color: this.cWall.clone().lerp(new T.Color(this.lk.tread), 0.6), roughness: 0.95 })));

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

	Room.prototype.treadRow = function (row, out) {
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

		var floor = new T.Mesh(new T.PlaneGeometry(half * 2 + 4, depth + 14), floorM);
		floor.rotation.x = -Math.PI / 2;
		floor.position.set(0, 0, depth / 2 - 6);
		g.add(floor);
		[-1, 1].forEach(function (sgn) {
			var w = new T.Mesh(new T.PlaneGeometry(depth + 14, height), wallM);
			w.position.set(sgn * (half + 1.5), height / 2, depth / 2 - 6);
			w.rotation.y = -sgn * Math.PI / 2;
			g.add(w);
			if (look === 'hall') { return; }
			// Wall lamps: small glows, no real lights (they would cost every frame).
			for (var i = 0; i < 4; i++) {
				var lamp = new T.Mesh(self.lampG, self.lampM);
				lamp.position.set(sgn * (half + 1.38), (look === 'cinema' ? 2.4 : 3.2) + (i % 2) * 0.2, 3 + i * (depth / 4));
				g.add(lamp);
			}
		});
		var bw = new T.Mesh(new T.PlaneGeometry(half * 2 + 4, height), wallM);
		bw.position.set(0, height / 2, depth);
		bw.rotation.y = Math.PI;
		g.add(bw);
		var ceil = new T.Mesh(new T.PlaneGeometry(half * 2 + 4, depth + 14), wallM);
		ceil.rotation.x = Math.PI / 2;
		ceil.position.set(0, height, depth / 2 - 6);
		g.add(ceil);

		this.curtains = [];
		if (look === 'cinema') { this.buildCinema(g, half, height, wallM, trim); }
		else if (look === 'hall') { this.buildHall(g, half, height, depth, wallM, trim); }
		else { this.buildTheatre(g, half, height, back, wallM, trim); }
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
		if (!this.flat) {
			var pl = new T.PointLight(0xffd59a, 14, 16, 1.6);
			pl.position.y = -0.3;
			c.add(pl);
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
			else if (st.state === 'taken') { col.copy(velvet ? seat.clone().multiplyScalar(0.32) : taken); }
			else if (st.state === 'house') { col.copy(velvet ? seat.clone().multiplyScalar(0.22) : house); }
			else if (velvet) { col.copy(seat); lit.copy(gold); g = 0.09; }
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
		if (this.chand) { this.chand.visible = true; }
		this.host.classList.add('is-seat-view');
		if (this.o.onView) { this.o.onView(this.L.seats[i].s); }
	};

	Room.prototype.tween = function (ms, step, done) {
		this.anims.push({ t0: performance.now(), ms: ms, step: step, done: done });
		this.loop();
	};

	Room.prototype.openCurtains = function () {
		var c = this.curtains;
		if (!c.length) { return; }
		if (this.o.reduced) { c.forEach(function (p) { p.scale.x = 0.16; }); this.dirty = true; this.loop(); return; }
		var self = this;
		setTimeout(function () {
			self.tween(2400, function (k) { c.forEach(function (p) { p.scale.x = 1 - 0.84 * k; }); });
		}, 350);
	};

	/* ------------------------------------------------------------------ Frame loop */

	Room.prototype.loop = function () {
		if (this.raf || !this.renderer) { return; }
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
			this.renderer.render(this.scene, cam);
			this.dirty = false;
		}
		if (this.anims.length) { this.loop(); }
	};

	Room.prototype.resize = function () {
		if (!this.renderer) { return; }
		var r = this.host.querySelector('[data-room-stage]').getBoundingClientRect();
		var w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
		this.renderer.setSize(w, h, false);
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
			if (m.material) { (Array.isArray(m.material) ? m.material : [m.material]).forEach(function (x) { x.dispose(); }); }
		});
	};

	window.UPWSeats3D = Room;
}());
