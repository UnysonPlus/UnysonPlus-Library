<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Cover Reveal — frontend render.
 *
 * Both photos are in the page, the uncovered one under the covered one. The button is a real button with
 * aria-pressed; the caption is in a live region that cover-reveal.js fills when the cover goes, so it is read out.
 * Without JavaScript the cover never shows: the product and its caption are there from the start.
 *
 * @var array $atts
 */

$css = function ( $v ) {
	return function_exists( 'sc_color_to_css' ) ? (string) sc_color_to_css( $v, '' ) : ( is_string( $v ) ? $v : '' );
};
$num = function ( $k, $default, $min, $max ) use ( $atts ) {
	$v = $atts[ $k ] ?? $default;
	return max( $min, min( $max, is_numeric( $v ) ? (float) $v : $default ) );
};
$tag = function ( $k, $default, $allowed ) use ( $atts ) {
	$v = (string) ( $atts[ $k ] ?? $default );
	return in_array( $v, $allowed, true ) ? $v : $default;
};
$img = function ( $v ) {
	if ( ! is_array( $v ) ) {
		return null;
	}
	$id  = (int) ( $v['attachment_id'] ?? 0 );
	$url = '';
	$w   = 0;
	$h   = 0;
	if ( $id ) {
		$src = wp_get_attachment_image_src( $id, 'full' );
		if ( $src ) {
			list( $url, $w, $h ) = $src;
		}
	}
	if ( ! $url && ! empty( $v['url'] ) ) {
		$url = (string) $v['url'];
	}
	if ( ! $url ) {
		return null;
	}
	return array(
		'url' => $url,
		'w'   => (int) $w,
		'h'   => (int) $h,
		'alt' => $id ? (string) get_post_meta( $id, '_wp_attachment_image_alt', true ) : '',
	);
};

$covered   = $img( $atts['covered'] ?? null );
$uncovered = $img( $atts['uncovered'] ?? null );
if ( ! $covered || ! $uncovered ) {
	if ( is_admin() || ( defined( 'REST_REQUEST' ) && REST_REQUEST ) || current_user_can( 'edit_posts' ) ) {
		echo '<div class="sc-cvr-empty" style="padding:48px 24px;text-align:center;background:#cfcfcd;color:#141416;border-radius:6px">' . esc_html__( 'Cover Reveal: add the covered and the uncovered photo.', 'fw' ) . '</div>';
	}
	return;
}

$lift  = $tag( 'lift', 'up', array( 'up', 'left', 'fade' ) );
$ratio = $tag( 'ratio', 'photo', array( 'photo', '16/9', '3/2', '4/3', '1/1', '4/5', 'fill' ) );
if ( 'photo' === $ratio ) {
	$ratio = ( $uncovered['w'] && $uncovered['h'] ) ? $uncovered['w'] . '/' . $uncovered['h'] : '16/9';
}
$at = $tag( 'caption_at', 'left', array( 'left', 'center', 'right' ) );

$style = array(
	'--cvr-pos:' . $num( 'focus_x', 50, 0, 100 ) . '% ' . $num( 'focus_y', 62, 0, 100 ) . '%',
	'--cvr-min:' . $num( 'min_height', 300, 160, 800 ) . 'px',
	'--cvr-r:' . $num( 'radius', 0, 0, 40 ) . 'px',
);
if ( 'fill' !== $ratio ) {
	$style[] = '--cvr-ar:' . $ratio;
}
foreach ( array( 'caption_color' => '--cvr-ink', 'em_color' => '--cvr-em', 'button_color' => '--cvr-btn', 'bg' => '--cvr-bg' ) as $k => $var ) {
	$c = $css( $atts[ $k ] ?? '' );
	if ( $c ) {
		$style[] = $var . ':' . $c;
	}
}

$classes = array( 'sc-cvr', 'sc-cvr--' . $lift, 'sc-cvr--at-' . $at );
if ( 'fill' === $ratio ) {
	$classes[] = 'sc-cvr--fill';
}
if ( ! empty( $atts['class'] ) ) {
	$classes[] = (string) $atts['class'];
}

$label   = trim( (string) ( $atts['label'] ?? '' ) );
$label   = '' !== $label ? $label : __( 'Lift the cover', 'fw' );
$caption = wp_kses( (string) ( $atts['caption'] ?? '' ), array( 'em' => array(), 'strong' => array(), 'br' => array() ) );
$has_cap = '' !== trim( wp_strip_all_tags( $caption ) );
$u_alt   = trim( (string) ( $atts['alt'] ?? '' ) );
$c_alt   = trim( (string) ( $atts['cover_alt'] ?? '' ) );
$wh      = function ( $i ) {
	return $i['w'] ? ' width="' . (int) $i['w'] . '" height="' . (int) $i['h'] . '"' : '';
};
?>
<div<?php echo ! empty( $atts['id'] ) ? ' id="' . esc_attr( $atts['id'] ) . '"' : ''; ?> class="<?php echo esc_attr( implode( ' ', $classes ) ); ?>" style="<?php echo esc_attr( implode( ';', $style ) ); ?>">
	<script>document.currentScript.parentNode.classList.add('is-js');</script>
	<img class="sc-cvr__product" src="<?php echo esc_url( $uncovered['url'] ); ?>" alt="<?php echo esc_attr( '' !== $u_alt ? $u_alt : $uncovered['alt'] ); ?>"<?php echo $wh( $uncovered ); ?> loading="lazy" decoding="async">
	<img class="sc-cvr__cover" src="<?php echo esc_url( $covered['url'] ); ?>" alt="<?php echo esc_attr( '' !== $c_alt ? $c_alt : $covered['alt'] ); ?>"<?php echo $wh( $covered ); ?> loading="lazy" decoding="async">
	<button class="sc-cvr__btn" type="button" aria-pressed="false"><span class="sc-cvr__ring" aria-hidden="true"></span><span class="sc-cvr__label"><?php echo esc_html( $label ); ?></span></button>
	<?php if ( $has_cap ) : ?>
	<p class="sc-cvr__caption" aria-live="polite" tabindex="-1" data-caption="<?php echo esc_attr( $caption ); ?>"><span class="sc-cvr__nojs"><?php echo $caption; // phpcs:ignore WordPress.Security.EscapeOutput -- kses above. ?></span></p>
	<?php endif; ?>
</div>
