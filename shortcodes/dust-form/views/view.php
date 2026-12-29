<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Dust to Form — frontend render.
 *
 * The captions are real text in the page, one after the other, so the element reads without the script. dust-form.js
 * turns it into a tall track with a pinned stage, fetches three.js when the scene nears the screen, and draws the
 * pigment and the model on the canvas while the captions change.
 *
 * @var array $atts
 */

$css = function ( $v, $default = '' ) {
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
$vec = function ( $k, $default ) use ( $atts ) {
	$p = array_map( 'trim', explode( ',', (string) ( $atts[ $k ] ?? '' ) ) );
	if ( count( $p ) !== 3 || ! is_numeric( $p[0] ) || ! is_numeric( $p[1] ) || ! is_numeric( $p[2] ) ) {
		return $default;
	}
	return array_map( 'floatval', $p );
};

$model = $tag( 'model', 'colonnade', array( 'colonnade', 'glb' ) );
$glb   = '';
if ( 'glb' === $model && is_array( $atts['glb'] ?? null ) ) {
	$gid = (int) ( $atts['glb']['attachment_id'] ?? 0 );
	$glb = $gid ? (string) wp_get_attachment_url( $gid ) : '';
	if ( '' === $glb ) {
		$glb = (string) ( $atts['glb']['url'] ?? '' );
	}
}
if ( '' === $glb ) {
	$model = 'colonnade';
}

$at2 = $num( 'at_2', 30, 5, 90 );
$at3 = max( $at2 + 1, $num( 'at_3', 64, 10, 95 ) );
$ink = $css( $atts['ink'] ?? '', '#2330e6' );
$cfg = array(
	'model'  => $model,
	'glb'    => $glb ? esc_url_raw( $glb ) : '',
	'own'    => $yes( 'own_colours', 'no' ),
	'ribbon' => $yes( 'ribbon', 'yes' ),
	'n'      => (int) $num( 'particles', 26, 6, 60 ) * 1000,
	'np'     => (int) $num( 'phone_particles', 11, 3, 30 ) * 1000,
	'ni'     => (int) $num( 'ink_particles', 11, 2, 30 ) * 1000,
	'camera' => $tag( 'camera', 'sweep', array( 'sweep', 'push', 'orbit', 'custom' ) ),
	'p0'     => $vec( 'cam_start', array( 9.5, 4.6, 14.5 ) ),
	'p1'     => $vec( 'cam_middle', array( 6.6, 3.1, 10.2 ) ),
	'p2'     => $vec( 'cam_end', array( 0, 2.55, 7.6 ) ),
	'l0'     => $vec( 'look_start', array( -3.4, 1.45, -5.5 ) ),
	'l2'     => $vec( 'look_end', array( 0, 2.3, -14 ) ),
	'light'  => $tag( 'light', 'upper-left', array( 'upper-left', 'upper-right', 'above', 'front-left' ) ),
	'ink'    => $ink,
	'landed' => $css( $atts['landed'] ?? '', '#858cb8' ),
	'stone'  => $css( $atts['stone'] ?? '', '#eceff8' ),
	'fog'    => $css( $atts['fog'] ?? '', '#e6e9f3' ),
	'shadow' => $css( $atts['shadow'] ?? '', '#2a3170' ),
	'bounce' => $css( $atts['bounce'] ?? '', '#5560b4' ),
	'at'     => array( $at2 / 100, $at3 / 100 ),
);

$caps = array();
foreach ( array( 'caption_1', 'caption_2', 'caption_3' ) as $k ) {
	$t = trim( wp_kses( (string) ( $atts[ $k ] ?? '' ), array( 'b' => array(), 'strong' => array(), 'em' => array(), 'i' => array(), 'br' => array() ) ) );
	if ( '' !== $t ) {
		$caps[] = $t;
	}
}
$ctag  = $tag( 'caption_tag', 'p', array( 'p', 'h2', 'h3' ) );
$fog   = $cfg['fog'];
$page  = $css( $atts['page'] ?? '' );
$style = array(
	'--dust-len:' . $num( 'length', 360, 200, 600 ) . 'vh',
	'--dust-top:' . (int) $num( 'top', 0, 0, 200 ) . 'px',
	'--dust-fog:' . $fog,
	'--dust-acc:' . $css( $atts['accent'] ?? '', $ink ),
	'--dust-bg:' . ( '' !== $page ? 'linear-gradient(180deg,' . $page . ',' . $fog . ' 18%,' . $fog . ')' : $fog ),
);
$tc = $css( $atts['text_color'] ?? '' );
if ( '' !== $tc ) {
	$style[] = '--dust-text:' . $tc;
}
$classes = 'sc-dust' . ( $yes( 'fade_bottom', 'yes' ) ? ' sc-dust--fade' : '' );
?>
<div class="<?php echo esc_attr( $classes ); ?>" style="<?php echo esc_attr( implode( ';', $style ) ); ?>" data-dust="<?php echo esc_attr( wp_json_encode( $cfg ) ); ?>">
	<div class="sc-dust__stick">
		<canvas class="sc-dust__cv" aria-hidden="true"></canvas>
		<?php if ( $caps ) : ?>
			<div class="sc-dust__caps">
				<?php foreach ( $caps as $i => $c ) : ?>
					<<?php echo $ctag; ?> class="sc-dust__cap<?php echo $i ? '' : ' is-on'; ?>"><?php echo $c; // phpcs:ignore -- kses above. ?></<?php echo $ctag; ?>>
				<?php endforeach; ?>
			</div>
		<?php endif; ?>
		<?php if ( $yes( 'bar', 'yes' ) ) : ?>
			<div class="sc-dust__bar" aria-hidden="true"><i></i></div>
		<?php endif; ?>
	</div>
</div>
