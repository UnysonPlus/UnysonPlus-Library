<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

$ext = fw_ext( 'animation-engine' );
if ( ! $ext ) {
	return;
}

$base    = upw_anim_element_uri( __DIR__ );
$version = $ext->manifest->get_version();
$min     = ( defined( 'SCRIPT_DEBUG' ) && SCRIPT_DEBUG ) ? '' : '.min';

$ver = function ( $rel ) use ( $version ) {
	$p = __DIR__ . $rel;
	return file_exists( $p ) ? ( $version . '.' . filemtime( $p ) ) : $version;
};
$file = function ( $name, $ext_ ) use ( $min ) {
	return file_exists( __DIR__ . '/static/' . $ext_ . '/' . $name . $min . '.' . $ext_ ) ? $name . $min . '.' . $ext_ : $name . '.' . $ext_;
};

$css = $file( 'living-scene', 'css' );
$js  = $file( 'living-scene', 'js' );
wp_enqueue_style( 'fw-shortcode-living-scene', $base . '/static/css/' . $css, array(), $ver( '/static/css/' . $css ) );
// Rides the shared frame scheduler (window.upwAnimRaf, upwInView, upwReduceMotion).
$raf_dep = function_exists( 'upw_anim_raf_handle' ) ? array( upw_anim_raf_handle() ) : array();
wp_enqueue_script( 'fw-shortcode-living-scene', $base . '/static/js/' . $js, $raf_dep, $ver( '/static/js/' . $js ), true );

// The layer modules load only when a scene on the page uses them (the core adds their <script> itself).
$cfg = array(
	'base'          => $base . '/static/js/',
	'min'           => $min,
	'ver'           => $ver( '/static/js/' . $js ),
	'reducedMotion' => ( ! function_exists( 'upw_anim_engine_setting' ) || upw_anim_engine_setting( 'respect_reduced_motion', 'yes' ) !== 'no' ),
);
wp_add_inline_script( 'fw-shortcode-living-scene', 'window.upwLivingCfg=' . wp_json_encode( $cfg ) . ';', 'before' );

// The live states are set by the script, so the Asset Optimizer never sees them in the page.
add_filter(
	'fw:ext:asset-optimizer:protected_classes',
	function ( $classes ) {
		foreach ( array( 'sc-living', 'sc-living-host', 'is-living-live', 'is-living-still', 'sc-living__gl', 'sc-living__top' ) as $c ) {
			$classes[] = $c;
		}
		return $classes;
	}
);
