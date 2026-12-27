<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Living Grass — frontend render.
 *
 * A box with the sky as a CSS gradient (so it shows at once) and, when chosen, a still picture for browsers without
 * WebGL. living-grass.js draws the field in a canvas over it. Decoration: hidden from screen readers.
 *
 * @var array $atts
 */

$num  = function ( $k, $def, $min, $max ) use ( $atts ) {
	$v = isset( $atts[ $k ] ) && is_numeric( $atts[ $k ] ) ? 0 + $atts[ $k ] : $def;
	return max( $min, min( $max, $v ) );
};
$pick = function ( $k, $list, $def ) use ( $atts ) {
	$v = isset( $atts[ $k ] ) ? (string) $atts[ $k ] : $def;
	return in_array( $v, $list, true ) ? $v : $def;
};
$hex  = function ( $k, $def ) use ( $atts ) {
	$v = isset( $atts[ $k ] ) ? trim( (string) $atts[ $k ] ) : '';
	return preg_match( '/^#[0-9a-f]{6}$/i', $v ) ? strtolower( $v ) : $def;
};

$mode   = ( isset( $atts['placement']['mode'] ) && 'background' === $atts['placement']['mode'] ) ? 'background' : 'inline';
$height = isset( $atts['placement']['inline']['height'] ) ? trim( (string) $atts['placement']['inline']['height'] ) : '520';
$height = is_numeric( $height ) ? max( 160, min( 2000, (int) $height ) ) : 520;
$sky    = $pick( 'sky', array( 'sky', 'none' ), 'sky' );
$top    = $hex( 'sky_top', '#7fb8e6' );
$bottom = $hex( 'sky_bottom', '#e8f1e0' );
$base   = $hex( 'base_colour', '#1f4d1a' );
$tip    = $hex( 'tip_colour', '#9ccc4a' );

$config = array(
	'ground'    => $pick( 'ground', array( 'flat', 'hills', 'mound' ), 'hills' ),
	'height'    => $num( 'blade_height', 1, 0.4, 2.5 ),
	'thickness' => $num( 'thickness', 1, 0.4, 2.5 ),
	'density'   => $num( 'density', 1, 0.3, 1.5 ),
	'base'      => $base,
	'tip'       => $tip,
	'variety'   => $num( 'variety', 0.5, 0, 1 ),
	'sky'       => 'sky' === $sky,
	'fog'       => 'sky' === $sky ? $bottom : $tip,
	'wind'      => $num( 'wind', 0.5, 0, 1.5 ),
	'windSpeed' => $num( 'wind_speed', 1, 0.2, 3 ),
	'pointer'   => ( isset( $atts['pointer'] ) ? (string) $atts['pointer'] : 'yes' ) !== 'no',
	'reach'     => $num( 'reach', 1, 0.4, 2.5 ),
	'quality'   => $pick( 'quality', array( 'auto', 'high', 'medium', 'low' ), 'auto' ),
	'background' => 'background' === $mode,
);

$still = '';
$pic   = is_array( $atts['still'] ?? null ) ? $atts['still'] : array();
$pid   = (int) ( $pic['attachment_id'] ?? 0 );
if ( $pid && wp_attachment_is_image( $pid ) ) {
	$still = wp_get_attachment_image( $pid, 'full', false, array( 'class' => 'sc-grass__still', 'alt' => '', 'loading' => 'lazy', 'decoding' => 'async', 'sizes' => '100vw' ) );
} elseif ( ! empty( $pic['url'] ) ) {
	$still = '<img class="sc-grass__still" src="' . esc_url( $pic['url'] ) . '" alt="" loading="lazy" decoding="async">';
}

// The sky shows at once; the ground below the horizon is the roots' colour, so the box never flashes empty.
$bg = 'sky' === $sky
	? 'linear-gradient(180deg,' . $top . ' 0%,' . $bottom . ' 46%,' . $tip . ' 47%,' . $base . ' 100%)'
	: 'linear-gradient(180deg,transparent 0%,transparent 46%,' . $tip . ' 47%,' . $base . ' 100%)';

// Once the field is drawn, the box keeps only the sky: the far ground fades out at the horizon, and a ground colour
// behind it would show there as a hard line (and round the edges of a mound when there is no sky).
$sky_bg = 'sky' === $sky ? 'linear-gradient(180deg,' . $top . ' 0%,' . $bottom . ' 46%,' . $bottom . ' 100%)' : 'transparent';

$wrap  = function_exists( 'sc_build_wrapper_attr' ) ? (array) sc_build_wrapper_attr( $atts ) : array();
$cls   = 'sc-grass sc-grass--' . $mode . ( '' !== $still ? ' has-still' : '' ) . ( isset( $wrap['class'] ) && '' !== $wrap['class'] ? ' ' . $wrap['class'] : '' );
$style = ( isset( $wrap['style'] ) && '' !== $wrap['style'] ? rtrim( $wrap['style'], '; ' ) . ';' : '' ) . '--grass-bg:' . $bg . ';--grass-sky:' . $sky_bg . ';';
if ( 'inline' === $mode ) {
	$style .= '--grass-h:' . $height . 'px;';
}
$wid = isset( $wrap['id'] ) ? (string) $wrap['id'] : '';
unset( $wrap['class'], $wrap['id'], $wrap['style'] );
$rest = ( $wrap && function_exists( 'fw_attr_to_html' ) ) ? ' ' . fw_attr_to_html( $wrap ) : '';
?>
<div<?php echo '' !== $wid ? ' id="' . esc_attr( $wid ) . '"' : ''; ?> class="<?php echo esc_attr( $cls ); ?>" style="<?php echo esc_attr( $style ); ?>" aria-hidden="true"<?php echo $rest; // phpcs:ignore WordPress.Security.EscapeOutput -- built by fw_attr_to_html(). ?> data-grass="<?php echo esc_attr( wp_json_encode( $config ) ); ?>">
	<?php echo $still; // phpcs:ignore WordPress.Security.EscapeOutput -- core image markup / escaped above. ?>
</div>
<?php if ( 'background' === $mode ) : ?>
<script>(function(s){var e=s.previousElementSibling,b=e.closest('section');if(!b){for(var n=e.parentElement;n&&n!==document.body&&n.tagName!=='MAIN';n=n.parentElement){if(n.classList.contains('fw-flexbox')){b=n;}}}b=b||e.parentElement;b.classList.add('sc-grass-host');if(e.parentElement!==b){b.insertBefore(e,b.firstChild);}})(document.currentScript);</script>
<?php endif; ?>
