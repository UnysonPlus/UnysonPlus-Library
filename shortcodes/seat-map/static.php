<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

$ext = fw_ext( 'animation-engine' );
if ( ! $ext ) {
	return;
}

$base    = upw_anim_element_uri( __DIR__ );
$version = $ext->manifest->get_version();

$min      = file_exists( __DIR__ . '/static/js/seat-map.min.js' ) ? '.min' : '';
$js_path  = __DIR__ . '/static/js/seat-map' . $min . '.js';
$css_path = __DIR__ . '/static/css/seat-map' . ( file_exists( __DIR__ . '/static/css/seat-map.min.css' ) ? '.min' : '' ) . '.css';
$js_ver   = file_exists( $js_path ) ? ( $version . '.' . filemtime( $js_path ) ) : $version;
$css_ver  = file_exists( $css_path ) ? ( $version . '.' . filemtime( $css_path ) ) : $version;

wp_enqueue_style( 'fw-shortcode-seat-map', $base . '/static/css/' . basename( $css_path ), array(), $css_ver );
wp_enqueue_script( 'fw-shortcode-seat-map', $base . '/static/js/' . basename( $js_path ), array(), $js_ver, true );

$cfg = array(
	'reducedMotion' => ( ! function_exists( 'upw_anim_engine_setting' ) || upw_anim_engine_setting( 'respect_reduced_motion', 'yes' ) !== 'no' ),
);
wp_add_inline_script( 'fw-shortcode-seat-map', 'window.upwSeatCfg=' . wp_json_encode( $cfg ) . ';', 'before' );

// The live states are set by the script, so the Asset Optimizer never sees them in the page.
add_filter(
	'fw:ext:asset-optimizer:protected_classes',
	function ( $classes ) {
		foreach ( array( 'sc-seats', 'is-seats-js', 'is-seats-still', 'is-loading', 'is-on', 'is-picked', 'is-taken', 'is-house', 'is-mine', 'is-busy', 'is-err', 'is-ok', 'is-hidden', 'is-fresh' ) as $c ) {
			$classes[] = $c;
		}
		return $classes;
	}
);
