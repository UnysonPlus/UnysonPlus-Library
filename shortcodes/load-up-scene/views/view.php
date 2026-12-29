<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/** @var array $atts */

static $used = false; // one scene per page: it is the page's backdrop
$editor = ( function_exists( 'fw_is_editor_context' ) && fw_is_editor_context() ) || ! empty( $_GET['fw-live-editor-frame'] ); // phpcs:ignore WordPress.Security.NonceVerification -- only hides the scene
if ( $used && ! $editor ) {
	return;
}
$used = true;

$ext = fw_ext( 'animation-engine' );
$dir = dirname( __DIR__ ) . '/static/';
$url = upw_anim_element_uri( dirname( __DIR__ ) ) . '/static/';
$ver = function ( $f ) use ( $dir, $url ) { return $url . $f . '?ver=' . ( file_exists( $dir . $f ) ? filemtime( $dir . $f ) : 1 ); };

$get   = function ( $k, $d = '' ) use ( $atts ) { return isset( $atts[ $k ] ) && '' !== $atts[ $k ] ? $atts[ $k ] : $d; };
$str   = function ( $k, $d = '' ) use ( $get ) { return trim( wp_strip_all_tags( (string) $get( $k, $d ) ) ); };
$price = function ( $v ) { $v = str_replace( ',', '.', preg_replace( '/[^0-9.,]/', '', (string) $v ) ); return is_numeric( $v ) ? round( (float) $v, 2 ) : 0; };
$lines = function ( $k, $max ) use ( $get ) { return array_slice( array_values( array_filter( array_map( 'trim', explode( "\n", wp_strip_all_tags( (string) $get( $k ) ) ) ), 'strlen' ) ), 0, $max ); };
$id    = function ( $k ) use ( $str ) { return preg_replace( '/[^A-Za-z0-9_-]/', '', ltrim( $str( $k ), '#' ) ); };
$color = function ( $k ) use ( $atts ) { return function_exists( 'sc_color_to_css' ) ? sc_color_to_css( isset( $atts[ $k ] ) ? $atts[ $k ] : '', '', true ) : ''; };
$file  = function ( $v ) {
	$v = (array) $v;
	$u = ! empty( $v['attachment_id'] ) ? (string) wp_get_attachment_url( (int) $v['attachment_id'] ) : '';
	return '' === $u && ! empty( $v['url'] ) ? (string) $v['url'] : $u;
};
$place = function ( $v ) {
	$n = preg_split( '/[\s,;]+/', trim( (string) $v ), -1, PREG_SPLIT_NO_EMPTY );
	return count( $n ) >= 2 && is_numeric( $n[0] ) && is_numeric( $n[1] ) ? array( (float) $n[0], (float) $n[1], isset( $n[2] ) && is_numeric( $n[2] ) ? (float) $n[2] : 0 ) : null;
};

$models = array( 'sofa', 'armchair', 'chair', 'mattress', 'cabinet', 'bookshelf', 'fridge', 'stove', 'washer', 'tv', 'boxes', 'bags', 'tyres' );
$things = array();
foreach ( (array) $get( 'things', array() ) as $t ) {
	if ( ! is_array( $t ) ) { continue; }
	$name  = isset( $t['name'] ) ? trim( wp_strip_all_tags( (string) $t['name'] ) ) : '';
	$model = isset( $t['model'] ) && in_array( $t['model'], $models, true ) ? $t['model'] : '';
	$src   = $model ? $ver( 'models/' . $model . '.glb' ) : $file( isset( $t['file'] ) ? $t['file'] : array() );
	if ( '' === $name || '' === $src ) { continue; }
	$key = $model ? $model : 'own';
	for ( $i = 2, $k = $key; isset( $things[ $k ] ); $i++ ) { $k = $key . '-' . $i; }
	$things[ $k ] = array_filter(
		array(
			'k'      => $k,
			'name'   => $name,
			'model'  => $model,
			'file'   => esc_url_raw( $src ),
			'height' => isset( $t['height'] ) ? min( 2.6, $price( $t['height'] ) ) : 0,
			'desk'   => $place( isset( $t['place'] ) ? $t['place'] : '' ),
			'phone'  => $place( isset( $t['place_phone'] ) ? $t['place_phone'] : '' ),
		)
	) + array( 'price' => $price( isset( $t['price'] ) ? $t['price'] : 0 ) );
}
if ( ! $things ) {
	if ( $editor ) {
		echo '<div class="sc-loadup__empty" style="padding:1rem;text-align:center;color:#888;border:1px dashed #ccd;">' . esc_html__( 'Load-up Scene: add the things people can load.', 'fw' ) . '</div>';
	}
	return;
}

