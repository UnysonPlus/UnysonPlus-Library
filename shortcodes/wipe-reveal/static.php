<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

$ext = fw_ext( 'animation-engine' );
if ( ! $ext ) {
	return;
}

$base    = upw_anim_element_uri( __DIR__ );
$version = $ext->manifest->get_version();

$js_path  = __DIR__ . '/static/js/wipe-reveal' . ( file_exists( __DIR__ . '/static/js/wipe-reveal.min.js' ) ? '.min' : '' ) . '.js';
$css_path = __DIR__ . '/static/css/wipe-reveal' . ( file_exists( __DIR__ . '/static/css/wipe-reveal.min.css' ) ? '.min' : '' ) . '.css';
$js_ver   = file_exists( $js_path ) ? ( $version . '.' . filemtime( $js_path ) ) : $version;
$css_ver  = file_exists( $css_path ) ? ( $version . '.' . filemtime( $css_path ) ) : $version;

wp_enqueue_style( 'fw-shortcode-wipe-reveal', $base . '/static/css/' . basename( $css_path ), array(), $css_ver );
// Rides the shared frame scheduler (window.upwAnimRaf, upwInView, upwReduceMotion).
$raf_dep = function_exists( 'upw_anim_raf_handle' ) ? array( upw_anim_raf_handle() ) : array();
wp_enqueue_script( 'fw-shortcode-wipe-reveal', $base . '/static/js/' . basename( $js_path ), $raf_dep, $js_ver, true );

$cfg = array(
	'reducedMotion' => ( ! function_exists( 'upw_anim_engine_setting' ) || upw_anim_engine_setting( 'respect_reduced_motion', 'yes' ) !== 'no' ),
);
wp_add_inline_script( 'fw-shortcode-wipe-reveal', 'window.upwWipeCfg=' . wp_json_encode( $cfg ) . ';', 'before' );

// The live states are set by the script, so the Asset Optimizer never sees them in the page.
add_filter(
	'fw:ext:asset-optimizer:protected_classes',
	function ( $classes ) {
		foreach ( array( 'sc-wipe', 'is-wipe-live', 'is-wipe-ready', 'is-wipe-done', 'is-wipe-fading', 'is-wipe-still', 'is-wipe-cursor', 'sc-wipe-cursor', 'sc-wipe-cursor--own', 'is-on' ) as $c ) {
			$classes[] = $c;
		}
		return $classes;
	}
);
