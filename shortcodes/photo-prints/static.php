<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

$min_js  = file_exists( __DIR__ . '/static/js/photo-prints.min.js' ) ? '.min' : '';
$min_css = file_exists( __DIR__ . '/static/css/photo-prints.min.css' ) ? '.min' : '';

$ext = fw_ext( 'animation-engine' );
if ( ! $ext ) {
	return;
}

$base    = upw_anim_element_uri( __DIR__ );
$version = $ext->manifest->get_version();

wp_enqueue_style( 'fw-shortcode-photo-prints', $base . '/static/css/photo-prints' . $min_css . '.css', array(), $version . '.' . filemtime( __DIR__ . '/static/css/photo-prints' . $min_css . '.css' ) );
$raf_dep = function_exists( 'upw_anim_raf_handle' ) ? array( upw_anim_raf_handle() ) : array();
wp_enqueue_script( 'fw-shortcode-photo-prints', $base . '/static/js/photo-prints' . $min_js . '.js', $raf_dep, $version . '.' . filemtime( __DIR__ . '/static/js/photo-prints' . $min_js . '.js' ), true );

// The live states are set by the script, so the Asset Optimizer never sees them in the page.
add_filter(
	'fw:ext:asset-optimizer:protected_classes',
	function ( $classes ) {
		$classes[] = 'sc-prints';
		return $classes;
	}
);