$parts   = array( 'grab' => $id( 'grab_section' ), 'climb' => $id( 'climb_section' ), 'drive' => $id( 'drive_section' ), 'end' => $id( 'end_section' ) );
$towns   = $lines( 'towns', 24 );
$wait    = 'action' === $get( 'start', 'load' ) && '' !== $parts['grab']; // the still picture first, the 3D at the visitor's first move
$opening = ! $wait && 'no' !== $get( 'opening', 'yes' ) && '' !== $parts['grab'];
$texts   = array(
	'none'       => $str( 'text_none', __( 'Nothing picked yet. Start with the sofa.', 'fw' ) ),
	'some'       => $str( 'text_some', __( '{list}, hauled today.', 'fw' ) ),
	'every'      => $str( 'text_every', __( 'The whole lot, in one trip.', 'fw' ) ),
	'load0'      => $str( 'text_load0', __( 'An empty trailer', 'fw' ) ),
	'load1'      => $str( 'text_load1', __( 'A few things', 'fw' ) ),
	'load2'      => $str( 'text_load2', __( 'About half a trailer', 'fw' ) ),
	'load3'      => $str( 'text_load3', __( 'Right to the top', 'fw' ) ),
	'last0'      => $str( 'text_last0', __( 'Keep scrolling to load it', 'fw' ) ),
	'lastPicked' => $str( 'text_picked', __( 'What you picked. Keep scrolling to load the rest', 'fw' ) ),
	'lastAll'    => $str( 'text_all', __( 'Everything you picked, in one trip', 'fw' ) ),
	'and'        => __( 'and', 'fw' ),
	/* translators: 1: the last thing picked, 2: how many others */
	'more'       => __( '%1$s and %2$s more things', 'fw' ),
	'back'       => __( 'put back', 'fw' ),
);
$after    = 'after' === $get( 'currency_pos', 'before' );
$currency = isset( $atts['currency'] ) ? trim( wp_strip_all_tags( (string) $atts['currency'] ) ) : '$';
$cfg      = array(
	'things'   => array_values( $things ),
	'base'     => $price( $get( 'base', '60' ) ),
	'currency' => $after && '' !== $currency ? "\xC2\xA0" . $currency : $currency,
	'after'    => $after,
	'parts'    => $parts,
	'text'     => $texts,
	'towns'    => $towns,
	'paint'    => $lines( 'paint', 2 ),
	'door'     => $lines( 'door_text', 2 ),
	'doorImg'  => esc_url_raw( $file( $get( 'door_image', array() ) ) ),
	'colors'   => (object) array_filter( array( 'wall' => $color( 'color_wall' ), 'door' => $color( 'color_door' ), 'trailer' => $color( 'color_trailer' ), 'stripe' => $color( 'color_stripe' ), 'sky' => $color( 'color_sky' ) ) ),
	'opening'  => $opening,
	'start'    => $wait ? 'action' : 'load',
	'calm'     => ! function_exists( 'upw_anim_engine_setting' ) || 'no' !== upw_anim_engine_setting( 'respect_reduced_motion', 'yes' ),
	/** Filters the folder (ending in /) the Load-up Scene's shared models, ground pictures and sky come from. */
	'models'   => apply_filters( 'fw_shortcode_load_up_scene_models', $url . 'models/' ),
	'app'      => $ver( 'js/vendor/load-up-3d.min.js' ),
	'physics'  => $ver( 'js/vendor/load-up-physics.min.js' ),
	'wasm'     => $ver( 'js/vendor/load-up-physics.wasm' ),
	'draco'    => $ext->get_declared_URI( '/shortcodes/model-viewer' ) . '/static/js/vendor/draco/',
);

