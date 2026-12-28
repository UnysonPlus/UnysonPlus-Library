<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Light Sweep — frontend render.
 *
 * A tall box with a sticky, screen-high stage: the before picture, the after picture over it (masked by CSS
 * variables the script sets), the bar of light, a shade, the corner labels, the words and buttons, and the readout.
 * The small inline script right after the markup marks the box at once, so the first paint already shows the before
 * picture with no flash of the after one. Without JavaScript, in the page builder and the Live Editor, the after
 * picture shows whole with no light.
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
$colour = function ( $k, $def ) use ( $atts ) {
	$v = trim( (string) ( $atts[ $k ] ?? '' ) );
	return preg_match( '/^(#[0-9a-fA-F]{3,8}|rgba?\([0-9.,\s%]+\)|hsla?\([0-9.,\s%deg]+\))$/', $v ) ? $v : $def;
};
$focus = function ( $k ) use ( $atts ) {
	$v = trim( (string) ( $atts[ $k ] ?? '' ) );
	return preg_match( '/^-?\d{1,3}(\.\d+)?%\s+-?\d{1,3}(\.\d+)?%$/', $v ) ? $v : '';
};
$editor = function_exists( 'fw_is_editor_context' ) && fw_is_editor_context();

list( $aid, $aurl ) = $pic( 'after' );
list( $bid, $burl ) = $pic( 'before' );
if ( ( ! $aid && '' === $aurl ) || ( ! $bid && '' === $burl ) ) {
	if ( $editor ) {
		echo '<div class="sc-lsw__empty">' . esc_html__( 'Light Sweep: choose the after and the before picture in its settings.', 'fw' ) . '</div>';
	}
	return;
}

$alt = trim( (string) ( $atts['alt'] ?? '' ) );
if ( '' === $alt && $aid ) {
	$alt = trim( (string) get_post_meta( $aid, '_wp_attachment_image_alt', true ) );
}

// Both are ordinary images. The after one is the page's main picture: loaded first, never lazily.
$img = function ( $id, $url, $cls, $alt_, $first ) {
	$attr = array( 'class' => $cls, 'alt' => $alt_, 'decoding' => 'async', 'sizes' => '100vw', 'loading' => 'eager' );
	if ( $first ) {
		$attr['fetchpriority'] = 'high';
	}
	if ( $id && wp_attachment_is_image( $id ) ) {
		return wp_get_attachment_image( $id, 'full', false, $attr );
	}
	return '<img class="' . esc_attr( $cls ) . '" src="' . esc_url( $url ) . '" alt="' . esc_attr( $alt_ ) . '" decoding="async"' . ( $first ? ' fetchpriority="high"' : '' ) . '>';
};
$after  = $img( $aid, $aurl, 'sc-lsw__pic sc-lsw__after', $alt, true );
$before = $img( $bid, $burl, 'sc-lsw__pic sc-lsw__before', '', false );

$start  = $num( 'start', 30, 0, 90 );
$length = $num( 'length', 250, 100, 500 );
$tilt   = $num( 'tilt', 9, -30, 30 );
$fp     = $focus( 'focus' );
$fpm    = $focus( 'focus_phone' );

$style  = '--lsw-h:' . $length . 'vh;';
$style .= '--lsw-tilt:' . $tilt . 'deg;--lsw-angle:' . ( 90 + $tilt ) . 'deg;';
$style .= '--lsw-w:' . $num( 'width', 11, 4, 20 ) . 'vw;';
$style .= '--lsw-c1:' . $colour( 'colour_1', '#f06a1f' ) . ';--lsw-c2:' . $colour( 'colour_2', '#5fd4e6' ) . ';';
$style .= '--lsw-text:' . $colour( 'text_colour', '#f4f6f8' ) . ';--lsw-accent:' . $colour( 'accent', '#5fd4e6' ) . ';';
$style .= '--lsw-top:' . (int) $num( 'top', 0, 0, 200 ) . 'px;';
if ( '' !== $fp ) {
	$style .= '--lsw-focus:' . $fp . ';';
}
if ( '' !== $fpm ) {
	$style .= '--lsw-focus-m:' . $fpm . ';';
}

$classes = array( 'sc-lsw' );
if ( ( $atts['heading_size'] ?? 'large' ) !== 'theme' ) {
	$classes[] = 'sc-lsw--large';
}
if ( $editor ) {
	$classes[] = 'is-lsw-still';
}

$labels   = ( $atts['labels'] ?? 'yes' ) !== 'no';
$readout  = ( $atts['readout'] ?? 'no' ) === 'yes';
$l_after  = trim( (string) ( $atts['label_after'] ?? '' ) );
$l_before = trim( (string) ( $atts['label_before'] ?? '' ) );
$r_words  = trim( (string) ( $atts['readout_words'] ?? '' ) );
if ( '' === $l_after ) {
	$l_after = __( 'After', 'fw' );
}
if ( '' === $l_before ) {
	$l_before = __( 'Before', 'fw' );
}
if ( '' === $r_words ) {
	$r_words = __( 'Revealed', 'fw' );
}

$kses    = array( 'em' => array(), 'strong' => array(), 'br' => array(), 'span' => array( 'class' => true ) );
$heading = trim( (string) ( $atts['heading'] ?? '' ) );
$tag     = $pick( 'heading_tag', array( 'h1', 'h2', 'p' ), 'h1' );
$over    = trim( (string) ( $atts['overline'] ?? '' ) );
$lead    = trim( (string) ( $atts['lead'] ?? '' ) );

