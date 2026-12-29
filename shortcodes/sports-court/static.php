<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

$ext = fw_ext( 'animation-engine' );
if ( ! $ext ) {
	return;
}

$base    = upw_anim_element_uri( __DIR__ );
$version = $ext->manifest->get_version();

$js_path  = __DIR__ . '/static/js/sports-court' . ( file_exists( __DIR__ . '/static/js/sports-court.min.js' ) ? '.min' : '' ) . '.js';
$css_path = __DIR__ . '/static/css/sports-court' . ( file_exists( __DIR__ . '/static/css/sports-court.min.css' ) ? '.min' : '' ) . '.css';
$js_ver   = file_exists( $js_path ) ? ( $version . '.' . filemtime( $js_path ) ) : $version;
$css_ver  = file_exists( $css_path ) ? ( $version . '.' . filemtime( $css_path ) ) : $version;

wp_enqueue_style( 'fw-shortcode-sports-court', $base . '/static/css/' . basename( $css_path ), array(), $css_ver );
// Rides the shared frame scheduler (window.upwAnimRaf, upwInView, upwReduceMotion, upwBandOf).
$raf_dep = function_exists( 'upw_anim_raf_handle' ) ? array( upw_anim_raf_handle() ) : array();
wp_enqueue_script( 'fw-shortcode-sports-court', $base . '/static/js/' . basename( $js_path ), $raf_dep, $js_ver, true );

$cfg = array(
	'reducedMotion' => ( ! function_exists( 'upw_anim_engine_setting' ) || upw_anim_engine_setting( 'respect_reduced_motion', 'yes' ) !== 'no' ),
);
wp_add_inline_script( 'fw-shortcode-sports-court', 'window.upwCourtCfg=' . wp_json_encode( $cfg ) . ';', 'before' );

// The live states are set by the script, so the Asset Optimizer never sees them in the page.
add_filter(
	'fw:ext:asset-optimizer:protected_classes',
	function ( $classes ) {
		foreach ( array( 'sc-court', 'sc-court-host', 'is-court-camera', 'is-court-landed', 'is-end', 'sc-court__fly', 'sc-court__ball', 'sc-court__trail', 'sc-court__dot', 'sc-court-ballmark', 'sc-court-ballmark--plain', 'sc-court--five-ball' ) as $c ) {
			$classes[] = $c;
		}
		return $classes;
	}
);
