<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Living Scene — frontend render.
 *
 * The picture is an ordinary <img> (it is what loads first, what search engines see, and all that shows without
 * WebGL, with less motion or without JavaScript). living-scene.js draws the scene in a canvas over it and fades it
 * in once the first frame is ready. The scene is decoration, so the whole figure is hidden from screen readers.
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
$yes  = function ( $k, $def = 'yes' ) use ( $atts ) {
	return ( isset( $atts[ $k ] ) ? (string) $atts[ $k ] : $def ) === 'yes';
};
$hex  = function ( $k, $def ) use ( $atts ) {
	$v = isset( $atts[ $k ] ) ? trim( (string) $atts[ $k ] ) : '';
	return preg_match( '/^#[0-9a-f]{6}$/i', $v ) ? strtolower( $v ) : $def;
};

// The designs: the layers each one uses, its own picture and where its surface line falls (a share of the PICTURE's
// height, from the top: the shore of a lake, the foot of a tree, the start of a wet road). "As the design sets" in the
// options takes these.
$designs = array(
	'koi_pond'     => array( 'image' => 'koi-pond-floor.webp', 'tint' => '#1e5b57', 'surface' => 'water', 'line' => 0, 'strength' => 1, 'caustics' => true, 'creatures' => 'koi', 'floaters' => 'lily_pads', 'falling' => 'none', 'wind' => 0.2 ),
	'autumn_pond'  => array( 'image' => 'autumn-pond.webp', 'tint' => '#1f6f78', 'surface' => 'water', 'line' => 0, 'strength' => 0.8, 'caustics' => false, 'creatures' => 'none', 'floaters' => 'none', 'falling' => 'leaves', 'wind' => 0.35 ),
	'blossom_lake' => array( 'image' => 'blossom-lake.webp', 'tint' => '#5a5f8c', 'surface' => 'reflection', 'line' => 0.598, 'strength' => 0.7, 'caustics' => false, 'creatures' => 'none', 'floaters' => 'none', 'falling' => 'petals', 'wind' => 0.4 ),
	'rainy_street' => array( 'image' => 'rainy-street.webp', 'tint' => '#2a2140', 'surface' => 'water', 'line' => 0.57, 'strength' => 0.45, 'caustics' => false, 'creatures' => 'none', 'floaters' => 'none', 'falling' => 'rain', 'wind' => 0.15 ),
	'snowy_cabin'  => array( 'image' => 'snowy-cabin.webp', 'tint' => '#1b2a3a', 'surface' => 'none', 'line' => 0, 'strength' => 1, 'caustics' => false, 'creatures' => 'none', 'floaters' => 'none', 'falling' => 'snow', 'wind' => 0.25 ),
	'hill_tree'    => array( 'image' => 'hill-tree.webp', 'tint' => '#2d6a3a', 'surface' => 'sway', 'line' => 0.74, 'strength' => 1, 'caustics' => false, 'creatures' => 'none', 'floaters' => 'none', 'falling' => 'none', 'wind' => 0.35 ),
	// Under water (1.0.5): light rays from above, bubbles, sea creatures and glowing waves at night.
	'sea_shoal'    => array( 'image' => 'sea-shoal.webp', 'tint' => '#1b6d8f', 'surface' => 'underwater', 'line' => 0, 'strength' => 1, 'caustics' => false, 'rays' => true, 'creatures' => 'shoal', 'floaters' => 'none', 'falling' => 'bubbles', 'wind' => 0.1 ),
	'sea_turtle'   => array( 'image' => 'sea-sand.webp', 'tint' => '#2f7a5f', 'surface' => 'water', 'line' => 0, 'strength' => 0.8, 'caustics' => true, 'creatures' => 'turtle', 'floaters' => 'none', 'falling' => 'none', 'wind' => 0.1 ),
	'sea_jelly'    => array( 'image' => 'sea-deep.webp', 'tint' => '#0d3550', 'surface' => 'underwater', 'line' => 0, 'strength' => 0.8, 'caustics' => false, 'rays' => true, 'creatures' => 'jellyfish', 'floaters' => 'none', 'falling' => 'none', 'wind' => 0 ),
	'sea_manta'    => array( 'image' => 'sea-open.webp', 'tint' => '#1a6b6b', 'surface' => 'underwater', 'line' => 0, 'strength' => 1, 'caustics' => false, 'rays' => true, 'creatures' => 'manta', 'floaters' => 'none', 'falling' => 'bubbles', 'wind' => -0.15 ),
	'night_shore'  => array( 'image' => 'night-shore.webp', 'tint' => '#0f3a44', 'surface' => 'water', 'line' => 0.62, 'strength' => 0.5, 'caustics' => false, 'glow' => true, 'shore' => 0.8, 'creatures' => 'none', 'floaters' => 'none', 'falling' => 'none', 'wind' => 0 ),
	// In the air (1.0.6): a flock of birds, butterflies and fireflies; a field that waves in the wind.
	'sunset_birds' => array( 'image' => 'sunset-lake.webp', 'tint' => '#5a3a2a', 'surface' => 'water', 'line' => 0.52, 'strength' => 0.45, 'caustics' => false, 'creatures' => 'none', 'floaters' => 'none', 'falling' => 'none', 'flyers' => 'birds', 'wind' => 0.1 ),
	'meadow'       => array( 'image' => 'meadow.webp', 'tint' => '#2d6a3a', 'surface' => 'field', 'line' => 0.46, 'strength' => 0.8, 'caustics' => false, 'creatures' => 'none', 'floaters' => 'none', 'falling' => 'none', 'flyers' => 'butterflies', 'wind' => 0.3 ),
	// A picture made of light (1.0.7): golden dots that gather into a face. 'still' is what shows first (and to visitors
	// who ask for less motion): the face already gathered over the same dark picture.
	'gold_face'    => array( 'image' => 'gold-dark.webp', 'still' => 'gold-face.webp', 'shape' => 'shape-face.webp', 'tint' => '#3a2a14', 'surface' => 'none', 'line' => 0, 'strength' => 1, 'caustics' => false, 'creatures' => 'none', 'floaters' => 'none', 'falling' => 'gold', 'wind' => 0 ),
	// Your own creature (1.0.8): a cut-out picture that flies (or swims). The gulls fly over a beach seen from above.
	'gull_beach'   => array( 'image' => 'beach-above.webp', 'tint' => '#1d6f73', 'surface' => 'water', 'line' => 0.49, 'strength' => 0.6, 'caustics' => false, 'creatures' => 'none', 'floaters' => 'none', 'falling' => 'none', 'flyers' => 'glider', 'fly_picture' => 'gull.webp', 'wind' => 0.1 ),
	'lily_dusk'    => array( 'image' => 'lily-dusk.webp', 'tint' => '#16304a', 'surface' => 'water', 'line' => 0, 'strength' => 0.7, 'caustics' => false, 'creatures' => 'koi', 'floaters' => 'lily_pads', 'falling' => 'none', 'flyers' => 'fireflies', 'dusk' => 0.6, 'wind' => 0.1 ),
);
$design  = $pick( 'design', array_keys( $designs ), 'koi_pond' );
$d       = $designs[ $design ];
$img_dir = ( function_exists( 'upw_anim_element_uri' ) ? upw_anim_element_uri( dirname( __DIR__ ) ) : '' ) . '/static/img/';

