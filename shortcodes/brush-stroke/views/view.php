<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Brush Stroke — frontend render.
 *
 * The words are ordinary text. The ink is painted by brush-stroke.js on a canvas behind them and is
 * decoration only (aria-hidden); without the script nothing but the words is shown.
 *
 * @var array $atts
 */

$words = trim( wp_strip_all_tags( (string) ( $atts['words'] ?? '' ) ) );
$tag   = in_array( $atts['tag'] ?? '', array( 'h1', 'h2', 'h3', 'h4', 'p' ), true ) ? $atts['tag'] : 'h2';
$align = in_array( $atts['align'] ?? '', array( 'left', 'center', 'right' ), true ) ? $atts['align'] : 'center';
$path  = in_array( $atts['path'] ?? '', array( 'circle', 'underline', 'signature', 'own' ), true ) ? $atts['path'] : 'circle';
$num   = function ( $k, $def, $min, $max ) use ( $atts ) {
	$v = isset( $atts[ $k ] ) && is_numeric( $atts[ $k ] ) ? 0 + $atts[ $k ] : $def;
	return max( $min, min( $max, $v ) );
};

$shape = '';
if ( 'own' === $path ) {
	$svg = is_string( $atts['shape'] ?? null ) ? trim( $atts['shape'] ) : '';
	if ( '' !== $svg && function_exists( 'fw_upw_sanitize_svg' ) ) {
		$svg = (string) fw_upw_sanitize_svg( $svg );
	}
	$shape = $svg;
	if ( '' === $shape ) {
		if ( function_exists( 'fw_is_editor_context' ) && fw_is_editor_context() ) {
			echo '<div class="sc-brush__empty">' . esc_html__( 'Brush Stroke: draw your shape in its settings (Path > Your shape), or choose a ready-made path.', 'fw' ) . '</div>';
		}
		$path = 'circle';
	}
}

// The ink colour: a theme colour (a class) or a typed one (a style), read by the script from a hidden probe.
$probe = array( 'class' => '', 'style' => '' );
if ( is_string( $atts['ink'] ?? null ) && preg_match( '/^#[0-9a-f]{3,8}$/i', trim( $atts['ink'] ) ) ) {
	$probe['style'] = 'color:' . trim( $atts['ink'] );
} elseif ( ! empty( $atts['ink'] ) && function_exists( 'sc_normalize_color_value' ) ) {
	$norm           = sc_normalize_color_value( $atts['ink'], 'text' );
	$probe['class'] = function_exists( 'sc_sanitize_class' ) ? sc_sanitize_class( $norm['class'] ) : '';
	$probe['style'] = (string) $norm['style'];
}

$img = '';
if ( is_array( $atts['brush_image'] ?? null ) && ! empty( $atts['brush_image']['url'] ) ) {
	$img = esc_url_raw( $atts['brush_image']['url'] );
}

$data = array(
	'path'     => $path,
	'thick'    => $num( 'thickness', 18, 2, 80 ),
	'dry'      => $num( 'dryness', 35, 0, 100 ) / 100,
	'brush'    => ( $atts['brush'] ?? 'yes' ) !== 'no',
	'img'      => $img,
	'tip'      => array( $num( 'tip_x', 12, 0, 100 ) / 100, $num( 'tip_y', 96, 0, 100 ) / 100 ),
	'size'     => $num( 'brush_size', 150, 40, 400 ),
	'trigger'  => ( $atts['trigger'] ?? '' ) === 'scroll' ? 'scroll' : 'arrival',
	'duration' => $num( 'duration', 1.6, 0.4, 6 ),
	'delay'    => $num( 'delay', 0.2, 0, 3 ),
	'seed'     => abs( crc32( $words . $path ) ) % 1000,
);

$style = '--brush-w:' . $num( 'width', 420, 120, 1200 ) . 'px';
?>
<?php
// The shared Advanced / Animations options (CSS class and ID, inline style, position, colour mode, the animation
// attributes other modules add) ride on this element's own outer tag.
$upw_wrap  = function_exists( 'sc_build_wrapper_attr' ) ? (array) sc_build_wrapper_attr( $atts ) : array();
$upw_wcls  = isset( $upw_wrap['class'] ) && '' !== $upw_wrap['class'] ? ' ' . $upw_wrap['class'] : '';
$upw_wid   = isset( $upw_wrap['id'] ) ? (string) $upw_wrap['id'] : '';
$upw_wsty  = isset( $upw_wrap['style'] ) && '' !== $upw_wrap['style'] ? rtrim( $upw_wrap['style'], '; ' ) . ';' : '';
unset( $upw_wrap['class'], $upw_wrap['id'], $upw_wrap['style'] );
$upw_wrest = ( $upw_wrap && function_exists( 'fw_attr_to_html' ) ) ? ' ' . fw_attr_to_html( $upw_wrap ) : '';
?>
<div<?php echo '' !== $upw_wid ? ' id="' . esc_attr( $upw_wid ) . '"' : ''; ?> class="sc-brush sc-brush--<?php echo esc_attr( $align ); ?><?php echo '' === $words ? ' sc-brush--alone' : ''; ?><?php echo esc_attr( $upw_wcls ); ?>" style="<?php echo esc_attr( $upw_wsty . $style ); ?>"<?php echo $upw_wrest; // phpcs:ignore WordPress.Security.EscapeOutput -- built by fw_attr_to_html(). ?> data-brush="<?php echo esc_attr( wp_json_encode( $data ) ); ?>">
	<span class="sc-brush__ink-colour<?php echo '' !== $probe['class'] ? ' ' . esc_attr( $probe['class'] ) : ''; ?>" style="<?php echo esc_attr( $probe['style'] ); ?>" hidden></span>
	<span class="sc-brush__box">
		<?php if ( '' !== $words ) : ?>
			<<?php echo $tag; ?> class="sc-brush__words"><?php echo esc_html( $words ); ?></<?php echo $tag; ?>>
		<?php endif; ?>
		<?php if ( '' !== $shape ) : ?>
			<span class="sc-brush__shape" aria-hidden="true"><?php echo $shape; // phpcs:ignore WordPress.Security.EscapeOutput -- sanitised by fw_upw_sanitize_svg(). ?></span>
		<?php endif; ?>
	</span>
</div>