$buttons = '';
foreach ( array( 1, 2 ) as $n ) {
	$label = trim( (string) ( $atts[ 'button' . $n . '_label' ] ?? '' ) );
	if ( '' === $label ) {
		continue;
	}
	$cls = array( 'btn' );
	foreach ( array( '_style', '_size' ) as $s ) {
		$c = function_exists( 'sc_sanitize_class' ) ? sc_sanitize_class( (string) ( $atts[ 'button' . $n . $s ] ?? '' ) ) : sanitize_html_class( (string) ( $atts[ 'button' . $n . $s ] ?? '' ) );
		if ( '' !== $c ) {
			$cls[] = $c;
		}
	}
	$link     = trim( (string) ( $atts[ 'button' . $n . '_link' ] ?? '' ) );
	$href     = '' === $link ? '#' : ( 0 === strpos( $link, '#' ) ? '#' . sanitize_html_class( substr( $link, 1 ) ) : esc_url( $link ) );
	$buttons .= '<a class="' . esc_attr( implode( ' ', $cls ) ) . '" href="' . esc_attr( $href ) . '"><span class="btn__label">' . esc_html( $label ) . '</span></a>';
}

$data = array(
	'start'  => $start,
	'zoom'   => ( $atts['zoom'] ?? 'yes' ) !== 'no',
	'tilt'   => $tilt,
	'editor' => $editor,
);

// The shared Advanced / Animations options ride on this element's own outer tag.
$upw_wrap  = function_exists( 'sc_build_wrapper_attr' ) ? (array) sc_build_wrapper_attr( $atts ) : array();
$upw_wcls  = isset( $upw_wrap['class'] ) && '' !== $upw_wrap['class'] ? ' ' . $upw_wrap['class'] : '';
$upw_wid   = isset( $upw_wrap['id'] ) ? (string) $upw_wrap['id'] : '';
$upw_wsty  = isset( $upw_wrap['style'] ) && '' !== $upw_wrap['style'] ? rtrim( $upw_wrap['style'], '; ' ) . ';' : '';
unset( $upw_wrap['class'], $upw_wrap['id'], $upw_wrap['style'] );
$upw_wrest = ( $upw_wrap && function_exists( 'fw_attr_to_html' ) ) ? ' ' . fw_attr_to_html( $upw_wrap ) : '';
?>
<div<?php echo '' !== $upw_wid ? ' id="' . esc_attr( $upw_wid ) . '"' : ''; ?> class="<?php echo esc_attr( implode( ' ', $classes ) ); ?><?php echo esc_attr( $upw_wcls ); ?>" style="<?php echo esc_attr( $upw_wsty . $style ); ?>"<?php echo $upw_wrest; // phpcs:ignore WordPress.Security.EscapeOutput -- built by fw_attr_to_html(). ?> data-lsw="<?php echo esc_attr( wp_json_encode( $data ) ); ?>">
	<div class="sc-lsw__stage">
		<div class="sc-lsw__pics">
			<?php echo $before; // phpcs:ignore WordPress.Security.EscapeOutput -- core image markup, escaped above. ?>
			<?php echo $after; // phpcs:ignore WordPress.Security.EscapeOutput -- core image markup, escaped above. ?>
		</div>
		<i class="sc-lsw__bar" aria-hidden="true"></i>
		<?php if ( ( $atts['shade'] ?? 'yes' ) !== 'no' ) : ?><i class="sc-lsw__shade" aria-hidden="true"></i><?php endif; ?>
		<?php if ( $labels ) : ?>
		<span class="sc-lsw__tag sc-lsw__tag--after<?php echo $editor ? '' : ' is-off'; ?>" aria-hidden="true"><?php echo esc_html( $l_after ); ?></span>
		<span class="sc-lsw__tag sc-lsw__tag--before" aria-hidden="true"><?php echo esc_html( $l_before ); ?></span>
		<?php endif; ?>
		<?php if ( '' !== $heading || '' !== $lead || '' !== $buttons || '' !== $over ) : ?>
		<div class="sc-lsw__copy"><div class="fw-container sc-lsw__wrap">
			<?php if ( '' !== $over ) : ?><p class="sc-lsw__over"><?php echo esc_html( $over ); ?></p><?php endif; ?>
			<?php if ( '' !== $heading ) : ?><<?php echo $tag; // phpcs:ignore WordPress.Security.EscapeOutput -- one of h1, h2, p. ?> class="sc-lsw__title"><?php echo wp_kses( $heading, $kses ); ?></<?php echo $tag; // phpcs:ignore WordPress.Security.EscapeOutput -- as above. ?>><?php endif; ?>
			<?php if ( '' !== $lead ) : ?><p class="sc-lsw__lead"><?php echo wp_kses( $lead, $kses ); ?></p><?php endif; ?>
			<?php if ( '' !== $buttons ) : ?><div class="sc-lsw__buttons"><?php echo $buttons; // phpcs:ignore WordPress.Security.EscapeOutput -- escaped above. ?></div><?php endif; ?>
		</div></div>
		<?php endif; ?>
		<?php if ( $readout ) : ?><p class="sc-lsw__readout" aria-hidden="true"><b class="sc-lsw__num"><?php echo $editor ? '100%' : '0%'; ?></b><span><?php echo esc_html( $r_words ); ?></span></p><?php endif; ?>
	</div>
</div>
<?php if ( ! $editor ) : ?><script>document.querySelectorAll('.sc-lsw:not(.is-lsw-still)').forEach(function(e){e.classList.add('is-lsw-js')})</script><?php endif; ?>
