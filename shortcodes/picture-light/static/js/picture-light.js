/**
 * Light on a Picture: moving water light or sun rays over a photo.
 *
 * One small WebGL canvas per element, laid over the <img> with a screen blend: the shader draws only the
 * light (black = nothing added), so the picture is never read and a CDN picture causes no cross-origin
 * trouble. The area the light falls on is a line in the shader, or a mask texture drawn from the element's
 * own shape (SVG) or a mask picture. It runs only while the element is on screen; with reduced motion,
 * or a speed of 0, it draws one still frame. No WebGL = the picture on its own.
 *
 * Rides the shared frame scheduler (window.upwAnimRaf) and the in-view helper (window.upwInView).
 */
( function () {
	'use strict';

	var CFG = window.upwLightCfg || {};

	var VERT = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';

	var FRAG = [
		'precision highp float;varying vec2 v;',
		'uniform sampler2D msk;uniform vec3 col;uniform vec2 res;',
		'uniform float time,kind,str,scl,dir,mode,line,soft,fade,mkind,seed;',
		'float h1(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+34.23);return fract(p.x*p.y);}',
		'vec2 h2(vec2 p){float n=h1(p);return vec2(n,h1(p+n+9.7));}',
		'float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}',
		'float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(vec2(i,seed)),h1(vec2(i+1.,seed)),f);}',
		// Water: the gap between the nearest and second-nearest of a set of drifting points. Where it is small,
		// two "lenses" of the surface meet and focus the light into a bright thread.
		'float net(vec2 p,float t){vec2 i=floor(p),f=fract(p);float d1=8.,d2=8.;',
		'for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),h=h2(i+g+seed);vec2 o=.5+.42*sin(t*(.55+.6*h)+6.2831*h);float d=length(g+o-f);',
		'if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}return d2-d1;}',
		'float water(vec2 q,float t){vec2 dv=vec2(sin(dir),-cos(dir));vec2 p=q*(3.6/scl)-dv*t*.16;',
		'p+=(vec2(ns(p*.6+t*.07),ns(p*.6+7.3-t*.06))-.5)*.75;',
		'float a=exp(-net(p,t)*7.5),b=exp(-net(p*1.55+3.1-dv*t*.05,t*1.3)*8.5);',
		'return a*.55+b*.38+a*b*1.;}',
		// Sun rays: beams that fan out from a point outside the picture, in the light's direction.
		'float rays(vec2 q,float t,out float along){vec2 d=vec2(-sin(dir),cos(dir));vec2 c=vec2(res.x/res.y*.5,.5);vec2 s=c-d*1.25;',
		'vec2 r=q-s;float al=dot(r,d);float ac=(d.x*r.y-d.y*r.x)/max(al,.05);',
		// How far across the picture the light has come: 0 at the edge facing it, 1 at the far edge.
		'float w=res.x/res.y,c0=dot(-s,d),c1=dot(vec2(w,0.)-s,d),c2=dot(vec2(0.,1.)-s,d),c3=dot(vec2(w,1.)-s,d);',
		'float lo=min(min(c0,c1),min(c2,c3)),hi=max(max(c0,c1),max(c2,c3));along=clamp((al-lo)/max(hi-lo,.01),0.,1.);',
		'float k=ac*(7./scl);float b=n1(k*1.+t*.05)*.6+n1(k*2.3-t*.08+11.)*.3+n1(k*5.1+t*.11+23.)*.1;',
		'b=smoothstep(.32,.82,b);b*=.78+.22*sin(t*.6+k*3.);',
		'vec2 m=q*(26./scl);m.y+=t*.18;m.x+=sin(m.y*.7+t*.3)*.4;vec2 mi=floor(m),mf=fract(m)-.5+(h2(mi+seed)-.5)*.6;',
		'float mote=step(.86,h1(mi+seed*3.))*smoothstep(.07,0.,length(mf))*(.5+.5*sin(t*2.+h1(mi)*40.));',
		'return b+mote*b*1.6;}',
		'void main(){vec2 u=vec2(v.x,1.-v.y);vec2 q=vec2(u.x*res.x/res.y,u.y);float t=time;',
		'float sf=max(soft,.002);float m=1.;',
		'float wl=line+(kind<.5?sin(u.x*11.+t*.9)*.004+sin(u.x*27.-t*1.3)*.002:0.);',
		'if(mode>.5&&mode<1.5)m=smoothstep(wl-sf*.5,wl+sf*.5,u.y);',
		'else if(mode>1.5&&mode<2.5)m=1.-smoothstep(wl-sf*.5,wl+sf*.5,u.y);',
		'else if(mode>2.5&&mode<3.5)m=1.-smoothstep(line-sf*.5,line+sf*.5,u.x);',
		'else if(mode>3.5&&mode<4.5)m=smoothstep(line-sf*.5,line+sf*.5,u.x);',
		'else if(mode>4.5){vec4 k=texture2D(msk,u);m=mkind>.5?dot(k.rgb,vec3(.299,.587,.114))*k.a:k.a;}',
		'float L;if(kind<.5){L=water(q,t);',
		'if(fade>.5&&mode>.5&&mode<1.5)L*=mix(1.,.35,clamp((u.y-line)/max(1.-line,.05),0.,1.));',
		'L+=.07;',
		'}else{float al;L=rays(q,t,al);L=L*(mode>.5?.85:1.)+(mode>.5?.45:.04);if(fade>.5)L*=mix(1.,mode>.5?.5:.3,al);L+=.12*exp(-al*4.);}',
		'vec3 c=col*L*m*str*(kind<.5?1.:(mode>.5?1.7:1.35));',
		'c+=(h1(u*913.+fract(t))-.5)*.012*m;',
		'gl_FragColor=vec4(max(c,0.),1.);}'
	].join( '\n' );

	function calm() {
		if ( CFG.reducedMotion === false ) { return false; }
		if ( typeof window.upwReduceMotion === 'function' ) { return window.upwReduceMotion(); }
		return !! ( window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches );
	}

	function rgb( css ) {
		var c = document.createElement( 'canvas' ).getContext( '2d' );
		c.fillStyle = '#ffffff';
		c.fillStyle = css;
		c.fillRect( 0, 0, 1, 1 );
		var d = c.getImageData( 0, 0, 1, 1 ).data;
		return [ d[ 0 ] / 255, d[ 1 ] / 255, d[ 2 ] / 255 ];
	}

	function program( gl ) {
		var p = gl.createProgram();
		[ [ gl.VERTEX_SHADER, VERT ], [ gl.FRAGMENT_SHADER, FRAG ] ].forEach( function ( s ) {
			var o = gl.createShader( s[ 0 ] );
			gl.shaderSource( o, s[ 1 ] );
			gl.compileShader( o );
			gl.attachShader( p, o );
		} );
		gl.bindAttribLocation( p, 0, 'a' );
		gl.linkProgram( p );
		if ( ! gl.getProgramParameter( p, gl.LINK_STATUS ) ) {
			if ( ! gl.isContextLost() && window.console ) { console.warn( 'Light on a Picture: ' + gl.getProgramInfoLog( p ) ); }
			return null;
		}
		var u = {}, n = gl.getProgramParameter( p, gl.ACTIVE_UNIFORMS );
		for ( var i = 0; i < n; i++ ) {
			var name = gl.getActiveUniform( p, i ).name;
			u[ name ] = gl.getUniformLocation( p, name );
		}
		return { p: p, u: u };
	}

	var MODES = { all: 0, below: 1, above: 2, left: 3, right: 4, shape: 5, mask: 5 };

	function start( root ) {
		if ( root.lightOn ) { return; }
		root.lightOn = true;

		var o;
		try { o = JSON.parse( root.getAttribute( 'data-light' ) || '{}' ); } catch ( e ) { return; }

		var canvas = document.createElement( 'canvas' );
		canvas.className = 'sc-light__glow';
		canvas.setAttribute( 'aria-hidden', 'true' );
		var gl = canvas.getContext( 'webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' } );
		if ( ! gl ) { return; }
		var pr = program( gl );
		if ( ! pr ) { return; }
		root.appendChild( canvas );

		var buf = gl.createBuffer();
		gl.bindBuffer( gl.ARRAY_BUFFER, buf );
		gl.bufferData( gl.ARRAY_BUFFER, new Float32Array( [ -1, -1, 1, -1, -1, 1, 1, 1 ] ), gl.STATIC_DRAW );
		gl.enableVertexAttribArray( 0 );
		gl.vertexAttribPointer( 0, 2, gl.FLOAT, false, 0, 0 );
		gl.useProgram( pr.p );

		// A 1x1 white mask until (or unless) a real one is drawn.
		var tex = gl.createTexture();
		gl.bindTexture( gl.TEXTURE_2D, tex );
		gl.texImage2D( gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array( [ 255, 255, 255, 255 ] ) );
		[ [ gl.TEXTURE_MIN_FILTER, gl.LINEAR ], [ gl.TEXTURE_MAG_FILTER, gl.LINEAR ], [ gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE ], [ gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE ] ].forEach( function ( q ) {
			gl.texParameteri( gl.TEXTURE_2D, q[ 0 ], q[ 1 ] );
		} );

		var water = o.kind !== 'rays';
		var probe = root.querySelector( '.sc-light__colour' );
		var col = probe ? rgb( getComputedStyle( probe ).color ) : ( water ? [ 0.8, 0.95, 1 ] : [ 1, 0.92, 0.76 ] );
		var mode = MODES[ o.area ] || 0;
		var mkind = o.area === 'mask' ? 1 : 0;

		var U = pr.u;
		gl.uniform1i( U.msk, 0 );
		gl.uniform3f( U.col, col[ 0 ], col[ 1 ], col[ 2 ] );
		gl.uniform1f( U.kind, water ? 0 : 1 );
		gl.uniform1f( U.str, +o.strength || 0.6 );
		gl.uniform1f( U.scl, +o.scale || 1 );
		gl.uniform1f( U.dir, ( +o.dir || 0 ) * Math.PI / 180 );
		gl.uniform1f( U.mode, mode );
		gl.uniform1f( U.line, +o.line || 0 );
		gl.uniform1f( U.soft, +o.soft || 0 );
		gl.uniform1f( U.fade, o.fade ? 1 : 0 );
		gl.uniform1f( U.mkind, mkind );
		gl.uniform1f( U.seed, ( +o.seed || 0 ) * 0.37 );

		var still = calm() || ! ( +o.speed > 0 );
		var time = 7.3 + ( +o.seed || 0 ) * 0.11, last = 0, visible = false, running = false, drawn = false;

		function draw() {
			if ( gl.isContextLost() ) { return; }
			gl.uniform1f( U.time, time );
			gl.drawArrays( gl.TRIANGLE_STRIP, 0, 4 );
			if ( ! drawn ) { drawn = true; root.classList.add( 'is-lit' ); }
		}

		// The mask: the shape or the mask picture drawn into a small canvas, blurred by the soft edge.
		function maskFrom( src, w, h ) {
			var mw = 512, mh = Math.max( 16, Math.min( 1024, Math.round( 512 * h / Math.max( 1, w ) ) ) );
			var c = document.createElement( 'canvas' );
			c.width = mw;
			c.height = mh;
			var x = c.getContext( '2d' );
			var b = ( +o.soft || 0 ) * mw * 0.5;
			if ( b > 0.5 && 'filter' in x ) { x.filter = 'blur(' + b.toFixed( 1 ) + 'px)'; }
			x.drawImage( src, 0, 0, mw, mh );
			try {
				gl.bindTexture( gl.TEXTURE_2D, tex );
				gl.texImage2D( gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c );
			} catch ( e ) {
				// A mask picture from another site cannot be read: light the whole picture instead.
				gl.uniform1f( U.mode, 0 );
				if ( window.console ) { console.warn( 'Light on a Picture: the mask picture could not be read (upload it to this site).' ); }
			}
			if ( still || ! running ) { draw(); }
		}
		if ( o.area === 'shape' ) {
			var svg = root.querySelector( '.sc-light__shape svg' );
			if ( svg ) {
				var copy = svg.cloneNode( true );
				copy.setAttribute( 'xmlns', 'http://www.w3.org/2000/svg' );
				copy.setAttribute( 'preserveAspectRatio', 'none' );
				copy.setAttribute( 'width', '512' );
				copy.setAttribute( 'height', '512' );
				var im = new Image();
				im.onload = function () { maskFrom( im, root.clientWidth, root.clientHeight ); };
				im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent( new XMLSerializer().serializeToString( copy ) );
			} else {
				gl.uniform1f( U.mode, 0 );
			}
		} else if ( o.area === 'mask' && o.mask ) {
			var mi = new Image();
			mi.crossOrigin = 'anonymous';
			mi.onload = function () { maskFrom( mi, root.clientWidth, root.clientHeight ); };
			mi.onerror = function () { gl.uniform1f( U.mode, 0 ); if ( still || ! running ) { draw(); } };
			mi.src = o.mask;
		}

		function size() {
			var w = root.clientWidth, h = root.clientHeight;
			if ( ! w || ! h ) { return; }
			// The light is soft: rays are drawn at a lower resolution than the water's fine threads.
			var dpr = Math.min( window.devicePixelRatio || 1, water ? 1.5 : 1 ) * ( water ? 1 : 0.6 );
			dpr = Math.min( dpr, Math.sqrt( 1600000 / ( w * h ) ) );
			var cw = Math.max( 1, Math.round( w * dpr ) ), ch = Math.max( 1, Math.round( h * dpr ) );
			if ( canvas.width !== cw || canvas.height !== ch ) {
				canvas.width = cw;
				canvas.height = ch;
				gl.viewport( 0, 0, cw, ch );
			}
			gl.uniform2f( U.res, w, h );
			if ( still || ! running ) { draw(); }
		}

		function tick( now ) {
			if ( ! visible || gl.isContextLost() ) { running = false; return false; }
			var dt = last ? Math.min( 0.1, ( now - last ) / 1000 ) : 0;
			last = now;
			time += dt * ( +o.speed || 0 );
			draw();
		}
		function go() {
			if ( still || running ) { return; }
			running = true;
			last = 0;
			if ( window.upwAnimRaf ) { window.upwAnimRaf.add( tick ); } else {
				( function loop( n ) { if ( tick( n ) !== false ) { requestAnimationFrame( loop ); } } )( performance.now() );
			}
		}

		size();
		if ( window.ResizeObserver ) { new ResizeObserver( size ).observe( root ); } else { window.addEventListener( 'resize', size ); }
		var img = root.querySelector( '.sc-light__img' );
		if ( img && ! img.complete ) { img.addEventListener( 'load', size ); }

		canvas.addEventListener( 'webglcontextlost', function ( e ) { e.preventDefault(); root.classList.remove( 'is-lit' ); } );

		var watch = function ( on ) { visible = on; if ( on ) { go(); } };
		if ( typeof window.upwInView === 'function' ) {
			window.upwInView( root, watch, { rootMargin: '100px' } );
		} else { watch( true ); }
	}

	function scan() {
		var els = document.querySelectorAll( '.sc-light[data-light]' );
		for ( var i = 0; i < els.length; i++ ) {
			( function ( el ) {
				if ( el.lightOn || el.lightWait ) { return; }
				el.lightWait = true;
				// Set up only when it comes near the screen: no canvas for a picture nobody scrolls to.
				if ( typeof window.upwInView === 'function' ) {
					window.upwInView( el, function ( on ) { if ( on ) { start( el ); } }, { rootMargin: '400px', once: true } );
				} else { start( el ); }
			} )( els[ i ] );
		}
	}

	if ( document.readyState === 'loading' ) { document.addEventListener( 'DOMContentLoaded', scan ); } else { scan(); }
	// The Live Editor and the page builder re-render elements: pick up new ones.
	if ( window.MutationObserver ) {
		var due = 0;
		new MutationObserver( function () {
			clearTimeout( due );
			due = setTimeout( scan, 120 );
		} ).observe( document.documentElement, { childList: true, subtree: true } );
	}
}() );