// The picture.
$pic = is_array( $atts['image'] ?? null ) ? $atts['image'] : array();
$pid = (int) ( $pic['attachment_id'] ?? 0 );
$url = ! empty( $pic['url'] ) ? esc_url_raw( $pic['url'] ) : '';
$fx  = $num( 'focus_x', 50, 0, 100 );
$fy  = $num( 'focus_y', 50, 0, 100 );
$hi  = $yes( 'priority' );
$img_attr = array(
	'class'         => 'sc-living__img',
	'alt'           => '',
	'decoding'      => 'async',
	'loading'       => $hi ? 'eager' : 'lazy',
	'fetchpriority' => $hi ? 'high' : 'auto',
	'sizes'         => '100vw',
	'style'         => 'object-position:' . $fx . '% ' . $fy . '%',
);
if ( $pid && wp_attachment_is_image( $pid ) ) {
	$img_html = wp_get_attachment_image( $pid, 'full', false, $img_attr );
	$full     = wp_get_attachment_image_src( $pid, 'full' );
	$tex_url  = $full ? $full[0] : $url;
	// The scene reads a picture no wider than 2048: enough for any screen once the drawing size is capped.
	$big = wp_get_attachment_image_src( $pid, '2048x2048' );
	if ( $big && ! empty( $big[0] ) ) {
		$tex_url = $big[0];
	}
} else {
	$src = '' !== $url ? $url : $img_dir . $d['image'];
	// The design's still (its picture with the effect drawn in) shows first; the scene still draws on the plain picture.
	$own_gold = isset( $atts['gold_picture'] ) && is_array( $atts['gold_picture'] ) && ! empty( $atts['gold_picture']['url'] );
	$still    = '' === $url && ! empty( $d['still'] ) && ! $own_gold && ( ! isset( $atts['falling'] ) || in_array( $atts['falling'], array( 'design', 'gold' ), true ) ) ? $img_dir . $d['still'] : '';
	unset( $img_attr['sizes'] );
	$img_html = '<img src="' . esc_url( '' !== $still ? $still : $src ) . '"';
	foreach ( $img_attr as $k => $v ) {
		$img_html .= ' ' . $k . '="' . esc_attr( $v ) . '"';
	}
	$img_html .= '>';
	$tex_url   = $src;
}

