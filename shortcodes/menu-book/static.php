<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

$ext = fw_ext( 'animation-engine' );
if ( ! $ext ) {
	return;
}

$base    = upw_anim_element_uri( __DIR__ );
$version = $ext->manifest->get_version();
$min     = ! ( defined( 'SCRIPT_DEBUG' ) && SCRIPT_DEBUG );

$js_file  = $min && file_exists( __DIR__ . '/static/js/menu-book.min.js' ) ? 'menu-book.min.js' : 'menu-book.js';
$css_file = $min && file_exists( __DIR__ . '/static/css/menu-book.min.css' ) ? 'menu-book.min.css' : 'menu-book.css';
$js_ver   = $version . '.' . (int) @filemtime( __DIR__ . '/static/js/' . $js_file );
$css_ver  = $version . '.' . (int) @filemtime( __DIR__ . '/static/css/' . $css_file );

wp_enqueue_style( 'fw-shortcode-menu-book', $base . '/static/css/' . $css_file, array(), $css_ver );
wp_enqueue_script( 'fw-shortcode-menu-book', $base . '/static/js/' . $js_file, array(), $js_ver, true );

$cfg = array(
	'reducedMotion' => ( ! function_exists( 'upw_anim_engine_setting' ) || upw_anim_engine_setting( 'respect_reduced_motion', 'yes' ) !== 'no' ),
);
wp_add_inline_script( 'fw-shortcode-menu-book', 'window.upwMbkCfg=' . wp_json_encode( $cfg ) . ';', 'before' );

// The live states are set by the script, so the Asset Optimizer never sees them in the page.
add_filter(
	'fw:ext:asset-optimizer:protected_classes',
	function ( $classes ) {
		foreach ( array( 'is-mbk-live', 'is-turning', 'is-back', 'is-fading', 'is-on', 'is-busy', 'is-ok', 'is-error', 'is-out' ) as $c ) {
			$classes[] = $c;
		}
		return $classes;
	}
);
