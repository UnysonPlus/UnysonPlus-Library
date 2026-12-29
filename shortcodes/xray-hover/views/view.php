<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * X-ray Hover — frontend render.
 *
 * Two ordinary <img> stacked in one box: the picture, and the picture underneath on top of it, shown only inside a
 * window by a CSS mask that follows --xr-x / --xr-y (set by xray-hover.js). Without JavaScript the window shows
 * where it waits. With less motion the script switches to a button or to the two pictures side by side.
 *
 * @var array $atts
 */

$num = function ( $k, $def, $min, $max ) use ( $atts ) {
	$v = isset( $atts[ $k ] ) && is_numeric( $atts[ $k ] ) ? 0 + $atts[ $k ] : $def;
	return max( $min, min( $max, $v ) );
};
$pick = function ( $k, $list, $def ) use ( $atts ) {
	$v = isset( $atts[ $k ] ) ? (string) $atts[ $k ] : $def;
	return in_array( $v, $list, true ) ? $v : $def;
};
$editor = function_exists( 'fw_is_editor_context' ) && fw_is_editor_context();

$img = function ( $key, $alt_key, $class ) use ( $atts ) {
	$pic = is_array( $atts[ $key ] ?? null ) ? $atts[ $key ] : array();
	$id  = (int) ( $pic['attachment_id'] ?? 0 );
	$url = ! empty( $pic['url'] ) ? esc_url_raw( $pic['url'] ) : '';
	if ( ! $id && '' === $url ) {
		return array( '', 0 );
	}
	$alt = trim( (string) ( $atts[ $alt_key ] ?? '' ) );
	if ( '' === $alt && $id ) {
		$alt = trim( (string) get_post_meta( $id, '_wp_attachment_image_alt', true ) );
	}
	if ( $id && wp_attachment_is_image( $id ) ) {
		$html = wp_get_attachment_image( $id, 'full', false, array( 'class' => $class, 'alt' => $alt, 'decoding' => 'async', 'sizes' => '(max-width: 1400px) 100vw, 1400px' ) );
	} else {
		$html = '<img class="' . esc_attr( $class ) . '" src="' . esc_url( $url ) . '" alt="' . esc_attr( $alt ) . '" decoding="async" loading="lazy">';
	}
	return array( $html, $id );
};

list( $front, $front_id ) = $img( 'front', 'front_alt', 'sc-xray__front' );
list( $under ) = $img( 'under', 'under_alt', 'sc-xray__under' );
if ( '' === $front || '' === $under ) {
	if ( $editor ) {
		echo '<div class="sc-xray__empty">' . esc_html__( 'X-ray Hover: choose both pictures in its settings.', 'fw' ) . '</div>';
	}
	return;
}

$ratio  = $pick( 'ratio', array( 'own', '16-9', '3-2', '4-3', '1-1', '4-5' ), 'own' );
$aspect = '';
if ( 'own' === $ratio ) {
	$src = $front_id ? wp_get_attachment_image_src( $front_id, 'full' ) : false;
	if ( $src && $src[1] && $src[2] ) {
		$aspect = (int) $src[1] . ' / ' . (int) $src[2];
	}
} else {
	$aspect = str_replace( '-', ' / ', $ratio );
}

$shape  = $pick( 'shape', array( 'round', 'square' ), 'round' );
$still  = $pick( 'still', array( 'switch', 'side' ), 'switch' );
$size   = $num( 'size', 28, 8, 70 );
$edge   = $num( 'edge', 18, 0, 100 );
$sx     = $num( 'start_x', 50, 0, 100 );
$sy     = $num( 'start_y', 50, 0, 100 );
$ring   = ( $atts['ring'] ?? 'yes' ) !== 'no';
$colour = function_exists( 'sc_color_to_css' ) ? sc_color_to_css( $atts['ring_colour'] ?? '', '' ) : '';
$label  = trim( (string) ( $atts['switch_label'] ?? '' ) );
if ( '' === $label ) {
	$label = __( 'Show what is underneath', 'fw' );
}

$style = '--xr-size:' . $size . ';--xr-soft:' . ( $edge / 100 ) . ';--xr-x:' . $sx . '%;--xr-y:' . $sy . '%;--xr-radius:' . (int) $num( 'radius', 0, 0, 60 ) . 'px;';
if ( '' !== $aspect ) {
	$style .= '--xr-ratio:' . $aspect . ';';
}
if ( '' !== $colour ) {
	$style .= '--xr-ring:' . $colour . ';';
}

$data = array(
	'follow' => $num( 'follow', 70, 10, 100 ) / 100,
	'sx'     => $sx / 100,
	'sy'     => $sy / 100,
	'drift'  => ( $atts['drift'] ?? 'yes' ) !== 'no',
	'still'  => $still,
	'editor' => $editor,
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
<figure<?php echo '' !== $upw_wid ? ' id="' . esc_attr( $upw_wid ) . '"' : ''; ?> class="sc-xray sc-xray--<?php echo esc_attr( $shape ); ?><?php echo '' === $aspect ? ' sc-xray--auto' : ''; ?><?php echo esc_attr( $upw_wcls ); ?>" style="<?php echo esc_attr( $upw_wsty . $style ); ?>"<?php echo $upw_wrest; // phpcs:ignore WordPress.Security.EscapeOutput -- built by fw_attr_to_html(). ?> data-xray="<?php echo esc_attr( wp_json_encode( $data ) ); ?>">
	<div class="sc-xray__stage" role="group" tabindex="0" aria-label="<?php esc_attr_e( 'Move the window with the arrow keys', 'fw' ); ?>">
		<?php echo $front; // phpcs:ignore WordPress.Security.EscapeOutput -- core image markup. ?>
		<?php echo $under; // phpcs:ignore WordPress.Security.EscapeOutput -- core image markup. ?>
		<?php if ( $ring ) : ?><i class="sc-xray__ring" aria-hidden="true"></i><?php endif; ?>
	</div>
	<button type="button" class="sc-xray__switch" aria-pressed="false" hidden><?php echo esc_html( $label ); ?></button>
</figure>
