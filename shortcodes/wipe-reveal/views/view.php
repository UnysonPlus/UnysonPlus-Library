<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Wipe to Reveal — frontend render.
 *
 * An ordinary <img> (or <picture>, with a phone version) and an empty <canvas> over it. wipe-reveal.js loads the dirt
 * picture once the element is near the screen, paints it on the canvas with the picture's "cover" fit and erases it
 * where the cloth passes. Without JavaScript, in the page builder and the Live Editor, the canvas is hidden by CSS, so
 * the clean picture shows, without the meter or the button.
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
$pic = function ( $k ) use ( $atts ) {
	$p   = is_array( $atts[ $k ] ?? null ) ? $atts[ $k ] : array();
	$id  = (int) ( $p['attachment_id'] ?? 0 );
	$url = ! empty( $p['url'] ) ? esc_url_raw( $p['url'] ) : '';
	if ( $id && ! $url ) {
		$url = (string) wp_get_attachment_url( $id );
	}
	return array( $id, $url );
};
$editor = function_exists( 'fw_is_editor_context' ) && fw_is_editor_context();

list( $pid, $purl ) = $pic( 'picture' );
if ( ! $pid && '' === $purl ) {
	if ( $editor ) {
		echo '<div class="sc-wipe__empty">' . esc_html__( 'Wipe to Reveal: choose a picture in its settings.', 'fw' ) . '</div>';
	}
	return;
}
list( $mid, $murl ) = $pic( 'picture_phone' );

$alt = trim( (string) ( $atts['alt'] ?? '' ) );
if ( '' === $alt && $pid ) {
	$alt = trim( (string) get_post_meta( $pid, '_wp_attachment_image_alt', true ) );
}

// The clean picture: a normal image, so it can be the page's largest paint.
if ( $pid && wp_attachment_is_image( $pid ) ) {
	$img = wp_get_attachment_image( $pid, 'full', false, array( 'class' => 'sc-wipe__pic', 'alt' => $alt, 'decoding' => 'async', 'sizes' => '(max-width: 1400px) 100vw, 1400px' ) );
} else {
	$img = '<img class="sc-wipe__pic" src="' . esc_url( $purl ) . '" alt="' . esc_attr( $alt ) . '" decoding="async">';
}
if ( '' !== $murl ) {
	$set = $mid ? wp_get_attachment_image_srcset( $mid, 'full' ) : '';
	$img = '<picture><source media="(max-width: 767px)" srcset="' . esc_attr( $set ? $set : $murl ) . '">' . $img . '</picture>';
}

// Shapes: a ratio, the picture's own, or the height of the column.
$ratios = array( 'own', '16-9', '3-2', '4-3', '1-1', '4-5', '3-4', 'fill' );
$aspect = function ( $r, $id ) {
	if ( 'fill' === $r ) {
		return 'fill';
	}
	if ( 'own' === $r ) {
		$src = $id ? wp_get_attachment_image_src( $id, 'full' ) : false;
		return ( $src && $src[1] && $src[2] ) ? (int) $src[1] . ' / ' . (int) $src[2] : '4 / 3';
	}
	return str_replace( '-', ' / ', $r );
};
$ratio   = $aspect( $pick( 'ratio', $ratios, 'own' ), $pid );
$rphone  = $pick( 'ratio_phone', array_merge( array( 'same' ), $ratios ), 'same' );
$ratio_m = 'same' === $rphone ? ( ( 'own' === ( $atts['ratio'] ?? 'own' ) && $mid ) ? $aspect( 'own', $mid ) : $ratio ) : $aspect( $rphone, $mid ? $mid : $pid );

$classes = array( 'sc-wipe' );
$style   = '--wr-radius:' . (int) $num( 'radius', 0, 0, 60 ) . 'px;';
if ( 'fill' === $ratio ) {
	$classes[] = 'sc-wipe--fill';
} else {
	$style .= '--wr-ratio:' . $ratio . ';';
}
if ( 'fill' === $ratio_m ) {
	$classes[] = 'sc-wipe--fill-m';
} else {
	$style .= '--wr-ratio-m:' . $ratio_m . ';';
}

