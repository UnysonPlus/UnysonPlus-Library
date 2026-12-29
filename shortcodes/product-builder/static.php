<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

$ext = fw_ext( 'animation-engine' );
if ( ! $ext ) {
	return;
}

$base    = upw_anim_element_uri( __DIR__ );
$version = $ext->manifest->get_version();
$js_path  = __DIR__ . '/static/js/product-builder' . ( file_exists( __DIR__ . '/static/js/product-builder.min.js' ) ? '.min' : '' ) . '.js';
$css_path = __DIR__ . '/static/css/product-builder' . ( file_exists( __DIR__ . '/static/css/product-builder.min.css' ) ? '.min' : '' ) . '.css';
$js_ver   = file_exists( $js_path ) ? ( $version . '.' . filemtime( $js_path ) ) : $version;
$css_ver  = file_exists( $css_path ) ? ( $version . '.' . filemtime( $css_path ) ) : $version;

wp_enqueue_style( 'fw-shortcode-product-builder', $base . '/static/css/' . basename( $css_path ), array(), $css_ver );
wp_enqueue_script( 'fw-shortcode-product-builder', $base . '/static/js/' . basename( $js_path ), array(), $js_ver, true );

$cfg = array(
	'reducedMotion' => ( ! function_exists( 'upw_anim_engine_setting' ) || upw_anim_engine_setting( 'respect_reduced_motion', 'yes' ) !== 'no' ),
	'i18n'          => array(
		'added'    => __( '%s added.', 'fw' ),
		'removed'  => __( '%s removed.', 'fw' ),
		'total'    => __( 'Total %s.', 'fw' ),
		'remove'   => __( 'Remove %s', 'fw' ),
		'choose'   => __( 'Choose: %s.', 'fw' ),
		'max'      => __( 'Up to %1$d in %2$s.', 'fw' ),
		'empty'    => __( 'Nothing chosen yet.', 'fw' ),
		'viewCart' => __( 'View cart', 'fw' ),
		'adding'   => __( 'Adding to the cart…', 'fw' ),
		'failed'   => __( 'Something went wrong. Please try again.', 'fw' ),
		'totalLbl' => __( 'Total', 'fw' ),
	),
);
wp_add_inline_script( 'fw-shortcode-product-builder', 'window.upwProductBuilderCfg=' . wp_json_encode( $cfg ) . ';', 'before' );