$mode   = ( isset( $atts['placement']['mode'] ) && 'background' === $atts['placement']['mode'] ) ? 'background' : 'inline';
$height = isset( $atts['placement']['inline']['height'] ) ? trim( (string) $atts['placement']['inline']['height'] ) : '560';
$height = is_numeric( $height ) ? max( 160, min( 2000, (int) $height ) ) : 560;

$creatures = $pick( 'creatures', array( 'design', 'koi', 'shoal', 'turtle', 'jellyfish', 'manta', 'own', 'none' ), 'design' );
$creatures = 'design' === $creatures ? $d['creatures'] : $creatures;
// Your own creature swims like the koi, wearing your picture (no picture: the koi).
$own_swim  = 'own' === $creatures;
if ( $own_swim ) {
	$creatures = 'koi';
}
// Which way the head points in the picture. Koi pictures saved before 1.0.8 were head-right by rule.
$head_list = array( 'auto', 'right', 'left', 'up', 'down' );
$swim_head = isset( $atts['creature_head'] ) ? $pick( 'creature_head', $head_list, 'auto' ) : 'right';
$koi_pic   = '';
if ( isset( $atts['koi_picture'] ) && is_array( $atts['koi_picture'] ) ) {
	$kp_id   = (int) ( $atts['koi_picture']['attachment_id'] ?? 0 );
	$koi_pic = $kp_id ? (string) wp_get_attachment_image_url( $kp_id, 'large' ) : (string) ( $atts['koi_picture']['url'] ?? '' );
	$koi_pic = $koi_pic ? esc_url_raw( $koi_pic ) : '';
}
$floaters  = $pick( 'floaters', array( 'design', 'lily_pads', 'none' ), 'design' );
$floaters  = 'design' === $floaters ? $d['floaters'] : $floaters;
$falling   = $pick( 'falling', array( 'design', 'rain', 'snow', 'petals', 'leaves', 'bubbles', 'gold', 'none' ), 'design' );
$falling   = 'design' === $falling ? $d['falling'] : $falling;
// Golden dots: the picture they gather into (your own, else the design's face, else the gold-face design's face).
$gold_pic = '';
if ( 'gold' === $falling ) {
	if ( isset( $atts['gold_picture'] ) && is_array( $atts['gold_picture'] ) ) {
		$gp_id    = (int) ( $atts['gold_picture']['attachment_id'] ?? 0 );
		$gold_pic = $gp_id ? (string) wp_get_attachment_image_url( $gp_id, 'large' ) : (string) ( $atts['gold_picture']['url'] ?? '' );
	}
	if ( '' === $gold_pic ) {
		$gold_pic = $img_dir . ( $d['shape'] ?? 'shape-face.webp' );
	}
	$gold_pic = esc_url_raw( $gold_pic );
}
$flyers    = $pick( 'flying', array( 'design', 'birds', 'butterflies', 'fireflies', 'glider', 'none' ), 'design' );
$flyers    = 'design' === $flyers ? ( $d['flyers'] ?? 'none' ) : $flyers;
$fly_pic   = '';
if ( 'glider' === $flyers ) {
	if ( isset( $atts['fly_picture'] ) && is_array( $atts['fly_picture'] ) ) {
		$fp_id   = (int) ( $atts['fly_picture']['attachment_id'] ?? 0 );
		$fly_pic = $fp_id ? (string) wp_get_attachment_image_url( $fp_id, 'large' ) : (string) ( $atts['fly_picture']['url'] ?? '' );
	}
	$fly_pic = esc_url_raw( '' !== $fly_pic ? $fly_pic : $img_dir . ( $d['fly_picture'] ?? 'gull.webp' ) );
}
$light_k   = $pick( 'evening', array( 'design', 'day', 'dusk', 'night' ), 'design' );
$dusk      = 'design' === $light_k ? (float) ( $d['dusk'] ?? 0 ) : array( 'day' => 0, 'dusk' => 0.5, 'night' => 0.7 )[ $light_k ];

