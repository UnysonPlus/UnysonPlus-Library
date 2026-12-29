<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

$ext = fw_ext( 'animation-engine' );
if ( ! $ext ) {
	return;
}

$base    = upw_anim_element_uri( __DIR__ );
$version = $ext->manifest->get_version();

$js_path  = __DIR__ . '/static/js/load-up-scene' . ( file_exists( __DIR__ . '/static/js/load-up-scene.min.js' ) ? '.min' : '' ) . '.js';
$css_path = __DIR__ . '/static/css/load-up-scene' . ( file_exists( __DIR__ . '/static/css/load-up-scene.min.css' ) ? '.min' : '' ) . '.css';
$js_ver   = file_exists( $js_path ) ? ( $version . '.' . filemtime( $js_path ) ) : $version;
$css_ver  = file_exists( $css_path ) ? ( $version . '.' . filemtime( $css_path ) ) : $version;

wp_enqueue_style( 'fw-shortcode-load-up-scene', $base . '/static/css/' . basename( $css_path ), array(), $css_ver );
// The shared frame scheduler, and the one starting shot for what plays when the page opens.
$dep   = function_exists( 'upw_anim_raf_handle' ) ? array( upw_anim_raf_handle() ) : array();
$dep[] = upw_anim_frames_handle();
wp_enqueue_script( 'fw-shortcode-load-up-scene', $base . '/static/js/' . basename( $js_path ), $dep, $js_ver, true );

// These classes are set by the script, so the Asset Optimizer never sees them: without this its unused-CSS purge
// drops their rules.
add_filter(
	'fw:ext:asset-optimizer:protected_classes',
	function ( $classes ) {
		return array_merge( $classes, array( 'upw-depth', 'is-on', 'grab', 'upw-loadup-on', 'upw-loadup-live', 'upw-loadup-ready', 'upw-loadup-picked', 'upw-loadup-end', 'upw-loadup-edit', 'upw-loadup-part', 'upw-loadup-through', 'upw-loadup-wait', 'upw-when-picked', 'upw-when-empty' ) );
	}
);
