/**
 * Living Scene — the engine.
 *
 * A scene is made of optional layers. This file holds the ones every scene shares and draws them in ONE WebGL pass:
 *   picture (cover-fitted to a focal point) → surface (water waves + pointer ripples bend it) → shadows of what swims
 *   and floats → light (caustics) → what swims (drawn by a creature module into a 2D canvas, sampled as a texture so
 *   the water bends it too) → rays of light from above, or glowing water at night → the glint of the surface.
 * What floats on the surface is drawn by a floater module into a 2D canvas above, unbent, and so is what flies (birds,
 * butterflies, fireflies: the flyers slot), with any shadow it casts on the ground or the water.
 * What falls (rain, snow, petals, leaves, bubbles, or golden dots that gather into a picture: ls-gold, which draws its
 * dots on a small WebGL canvas of its own over the top layer) is drawn last, in front.
 *
 * Modules (ls-<name>.js) load only when a scene uses them, and register with window.upwLiving.define(name, factory).
 * factory(scene, opts) returns { update(dt), draw(ctx), shadow(ctx) } — every method optional.
 *
 * The <img> under the canvas is the real picture: it shows first, stays with less motion, without WebGL or if the
 * graphics context is lost. The scene stops when it is off screen.
 */
(function () {
	'use strict';

	var CFG = window.upwLivingCfg || {};
	var LS = window.upwLiving = window.upwLiving || { mods: {}, wait: {} };
	LS.define = function (name, factory) {
		LS.mods[name] = factory;
		var w = LS.wait[name] || [];
		LS.wait[name] = [];
		for (var i = 0; i < w.length; i++) { w[i](factory); }
	};

	// A picture of your own is turned to lie head-right, trimmed to what is visible: its long axis is found from the
	// visible pixels (the main direction of their spread) and laid level, and the head is taken to be the fuller end
	// (a fish, a turtle, a newt is fuller at the head than at the tail). head = 'right' | 'left' | 'up' | 'down' sets it
	// by hand; 'auto' (or empty) guesses. Shared by the modules that take a creature picture (ls-koi, ls-glide).
	LS.upright = function (img, head) {
		var w0 = img.naturalWidth, h0 = img.naturalHeight, sc = Math.min(1, 160 / Math.max(w0, h0));
		var sw = Math.max(2, Math.round(w0 * sc)), sh = Math.max(2, Math.round(h0 * sc));
		var c = document.createElement('canvas'); c.width = sw; c.height = sh;
		var x = c.getContext('2d'); x.drawImage(img, 0, 0, sw, sh);
		var d = x.getImageData(0, 0, sw, sh).data, n = 0, mx = 0, my = 0, i, px, py;
		for (py = 0; py < sh; py++) { for (px = 0; px < sw; px++) { if (d[(py * sw + px) * 4 + 3] > 40) { n++; mx += px; my += py; } } }
		if (n < 10) { return null; }
		mx /= n; my /= n;
		var cxx = 0, cyy = 0, cxy = 0;
		for (py = 0; py < sh; py++) { for (px = 0; px < sw; px++) { if (d[(py * sw + px) * 4 + 3] > 40) { var dx = px - mx, dy = py - my; cxx += dx * dx; cyy += dy * dy; cxy += dx * dy; } } }
		var ang = 0.5 * Math.atan2(2 * cxy, cxx - cyy);
		if (head === 'right') { ang = 0; } else if (head === 'left') { ang = Math.PI; } else if (head === 'down') { ang = Math.PI / 2; } else if (head === 'up') { ang = -Math.PI / 2; }
		else {
			// Which end of the long axis is fuller: the head.
			var ca = Math.cos(ang), sa = Math.sin(ang), lo = 1e9, hi = -1e9, pr = [];
			for (py = 0; py < sh; py++) { for (px = 0; px < sw; px++) { if (d[(py * sw + px) * 4 + 3] > 40) { var t = (px - mx) * ca + (py - my) * sa; pr.push(t); if (t < lo) { lo = t; } if (t > hi) { hi = t; } } } }
			var span = hi - lo || 1, a = 0, b = 0;
			for (i = 0; i < pr.length; i++) { var f = (pr[i] - lo) / span; if (f < 0.35) { a++; } else if (f > 0.65) { b++; } }
			if (a > b) { ang += Math.PI; }
		}
		// Turn by -ang about the middle, into a canvas just big enough, then trim to the visible part.
		var W = Math.ceil(Math.abs(w0 * Math.cos(ang)) + Math.abs(h0 * Math.sin(ang))), H = Math.ceil(Math.abs(w0 * Math.sin(ang)) + Math.abs(h0 * Math.cos(ang)));
		var s2 = Math.min(1, 1024 / Math.max(W, H)), r = document.createElement('canvas');
		r.width = Math.max(2, Math.round(W * s2)); r.height = Math.max(2, Math.round(H * s2));
		var rx = r.getContext('2d');
		rx.translate(r.width / 2, r.height / 2); rx.rotate(-ang); rx.scale(s2, s2); rx.drawImage(img, -w0 / 2, -h0 / 2);
		var e = rx.getImageData(0, 0, r.width, r.height).data, x0 = r.width, y0 = r.height, x1 = 0, y1 = 0;
		for (py = 0; py < r.height; py++) { for (px = 0; px < r.width; px++) { if (e[(py * r.width + px) * 4 + 3] > 20) { if (px < x0) { x0 = px; } if (px > x1) { x1 = px; } if (py < y0) { y0 = py; } if (py > y1) { y1 = py; } } } }
		if (x1 <= x0 || y1 <= y0) { return null; }
		var out = document.createElement('canvas'); out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
		out.getContext('2d').drawImage(r, -x0, -y0);
		out.naturalWidth = out.width; out.naturalHeight = out.height;
		return out;
	};

	var REDUCE = CFG.reducedMotion !== false && !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
	var MOD_FILE = { koi: 'koi', lily_pads: 'pads', rain: 'fall', snow: 'fall', petals: 'fall', leaves: 'fall', bubbles: 'fall', shoal: 'sea', turtle: 'sea', jellyfish: 'sea', manta: 'sea', birds: 'air', butterflies: 'air', fireflies: 'air', gold: 'gold', glider: 'glide' };
	var MODES = { water: 1, reflection: 2, shimmer: 3, sway: 4, underwater: 5, field: 6 };
	var MAX_W = 30, MAX_R = 16;

	function loadMod(kind, cb) {
		var name = MOD_FILE[kind];
		if (!name) { cb(null); return; }
		if (LS.mods[name]) { cb(LS.mods[name]); return; }
		(LS.wait[name] = LS.wait[name] || []).push(cb);
		if (document.querySelector('script[data-living-mod="' + name + '"]')) { return; }
		var s = document.createElement('script');
		s.src = (CFG.base || '') + 'ls-' + name + (CFG.min || '') + '.js' + (CFG.ver ? '?ver=' + encodeURIComponent(CFG.ver) : '');
		s.async = true;
		s.setAttribute('data-living-mod', name);
		s.onerror = function () { var w = LS.wait[name] || []; LS.wait[name] = []; for (var i = 0; i < w.length; i++) { w[i](null); } };
		document.head.appendChild(s);
	}

	function softwareGL(gl) {
		var r = '';
		try {
			var dbg = gl.getExtension('WEBGL_debug_renderer_info');
			r = String(gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
		} catch (e) {}
		return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(r);
	}

	function isWeak() {
		var n = navigator;
		var mobile = /Mobi|Android|iPhone|iPad/i.test(n.userAgent || '') || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
		return mobile || (n.deviceMemory && n.deviceMemory <= 4) || (n.hardwareConcurrency && n.hardwareConcurrency <= 4);
	}

	function hexRgb(h) {
		var m = /^#?([0-9a-f]{6})$/i.exec(h || '');
		if (!m) { return [0.12, 0.36, 0.34]; }
		var v = parseInt(m[1], 16);
		return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
	}

	// A small seeded random, so a scene looks the same on every load.
	function rng(seed) {
		var s = seed >>> 0 || 1;
		return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
	}

	var VS = 'attribute vec2 aP;void main(){gl_Position=vec4(aP,0.,1.);}';

	var FS = [
		'#ifdef GL_FRAGMENT_PRECISION_HIGH',
		'precision highp float;',
		'#else',
		'precision mediump float;',
		'#endif',
		'uniform sampler2D uImg,uUnder,uShadow,uShadow2;',
		'uniform vec2 uRes,uImgS,uFocus,uPar,uShadowOff;',
		'uniform float uTime,uNW,uDisp,uCaus,uCausScale,uShade,uUnit,uHasUnder,uSpec,uNR,uMode,uLine,uRY,uWind,uTintK,uPremul,uRays,uGlow,uShore,uDusk;',
		'uniform vec3 uTint,uGlowC;',
		'uniform vec4 uW[' + MAX_W + '];',
		'uniform vec4 uR[' + MAX_R + '];',
		'vec2 cover(vec2 uv){',
		'  uv=.5+(uv-.5)*.965; float ba=uRes.x/uRes.y, ia=uImgS.x/uImgS.y; vec2 s=vec2(1.);',
		'  if(ia>ba){s.x=ba/ia;}else{s.y=ia/ba;}',
		'  return uv*s+(1.-s)*uFocus;',
		'}',
		// The slope of the surface at a point (px): the waves, then the pointer's rings.
		'vec2 slope(vec2 p){',
		'  vec2 g=vec2(0.);',
		'  for(int i=0;i<' + MAX_W + ';i++){',
		'    if(float(i)>=uNW){break;}',
		'    vec4 w=uW[i]; float k=length(w.xy);',
		'    g+=cos(dot(w.xy,p)+w.z*uTime+float(i)*1.7)*w.w*(w.xy/k);',
		'  }',
		'  for(int j=0;j<' + MAX_R + ';j++){',
		'    if(float(j)>=uNR){break;}',
		'    vec4 r=uR[j]; vec2 d=p-r.xy; d.y*=uRY; float dist=length(d)+.001;',
		'    float rad=r.z*uUnit*1.5; float x=(dist-rad)/(uUnit*.22);',
		'    float env=exp(-x*x)*r.w/(1.+dist/(uUnit*3.));',
		'    g+=(d/dist)*cos(x*4.2)*env*1.6;',
		'  }',
		'  return g;',
		'}',
		// How strongly the pointer's rings stand at a point (for glowing water).
		'float rings(vec2 p){',
		'  float e=0.;',
		'  for(int j=0;j<' + MAX_R + ';j++){',
		'    if(float(j)>=uNR){break;}',
		'    vec4 r=uR[j]; vec2 d=p-r.xy; d.y*=uRY; float dist=length(d)+.001;',
		'    float x=(dist-r.z*uUnit*1.5)/(uUnit*.16);',
		'    e+=exp(-x*x)*r.w/(1.+dist/(uUnit*3.));',
		'  }',
		'  return e;',
		'}',
		// Moving lines of light, as sun through a rippled surface draws on a floor.
		'float caustic(vec2 p,float t){',
		'  vec2 i=p; float c=1.; float inten=.005;',
		'  for(int n=0;n<4;n++){',
		'    float tt=t*(1.-(3.5/float(n+1)));',
		'    i=p+vec2(cos(tt-i.x)+sin(tt+i.y),sin(tt-i.y)+cos(tt+i.x));',
		'    c+=1./length(vec2(p.x/(sin(i.x+tt)/inten),p.y/(cos(i.y+tt)/inten)));',
		'  }',
		'  c/=4.; c=1.17-pow(c,1.4); return pow(abs(c),8.);',
		'}',
		'void main(){',
		'  vec2 px=gl_FragCoord.xy; vec2 uv=px/uRes;',
		// Where the surface is: below the line drawn across the PICTURE (0 = everywhere), so it follows any crop.
		'  vec2 c0=cover(uv); float ln=1.-uLine; float m=1.;',
		'  if(uLine>0.){ m=smoothstep(ln+.003,ln-.003,c0.y); }',
		'  vec2 g=vec2(0.); vec2 off=vec2(0.);',
		'  if(uMode>.5&&uMode<2.5){',
		// Water, or a lake seen at a low angle: its waves look long across and short in depth.
		'    vec2 sp=px; if(uMode>1.5){ sp=vec2(px.x*.55,px.y*2.); }',
		'    g=slope(sp)*m; off=g*uDisp/uRes;',
		'    if(uMode>1.5){ float dd=max(ln-c0.y,0.); off*=.35+dd*5.; off.y*=.5; }',
		'  } else if(uMode>2.5&&uMode<3.5){',
		// Heat shimmer: small wavering that rises, strongest below the line.
		'    float w=uLine>0.?smoothstep(ln+.12,ln-.08,c0.y):1.; vec2 q=px/uUnit;',
		'    float a=sin(q.y*9.-uTime*5.+sin(q.x*3.1+uTime*1.3)*1.7)*sin(q.x*6.3-uTime*2.2+q.y*2.);',
		'    float b=sin(q.y*13.-uTime*6.4+q.x*4.);',
		'    off=vec2(a,b*.3)*uDisp*.35*w/uRes;',
		'  } else if((uMode>3.5&&uMode<4.5)||uMode>5.5){',
		// Wind sway: what grows from the line bends more the higher it is; slow gusts and a quick flutter of leaves.
		'    float h=uMode>5.5?clamp((ln-c0.y)/max(ln,.05),0.,1.):(uLine>0.?clamp((c0.y-ln)/max(1.-ln,.05),0.,1.):c0.y); float w=smoothstep(0.,.55,h);',
		'    float gust=sin(uTime*.55)*.55+sin(uTime*1.37+c0.x*2.)*.3+sin(uTime*2.9+c0.y*9.+c0.x*5.)*.12;',
		'    vec2 q=px/uUnit; float fl=sin(uTime*5.3+q.x*11.+q.y*7.)*sin(uTime*3.1-q.y*13.+q.x*5.)*.1;',
		'    off=vec2(gust*(.5+abs(uWind))*sign(uWind+.001)+fl, gust*.1+fl*.6)*uDisp*1.2*w/uRes;',
		'  } else if(uMode>4.5&&uMode<5.5){',
		// Under water: everything sways slowly, as seen through moving water.
		'    vec2 q=px/uUnit;',
		'    float a=sin(q.y*1.7+uTime*.9+sin(q.x*1.3+uTime*.6)*1.2);',
		'    float b=cos(q.x*1.9-uTime*.7+sin(q.y*1.1-uTime*.5));',
		'    off=vec2(a,b)*uDisp*.3/uRes;',
		'  }',
		'  vec2 pc=cover(uv+off+uPar);',
		'  vec3 floorC=texture2D(uImg,clamp(pc,0.,1.)).rgb;',
		// The lake: the picture above the line, mirrored and rippled, darker, with the lake bed showing nearer.
		'  if(uMode>1.5&&uMode<2.5&&m>0.){',
		'    vec3 rc=texture2D(uImg,clamp(vec2(pc.x,2.*ln-pc.y),0.,1.)).rgb;',
		'    float dd=max(ln-c0.y,0.);',
		'    rc=mix(rc*vec3(.8,.82,.88),floorC,.12+dd*.5); rc=mix(rc,rc*uTint*2.2,.18);',
		'    floorC=mix(floorC,rc,m);',
		'  }',
		'  vec2 su=clamp(uv+off*.6+uShadowOff,0.,1.); float sh=max(texture2D(uShadow,su).a,texture2D(uShadow2,su).a);',
		'  floorC*=1.-sh*uShade;',
		'  if(uCaus>0.){',
		'    vec2 cp=mod((px+g*uDisp*2.5)/(uUnit*2.4*uCausScale)*6.2831,6.2831)-250.;',
		'    float c=caustic(cp,uTime*.45);',
		'    floorC+=(floorC*.9+vec3(.08,.1,.09))*c*.55*uCaus*(1.-sh*.7);',
		'  }',
		'  vec3 col=mix(floorC,floorC*uTint*2.2,uTintK*m);',
		'  if(uHasUnder>0.){',
		'    vec2 uu=uv+off*.55+uPar*.45; vec4 u=texture2D(uUnder,clamp(uu,0.,1.));',
		'    u.a*=step(0.,uu.x)*step(uu.x,1.)*step(0.,uu.y)*step(uu.y,1.);',
		'    u.rgb*=1.-uDusk; col=uPremul>.5?col*(1.-u.a)+u.rgb:mix(col,u.rgb,u.a);',
		'  }',
		// Rays of light from above, through the water: slow bands fanning out from a point over the top.
		'  if(uRays>0.){',
		'    vec2 d=uv-vec2(.5+uWind*.25,1.35); d.x*=uRes.x/uRes.y; float a=atan(d.x,-d.y);',
		'    float r=(.5+.5*sin(a*19.+uTime*.31))*(.55+.45*sin(a*31.-uTime*.23+1.3))+.3*(.5+.5*sin(a*53.+uTime*.5));',
		'    r=pow(clamp(r,0.,1.2),2.6); float f=smoothstep(.05,1.,uv.y);',
		'    col+=vec3(.55,.85,1.)*r*f*f*.32*uRays;',
		'  }',
		// Glowing water at night: crests of light that roll in to the shore, and the pointer's rings lit up.
		'  if(uGlow>0.&&m>0.){',
		'    float sh=1.-uShore; float z=clamp(max(ln-c0.y,0.)/max(ln-sh,.02),0.,1.3);',
		'    float ph=pow(z,.55)*5.-uTime*.28+sin(c0.x*6.+uTime*.2)*.12; float bd=fract(ph);',
		'    float crest=smoothstep(.78,.96,bd)*(1.-smoothstep(.96,1.,bd));',
		'    float seg=smoothstep(.25,.85,.5+.5*sin(c0.x*(11.+z*9.)+floor(ph)*2.7+sin(c0.x*4.3+uTime*.15)*2.));',
		'    float wash=exp(-pow((z-.97-.05*sin(uTime*.45+c0.x*3.1))*18.,2.))*(.55+.45*sin(uTime*.9+c0.x*7.));',
		'    float gl=(crest*seg*(.2+z*.9)+wash*.8)*smoothstep(1.2,.98,z)+rings(px)*.75;',
		'    col+=uGlowC*gl*uGlow*m;',
		'  }',
		'  vec3 n=normalize(vec3(-g*.35,1.));',
		'  vec3 L=normalize(vec3(-.45,.55,1.));',
		'  float sp=pow(max(dot(reflect(-L,n),vec3(0.,0.,1.)),0.),70.);',
		'  col+=vec3(1.,.98,.92)*sp*uSpec*m;',
		'  vec2 q=uv-.5; col*=1.-dot(q,q)*.35;',
		'  gl_FragColor=vec4(col,1.);',
		'}'
	].join('\n');

	function compile(gl, type, src) {
		var s = gl.createShader(type);
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { if (window.console) { console.warn('Living Scene:', gl.getShaderInfoLog(s)); } return null; }
		return s;
	}

	function tex(gl, unit) {
		var t = gl.createTexture();
		gl.activeTexture(gl.TEXTURE0 + unit);
		gl.bindTexture(gl.TEXTURE_2D, t);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
		return t;
	}

	function Scene(root, cfg) {
		this.root = root;
		this.cfg = cfg;
		this.img = root.querySelector('.sc-living__img');
		this.ripples = [];
		this.mods = [];
		this.floaters = null;
		this.movers = null;
		this.falling = null;
		this.flyers = null;
		var sf = cfg.surface;
		this.mode = sf ? (MODES[sf.kind] || 1) : 0;
		this.wet = this.mode === 1 || this.mode === 2;
		this.pointer = { x: 0, y: 0, on: false, speed: 0, kind: 'mouse' };
		this.pebbles = [];
		this.t = 0;
		this.running = false;
		this.mobile = isWeak();
		var q = cfg.quality || 'auto';
		if (q === 'auto') { q = this.mobile ? 'low' : 'high'; }
		this.quality = q;
		this.cap = q === 'high' ? 2 : (q === 'medium' ? 1.5 : 1);
		// Low quality (phones and weak machines on auto): a smaller drawing buffer (the water hides it) and 30 frames a second.
		if (q === 'low') { this.scaleDown = 0.75; this.everyOther = true; }
		this.rand = rng(1234567);
		this.frameMs = [];
	}

	Scene.prototype.start = function () {
		var self = this, root = this.root, cfg = this.cfg;
		var gl_c = document.createElement('canvas');
		gl_c.className = 'sc-living__gl';
		var gl = gl_c.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'low-power' }) ||
			gl_c.getContext('experimental-webgl');
		if (!gl) { root.classList.add('is-living-still'); return; }
		// A software renderer (no GPU: SwiftShader, llvmpipe, a basic display driver, and the machines PageSpeed tests
		// on) draws every frame on the processor, a tenth of a second or more each: stay on the picture there.
		if (softwareGL(gl)) { root.classList.add('is-living-still'); return; }
		var vs = compile(gl, gl.VERTEX_SHADER, VS), fs = compile(gl, gl.FRAGMENT_SHADER, FS);
		if (!vs || !fs) { root.classList.add('is-living-still'); return; }
		var prog = gl.createProgram();
		gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
		if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { root.classList.add('is-living-still'); return; }
		gl.useProgram(prog);
		var buf = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, buf);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
		var loc = gl.getAttribLocation(prog, 'aP');
		gl.enableVertexAttribArray(loc);
		gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

		var U = {};
		['uImg', 'uUnder', 'uShadow', 'uRes', 'uImgS', 'uFocus', 'uPar', 'uShadowOff', 'uTime', 'uNW', 'uDisp', 'uCaus', 'uCausScale', 'uShade', 'uUnit', 'uHasUnder', 'uSpec', 'uNR', 'uMode', 'uLine', 'uRY', 'uWind', 'uTintK', 'uPremul', 'uShadow2', 'uTint', 'uW', 'uR', 'uRays', 'uGlow', 'uShore', 'uGlowC', 'uDusk'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
		this.gl = gl; this.U = U; this.canvas = gl_c;
		this.tImg = tex(gl, 0); this.tUnder = tex(gl, 1); this.tShadow = tex(gl, 2); this.tNone = tex(gl, 3);
		gl.uniform1i(U.uImg, 0); gl.uniform1i(U.uUnder, 1); gl.uniform1i(U.uShadow, 2); gl.uniform1i(U.uShadow2, 3);
		this.prog = prog; this.buf = buf; this.aLoc = loc;

		// The 2D layers: what swims (sampled by the shader), its shadow (a quarter size: the scaling blurs it), what floats.
		this.under = document.createElement('canvas');
		this.shadowC = document.createElement('canvas');
		this.top = document.createElement('canvas');
		this.top.className = 'sc-living__top';
		this.uctx = this.under.getContext('2d');
		this.sctx = this.shadowC.getContext('2d');
		this.tctx = this.top.getContext('2d');

		gl_c.addEventListener('webglcontextlost', function (e) { e.preventDefault(); self.stop(); root.classList.remove('is-living-live'); root.classList.add('is-living-still'); }, false);

		root.appendChild(gl_c);
		root.appendChild(this.top);
		this.measure();
		this.setupWaves();

		// The picture and the modules load together; the first frame waits for both.
		var waiting = 1;
		var done = function () { if (--waiting === 0) { self.ready(); } };
		var pic = new Image();
		try { if (new URL(cfg.image, location.href).origin !== location.origin) { pic.crossOrigin = 'anonymous'; } } catch (e) {}
		pic.decoding = 'async';
		var upload = function (src) {
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, self.tImg);
			try {
				gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
			} catch (e) { root.classList.add('is-living-still'); waiting = -1; return; }
			if (src.close) { src.close(); }
			done();
		};
		pic.onload = function () {
			self.imgW = pic.naturalWidth; self.imgH = pic.naturalHeight;
			// Decode (and shrink) the picture off the main thread: a big photo uploaded straight from the <img> blocked the
			// page for a third of a second on a phone. An ImageBitmap ignores UNPACK_FLIP_Y, so it is flipped here instead.
			// (From the file's bytes: Chrome decodes a bitmap made from an <img> on the main thread. The fetch is answered
			// from the cache the <img> just filled.)
			if (window.createImageBitmap && window.fetch && window.Blob) {
				var maxW = self.quality === 'low' ? 1280 : 2560, o = { imageOrientation: 'flipY', premultiplyAlpha: 'none' };
				if (pic.naturalWidth > maxW) { o.resizeWidth = maxW; o.resizeHeight = Math.round(pic.naturalHeight * maxW / pic.naturalWidth); o.resizeQuality = 'high'; }
				fetch(pic.src, { mode: pic.crossOrigin ? 'cors' : 'same-origin', credentials: 'same-origin' })
					.then(function (r) { if (!r.ok) { throw new Error(r.status); } return r.blob(); })
					.then(function (b) { return window.createImageBitmap(b, o); })
					.then(upload, function () { upload(pic); });
			} else {
				upload(pic);
			}
		};
		pic.onerror = function () { root.classList.add('is-living-still'); waiting = -1; };
		pic.src = cfg.image;

		[['movers', cfg.movers], ['floaters', cfg.floaters], ['falling', cfg.falling], ['flyers', cfg.flyers]].forEach(function (pair) {
			if (!pair[1] || !pair[1].kind) { return; }
			waiting++;
			loadMod(pair[1].kind, function (factory) {
				if (factory) {
					try { self[pair[0]] = factory(self, pair[1]); } catch (e) { if (window.console) { console.warn('Living Scene:', e); } }
				}
				done();
			});
		});

		this.bindPointer();
		if ('ResizeObserver' in window) {
			new ResizeObserver(function () { self.measure(); if (!self.running && self.live) { self.frame(performance.now(), true); } }).observe(root);
		} else {
			window.addEventListener('resize', function () { self.measure(); });
		}
	};

	// Creatures drawn in WebGL (a mesh per creature) render into these two textures, which the scene pass then samples
	// like the 2D layers: the body (full size, bent by the water) and its shadow (a quarter size, softened by scaling).
	function target(gl, w, h, old) {
		var t = old ? old.tex : gl.createTexture();
		gl.activeTexture(gl.TEXTURE5);
		gl.bindTexture(gl.TEXTURE_2D, t);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
		var fb = old ? old.fb : gl.createFramebuffer();
		gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		return { tex: t, fb: fb, w: w, h: h };
	}

	Scene.prototype.glLayers = function () {
		var gl = this.gl, cw = this.canvas.width, ch = this.canvas.height, sw = this.shadowC.width, sh = this.shadowC.height;
		if (!this.gU || this.gU.w !== cw || this.gU.h !== ch) { this.gU = target(gl, cw, ch, this.gU); }
		if (!this.gS || this.gS.w !== sw || this.gS.h !== sh) { this.gS = target(gl, sw, sh, this.gS); }
	};

	Scene.prototype.measure = function () {
		var r = this.root.getBoundingClientRect();
		var W = Math.max(1, Math.round(r.width)), H = Math.max(1, Math.round(r.height));
		var dpr = Math.min(window.devicePixelRatio || 1, this.cap) * (this.scaleDown || 1);
		this.W = W; this.H = H; this.dpr = dpr;
		this.unit = Math.max(60, Math.min(W, H) / 4.5);
		var cw = Math.round(W * dpr), ch = Math.round(H * dpr);
		if (this.canvas.width !== cw || this.canvas.height !== ch) {
			this.canvas.width = cw; this.canvas.height = ch;
			this.under.width = cw; this.under.height = ch;
			this.top.width = cw; this.top.height = ch;
			this.shadowC.width = Math.max(1, Math.round(cw / 4)); this.shadowC.height = Math.max(1, Math.round(ch / 4));
		}
		if (this.movers && this.movers.resize) { this.movers.resize(); }
		if (this.floaters && this.floaters.resize) { this.floaters.resize(); }
		if (this.falling && this.falling.resize) { this.falling.resize(); }
		if (this.flyers && this.flyers.resize) { this.flyers.resize(); }
	};

	// The waves: their directions spread round the circle, lengths from a fifth of the scene to a twelfth.
	Scene.prototype.setupWaves = function () {
		var s = this.cfg.surface, r = rng(98765), arr = new Float32Array(MAX_W * 4);
		this.nw = s && this.wet ? Math.min(MAX_W, s.waves | 0) : 0;
		var base = 0.6 + r() * 6.28;
		for (var i = 0; i < this.nw; i++) {
			var ang = base + i * 2.39996 + (r() - 0.5) * 0.6;
			var len = (0.11 + r() * 0.42) * 900;
			var k = 6.2831 / len;
			arr[i * 4] = Math.cos(ang) * k;
			arr[i * 4 + 1] = Math.sin(ang) * k;
			arr[i * 4 + 2] = (0.35 + r() * 0.9) * (s ? s.speed : 1) * (len < 200 ? 1.4 : 1);
			arr[i * 4 + 3] = (1.5 / Math.sqrt(Math.max(1, this.nw))) * (0.5 + r() * 0.5);
		}
		this.waves = arr;
	};

	// Where the surface line of the picture falls on screen (css px from the top; 0 = no line).
	Scene.prototype.lineY = function () {
		var s = this.cfg.surface;
		if (!s || !s.line) { return 0; }
		var ba = this.W / this.H, ia = (this.imgW || 1) / (this.imgH || 1), sy = ia > ba ? 1 : ia / ba;
		var fy = this.cfg.focus ? 1 - this.cfg.focus[1] : 0.5;
		var u2 = ((1 - s.line) - (1 - sy) * fy) / sy, uvy = (u2 - 0.5) / 0.965 + 0.5;
		return Math.max(0, Math.min(this.H, (1 - uvy) * this.H));
	};

	// Rings only where there is water: none on a dry scene, none above a lake's shore line.
	Scene.prototype.addRipple = function (x, y, strength) {
		if (!this.wet || y < this.lineY()) { return; }
		if (this.ripples.length >= MAX_R) { this.ripples.shift(); }
		this.ripples.push({ x: x, y: y, t0: this.t, s: strength });
	};

	// The push of the rings at a point (px, y down): what floaters ride on.
	Scene.prototype.ripplePush = function (x, y) {
		var out = { x: 0, y: 0 }, u = this.unit;
		for (var i = 0; i < this.ripples.length; i++) {
			var r = this.ripples[i], dx = x - r.x, dy = y - r.y, d = Math.sqrt(dx * dx + dy * dy) + 0.001;
			var age = this.t - r.t0, rad = age * u * 1.5, xx = (d - rad) / (u * 0.35);
			var e = Math.exp(-xx * xx) * r.s / (1 + d / (u * 3)) * Math.max(0, 1 - age / 4);
			out.x += dx / d * e; out.y += dy / d * e;
		}
		return out;
	};

	Scene.prototype.bindPointer = function () {
		var self = this, cfg = this.cfg.pointer || {};
		var target = this.cfg.background ? (this.root.parentElement || this.root) : this.root;
		var lastX = -1e9, lastY = -1e9, lastT = 0;
		function at(e) {
			var r = self.root.getBoundingClientRect();
			return { x: e.clientX - r.left, y: e.clientY - r.top, inside: e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom };
		}
		target.addEventListener('pointermove', function (e) {
			var p = at(e), now = performance.now();
			if (!p.inside) { self.pointer.on = false; return; }
			var dt = Math.max(16, now - lastT), dx = p.x - self.pointer.x, dy = p.y - self.pointer.y;
			self.pointer.speed = Math.min(3, Math.sqrt(dx * dx + dy * dy) / dt);
			self.pointer.x = p.x; self.pointer.y = p.y; self.pointer.on = true; self.pointer.kind = e.pointerType;
			lastT = now;
			if (cfg.ripples && self.running) {
				var mx = p.x - lastX, my = p.y - lastY;
				if (mx * mx + my * my > Math.pow(self.unit * 0.32, 2)) {
					self.addRipple(p.x, p.y, 0.25 + Math.min(0.6, self.pointer.speed * 0.5));
					lastX = p.x; lastY = p.y;
				}
			}
		}, { passive: true });
		target.addEventListener('pointerleave', function () { self.pointer.on = false; }, { passive: true });
		target.addEventListener('pointerdown', function (e) {
			var p = at(e);
			if (!p.inside || !self.running) { return; }
			self.pointer.x = p.x; self.pointer.y = p.y;
			if (cfg.pebble) {
				self.addRipple(p.x, p.y, 1.3);
				self.pebbles.push({ x: p.x, y: p.y, t: self.t });
			} else if (cfg.ripples) {
				self.addRipple(p.x, p.y, 0.6);
			}
		}, { passive: true });
	};

	Scene.prototype.ready = function () {
		var self = this;
		this.live = true;
		this.frame(performance.now(), true);
		// Fade in on the frame after the first draw, so the picture and the scene never both blink.
		requestAnimationFrame(function () { self.root.classList.add('is-living-live'); });
		var watch = function (on) { if (on) { self.play(); } else { self.stop(); } };
		if (typeof window.upwInView === 'function') {
			window.upwInView(this.root, function (on) { watch(!!on); }, { threshold: 0, once: false });
		} else if ('IntersectionObserver' in window) {
			new IntersectionObserver(function (es) { watch(es[0].isIntersecting); }).observe(this.root);
		} else {
			this.play();
		}
		document.addEventListener('visibilitychange', function () { if (document.hidden) { self.stop(); } });
	};

	Scene.prototype.play = function () {
		if (this.running || !this.live) { return; }
		var self = this;
		this.running = true;
		this.last = performance.now();
		var skip = false;
		this.tick = function (t) {
			if (!self.running) { return false; }
			if (self.everyOther) { skip = !skip; if (skip) { return; } }
			self.frame(typeof t === 'number' ? t : performance.now(), false);
		};
		if (window.upwAnimRaf && typeof window.upwAnimRaf.add === 'function') {
			window.upwAnimRaf.add(this.tick);
		} else {
			var loop = function (t) { if (!self.running) { return; } self.tick(t); requestAnimationFrame(loop); };
			requestAnimationFrame(loop);
		}
	};

	// Back to the picture for good (this device cannot draw the scene without blocking the page).
	Scene.prototype.giveUp = function () {
		this.stop();
		this.live = false;
		this.root.classList.remove('is-living-live');
		this.root.classList.add('is-living-still');
		try { var lc = this.gl.getExtension('WEBGL_lose_context'); if (lc) { lc.loseContext(); } } catch (e) {}
	};

	Scene.prototype.stop = function () {
		this.running = false;
		if (this.tick && window.upwAnimRaf && window.upwAnimRaf.remove) { window.upwAnimRaf.remove(this.tick); }
	};

	Scene.prototype.frame = function (now, still) {
		var dt = still ? 0 : Math.min(0.05, Math.max(0, (now - this.last) / 1000));
		this.last = now;
		this.t += dt;
		this.dt = dt;
		var t0 = performance.now();

		// Old rings fade away.
		for (var i = this.ripples.length - 1; i >= 0; i--) { if (this.t - this.ripples[i].t0 > 4) { this.ripples.splice(i, 1); } }
		if (this.pebbles.length && this.t - this.pebbles[0].t > 0.1) { this.pebbles.shift(); }
		if (!still || !this.drawnOnce) {
			if (this.movers && this.movers.update) { this.movers.update(dt); }
			if (this.floaters && this.floaters.update) { this.floaters.update(dt); }
			if (this.falling && this.falling.update) { this.falling.update(dt); }
			if (this.flyers && this.flyers.update) { this.flyers.update(dt); }
		}
		this.drawnOnce = true;
		this.pebbles.length = 0;

		var gl = this.gl, U = this.U, cfg = this.cfg, dpr = this.dpr;
		var cw = this.canvas.width, ch = this.canvas.height;

		// The 2D layers, in css px.
		var uc = this.uctx, sc = this.sctx, tc = this.tctx;
		uc.setTransform(1, 0, 0, 1, 0, 0); uc.clearRect(0, 0, cw, ch); uc.setTransform(dpr, 0, 0, dpr, 0, 0);
		var sw = this.shadowC.width, shh = this.shadowC.height;
		sc.setTransform(1, 0, 0, 1, 0, 0); sc.clearRect(0, 0, sw, shh); sc.setTransform(sw / this.W, 0, 0, shh / this.H, 0, 0);
		tc.setTransform(1, 0, 0, 1, 0, 0); tc.clearRect(0, 0, cw, ch); tc.setTransform(dpr, 0, 0, dpr, 0, 0);
		var hasUnder = 0, premul = 0, glMovers = !!(this.movers && this.movers.drawGL);
		if (glMovers) {
			this.glLayers();
			gl.clearColor(0, 0, 0, 0);
			gl.bindFramebuffer(gl.FRAMEBUFFER, this.gU.fb); gl.viewport(0, 0, this.gU.w, this.gU.h); gl.clear(gl.COLOR_BUFFER_BIT);
			this.movers.drawGL(gl, false);
			gl.bindFramebuffer(gl.FRAMEBUFFER, this.gS.fb); gl.viewport(0, 0, this.gS.w, this.gS.h); gl.clear(gl.COLOR_BUFFER_BIT);
			this.movers.drawGL(gl, true);
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			gl.disable(gl.BLEND);
			gl.useProgram(this.prog);
			gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
			gl.enableVertexAttribArray(this.aLoc);
			gl.vertexAttribPointer(this.aLoc, 2, gl.FLOAT, false, 0, 0);
			hasUnder = 1; premul = 1;
		} else if (this.movers) {
			if (this.movers.draw) { this.movers.draw(uc); hasUnder = 1; }
			if (this.movers.shadow) { this.movers.shadow(sc); }
		}
		if (this.floaters) {
			if (this.floaters.shadow) { this.floaters.shadow(sc); }
			if (this.floaters.draw) { this.floaters.draw(tc); }
			// In the evening light what floats is darker too (what flies, drawn next, keeps its own light).
			if (cfg.dusk) { tc.save(); tc.setTransform(1, 0, 0, 1, 0, 0); tc.globalCompositeOperation = 'source-atop'; tc.fillStyle = 'rgba(8,16,30,' + cfg.dusk + ')'; tc.fillRect(0, 0, cw, ch); tc.restore(); }
		}
		// What flies is drawn in front, under anything falling; its shadow falls on the ground or the water.
		if (this.flyers) {
			if (this.flyers.shadow) { this.flyers.shadow(sc); }
			if (this.flyers.draw) { this.flyers.draw(tc); }
		}
		if (this.falling && this.falling.draw) { this.falling.draw(tc); }
		if (glMovers) {
			gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.gU.tex);
			gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.gS.tex);
		} else {
			gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.tNone);
			gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tUnder);
			if (hasUnder) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.under); }
		}
		gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.tShadow);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.shadowC);

		// The rings, in drawing-buffer px (y up).
		var R = new Float32Array(MAX_R * 4), nr = 0;
		for (var j = 0; j < this.ripples.length && nr < MAX_R; j++) {
			var r = this.ripples[j];
			R[nr * 4] = r.x * dpr; R[nr * 4 + 1] = (this.H - r.y) * dpr; R[nr * 4 + 2] = this.t - r.t0; R[nr * 4 + 3] = r.s * Math.max(0, 1 - (this.t - r.t0) / 4);
			nr++;
		}

		// A little depth with the pointer: the floor moves against the surface.
		var par = (cfg.pointer && cfg.pointer.parallax) || 0;
		var px = 0, py = 0;
		if (par && this.pointer.on && this.pointer.kind !== 'touch') {
			px = (this.pointer.x / this.W - 0.5) * -0.012 * par;
			py = (this.pointer.y / this.H - 0.5) * 0.012 * par;
		}
		this.par = this.par || [0, 0];
		this.par[0] += (px - this.par[0]) * 0.06; this.par[1] += (py - this.par[1]) * 0.06;

		var s = cfg.surface, l = cfg.light, m = cfg.movers, tint = hexRgb(cfg.tint);
		var depth = m ? m.depth : 0.4;
		gl.viewport(0, 0, cw, ch);
		gl.uniform2f(U.uRes, cw, ch);
		gl.uniform2f(U.uImgS, this.imgW || 1, this.imgH || 1);
		gl.uniform2f(U.uFocus, cfg.focus ? cfg.focus[0] : 0.5, cfg.focus ? 1 - cfg.focus[1] : 0.5);
		gl.uniform2f(U.uPar, this.par[0], this.par[1]);
		gl.uniform2f(U.uShadowOff, -0.006 - depth * 0.012, -0.01 - depth * 0.018);
		gl.uniform1f(U.uTime, this.t);
		gl.uniform1f(U.uNW, this.nw);
		gl.uniform1f(U.uDisp, s ? 7 * s.strength * s.refraction * dpr * Math.max(0.6, Math.min(1.6, this.W / 1100)) : 0);
		gl.uniform1f(U.uCaus, l ? l.power : 0);
		gl.uniform1f(U.uCausScale, l ? l.scale : 1);
		gl.uniform1f(U.uShade, m ? 0.25 + m.shadow * 0.45 : 0.45);
		gl.uniform1f(U.uUnit, this.unit * dpr);
		gl.uniform1f(U.uHasUnder, hasUnder);
		var glow = cfg.glow, gc = hexRgb(glow && glow.colour ? glow.colour : '#38e8ff');
		gl.uniform1f(U.uSpec, s && this.wet ? 0.22 * s.strength * (glow ? 0.25 : 1) : 0);
		gl.uniform1f(U.uRays, cfg.rays ? cfg.rays.power : 0);
		gl.uniform1f(U.uGlow, glow && this.wet ? glow.power : 0);
		gl.uniform1f(U.uShore, glow && glow.shore ? glow.shore : 1);
		gl.uniform3f(U.uGlowC, gc[0], gc[1], gc[2]);
		gl.uniform1f(U.uMode, this.mode);
		gl.uniform1f(U.uDusk, cfg.dusk || 0);
		gl.uniform1f(U.uPremul, premul);
		gl.uniform1f(U.uLine, s && s.line ? s.line : 0);
		gl.uniform1f(U.uRY, this.mode === 2 ? 2.6 : 1);
		gl.uniform1f(U.uWind, cfg.wind || 0);
		gl.uniform1f(U.uTintK, this.mode === 1 ? 0.22 : 0);
		gl.uniform1f(U.uNR, nr);
		gl.uniform3f(U.uTint, tint[0], tint[1], tint[2]);
		// The waves' slopes are tuned for a 900px scene; scale them to this drawing buffer.
		var Wv = this.waves, k = new Float32Array(Wv.length), sc2 = 1 / (dpr * Math.max(0.5, Math.min(2, this.W / 900)));
		for (var w = 0; w < Wv.length; w += 4) { k[w] = Wv[w] * sc2; k[w + 1] = Wv[w + 1] * sc2; k[w + 2] = Wv[w + 2]; k[w + 3] = Wv[w + 3]; }
		gl.uniform4fv(U.uW, k);
		gl.uniform4fv(U.uR, R);
		gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tImg);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

		// If this device cannot keep up, draw smaller once (2 seconds of slow frames).
		if (!still) {
			var ms = performance.now() - t0;
			// A frame over 50 ms blocks the page. Two of them: half size; two more even so: back to the picture.
			if (ms > 50) {
				this.slow = (this.slow || 0) + 1;
				if (this.slow >= 2) {
					this.slow = 0;
					if ((this.scaleDown || 1) > 0.5) { this.scaleDown = 0.5; this.measure(); } else { this.giveUp(); return; }
				}
			}
			this.frameMs.push(ms);
			if (this.frameMs.length > 120) {
				var sum = 0; for (var f = 0; f < this.frameMs.length; f++) { sum += this.frameMs[f]; }
				this.frameMs.length = 0;
				if (sum / 120 > 14 && (this.scaleDown || 1) > 0.55) { this.scaleDown = (this.scaleDown || 1) * 0.75; this.measure(); }
			}
		}
	};

	// Whether WebGL here runs on a software renderer, asked once per page from a tiny worker, so the page itself never
	// pays for a WebGL context it will not use (on a software renderer, making one blocked the page for ~300 ms).
	// cb(true | false), or cb(null) when the worker cannot tell (then start() asks on the page itself).
	var probeRes, probeWait = null;
	function probeGL(cb) {
		if (probeRes !== undefined) { cb(probeRes); return; }
		if (probeWait) { probeWait.push(cb); return; }
		probeWait = [cb];
		var done = function (v) {
			var l = probeWait;
			probeRes = v; probeWait = null;
			for (var i = 0; i < l.length; i++) { l[i](v); }
		};
		if (!window.Worker || !window.OffscreenCanvas || !window.Blob || !window.URL) { done(null); return; }
		var w, url, timer;
		try {
			url = URL.createObjectURL(new Blob(['var r="";try{var g=new OffscreenCanvas(1,1).getContext("webgl");if(g){var d=g.getExtension("WEBGL_debug_renderer_info");r=String(g.getParameter(d?d.UNMASKED_RENDERER_WEBGL:g.RENDERER)||"");}}catch(e){}postMessage(r);'], { type: 'text/javascript' }));
			w = new Worker(url);
		} catch (e) { done(null); return; }
		var end = function (v) { clearTimeout(timer); try { w.terminate(); URL.revokeObjectURL(url); } catch (e) {} done(v); };
		w.onmessage = function (e) { end(e.data ? /swiftshader|llvmpipe|softpipe|software|basic render/i.test(e.data) : null); };
		w.onerror = function () { end(null); };
		timer = setTimeout(function () { end(null); }, 2000);
	}

	function initOne(root) {
		if (root.__living) { return; }
		root.__living = true;
		var cfg;
		try { cfg = JSON.parse(root.getAttribute('data-living') || '{}'); } catch (e) { cfg = {}; }
		if (REDUCE || !cfg.image) { root.classList.add('is-living-still'); return; }
		probeGL(function (soft) {
			if (soft) { root.classList.add('is-living-still'); return; }
			var sc = new Scene(root, cfg);
			root.__livingScene = sc;
			sc.start();
		});
	}

	function initAll(ctx) {
		var list = (ctx || document).querySelectorAll('.sc-living[data-living]');
		for (var i = 0; i < list.length; i++) { initOne(list[i]); }
	}

	// Start each scene only when it comes near the screen: a scene lower down costs nothing until then.
	function boot() {
		var list = document.querySelectorAll('.sc-living[data-living]');
		if (!('IntersectionObserver' in window)) { initAll(); return; }
		var io = new IntersectionObserver(function (es) {
			es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); initOne(e.target); } });
		}, { rootMargin: '300px 0px' });
		for (var i = 0; i < list.length; i++) { io.observe(list[i]); }
	}

	window.upwLivingScan = initAll;
	// Wait until the page has loaded and the browser is idle: the still picture shows meanwhile, so the scene never
	// competes with the page's own loading (a hero in view at load used to start during it and cost the page speed).
	function later() {
		if (window.requestIdleCallback) { window.requestIdleCallback(boot, { timeout: 2500 }); } else { setTimeout(boot, 200); }
	}
	if (document.readyState === 'complete') { later(); } else { window.addEventListener('load', later); }
})();
