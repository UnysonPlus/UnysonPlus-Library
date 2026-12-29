<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

$min_js  = file_exists( __DIR__ . '/static/js/burn-reveal.min.js' ) ? '.min' : '';
$min_css = file_exists( __DIR__ . '/static/css/burn-reveal.min.css' ) ? '.min' : '';

$ext = fw_ext( 'animation-engine' );
if ( ! $ext ) {
	return;
}

wp_enqueue_style(
	'fw-shortcode-burn-reveal',
	upw_anim_element_uri( __DIR__ ) . '/static/css/burn-reveal' . $min_css . '.css',
	array(),
	$ext->manifest->get_version() . '.' . filemtime( __DIR__ . '/static/css/burn-reveal' . $min_css . '.css' )
);

wp_enqueue_script(
	'fw-shortcode-burn-reveal',
	upw_anim_element_uri( __DIR__ ) . '/static/js/burn-reveal' . $min_js . '.js',
	function_exists( 'upw_anim_raf_handle' ) ? array( upw_anim_raf_handle() ) : array(), // the shared frame scheduler (window.upwAnimRaf)
	$ext->manifest->get_version() . '.' . filemtime( __DIR__ . '/static/js/burn-reveal' . $min_js . '.js' ),
	true
);
