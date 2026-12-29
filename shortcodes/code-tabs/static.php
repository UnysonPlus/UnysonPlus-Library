<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

$ext = fw_ext( 'animation-engine' );
if ( ! $ext ) {
	return;
}

$base    = upw_anim_element_uri( __DIR__ );
$version = $ext->manifest->get_version();

$js_path  = __DIR__ . '/static/js/code-tabs' . ( file_exists( __DIR__ . '/static/js/code-tabs.min.js' ) ? '.min' : '' ) . '.js';
$css_path = __DIR__ . '/static/css/code-tabs' . ( file_exists( __DIR__ . '/static/css/code-tabs.min.css' ) ? '.min' : '' ) . '.css';
$js_ver   = file_exists( $js_path ) ? ( $version . '.' . filemtime( $js_path ) ) : $version;
$css_ver  = file_exists( $css_path ) ? ( $version . '.' . filemtime( $css_path ) ) : $version;

wp_enqueue_style( 'fw-shortcode-code-tabs', $base . '/static/css/' . basename( $css_path ), array(), $css_ver );
wp_enqueue_script( 'fw-shortcode-code-tabs', $base . '/static/js/' . basename( $js_path ), array(), $js_ver, true );

$cfg = array(
	'reducedMotion' => ( ! function_exists( 'upw_anim_engine_setting' ) || upw_anim_engine_setting( 'respect_reduced_motion', 'yes' ) !== 'no' ),
);
wp_add_inline_script( 'fw-shortcode-code-tabs', 'window.upwCtbCfg=' . wp_json_encode( $cfg ) . ';', 'before' );

// The states and the colour spans are added by the script, so the Asset Optimizer never sees them in the page.
add_filter(
	'fw:ext:asset-optimizer:protected_classes',
	function ( $classes ) {
		foreach ( array( 'sc-ctb', 'is-js', 'is-typing', 'is-on', 'is-copied', 'tk-k', 'tk-s', 'tk-c', 'tk-n', 'tk-f', 'tk-p', 'tk-t', 'sc-ctb__caret' ) as $c ) {
			$classes[] = $c;
		}
		return $classes;
	}
);
