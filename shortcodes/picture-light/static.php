<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

$ext = fw_ext( 'animation-engine' );
if ( ! $ext ) {
	return;
}

$base    = upw_anim_element_uri( __DIR__ );
$version = $ext->manifest->get_version();

$js_path  = __DIR__ . '/static/js/picture-light' . ( file_exists( __DIR__ . '/static/js/picture-light.min.js' ) ? '.min' : '' ) . '.js';
$css_path = __DIR__ . '/static/css/picture-light' . ( file_exists( __DIR__ . '/static/css/picture-light.min.css' ) ? '.min' : '' ) . '.css';
$js_ver   = file_exists( $js_path ) ? ( $version . '.' . filemtime( $js_path ) ) : $version;
$css_ver  = file_exists( $css_path ) ? ( $version . '.' . filemtime( $css_path ) ) : $version;

wp_enqueue_style( 'fw-shortcode-picture-light', $base . '/static/css/' . basename( $css_path ), array(), $css_ver );
// Rides the shared frame scheduler (window.upwAnimRaf, upwInView, upwReduceMotion).
$raf_dep = function_exists( 'upw_anim_raf_handle' ) ? array( upw_anim_raf_handle() ) : array();
wp_enqueue_script( 'fw-shortcode-picture-light', $base . '/static/js/' . basename( $js_path ), $raf_dep, $js_ver, true );

$cfg = array(
	'reducedMotion' => ( ! function_exists( 'upw_anim_engine_setting' ) || upw_anim_engine_setting( 'respect_reduced_motion', 'yes' ) !== 'no' ),
);
wp_add_inline_script( 'fw-shortcode-picture-light', 'window.upwLightCfg=' . wp_json_encode( $cfg ) . ';', 'before' );

// The live states are set by the script, so the Asset Optimizer never sees them in the page.
add_filter(
	'fw:ext:asset-optimizer:protected_classes',
	function ( $classes ) {
		$classes[] = 'sc-light';
		return $classes;
	}
);