// The surface. Pages saved before 1.0.2 have a Yes/No "water" switch instead.
if ( isset( $atts['surface'] ) ) {
	$surface = $pick( 'surface', array( 'design', 'water', 'reflection', 'shimmer', 'sway', 'underwater', 'field', 'none' ), 'design' );
} else {
	$surface = ( isset( $atts['water'] ) && 'no' === $atts['water'] ) ? 'none' : 'design';
}
$surface = 'design' === $surface ? $d['surface'] : $surface;
$line    = isset( $atts['surface_line'] ) && is_numeric( trim( (string) $atts['surface_line'] ) ) ? max( 0, min( 95, (float) $atts['surface_line'] ) ) / 100 : $d['line'];
$caus    = isset( $atts['caustics'] ) ? (string) $atts['caustics'] : 'design';
$caus    = 'design' === $caus ? $d['caustics'] : 'yes' === $caus;
$rays    = isset( $atts['rays'] ) ? (string) $atts['rays'] : 'design';
$rays    = 'design' === $rays ? ! empty( $d['rays'] ) : 'yes' === $rays;
$glow    = isset( $atts['glow'] ) ? (string) $atts['glow'] : 'design';
$glow    = 'design' === $glow ? ! empty( $d['glow'] ) : 'yes' === $glow;
$shore   = isset( $atts['glow_shore'] ) && is_numeric( trim( (string) $atts['glow_shore'] ) ) ? max( 0, min( 100, (float) $atts['glow_shore'] ) ) / 100 : ( $d['shore'] ?? 1 );
$wind    = isset( $atts['wind'] ) && is_numeric( $atts['wind'] ) ? max( -1, min( 1, (float) $atts['wind'] ) ) : $d['wind'];

