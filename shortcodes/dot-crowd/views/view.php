<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Dot Crowd — frontend render.
 *
 * A box whose field is a canvas of dots (drawn by the script); without JavaScript, in the page builder and the Live
 * Editor, the field is a still pattern of dots drawn by CSS. The frame (optional) holds the label and state chips on
 * top, the percentage and the step chips under the field, all plain text, so they read without the script too.
 *
 * Other scripts can drive it: el.upwDotCrowd.set(percent, alarm, words), or dispatch the event "upw:dotcrowd" on the
 * element with detail { pct, alarm, state }.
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
$yes = function ( $k, $def = 'yes' ) use ( $atts ) {
	return 'yes' === ( isset( $atts[ $k ] ) ? (string) $atts[ $k ] : $def );
};
$hue = function ( $k ) use ( $atts ) {
	$v = trim( (string) ( $atts[ $k ] ?? '' ) );
	return preg_match( '/^(#[0-9a-fA-F]{3,8}|rgba?\([0-9.,\s%]+\)|hsla?\([0-9.,\s%deg]+\))$/', $v ) ? $v : '';
};
$words = function ( $k ) use ( $atts ) {
	return trim( wp_strip_all_tags( (string) ( $atts[ $k ] ?? '' ) ) );
};
$editor = function_exists( 'fw_is_editor_context' ) && fw_is_editor_context();

// Stages: "percent[!], seconds, words" a line.
$raw    = isset( $atts['stages'] ) ? (string) $atts['stages'] : "1, 1.8, healthy\n10, 1.9, healthy\n50, 2.2, healthy\n100, 3.2, everyone · healthy\n0, 0.9, starting";
$stages = array();
foreach ( preg_split( '/\r\n|\r|\n/', $raw ) as $line ) {
	$parts = array_map( 'trim', explode( ',', $line, 3 ) );
	if ( '' === $parts[0] || ! preg_match( '/^(\d{1,3}(?:\.\d+)?)\s*%?\s*(!)?$/', $parts[0], $m ) ) {
		continue;
	}
	$stages[] = array(
		'pct'   => max( 0, min( 100, (float) $m[1] ) ),
		'alarm' => ! empty( $m[2] ),
		'hold'  => isset( $parts[1] ) && is_numeric( $parts[1] ) ? max( 0.3, min( 30, (float) $parts[1] ) ) : 2,
		'state' => isset( $parts[2] ) ? sanitize_text_field( $parts[2] ) : '',
	);
	if ( count( $stages ) >= 12 ) {
		break;
	}
}
if ( ! $stages ) {
	$stages[] = array( 'pct' => 100, 'alarm' => false, 'hold' => 3, 'state' => '' );
}

$mode   = $pick( 'mode', array( 'loop', 'view', 'scroll', 'manual' ), 'loop' );
$target = (float) $num( 'target', 100, 0, 100 );
$still  = (float) $num( 'still', 10, 0, 100 );
$frame  = $yes( 'frame', 'no' );

// What the page shows before (or without) the script: the still frame's numbers and the stage that matches it.
$shown = 'loop' === $mode ? $still : ( 'manual' === $mode ? $target : $still );
$state = '';
$alarm = false;
foreach ( $stages as $s ) {
	if ( $s['pct'] <= $shown && $s['pct'] > 0 ) {
		$state = $s['state'];
		$alarm = $s['alarm'];
	}
}
$chips = array();
foreach ( $stages as $s ) {
	if ( $s['pct'] > 0 ) {
		$chips[ (string) $s['pct'] ] = $s['pct'];
	}
}
ksort( $chips, SORT_NUMERIC );

