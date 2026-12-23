/**
 * Sports Court: the camera drops into a court seen from above, a ball is served, bounces and lands on the page.
 *
 * The court itself is HTML and CSS 3D drawn by the view, held by the stylesheet at the view from above and,
 * with the class is-end, at the finished view (container units, so it follows any resize by itself). This
 * script plays the camera between the two, then the ball: its place in court metres is turned into a point on
 * the screen by a tiny "proxy" element inside the 3D court. When the ball lands it becomes the target itself
 * (by default a full stop added to the end of the section's heading), so it stays put on any resize.
 *
 * Classes on the section: is-court-camera when the camera starts, is-court-landed when the ball has landed,
 * for words and buttons to come in with Text Effects or CSS. Reduced motion and the editors: the end at once.
 *
 * Rides the shared frame scheduler (window.upwAnimRaf) and the helpers upwInView, upwBandOf, upwReduceMotion.
 */
( function () {
	'use strict';

	var CFG = window.upwCourtCfg || {};
	var T = { cam0: 250, cam1: 2300, serve: 1350, b1: 1950, b2: 2350, fly: 3250 };

	function calm() {
		if ( CFG.reducedMotion === false ) { return false; }
		if ( typeof window.upwReduceMotion === 'function' ) { return window.upwReduceMotion(); }
		return !! ( window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches );
	}
	function lerp( a, b, t ) { return a + ( b - a ) * t; }
	function clamp( t ) { return t < 0 ? 0 : t > 1 ? 1 : t; }
	function easeOut( t ) { return 1 - Math.pow( 1 - t, 4 ); }
	function easeIO( t ) { return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow( -2 * t + 2, 4 ) / 2; }
	function arc( a, b, peak, t ) { return [ lerp( a[ 0 ], b[ 0 ], t ), lerp( a[ 1 ], b[ 1 ], t ), lerp( a[ 2 ], b[ 2 ], t ) + 4 * peak * t * ( 1 - t ) ]; }

	function start( el ) {
		if ( el.courtOn ) { return; }
		el.courtOn = true;

		var o;
		try { o = JSON.parse( el.getAttribute( 'data-court' ) || '{}' ); } catch ( e ) { return; }

		var stage = el.querySelector( '.sc-court__stage' ), plan = el.querySelector( '.sc-court__plan' );
		var proxy = el.querySelector( '.sc-court__proxy' ), shadow = el.querySelector( '.sc-court__shadow' );
		if ( ! stage || ! plan ) { return; }

		// The section it belongs to: it fills it from behind, and gets the classes.
		var band = ( window.upwBandOf && window.upwBandOf( el ) ) || el.parentElement;
		if ( ! band ) { return; }
		band.classList.add( 'sc-court-host' );
		if ( el.classList.contains( 'sc-court--section' ) && el.parentElement !== band ) { band.insertBefore( el, band.firstChild ); }

		var ballColour = getComputedStyle( el ).getPropertyValue( '--court-ball' ).trim();
		var plain = o.court === 'five';

		// Where it lands.
		var target = null;
		if ( o.ball && o.land === 'heading' ) {
			var h = band.querySelector( 'h1' ) || band.querySelector( 'h2, h3' );
			if ( h ) {
				target = h.querySelector( '.sc-court__dot' );
				if ( ! target ) {
					target = document.createElement( 'span' );
					target.className = 'sc-court__dot';
					target.setAttribute( 'aria-hidden', 'true' );
					// Keep it with the heading's last word, so it never drops to a line of its own.
					var tw = document.createTreeWalker( h, NodeFilter.SHOW_TEXT, null ), tn = null, nn;
					while ( ( nn = tw.nextNode() ) ) { if ( /\S/.test( nn.nodeValue ) ) { tn = nn; } }
					var mt = tn && /\S+\s*$/.exec( tn.nodeValue );
					if ( mt ) {
						var wrap = document.createElement( 'span' );
						wrap.style.whiteSpace = 'nowrap';
						var tail = tn.splitText( mt.index );
						tn.parentNode.insertBefore( wrap, tail );
						tail.nodeValue = tail.nodeValue.replace( /\s+$/, '' );
						wrap.appendChild( tail );
						wrap.appendChild( target );
					} else {
						h.appendChild( target );
					}
				}
			}
		} else if ( o.ball && o.land === 'target' && o.tgt ) {
			try { target = band.querySelector( o.tgt ) || document.querySelector( o.tgt ); } catch ( e ) { target = null; }
		}
		var land = o.land === 'court' || ! target ? 'court' : 'target';

		var fly = null, ball = null, trail = [];
		if ( o.ball ) {
			fly = document.createElement( 'div' );
			fly.className = 'sc-court__fly' + ( plain ? ' sc-court--five-ball' : '' );
			fly.setAttribute( 'aria-hidden', 'true' );
			if ( ballColour ) { fly.style.setProperty( '--court-ball', ballColour ); }
			ball = document.createElement( 'i' );
			ball.className = 'sc-court__ball';
			if ( o.trail ) {
				for ( var i = 0; i < 6; i++ ) {
					var g = document.createElement( 'i' );
					g.className = 'sc-court__trail';
					g.style.opacity = 0;
					fly.appendChild( g );
					trail.push( g );
				}
			}
			fly.appendChild( ball );
			band.appendChild( fly );
		}

		var path = o.path || [], P0 = path[ 0 ], P1 = path[ 1 ], P2 = path[ 2 ];
		// Back on the court: it drops from where it left and rolls to a stop a little further on.
		var P3 = P2 ? [ P2[ 0 ] + ( P2[ 0 ] - P1[ 0 ] ) * 0.35, P2[ 1 ] + 2.2, 0 ] : null;
		var sp = Math.max( 0.4, +o.speed || 1 ), tm = {};
		Object.keys( T ).forEach( function ( k ) { tm[ k ] = T[ k ] / sp; } );

		function wide() { return stage.clientWidth / Math.max( 1, stage.clientHeight ) > 1.05; }
		function metre() { return plan.offsetWidth / ( +o.W || 10 ); }

		function cam( t ) {
			var k = easeIO( clamp( t ) ), w = wide(), c = w ? o.wide : o.tall;
			var rz0 = w ? 90 : 0;
			plan.style.transform = 'translate3d(' + lerp( 0, c[ 3 ] / 100 * stage.clientWidth, k ) + 'px,' + lerp( 0, c[ 4 ] / 100 * stage.clientHeight, k ) + 'px,0) rotateX(' + lerp( 0, c[ 0 ], k ) + 'deg) rotateZ(' + lerp( rz0, c[ 1 ], k ) + 'deg) scale(' + lerp( 1, c[ 2 ], k ) + ')';
		}
		function camEnd() { plan.style.transform = ''; el.classList.add( 'is-end' ); }

		// A point on the court (metres) to a point in the section (px).
		function at( p ) {
			var M = metre();
			proxy.style.transform = 'translate3d(' + p[ 0 ] * M + 'px,' + p[ 1 ] * M + 'px,' + p[ 2 ] * M + 'px)';
			shadow.style.transform = 'translate3d(' + p[ 0 ] * M + 'px,' + p[ 1 ] * M + 'px,0)';
			shadow.style.opacity = Math.max( 0, 0.9 - p[ 2 ] * 0.25 );
			var r = proxy.getBoundingClientRect(), b = band.getBoundingClientRect();
			return [ r.left + 1 - b.left, r.top + 1 - b.top ];
		}
		function courtSize() { return Math.max( 10, metre() * 0.36 * ( wide() ? o.wide[ 2 ] : o.tall[ 2 ] ) / 0.6 ); }

		var hist = [];
		function put( p, size, spin ) {
			ball.style.opacity = 1;
			ball.style.width = ball.style.height = size + 'px';
			ball.style.fontSize = size + 'px';
			ball.style.transform = 'translate(' + ( p[ 0 ] - size / 2 ) + 'px,' + ( p[ 1 ] - size / 2 ) + 'px) rotate(' + spin + 'deg)';
			if ( trail.length ) {
				hist.unshift( [ p[ 0 ], p[ 1 ], size ] );
				hist.length = Math.min( hist.length, trail.length * 2 );
				trail.forEach( function ( g, n ) {
					var q = hist[ n * 2 + 1 ];
					if ( ! q ) { g.style.opacity = 0; return; }
					var z = q[ 2 ] * ( 0.85 - n * 0.11 );
					g.style.width = g.style.height = z + 'px';
					g.style.transform = 'translate(' + ( q[ 0 ] - z / 2 ) + 'px,' + ( q[ 1 ] - z / 2 ) + 'px)';
					g.style.opacity = 0.32 - n * 0.05;
				} );
			}
		}
		function clearTrail() { hist = []; trail.forEach( function ( g ) { g.style.opacity = 0; } ); }

		// The end: the ball on its target (or resting on the court), and the classes.
		function rest( bounce ) {
			camEnd();
			band.classList.add( 'is-court-camera', 'is-court-landed' );
			if ( ! ball ) { return; }
			clearTrail();
			if ( land === 'target' ) {
				ball.style.opacity = 0;
				if ( ballColour ) { target.style.setProperty( '--court-ball', ballColour ); }
				target.classList.add( 'sc-court-ballmark' );
				if ( plain ) { target.classList.add( 'sc-court-ballmark--plain' ); }
				if ( bounce && target.animate ) {
					target.animate( [ { transform: 'scale(1.3,.75)' }, { transform: 'none' } ], { duration: 380, easing: 'cubic-bezier(.2,1.6,.4,1)' } );
				}
			} else {
				var place = function () { put( at( P3 ), courtSize(), 0 ); shadow.style.opacity = 0.8; };
				place();
				if ( window.ResizeObserver ) { new ResizeObserver( place ).observe( stage ); }
			}
		}

		if ( o.still || calm() ) {
			// The editors and reduced motion: the finished view, at once.
			requestAnimationFrame( function () { rest( false ); } );
			return;
		}

		var t0 = null, last = null, camOn = false;
		function frame( now ) {
			if ( t0 === null ) { t0 = now; }
			var e = now - t0;
			cam( ( e - tm.cam0 ) / ( tm.cam1 - tm.cam0 ) );
			if ( ! camOn && e >= tm.cam0 ) { camOn = true; band.classList.add( 'is-court-camera' ); }
			if ( ! ball ) {
				if ( e >= tm.cam1 ) { rest( false ); return false; }
				return;
			}
			var p = null, size = courtSize(), spin = e * 0.6;
			if ( e >= tm.serve && e < tm.b1 ) {
				var u = ( e - tm.serve ) / ( tm.b1 - tm.serve );
				p = at( arc( P0, P1, o.peak || 1.4, easeOut( u ) * 0.15 + u * 0.85 ) );
			} else if ( e >= tm.b1 && e < tm.b2 ) {
				p = at( arc( P1, P2, 0.5, ( e - tm.b1 ) / ( tm.b2 - tm.b1 ) ) );
			} else if ( e >= tm.b2 && e < tm.fly ) {
				var k = ( e - tm.b2 ) / ( tm.fly - tm.b2 );
				if ( land === 'court' ) {
					p = at( arc( P2, P3, 0.6, easeOut( k ) ) );
				} else {
					// Off the court, up and over, into its target.
					if ( ! last ) { last = at( P2 ); }
					var q = easeIO( k ), d = target.getBoundingClientRect(), b = band.getBoundingClientRect();
					var tx = d.left + d.width / 2 - b.left, ty = d.top + d.height / 2 - b.top;
					p = [ lerp( last[ 0 ], tx, q ), lerp( last[ 1 ], ty, q ) - Math.sin( Math.PI * q ) * window.innerHeight * 0.22 ];
					size = lerp( courtSize(), Math.max( 4, d.width ), q );
					shadow.style.opacity = Math.max( 0, 0.6 - k * 2 );
				}
			}
			if ( p ) { put( p, size, spin ); }
			if ( e >= tm.fly ) { rest( true ); return false; }
		}

		function go() {
			if ( window.upwAnimRaf ) { window.upwAnimRaf.add( frame ); } else {
				( function loop( n ) { if ( frame( n ) !== false ) { requestAnimationFrame( loop ); } } )( performance.now() );
			}
		}
		// Wait for the fonts, so the heading (and its full stop) is where it will stay.
		var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
		ready.then( function () {
			if ( o.start === 'load' || typeof window.upwInView !== 'function' ) { go(); return; }
			window.upwInView( el, function ( on ) { if ( on ) { go(); } }, { threshold: 0.3, once: true } );
		} );
	}

	function scan() {
		var els = document.querySelectorAll( '.sc-court[data-court]' );
		for ( var i = 0; i < els.length; i++ ) { start( els[ i ] ); }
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
