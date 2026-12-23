<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Hold to spray — frontend render.
 *
 * The number, the line under it, the button and the refill controls are ordinary HTML. hold-spray.js finds the
 * picture they act on: the film behind a Scrollytelling Stage (its last picture), or this element's own still picture,
 * and lays two canvases over it: one for the pressed pictures and the emptying glass, one for the mist. Without
 * JavaScript, in the page builder and the Live Editor, the still picture and the number show and the button is hidden.
 *
 * @var array $atts
 */

$num = function ( $k, $def, $min, $max ) use ( $atts ) {
	$v = isset( $atts[ $k ] ) && is_numeric( $atts[ $k ] ) ? 0 + $atts[ $k ] : $def;
	return max( $min, min( $max, $v ) );
};
$txt = function ( $k, $def = '' ) use ( $atts ) {
	return isset( $atts[ $k ] ) ? trim( (string) $atts[ $k ] ) : $def;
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
// A list of pictures: the multi-upload list, else the zip (unpacked by the engine's frame-zip helper).
$list = function ( $k, $zk ) use ( $atts ) {
	$out = array();
	foreach ( ( is_array( $atts[ $k ] ?? null ) ? $atts[ $k ] : array() ) as $p ) {
		$u = ! empty( $p['url'] ) ? esc_url_raw( $p['url'] ) : ( ! empty( $p['attachment_id'] ) ? (string) wp_get_attachment_url( (int) $p['attachment_id'] ) : '' );
		if ( '' !== $u ) {
			$out[] = $u;
		}
	}
	if ( ! $out && $zk ) {
		$zid = (int) ( $atts[ $zk ]['attachment_id'] ?? 0 );
		if ( $zid && function_exists( 'upw_frame_zip_frames' ) ) {
			$f = upw_frame_zip_frames( $zid );
			if ( is_array( $f ) ) {
				$out = array_values( array_map( 'esc_url_raw', $f ) );
			}
		}
	}
	return $out;
};
$wh = function ( $id ) {
	$m = $id ? wp_get_attachment_metadata( $id ) : array();
	return ( is_array( $m ) && ! empty( $m['width'] ) && ! empty( $m['height'] ) ) ? array( (int) $m['width'], (int) $m['height'] ) : null;
};
$editor = function_exists( 'fw_is_editor_context' ) && fw_is_editor_context();

$full  = (int) $num( 'full', 90, 1, 500 );
$label = $txt( 'label', __( 'Hold to spray', 'fw' ) );
$again = $txt( 'again', __( 'Fill it up again', 'fw' ) );
$shopt = $txt( 'shop_text' );
$shopu = $txt( 'shop_url' );
$ml    = is_numeric( $txt( 'ml', '0.1' ) ) ? (float) $txt( 'ml', '0.1' ) : 0.1;

// The lines: "from | text", sorted by "from".
$lines = array();
foreach ( preg_split( '/\r\n|\r|\n/', $txt( 'lines', '0 | presses left' ) ) as $row ) {
	if ( ! preg_match( '/^\s*(\d+)\s*\|\s*(.+?)\s*$/', $row, $m ) ) {
		continue;
	}
	$lines[] = array( (int) $m[1], wp_strip_all_tags( $m[2] ) );
}
usort( $lines, function ( $a, $b ) { return $a[0] - $b[0]; } );
if ( ! $lines ) {
	$lines[] = array( 0, __( 'presses left', 'fw' ) );
}
$line0 = '';
foreach ( $lines as $l ) {
	if ( $l[0] <= 0 ) {
		$line0 = $l[1];
	}
}
$line0 = strtr( $line0, array( '{left}' => $full, '{used}' => 0, '{ml}' => number_format( $full * $ml, 1 ) ) );

list( $sid, $surl ) = $pic( 'picture' );
list( $tid, $turl ) = $pic( 'picture_phone' );
$ratio = in_array( $txt( 'ratio', 'own' ), array( 'own', 'screen', 'fill' ), true ) ? $txt( 'ratio', 'own' ) : 'own';
$alt   = $txt( 'alt' );
if ( '' === $alt && $sid ) {
	$alt = (string) get_post_meta( $sid, '_wp_attachment_image_alt', true );
}

// A theme Button Preset (may carry a colour and a size preset); none = the plain theme button.
$bp       = array_filter( array_map( 'sanitize_html_class', preg_split( '/\s+/', $txt( 'button_preset' ) ) ) );
$hold_cls = 'sc-hspray__hold btn' . ( $bp ? ' ' . implode( ' ', $bp ) : ' sc-hspray__hold--plain' );

$layout = 'stack' === $txt( 'layout', 'split' ) ? 'stack' : 'split';
$gap    = (int) $num( 'gap', 34, 0, 70 );

$cfg = array(
	'full'    => $full,
	'ml'      => $ml,
	'lines'   => $lines,
	'pressed' => $list( 'pressed', 'pressed_zip' ),
	'pressedP'=> $list( 'pressed_phone', 'pressed_phone_zip' ),
	'noz'     => array( $num( 'nozzle_x', 50, 0, 100 ) / 100, $num( 'nozzle_y', 20, 0, 100 ) / 100 ),
	'nozP'    => array( $num( 'nozzle_x_phone', 50, 0, 100 ) / 100, $num( 'nozzle_y_phone', 30, 0, 100 ) / 100 ),
	'colour'  => $txt( 'mist_colour', 'rgba(255,255,255,1)' ),
	'amount'  => $num( 'mist_amount', 1, 0.2, 3 ),
	'size'    => $num( 'mist_size', 1, 0.3, 2 ),
	'glass'   => $list( '', 'glass_zip' ),
	'glassP'  => $list( '', 'glass_phone_zip' ),
	'gpos'    => array( $num( 'glass_x', 0, 0, 20000 ), $num( 'glass_y', 0, 0, 20000 ) ),
	'gposP'   => array( $num( 'glass_x_phone', 0, 0, 20000 ), $num( 'glass_y_phone', 0, 0, 20000 ) ),
	'emptyAt' => (int) $num( 'empty_at', 31, 1, 500 ),
	'stillP'  => '' !== $turl,
	// The still pictures' own sizes: the glass position is in these pixels, whatever size the browser picks.
	'stillWH' => $wh( $sid ),
	'stillWHP'=> $wh( $tid ),
);

$upw_wrap  = function_exists( 'sc_build_wrapper_attr' ) ? (array) sc_build_wrapper_attr( $atts ) : array();
$upw_wcls  = isset( $upw_wrap['class'] ) && '' !== $upw_wrap['class'] ? ' ' . $upw_wrap['class'] : '';
$upw_wid   = isset( $upw_wrap['id'] ) ? (string) $upw_wrap['id'] : '';
$upw_wsty  = isset( $upw_wrap['style'] ) && '' !== $upw_wrap['style'] ? rtrim( $upw_wrap['style'], '; ' ) . ';' : '';
unset( $upw_wrap['class'], $upw_wrap['id'], $upw_wrap['style'] );
$upw_wrest = ( $upw_wrap && function_exists( 'fw_attr_to_html' ) ) ? ' ' . fw_attr_to_html( $upw_wrap ) : '';

$cls = 'sc-hspray sc-hspray--' . $layout . ( $surl ? ' sc-hspray--still sc-hspray--' . $ratio : '' );
?>
<div class="<?php echo esc_attr( $cls . $upw_wcls ); ?>"<?php echo '' !== $upw_wid ? ' id="' . esc_attr( $upw_wid ) . '"' : ''; ?> style="<?php echo esc_attr( $upw_wsty . '--hs-gap:' . $gap . '%;' ); ?>"<?php echo $upw_wrest; ?><?php echo $editor ? '' : ' data-hspray="' . esc_attr( base64_encode( wp_json_encode( $cfg ) ) ) . '"'; ?>>
	<?php if ( $surl ) : ?>
		<div class="sc-hspray__stage">
			<picture>
				<?php if ( $turl ) : ?><source media="(max-width: 767px)" srcset="<?php echo esc_url( $turl ); ?>"><?php endif; ?>
				<?php
				if ( $sid ) {
					echo wp_get_attachment_image( $sid, 'full', false, array( 'class' => 'sc-hspray__img', 'alt' => $alt, 'loading' => 'lazy', 'decoding' => 'async' ) );
				} else {
					echo '<img class="sc-hspray__img" src="' . esc_url( $surl ) . '" alt="' . esc_attr( $alt ) . '" loading="lazy" decoding="async">';
				}
				?>
			</picture>
		</div>
	<?php endif; ?>
	<div class="sc-hspray__ui">
		<div class="sc-hspray__press">
			<?php if ( ! $editor ) : ?>
				<button class="<?php echo esc_attr( $hold_cls ); ?>" type="button"><i aria-hidden="true"></i><span><?php echo esc_html( $label ); ?></span></button>
			<?php endif; ?>
		</div>
		<div class="sc-hspray__count" aria-live="polite">
			<div class="sc-hspray__left"><?php echo (int) $full; ?></div>
			<p class="sc-hspray__line"><?php echo esc_html( $line0 ); ?></p>
			<?php if ( ! $editor && '' !== $again ) : ?>
				<button class="sc-hspray__again" type="button"><?php echo esc_html( $again ); ?></button>
			<?php endif; ?>
			<?php if ( '' !== $shopt && '' !== $shopu ) : ?>
				<a class="sc-hspray__shop" href="<?php echo esc_url( $shopu ); ?>"><?php echo esc_html( $shopt ); ?></a>
			<?php endif; ?>
		</div>
	</div>
</div>
