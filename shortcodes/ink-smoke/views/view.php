<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Ink Smoke — frontend render.
 *
 * Only a marker and its settings: ink-smoke.js moves the canvas into the section (or column) the element sits in and
 * runs the fluid simulation there. It is decoration, so it is hidden from screen readers, and without JavaScript or
 * WebGL 2 nothing shows at all.
 *
 * @var array $atts
 */

$css = function ( $v, $default ) {
	$c = function_exists( 'sc_color_to_css' ) ? (string) sc_color_to_css( $v, '' ) : ( is_string( $v ) ? $v : '' );
	return $c !== '' ? $c : $default;
};
$num = function ( $k, $default, $min, $max ) use ( $atts ) {
	$v = $atts[ $k ] ?? $default;
	return max( $min, min( $max, is_numeric( $v ) ? (float) $v : $default ) );
};
$tag = function ( $k, $default, $allowed ) use ( $atts ) {
	$v = (string) ( $atts[ $k ] ?? $default );
	return in_array( $v, $allowed, true ) ? $v : $default;
};
$yes = function ( $k, $default ) use ( $atts ) {
	return ( (string) ( $atts[ $k ] ?? $default ) ) === 'yes';
};

$fades = array( 'slow' => 0.3, 'normal' => 0.55, 'quick' => 0.95 );
$cfg   = array(
	'layer'   => $tag( 'layer', 'behind', array( 'behind', 'over' ) ),
	'fill'    => $tag( 'fill', 'section', array( 'section', 'column' ) ),
	'dense'   => $css( $atts['dense'] ?? '', '#141ab8' ),
	'thin'    => $css( $atts['thin'] ?? '', '#3847ff' ),
	'opacity' => $num( 'opacity', 90, 20, 100 ) / 100,
	'grain'   => $num( 'grain', 38, 0, 80 ) / 100,
	'fade'    => $fades[ $tag( 'fade', 'normal', array_keys( $fades ) ) ],
	'bloom'   => $yes( 'bloom', 'yes' ),
	'x'       => $num( 'bloom_x', 52, 0, 100 ) / 100,
	'y'       => $num( 'bloom_y', 44, 0, 100 ) / 100,
	'k'       => $num( 'strength', 100, 10, 150 ) / 100,
	'px'      => $num( 'phone_x', $num( 'bloom_x', 52, 0, 100 ), 0, 100 ) / 100,
	'py'      => $num( 'phone_y', $num( 'bloom_y', 44, 0, 100 ), 0, 100 ) / 100,
	'pk'      => $num( 'phone_strength', $num( 'strength', 100, 10, 150 ), 10, 150 ) / 100,
	'pointer' => $yes( 'pointer', 'yes' ),
	'drift'   => $yes( 'drift', 'yes' ),
);
?>
<div class="sc-ink" data-ink="<?php echo esc_attr( wp_json_encode( $cfg ) ); ?>" aria-hidden="true"><canvas class="sc-ink__cv"></canvas></div>
