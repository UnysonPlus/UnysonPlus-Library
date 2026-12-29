<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

$ext = fw_ext( 'animation-engine' );
if ( ! $ext ) {
	return;
}

$base    = upw_anim_element_uri( __DIR__ );
$version = $ext->manifest->get_version();

$js_path  = __DIR__ . '/static/js/ink-smoke' . ( file_exists( __DIR__ . '/static/js/ink-smoke.min.js' ) ? '.min' : '' ) . '.js';
$css_path = __DIR__ . '/static/css/ink-smoke' . ( file_exists( __DIR__ . '/static/css/ink-smoke.min.css' ) ? '.min' : '' ) . '.css';
$js_ver   = file_exists( $js_path ) ? ( $version . '.' . filemtime( $js_path ) ) : $version;
$css_ver  = file_exists( $css_path ) ? ( $version . '.' . filemtime( $css_path ) ) : $version;

wp_enqueue_style( 'fw-shortcode-ink-smoke', $base . '/static/css/' . basename( $css_path ), array(), $css_ver );
wp_enqueue_script( 'fw-shortcode-ink-smoke', $base . '/static/js/' . basename( $js_path ), array(), $js_ver, true );

$cfg = array(
	'reducedMotion' => ( ! function_exists( 'upw_anim_engine_setting' ) || upw_anim_engine_setting( 'respect_reduced_motion', 'yes' ) !== 'no' ),
);
wp_add_inline_script( 'fw-shortcode-ink-smoke', 'window.upwInkCfg=' . wp_json_encode( $cfg ) . ';', 'before' );

// The script adds these to the section, so the Asset Optimizer never sees them in the page.
add_filter(
	'fw:ext:asset-optimizer:protected_classes',
	function ( $classes ) {
		foreach ( array( 'sc-ink', 'sc-ink__cv', 'sc-ink-host', 'sc-ink-host--behind', 'sc-ink-host--over', 'is-over', 'is-off' ) as $c ) {
			$classes[] = $c;
		}
		return $classes;
	}
);
