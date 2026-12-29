<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

$ext = fw_ext( 'animation-engine' );
if ( ! $ext ) {
	return;
}

$base    = upw_anim_element_uri( __DIR__ );
$version = $ext->manifest->get_version();

$js_path  = __DIR__ . '/static/js/dust-form' . ( file_exists( __DIR__ . '/static/js/dust-form.min.js' ) ? '.min' : '' ) . '.js';
$css_path = __DIR__ . '/static/css/dust-form' . ( file_exists( __DIR__ . '/static/css/dust-form.min.css' ) ? '.min' : '' ) . '.css';
$js_ver   = file_exists( $js_path ) ? ( $version . '.' . filemtime( $js_path ) ) : $version;
$css_ver  = file_exists( $css_path ) ? ( $version . '.' . filemtime( $css_path ) ) : $version;

wp_enqueue_style( 'fw-shortcode-dust-form', $base . '/static/css/' . basename( $css_path ), array(), $css_ver );
wp_enqueue_script( 'fw-shortcode-dust-form', $base . '/static/js/' . basename( $js_path ), array(), $js_ver, true );

// The engine's own three.js (r149, the copy every WebGL Object uses) and its glTF loader. The script fetches them only
// when a scene comes near the screen, and uses three.js already on the page when there is one.
$vendor = '/shortcodes/webgl-object/static/js/vendor/';
$cfg    = array(
	'reducedMotion' => ( ! function_exists( 'upw_anim_engine_setting' ) || upw_anim_engine_setting( 'respect_reduced_motion', 'yes' ) !== 'no' ),
	/** This filter is the WebGL Object's: a site that swaps three.js for a CDN copy swaps it here too. */
	'three'         => apply_filters( 'fw_shortcode_webgl_three_src', $ext->get_declared_URI( $vendor . 'three.min.js' ) ),
	'gltf'          => $ext->get_declared_URI( $vendor . 'webgl-gltf.min.js' ),
	/** The WebGL Object's filter for the Draco decoder folder (ending in /). */
	'draco'         => apply_filters( 'fw_shortcode_webgl_draco_location', $ext->get_declared_URI( '/shortcodes/model-viewer/static/js/vendor/draco/' ) ),
);
wp_add_inline_script( 'fw-shortcode-dust-form', 'window.upwDustCfg=' . wp_json_encode( $cfg ) . ';', 'before' );

// The states are set by the script, so the Asset Optimizer never sees them in the page.
add_filter(
	'fw:ext:asset-optimizer:protected_classes',
	function ( $classes ) {
		foreach ( array( 'sc-dust', 'is-js', 'is-on', 'is-ready' ) as $c ) {
			$classes[] = $c;
		}
		return $classes;
	}
);