// The dirt: one of ours, or the site's own see-through picture.
$dirt = $pick( 'dirt', array( 'dust', 'film', 'grease', 'steam', 'own' ), 'dust' );
$durl = '';
if ( 'own' === $dirt ) {
	list( , $durl ) = $pic( 'dirt_own' );
}
if ( '' === $durl ) {
	$durl = upw_anim_element_uri( dirname( __DIR__ ) ) . '/static/img/dirt/' . ( 'own' === $dirt ? 'dust' : $dirt ) . '.webp';
}

$cursor = $pick( 'cursor', array( 'cloth', 'none', 'own' ), 'cloth' );
$curl   = '';
if ( 'own' === $cursor ) {
	list( , $curl ) = $pic( 'cursor_own' );
	if ( '' === $curl ) {
		$cursor = 'cloth';
	}
}

$meter  = ( $atts['meter'] ?? 'no' ) === 'yes';
$button = ( $atts['button'] ?? 'yes' ) !== 'no';
$words  = trim( (string) ( $atts['meter_words'] ?? '' ) );
$label  = trim( (string) ( $atts['button_label'] ?? '' ) );
$hint   = trim( (string) ( $atts['hint'] ?? '' ) );
if ( '' === $words ) {
	$words = __( 'clean', 'fw' );
}
if ( '' === $label ) {
	$label = __( 'Clean it for me', 'fw' );
}

$data = array(
	'dirt'   => $durl,
	'done'   => $num( 'done', 55, 20, 95 ) / 100,
	'brush'  => $num( 'brush', 9, 3, 25 ) / 100,
	'soft'   => $num( 'softness', 45, 0, 100 ) / 100,
	'finish' => $pick( 'finish', array( 'squeegee', 'fade', 'none' ), 'squeegee' ),
	'cursor' => $cursor,
	'curl'   => $curl,
	'demo'   => ( $atts['demo'] ?? 'yes' ) !== 'no' ? $num( 'demo_delay', 1.8, 0, 8 ) : -1,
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
<div<?php echo '' !== $upw_wid ? ' id="' . esc_attr( $upw_wid ) . '"' : ''; ?> class="<?php echo esc_attr( implode( ' ', $classes ) ); ?><?php echo esc_attr( $upw_wcls ); ?>" style="<?php echo esc_attr( $upw_wsty . $style ); ?>"<?php echo $upw_wrest; // phpcs:ignore WordPress.Security.EscapeOutput -- built by fw_attr_to_html(). ?> data-wipe="<?php echo esc_attr( wp_json_encode( $data ) ); ?>">
	<div class="sc-wipe__pane">
		<?php echo $img; // phpcs:ignore WordPress.Security.EscapeOutput -- core image markup, escaped above. ?>
		<canvas class="sc-wipe__dirt" aria-hidden="true"></canvas>
		<?php if ( ( $atts['glint'] ?? 'yes' ) !== 'no' ) : ?><i class="sc-wipe__glint" aria-hidden="true"></i><?php endif; ?>
		<?php if ( '' !== $hint ) : ?><span class="sc-wipe__hint" aria-hidden="true"><?php echo esc_html( $hint ); ?></span><?php endif; ?>
	</div>
	<?php if ( $meter || $button ) : ?>
	<div class="sc-wipe__bar">
		<?php if ( $meter ) : ?><p class="sc-wipe__meter" aria-live="polite"><b class="sc-wipe__number">0%</b> <span class="sc-wipe__words"><?php echo esc_html( $words ); ?></span></p><?php endif; ?>
		<?php if ( $button ) : ?><button type="button" class="sc-wipe__button"><?php echo esc_html( $label ); ?></button><?php endif; ?>
	</div>
	<?php endif; ?>
</div>