// What {total} and its friends say before anyone picks a thing. Written into the page here, so search engines and
// visitors without JavaScript never read the braces; the script fills in whatever was printed elsewhere.
if ( ! $editor ) {
	$zero = $after ? '0' . $cfg['currency'] : $currency . '0';
	add_filter(
		'the_content',
		function ( $html ) use ( $zero, $texts ) {
			if ( false === strpos( $html, '{' ) ) { return $html; }
			$say = array( 'total' => array( 'total', $zero ), 'things' => array( 'things', $texts['none'] ), 'last thing' => array( 'last', $texts['last0'] ), 'load' => array( 'load', $texts['load0'] ) );
			$out = preg_split( '~(<(?:script|style|textarea)\b.*?</(?:script|style|textarea)>|<[^>]*>)~is', $html, -1, PREG_SPLIT_DELIM_CAPTURE );
			if ( ! $out ) { return $html; }
			// The same rules as the script: a token inside code, kbd, pre, samp or anything with the class no-loadup is
			// left as written, and a backslash before a token prints the token itself (so a page can explain them).
			$void = array( 'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr' );
			$skip = array();
			foreach ( $out as $i => $s ) {
				if ( $i % 2 ) {
					if ( preg_match( '~^<(script|style|textarea)\b~i', $s ) || ! preg_match( '~^<(/?)([a-z][a-z0-9-]*)~i', $s, $m ) ) { continue; }
					$tag = strtolower( $m[2] );
					if ( '/' === $m[1] ) {
						if ( $skip && end( $skip ) === $tag ) { array_pop( $skip ); }
					} elseif ( ! in_array( $tag, $void, true ) && ! preg_match( '~/\s*>$~', $s ) && ( $skip || in_array( $tag, array( 'code', 'kbd', 'pre', 'samp' ), true ) || preg_match( '~\bclass\s*=\s*["\'][^"\']*\bno-loadup\b~i', $s ) ) ) {
						$skip[] = $tag;
					}
					continue;
				}
				if ( $skip || false === strpos( $s, '{' ) ) { continue; }
				$out[ $i ] = preg_replace_callback(
					'~(\\\\?)\{(total|last thing|things|load)\}~',
					function ( $m ) use ( $say ) {
						if ( '' !== $m[1] ) { return '<span class="no-loadup">{' . $m[2] . '}</span>'; }
						$v = $say[ $m[2] ];
						return '<span data-loadup="' . $v[0] . '">' . esc_html( $v[1] ) . '</span>';
					},
					$s
				);
			}
			return implode( '', $out );
		},
		9999
	);
}

// Without 3D: the things stand as buttons along the foot of the driveway, and the two sections over the picture keep a screen each.
$flat = '';
if ( '' !== $parts['grab'] ) {
	$n     = ':where(html:not(.upw-loadup-on)) '; // weak on purpose: a page's own styles win
	$flat  = $n . '.sc-loadup__keys{position:absolute;z-index:3;top:100vh;top:100svh;left:0;right:0;translate:0 -100%;padding:0 1.25rem 1.25rem}' . $n . '[id="' . $parts['grab'] . '"]{min-height:100vh;min-height:100svh}'
		. '@media(max-width:760px),(max-aspect-ratio:9/10){' . $n . '.sc-loadup__keys{flex-wrap:nowrap;overflow-x:auto}' . $n . '.sc-loadup__keys>*{flex:none}}';
	if ( '' !== $parts['climb'] ) { $flat .= $n . '[id="' . $parts['climb'] . '"]{min-height:100vh;min-height:100svh}'; }
}