$vars = array(
	'--dcr-h'   => (int) $num( 'height', 320, 100, 900 ) . 'px',
	'--dcr-hp'  => (int) $num( 'height_phone', 260, 100, 900 ) . 'px',
	'--dcr-gap' => (int) $num( 'gap', 13, 6, 40 ) . 'px',
	'--dcr-r'   => (int) $num( 'radius', 14, 0, 40 ) . 'px',
);
foreach ( array( 'dim' => '--dcr-dim', 'lit' => '--dcr-lit', 'alarm' => '--dcr-alarm', 'bg' => '--dcr-bg', 'frame_bg' => '--dcr-fbg', 'frame_text' => '--dcr-ftext', 'frame_line' => '--dcr-fline' ) as $k => $v ) {
	if ( '' !== $hue( $k ) ) {
		$vars[ $v ] = $hue( $k );
	}
}
$style = '';
foreach ( $vars as $k => $v ) {
	$style .= $k . ':' . $v . ';';
}

$data = array(
	'mode'    => $editor ? 'still' : $mode,
	'stages'  => $stages,
	'target'  => $target,
	'ramp'    => (float) $num( 'ramp', 2.2, 0.4, 8 ),
	'follow'  => $pick( 'follow', array( 'self', 'band' ), 'self' ),
	'still'   => $still,
	'cluster' => (float) $num( 'cluster', 40, 0, 100 ) / 100,
	'seed'    => (int) $num( 'seed', 7, 1, 99 ),
	'size'    => (float) $num( 'size', 40, 10, 90 ) / 100,
	'glow'    => (float) $num( 'glow', 60, 0, 100 ) / 100,
);

$alt   = $words( 'alt' );
$label = $words( 'label' );
$fmt   = function ( $p ) {
	return rtrim( rtrim( number_format( (float) $p, 1, '.', '' ), '0' ), '.' );
};
$classes = 'sc-dcr' . ( $frame ? ' is-framed' : '' ) . ( $alarm ? ' is-alarm' : '' );
if ( ! empty( $atts['class'] ) ) {
	$classes .= ' ' . esc_attr( $atts['class'] );
}
?>
<div class="<?php echo esc_attr( $classes ); ?>"<?php echo ! empty( $atts['id'] ) ? ' id="' . esc_attr( $atts['id'] ) . '"' : ''; ?> style="<?php echo esc_attr( $style ); ?>" data-dcr="<?php echo esc_attr( wp_json_encode( $data ) ); ?>">
	<?php if ( $frame && ( '' !== $label || $yes( 'show_state' ) ) ) : ?>
	<div class="sc-dcr__bar">
		<?php if ( '' !== $label ) : ?><span class="sc-dcr__label"><?php echo esc_html( $label ); ?></span><?php endif; ?>
		<?php if ( $yes( 'show_state' ) ) : ?><span class="sc-dcr__state" data-dcr-state><?php echo esc_html( $state ); ?></span><?php endif; ?>
	</div>
	<?php endif; ?>
	<div class="sc-dcr__field" data-dcr-field<?php echo '' !== $alt ? ' role="img" aria-label="' . esc_attr( $alt ) . '"' : ' aria-hidden="true"'; ?>></div>
	<?php if ( $frame && ( $yes( 'show_pct' ) || ( $yes( 'show_steps' ) && $chips ) ) ) : ?>
	<div class="sc-dcr__foot">
		<?php if ( $yes( 'show_pct' ) ) : ?><p class="sc-dcr__pct"><b data-dcr-pct><?php echo esc_html( $fmt( $shown ) ); ?>%</b><?php echo '' !== $words( 'pct_words' ) ? ' <span>' . esc_html( $words( 'pct_words' ) ) . '</span>' : ''; ?></p><?php endif; ?>
		<?php if ( $yes( 'show_steps' ) && $chips ) : ?>
		<ul class="sc-dcr__steps">
			<?php foreach ( $chips as $c ) : ?><li data-p="<?php echo esc_attr( (string) $c ); ?>"<?php echo $c <= $shown && $shown > 0 ? ' class="is-on"' : ''; ?>><?php echo esc_html( $fmt( $c ) ); ?>%</li><?php endforeach; ?>
		</ul>
		<?php endif; ?>
	</div>
	<?php endif; ?>
</div>