$config = array(
	'design'  => $design,
	'image'   => $tex_url,
	'focus'   => array( $fx / 100, $fy / 100 ),
	'quality' => $pick( 'quality', array( 'auto', 'high', 'medium', 'low' ), 'auto' ),
	'surface' => 'none' === $surface ? null : array(
		'kind'       => $surface,
		'line'       => $line,
		'waves'      => (int) $num( 'waves', 18, 4, 30 ),
		'speed'      => $num( 'wave_speed', 1, 0.1, 3 ),
		'strength'   => $num( 'wave_strength', 1, 0, 2 ) * $d['strength'],
		'refraction' => $num( 'refraction', 1, 0, 2 ),
	),
	'wind'    => $wind,
	'light'   => $caus ? array(
		'kind'  => 'caustics',
		'power' => $num( 'caustic_power', 1, 0, 2 ),
		'scale' => $num( 'caustic_scale', 1, 0.4, 3 ),
	) : null,
	'rays'    => $rays ? array( 'power' => $num( 'ray_power', 1, 0, 2 ) ) : null,
	'glow'    => $glow ? array(
		'power'  => $num( 'glow_power', 1, 0, 2 ),
		'colour' => $hex( 'glow_colour', '#38e8ff' ),
		'shore'  => $shore,
	) : null,
	'tint'    => $hex( 'tint', $d['tint'] ),
	'dusk'    => $dusk,
	'movers'  => 'none' === $creatures ? null : array(
		'kind'    => $creatures,
		'count'   => (int) $num( 'count', 5, 1, 12 ),
		'size'    => $num( 'size', 1, 0.4, 2.5 ),
		'speed'   => $num( 'speed', 1, 0.2, 3 ),
		'colours' => $pick( 'koi_colours', array( 'mixed', 'red', 'gold', 'white' ), 'mixed' ),
		'colour'  => $hex( 'creature_colour', '' ),
		'picture' => $koi_pic,
		'head'    => $swim_head,
		'depth'   => $num( 'depth', 0.4, 0, 1 ),
		'shadow'  => $num( 'shadow', 0.6, 0, 1 ),
	),
	'floaters' => 'none' === $floaters ? null : array(
		'kind'    => $floaters,
		'count'   => (int) $num( 'floater_count', 7, 1, 16 ),
		'size'    => $num( 'floater_size', 1, 0.4, 2.5 ),
		'flowers' => $yes( 'flowers' ),
		'flower'  => $hex( 'flower_colour', '#f6b8cf' ),
	),
	'falling' => 'none' === $falling ? null : ( 'gold' === $falling ? array(
		'kind'   => 'gold',
		'shape'  => $gold_pic,
		'count'  => $num( 'fall_amount', 1, 0.2, 3 ) * 5,
		'size'   => $num( 'fall_size', 1, 0.4, 2.5 ),
		'speed'  => $num( 'fall_speed', 1, 0.2, 3 ),
		'colour' => $hex( 'fall_colour', '#f2c46b' ),
		'cycle'  => $pick( 'gold_cycle', array( 'loop', 'once' ), 'loop' ),
		'read'   => $pick( 'gold_read', array( 'auto', 'light', 'shape' ), 'auto' ),
		'x'      => $num( 'gold_x', 62, 0, 100 ) / 100,
		'y'      => $num( 'gold_y', 50, 0, 100 ) / 100,
		'height' => $num( 'gold_height', 86, 20, 100 ) / 100,
	) : array(
		'kind'   => $falling,
		'amount' => $num( 'fall_amount', 1, 0.2, 3 ),
		'size'   => $num( 'fall_size', 1, 0.4, 2.5 ),
		'speed'  => $num( 'fall_speed', 1, 0.2, 3 ),
		'colour' => $hex( 'fall_colour', '' ),
		'land'   => $yes( 'fall_land' ),
	) ),
	'flyers'  => 'none' === $flyers ? null : array(
		'kind'   => $flyers,
		'count'  => (int) $num( 'fly_count', 5, 1, 12 ),
		'picture' => $fly_pic,
		'head'   => $pick( 'fly_head', $head_list, 'up' ),
		'size'   => $num( 'fly_size', 1, 0.4, 2.5 ),
		'speed'  => $num( 'fly_speed', 1, 0.2, 3 ),
		'colour' => $hex( 'fly_colour', '' ),
	),
	'pointer' => array(
		'ripples'  => $yes( 'ripples' ),
		'reaction' => $pick( 'reaction', array( 'flee', 'follow', 'ignore' ), 'flee' ),
		'pebble'   => $yes( 'pebble' ),
		'parallax' => $num( 'parallax', 0.3, 0, 1 ),
	),
	'background' => 'background' === $mode,
);

// The shared Advanced / Animations options ride on this element's own outer tag.
$wrap  = function_exists( 'sc_build_wrapper_attr' ) ? (array) sc_build_wrapper_attr( $atts ) : array();
$cls   = 'sc-living sc-living--' . $mode . ( isset( $wrap['class'] ) && '' !== $wrap['class'] ? ' ' . $wrap['class'] : '' );
$style = ( isset( $wrap['style'] ) && '' !== $wrap['style'] ? rtrim( $wrap['style'], '; ' ) . ';' : '' );
if ( 'inline' === $mode ) {
	$style .= '--living-h:' . $height . 'px;';
}
$wid = isset( $wrap['id'] ) ? (string) $wrap['id'] : '';
unset( $wrap['class'], $wrap['id'], $wrap['style'] );
$rest = ( $wrap && function_exists( 'fw_attr_to_html' ) ) ? ' ' . fw_attr_to_html( $wrap ) : '';
?>
<div<?php echo '' !== $wid ? ' id="' . esc_attr( $wid ) . '"' : ''; ?> class="<?php echo esc_attr( $cls ); ?>" style="<?php echo esc_attr( $style ); ?>" aria-hidden="true"<?php echo $rest; // phpcs:ignore WordPress.Security.EscapeOutput -- built by fw_attr_to_html(). ?> data-living="<?php echo esc_attr( wp_json_encode( $config ) ); ?>">
	<?php echo $img_html; // phpcs:ignore WordPress.Security.EscapeOutput -- core image markup / escaped above. ?>
</div>
<?php if ( 'background' === $mode ) : ?>
<script>(function(s){var e=s.previousElementSibling,b=e.closest('section');if(!b){for(var n=e.parentElement;n&&n!==document.body&&n.tagName!=='MAIN';n=n.parentElement){if(n.classList.contains('fw-flexbox')){b=n;}}}b=b||e.parentElement;b.classList.add('sc-living-host');if(e.parentElement!==b){b.insertBefore(e,b.firstChild);}})(document.currentScript);</script>
<?php endif; ?>
