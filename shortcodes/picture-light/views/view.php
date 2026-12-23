<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Light on a Picture — frontend render.
 *
 * The picture is an ordinary <img> (alt text, srcset, lazy loading). The light is drawn by
 * picture-light.js on a canvas laid over it with a screen blend, so black adds nothing and
 * the picture itself is never read by the script (no cross-origin trouble with a CDN).
 * Without WebGL or JavaScript the picture shows on its own.
 *
 * @var array $atts
 */

$num = function ( $k, $def, $min, $max ) use ( $atts ) {
	$v = isset( $atts[ $k ] ) && is_numeric( $atts[ $k ] ) ? 0 + $atts[ $k ] : $def;
	return max( $min, min( $max, $v ) );
};
$pick = function ( $k, $list, $def ) use ( $atts ) {
	return in_array( $atts[ $k ] ?? '', $list, true ) ? $atts[ $k ] : $def;
};
$editor = function_exists( 'fw_is_editor_context' ) && fw_is_editor_context();

$pic = is_array( $atts['picture'] ?? null ) ? $atts['picture'] : array();
$id  = (int) ( $pic['attachment_id'] ?? 0 );
$url = ! empty( $pic['url'] ) ? esc_url_raw( $pic['url'] ) : '';
if ( ! $id && '' === $url ) {
	if ( $editor ) {
		echo '<div class="sc-light__empty">' . esc_html__( 'Light on a Picture: choose a picture in its settings.', 'fw' ) . '</div>';
	}
	return;
}

$alt = trim( (string) ( $atts['alt'] ?? '' ) );
if ( '' === $alt && $id ) {
	$alt = trim( (string) get_post_meta( $id, '_wp_attachment_image_alt', true ) );
}

$ratio  = $pick( 'ratio', array( 'own', '16-9', '3-2', '4-3', '1-1', '4-5', '9-16', 'screen' ), 'own' );
$focus  = $pick( 'focus', array( 'center', 'top', 'bottom', 'left', 'right' ), 'center' );
$kind   = $pick( 'kind', array( 'water', 'rays' ), 'water' );
$area   = $pick( 'area', array( 'all', 'below', 'above', 'left', 'right', 'shape', 'mask' ), 'all' );
$aspect = '';
if ( 'own' === $ratio ) {
	$src = $id ? wp_get_attachment_image_src( $id, 'full' ) : false;
	if ( $src && $src[1] && $src[2] ) {
		$aspect = (int) $src[1] . ' / ' . (int) $src[2];
	}
} elseif ( 'screen' !== $ratio ) {
	$aspect = str_replace( '-', ' / ', $ratio );
}

// The shape: sanitised SVG markup, kept hidden in the page for the script to draw into the light's mask.
$shape = '';
if ( 'shape' === $area ) {
	$svg = is_string( $atts['shape'] ?? null ) ? trim( $atts['shape'] ) : '';
	if ( '' !== $svg && function_exists( 'fw_upw_sanitize_svg' ) ) {
		$shape = (string) fw_upw_sanitize_svg( $svg );
	}
	if ( '' === $shape ) {
		if ( $editor ) {
			echo '<div class="sc-light__empty">' . esc_html__( 'Light on a Picture: draw your shape in its settings (Where > Your shape), or choose another area.', 'fw' ) . '</div>';
		}
		$area = 'all';
	}
}
$mask = '';
if ( 'mask' === $area ) {
	$mask = is_array( $atts['mask'] ?? null ) && ! empty( $atts['mask']['url'] ) ? esc_url_raw( $atts['mask']['url'] ) : '';
	if ( '' === $mask ) {
		if ( $editor ) {
			echo '<div class="sc-light__empty">' . esc_html__( 'Light on a Picture: choose a mask picture in its settings (Where > Mask picture), or choose another area.', 'fw' ) . '</div>';
		}
		$area = 'all';
	}
}

// The colour: a theme colour (a class) or a typed one (a style), read by the script from a hidden probe.
$probe = array( 'class' => '', 'style' => '' );
if ( is_string( $atts['colour'] ?? null ) && preg_match( '/^#[0-9a-f]{3,8}$/i', trim( $atts['colour'] ) ) ) {
	$probe['style'] = 'color:' . trim( $atts['colour'] );
} elseif ( ! empty( $atts['colour'] ) && function_exists( 'sc_normalize_color_value' ) ) {
	$norm           = sc_normalize_color_value( $atts['colour'], 'text' );
	$probe['class'] = function_exists( 'sc_sanitize_class' ) ? sc_sanitize_class( $norm['class'] ) : '';
	$probe['style'] = (string) $norm['style'];
}
$has_colour = '' !== $probe['class'] || '' !== $probe['style'];

$data = array(
	'kind'     => $kind,
	'strength' => $num( 'strength', 60, 5, 100 ) / 100,
	'scale'    => $num( 'scale', 100, 30, 300 ) / 100,
	'dir'      => $num( 'direction', 20, 0, 359 ),
	'speed'    => $num( 'speed', 100, 0, 300 ) / 100,
	'area'     => $area,
	'line'     => $num( 'line', 45, 0, 100 ) / 100,
	'soft'     => $num( 'soft', 8, 0, 40 ) / 100,
	'fade'     => ( $atts['fade'] ?? 'yes' ) !== 'no',
	'mask'     => $mask,
	'colour'   => $has_colour,
	'seed'     => ( $id ? $id : abs( crc32( $url ) ) ) % 97,
);

$style = '--light-pos:' . $focus . ';--light-r:' . $num( 'radius', 0, 0, 60 ) . 'px';
if ( '' !== $aspect ) {
	$style .= ';--light-ratio:' . $aspect;
}

$img_atts = array(
	'class'    => 'sc-light__img',
	'alt'      => $alt,
	'loading'  => 'lazy',
	'decoding' => 'async',
);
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
<div<?php echo '' !== $upw_wid ? ' id="' . esc_attr( $upw_wid ) . '"' : ''; ?> class="sc-light sc-light--<?php echo esc_attr( $ratio ); ?><?php echo esc_attr( $upw_wcls ); ?>" style="<?php echo esc_attr( $upw_wsty . $style ); ?>"<?php echo $upw_wrest; // phpcs:ignore WordPress.Security.EscapeOutput -- built by fw_attr_to_html(). ?> data-light="<?php echo esc_attr( wp_json_encode( $data ) ); ?>">
	<?php if ( $has_colour ) : ?>
		<span class="sc-light__colour<?php echo '' !== $probe['class'] ? ' ' . esc_attr( $probe['class'] ) : ''; ?>" style="<?php echo esc_attr( $probe['style'] ); ?>" hidden></span>
	<?php endif; ?>
	<?php
	if ( $id && wp_attachment_is_image( $id ) ) {
		echo wp_get_attachment_image( $id, 'full', false, $img_atts ); // phpcs:ignore WordPress.Security.EscapeOutput -- core builds and escapes it.
	} else {
		echo '<img class="sc-light__img" src="' . esc_url( $url ) . '" alt="' . esc_attr( $alt ) . '" loading="lazy" decoding="async">';
	}
	?>
	<?php if ( '' !== $shape ) : ?>
		<span class="sc-light__shape" aria-hidden="true"><?php echo $shape; // phpcs:ignore WordPress.Security.EscapeOutput -- sanitised by fw_upw_sanitize_svg(). ?></span>
	<?php endif; ?>
</div>