// The followed sections get their length, and their content stays put while they pass.
$css = '';
foreach ( array( 'climb' => 4.3, 'drive' => 6.2, 'end' => 2.8 ) as $k => $d ) {
	if ( '' === $parts[ $k ] ) { continue; }
	$s    = '.upw-loadup-on [id="' . $parts[ $k ] . '"]';
	$css .= $s . '{height:' . round( 100 * max( 1.5, min( 15, (float) $get( $k . '_length', $d ) ) ) ) . 'vh;min-height:0;padding-top:0!important;padding-bottom:0!important;overflow:visible!important}'
		. $s . '>:not(.fs-background-container):not(.sc-shape-divider){position:sticky;top:0;align-self:flex-start;box-sizing:border-box;height:100vh;height:100svh;min-height:0}';
}

$poster = $file( $get( 'poster', array() ) );
$phone  = $file( $get( 'poster_phone', array() ) );
if ( '' === $phone ) { $phone = '' !== $poster ? $poster : $ver( 'img/poster-phone.webp' ); }
if ( '' === $poster ) { $poster = $ver( 'img/poster.webp' ); }

$atts['css_class']    = trim( 'sc-loadup ' . ( '' !== $parts['grab'] ? 'sc-loadup--foot ' : '' ) . ( isset( $atts['css_class'] ) ? $atts['css_class'] : '' ) );
$wrap                 = function_exists( 'sc_build_wrapper_attr' ) ? sc_build_wrapper_attr( $atts ) : array( 'class' => $atts['css_class'] );
$wrap['data-load-up'] = wp_json_encode( $cfg );

echo '<div ' . fw_attr_to_html( $wrap ) . '>';
?>
	<div class="sc-loadup__layer<?php echo $wait ? ' is-still' : ''; ?>"<?php echo ! empty( $cfg['colors']->wall ) ? ' style="--loadup-wall:' . esc_attr( $cfg['colors']->wall ) . '"' : ''; ?> aria-hidden="true">
		<picture class="sc-loadup__still"><source media="(max-aspect-ratio: 9/10)" srcset="<?php echo esc_url( $phone ); ?>"><img src="<?php echo esc_url( $poster ); ?>" alt="" <?php echo $wait ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"'; ?> decoding="async"></picture>
		<canvas></canvas><div class="sc-loadup__tag"></div>
	</div>
<?php
// Before the first paint: is there 3D here, drawn by a graphics chip? (In software it would hold up the page: the still picture is better.)
// Asked of the scene's own canvas, with the scene's own settings, so nothing is made twice.
if ( ! $editor ) {
	echo '<script>(function(s){try{if(/[?&]fw-live-editor/.test(location.search))return;var g=s.previousElementSibling.querySelector("canvas").getContext("webgl2",{alpha:true,depth:true,stencil:false,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:false,powerPreference:"high-performance",failIfMajorPerformanceCaveat:true}),e=g&&g.getExtension("WEBGL_debug_renderer_info");g&&!/swiftshader|llvmpipe|softpipe|software|basic render/i.test(e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):"")&&document.documentElement.classList.add("upw-loadup-on")}catch(e){}})(document.currentScript)</script>';
}
echo '<style>' . $flat . ( $editor ? '' : $css ) . '</style>'; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- ids are [A-Za-z0-9_-], the rest is numbers
?>
	<div class="sc-loadup__keys" role="group" aria-label="<?php esc_attr_e( 'Things on the driveway', 'fw' ); ?>"><?php
	foreach ( $things as $t ) {
		$p = number_format_i18n( $t['price'], floor( $t['price'] ) === (float) $t['price'] ? 0 : 2 );
		echo '<button type="button" data-k="' . esc_attr( $t['k'] ) . '" aria-pressed="false">' . esc_html( $t['name'] . ', ' . ( $after ? $p . $cfg['currency'] : $currency . $p ) ) . '</button>';
	}
	?></div>
	<p class="sc-loadup__sr sc-loadup__say" aria-live="polite"></p>
	<?php if ( $towns ) : ?><ul class="sc-loadup__sr" aria-label="<?php esc_attr_e( 'Towns we drive to', 'fw' ); ?>"><?php foreach ( $towns as $t ) { echo '<li>' . esc_html( $t ) . '</li>'; } ?></ul><?php endif; ?>
<?php
if ( ! $editor && $opening ) {
	echo upw_arrival_script(); // words that wait for the arrival can hide from the very first paint
}
?>
</div>
