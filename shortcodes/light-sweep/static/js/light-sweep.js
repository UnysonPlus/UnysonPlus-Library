/**
 * Light Sweep — a tilted bar of light sweeps across a before picture and leaves the after picture behind it.
 *
 * On load (once the page's preloader has finished, when there is one) the light eases in to the start position;
 * scrolling through the tall box then carries it on across and out of the frame, while the pictures settle from a
 * slight zoom to full size. The after picture's soft edge is a CSS mask at the bar's own tilt, worked out here in the
 * zoomed picture's own box so the edge stays under the bar at every size and zoom.
 */
( function () {
	'use strict';
	var cfg = window.upwLswCfg || {};
	var reduce = cfg.reducedMotion !== false && window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
	var INTRO = 1600;

	// Waits for the Animation Engine's preloader, when the page has one (the event since 1.6.43, the class before it).
	function afterPreloader( cb ) {
		var pl = document.querySelector( '.upw-preloader' );
		if ( ! pl || window.upwPreloaderEnded || pl.classList.contains( 'is-done' ) ) {
			return cb();
		}
		var done = false, mo;
		function go() {
			if ( done ) { return; }
			done = true;
			if ( mo ) { mo.disconnect(); }
			cb();
		}
		document.addEventListener( 'upw:preloader-done', go );
		if ( window.MutationObserver ) {
			mo = new MutationObserver( function () {
				if ( pl.classList.contains( 'is-done' ) || ! pl.isConnected ) { go(); }
			} );
			mo.observe( pl, { attributes: true, attributeFilter: [ 'class' ] } );
			if ( pl.parentNode ) { mo.observe( pl.parentNode, { childList: true } ); }
		}
		setTimeout( go, 10000 );
	}

	function init( el ) {
		var data = {};
		try { data = JSON.parse( el.getAttribute( 'data-lsw' ) || '{}' ); } catch ( e ) {}
		if ( data.editor ) { return; }
		var stage = el.querySelector( '.sc-lsw__stage' );
		var num = el.querySelector( '.sc-lsw__num' );
		var tagA = el.querySelector( '.sc-lsw__tag--after' );
		var tagB = el.querySelector( '.sc-lsw__tag--before' );
		var start = Math.max( 0, Math.min( 90, +data.start || 0 ) );
		var zoom = data.zoom !== false;
		var ang = ( 90 + ( +data.tilt || 0 ) ) * Math.PI / 180;
		var S = Math.sin( ang ), C = Math.abs( Math.cos( ang ) );
		var intro = start ? 0 : 1, t0 = 0, began = false, queued = false, last = '';

		if ( reduce ) {
			el.classList.add( 'is-lsw-still' );
			el.classList.remove( 'is-lsw-js' );
			if ( num ) { num.textContent = '100%'; }
			if ( tagA ) { tagA.classList.remove( 'is-off' ); }
			return;
		}
		el.classList.add( 'is-lsw-js' );
		if ( zoom ) { el.classList.add( 'is-lsw-zoom' ); }

		function sweep() {
			queued = false;
			var r = el.getBoundingClientRect(), vh = window.innerHeight, run = el.offsetHeight - vh;
			if ( run < 50 ) { run = el.offsetHeight; }
			var s = Math.min( 1, Math.max( 0, -r.top / run ) );
			var e = began ? 1 - Math.pow( 1 - Math.min( 1, intro ), 3 ) : 0;
			var p = e * start + s * ( 110 - start );
			var k = zoom ? s : 1;
			var W = stage.clientWidth, H = stage.clientHeight, sc = zoom ? 1.08 - s * .08 : 1;
			var L = W * Math.abs( S ) + H * C;
			var x = W / 2 + ( p / 100 * W - W / 2 ) / sc;
			var bw = Math.min( 180, Math.max( 90, window.innerWidth * ( parseFloat( getComputedStyle( el ).getPropertyValue( '--lsw-w' ) ) || 11 ) / 100 ) );
			var half = bw * .22 / sc;
			var m = ( L / 2 + ( x - W / 2 ) * S ) / L * 100, hb = half / L * 100;
			// Past the right edge, carry the soft edge off the far corner too, so the end shows the after picture whole.
			var f = Math.min( 1, Math.max( 0, ( p - 100 ) / 6 ) );
			m += ( 100 + 2 * hb - m ) * f;
			var key = p.toFixed( 2 ) + '|' + W + '|' + H;
			if ( key === last ) { return; }
			last = key;
			el.style.setProperty( '--p', p + '%' );
			el.style.setProperty( '--k', k );
			el.style.setProperty( '--ma', ( m - hb ) + '%' );
			el.style.setProperty( '--mb', ( m + hb ) + '%' );
			el.style.setProperty( '--bo', ( p > 104 || ( ! began && s === 0 ) ) ? 0 : 1 );
			if ( num ) { num.textContent = Math.round( Math.min( 100, p ) ) + '%'; }
			if ( tagA ) { tagA.classList.toggle( 'is-off', p <= 14 ); }
			if ( tagB ) { tagB.classList.toggle( 'is-off', p >= 86 ); }
		}
		function ask() {
			if ( ! queued ) { queued = true; window.requestAnimationFrame( sweep ); }
		}
		function tick( now ) {
			if ( ! t0 ) { t0 = now; }
			intro = ( now - t0 ) / INTRO;
			last = '';
			sweep();
			if ( intro < 1 ) { window.requestAnimationFrame( tick ); }
		}

		sweep();
		window.addEventListener( 'scroll', ask, { passive: true } );
		window.addEventListener( 'resize', function () { last = ''; ask(); } );

		afterPreloader( function () {
			el.classList.add( 'is-lsw-live' );
			// The sweep on load plays when the hero is on screen; lower down a page it waits until it comes into view.
			function begin() {
				if ( began ) { return; }
				began = true;
				if ( start ) { window.requestAnimationFrame( tick ); } else { last = ''; ask(); }
			}
			if ( 'IntersectionObserver' in window ) {
				var io = new IntersectionObserver( function ( en ) {
					if ( en[ 0 ].isIntersecting ) { io.disconnect(); begin(); }
				}, { threshold: .25 } );
				io.observe( stage );
			} else {
				begin();
			}
		} );
	}

	function boot() {
		var list = document.querySelectorAll( '.sc-lsw' );
		for ( var i = 0; i < list.length; i++ ) {
			if ( ! list[ i ].hasAttribute( 'data-lsw-on' ) ) {
				list[ i ].setAttribute( 'data-lsw-on', '' );
				init( list[ i ] );
			}
		}
	}
	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', boot );
	} else {
		boot();
	}
}() );
