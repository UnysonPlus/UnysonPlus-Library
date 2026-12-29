<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Weigh Scale — frontend render.
 *
 * Reads products from the Shop extension (FW_Shop_Products): name, the default variant's price, its weight (the
 * variant's own, else the product's, turned into grams from Shop > Settings > Weight in) and the featured image.
 * Prints the product buttons, the scale (an SVG with its dial drawn here) and the readout. The script piles the
 * pictures on the scale, swings the needle, counts the grams and price up and adds the pile to the cart through the
 * Shop's REST API (fw-shop/v1/cart/add), one call per product with its quantity. The running price is only a display
 * sum of the prices printed on the buttons: the cart works out the real total.
 *
 * @var array $atts
 */

$editor = function_exists( 'fw_is_editor_context' ) && fw_is_editor_context();
$note   = function ( $text ) use ( $editor ) {
	if ( ! $editor ) {
		return;
	}
	echo function_exists( 'sc_editor_notice' ) ? sc_editor_notice( $text ) : '<div class="sc-wsc__note">' . esc_html( $text ) . '</div>'; // phpcs:ignore WordPress.Security.EscapeOutput
};

if ( ! class_exists( 'FW_Shop_Products' ) || ! class_exists( 'FW_Shop_Settings' ) ) {
	$note( __( 'Weigh Scale needs the Shop extension. Switch it on in Extensions.', 'fw' ) );
	return;
}

$num  = function ( $k, $def, $min, $max ) use ( $atts ) {
	$v = isset( $atts[ $k ] ) && is_numeric( $atts[ $k ] ) ? 0 + $atts[ $k ] : $def;
	return max( $min, min( $max, $v ) );
};
$pick = function ( $k, $list, $def ) use ( $atts ) {
	$v = isset( $atts[ $k ] ) ? (string) $atts[ $k ] : $def;
	return in_array( $v, $list, true ) ? $v : $def;
};
$word = function ( $k, $def ) use ( $atts ) {
	$v = trim( (string) ( $atts[ $k ] ?? '' ) );
	return '-' === $v ? '' : ( '' !== $v ? $v : $def );
};

/* ------------------------------------------------------------------ Which products */

$source = $pick( 'source', array( 'all', 'category', 'picked' ), 'all' );
$args   = array(
	'per_page' => (int) $num( 'count', 8, 1, 16 ),
	'orderby'  => $pick( 'orderby', array( 'menu', 'title', 'price', 'price-desc' ), 'menu' ),
);
if ( 'category' === $source ) {
	$args['category'] = array_map( 'intval', (array) ( $atts['categories'] ?? array() ) );
} elseif ( 'picked' === $source ) {
	$ids         = array_filter( array_map( 'intval', (array) ( $atts['products'] ?? array() ) ) );
	$args['ids'] = $ids ? $ids : array( 0 );
	unset( $args['orderby'] );
}

$unit   = (string) FW_Shop_Settings::get( 'weight_unit' );
$factor = array( 'kg' => 1000, 'g' => 1, 'lb' => 453.59237, 'oz' => 28.349523125 );
$factor = $factor[ $unit ] ?? 1;
$zero   = 'zero' === $pick( 'no_weight', array( 'hide', 'zero' ), 'hide' );
$money  = array( 'FW_Shop_Settings', 'money' );

$items    = array();
$no_w     = array();
$needs    = array();
$query    = FW_Shop_Products::query( $args );
foreach ( $query->posts as $post ) {
	$p = FW_Shop_Products::get( $post->ID );
	if ( ! $p || ( class_exists( 'FW_Shop_Catalog_Mode' ) && ! FW_Shop_Catalog_Mode::shows_price( $p ) ) || ! empty( $p['price_hidden'] ) ) {
		continue;
	}
	$v = FW_Shop_Products::default_variant( $p );
	if ( ! $v ) {
		continue;
	}
	// A product whose add-ons must be chosen cannot go in the cart from a button: it belongs on its own page.
	$groups   = class_exists( 'FW_Shop_Addons' ) && ! empty( $p['addons'] ) ? (array) FW_Shop_Addons::clean( $p['addons'] ) : array();
	$required = array_filter( $groups, function ( $g ) {
		return ! empty( $g['min'] );
	} );
	if ( $required ) {
		$needs[] = $p['title'];
		continue;
	}
	$raw = null !== ( $v['weight'] ?? null ) && '' !== $v['weight'] ? $v['weight'] : $p['weight'];
	$g   = is_numeric( $raw ) ? (float) $raw * $factor : 0.0;
	if ( $g <= 0 ) {
		if ( ! $zero ) {
			$no_w[] = $p['title'];
			continue;
		}
		$g = 0.0;
	}
	$img = null;
	if ( $p['image_id'] ) {
		$src = wp_get_attachment_image_src( $p['image_id'], 'medium' );
		if ( $src ) {
			$img = array(
				'src'    => $src[0],
				'w'      => (int) $src[1],
				'h'      => (int) $src[2],
				'srcset' => (string) wp_get_attachment_image_srcset( $p['image_id'], 'medium' ),
			);
		}
	}
	$items[] = array(
		'variant' => (int) $v['id'],
		'name'    => html_entity_decode( $p['title'], ENT_QUOTES, 'UTF-8' ),
		'g'       => (int) round( $g ),
		'price'   => (float) $v['current'],
		'money'   => call_user_func( $money, (float) $v['current'] ),
		'img'     => $img,
		'thumb'   => $p['image_id'] ? (int) $p['image_id'] : 0,
		'out'     => 'out' === ( $v['status'] ?? '' ),
	);
}

if ( $no_w ) {
	/* translators: %s: product names */
	$note( sprintf( __( 'Weigh Scale leaves out products with no weight: %s. Give them a Weight in Shop > Products (Shipping), or show them at 0 g in the Products tab.', 'fw' ), implode( ', ', $no_w ) ) );
}
if ( $needs ) {
	/* translators: %s: product names */
	$note( sprintf( __( 'Weigh Scale leaves out products whose add-ons must be chosen first: %s.', 'fw' ), implode( ', ', $needs ) ) );
}
if ( ! $items ) {
	$note( __( 'Weigh Scale: no products to show. Add products with a weight in Shop > Products, or change what it shows.', 'fw' ) );
	return;
}

/* ------------------------------------------------------------------ Settings for the script */

$selling = FW_Shop_Settings::selling();
if ( $selling && class_exists( 'FW_Shop_Render' ) ) {
	FW_Shop_Render::assets(); // the shop's own script keeps every cart count and the header cart right
}
$top        = (int) $num( 'top', 2500, 500, 10000 );
$show_price = 'no' !== ( $atts['show_price'] ?? 'yes' );
$add_label  = $word( 'add_label', __( 'Add the pile to the cart', 'fw' ) );
$undo_label = $word( 'undo_label', __( 'Take the last one off', 'fw' ) );
$clr_label  = $word( 'clear_label', __( 'Clear the scale', 'fw' ) );
$empty_text = $word( 'empty_text', __( 'The scale is waiting.', 'fw' ) );
$dial       = $word( 'dial_label', get_bloginfo( 'name' ) );
$code       = FW_Shop_Settings::currency();
global $wp_locale;
$fmt = array(
	'sym' => FW_Shop_Settings::SYMBOLS[ $code ] ?? $code . ' ',
	'dec' => (int) FW_Shop_Settings::decimals( $code ),
	'ts'  => isset( $wp_locale->number_format['thousands_sep'] ) ? $wp_locale->number_format['thousands_sep'] : ',',
	'dp'  => isset( $wp_locale->number_format['decimal_point'] ) ? $wp_locale->number_format['decimal_point'] : '.',
);

$uid  = 'wsc-' . substr( md5( wp_json_encode( array( $atts, count( $items ) ) ) . wp_rand() ), 0, 6 );
$data = array(
	'top'     => $top,
	'money'   => $fmt,
	'price'   => $show_price,
	'api'     => $selling ? esc_url_raw( rest_url( 'fw-shop/v1/' ) ) : '',
	'ajax'    => esc_url_raw( admin_url( 'admin-ajax.php' ) ),
	'cart'    => class_exists( 'FW_Shop_Cart' ) ? esc_url_raw( FW_Shop_Cart::url() ) : '',
	'after'   => $pick( 'after_add', array( 'stay', 'cart' ), 'stay' ),
	'editor'  => $editor,
	/* translators: 1: product name, 2: grams, 3: price */
	'sAdded'  => __( '%1$s is on the scale.', 'fw' ),
	/* translators: 1: product name */
	'sOff'    => __( '%1$s taken off.', 'fw' ),
	'sClear'  => __( 'The scale is empty.', 'fw' ),
	/* translators: 1: grams, 2: price */
	'sTotal'  => $show_price ? __( '%1$s grams, %2$s so far.', 'fw' ) : __( '%1$s grams so far.', 'fw' ),
	'failed'  => __( 'The pile could not be added. Please try again.', 'fw' ),
	'done'    => __( 'The pile is in your cart.', 'fw' ),
	'view'    => __( 'View cart', 'fw' ),
);

/* ------------------------------------------------------------------ The dial */

$ticks = '';
$kg    = $top >= 1000;
for ( $i = 0; $i <= 25; $i++ ) {
	$a   = deg2rad( -150 + $i * 12 );
	$big = 0 === $i % 5;
	$r1  = $big ? 80 : 88;
	$ticks .= sprintf(
		'<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke-width="%s"/>',
		210 + sin( $a ) * $r1, 230 - cos( $a ) * $r1, 210 + sin( $a ) * 96, 230 - cos( $a ) * 96, $big ? '3.5' : '2'
	);
	if ( $big ) {
		$val    = $top * $i / 25;
		$label  = $kg ? rtrim( rtrim( number_format( $val / 1000, 2, '.', '' ), '0' ), '.' ) : (string) round( $val );
		$ticks .= sprintf( '<text x="%.1f" y="%.1f" class="sc-wsc__num">%s</text>', 210 + sin( $a ) * 63, 236 - cos( $a ) * 63, esc_html( $label ) );
	}
}

/* ------------------------------------------------------------------ Markup */

$style  = '';
$colour = function_exists( 'sc_color_to_css' ) ? sc_color_to_css( $atts['body_colour'] ?? '', '' ) : '';
if ( '' !== $colour ) {
	$style .= '--wsc-body:' . $colour . ';';
}
$upw_wrap  = function_exists( 'sc_build_wrapper_attr' ) ? (array) sc_build_wrapper_attr( $atts ) : array();
$upw_wcls  = isset( $upw_wrap['class'] ) && '' !== $upw_wrap['class'] ? ' ' . $upw_wrap['class'] : '';
$upw_wid   = isset( $upw_wrap['id'] ) ? (string) $upw_wrap['id'] : '';
$upw_wsty  = isset( $upw_wrap['style'] ) && '' !== $upw_wrap['style'] ? rtrim( $upw_wrap['style'], '; ' ) . ';' : '';
unset( $upw_wrap['class'], $upw_wrap['id'], $upw_wrap['style'] );
$upw_wrest = ( $upw_wrap && function_exists( 'fw_attr_to_html' ) ) ? ' ' . fw_attr_to_html( $upw_wrap ) : '';
?>
<div class="sc-wsc<?php echo esc_attr( $upw_wcls ); ?>" id="<?php echo esc_attr( '' !== $upw_wid ? $upw_wid : $uid ); ?>" style="<?php echo esc_attr( $upw_wsty . $style ); ?>"<?php echo $upw_wrest; // phpcs:ignore WordPress.Security.EscapeOutput -- built by fw_attr_to_html(). ?> data-wsc="<?php echo esc_attr( wp_json_encode( $data ) ); ?>">
	<div class="sc-wsc__controls">
		<ul class="sc-wsc__picker">
			<?php
			foreach ( $items as $i => $it ) :
				$weight = number_format_i18n( $it['g'] ) . ' g';
				$aria   = sprintf(
					/* translators: 1: product name, 2: weight, 3: price */
					$show_price ? __( 'Add %1$s, %2$s, %3$s', 'fw' ) : __( 'Add %1$s, %2$s', 'fw' ),
					$it['name'],
					$weight,
					wp_strip_all_tags( $it['money'] )
				);
				$thumb  = $it['thumb'] ? wp_get_attachment_image( $it['thumb'], 'thumbnail', false, array( 'class' => 'sc-wsc__thumb', 'alt' => '', 'loading' => 'lazy', 'decoding' => 'async', 'sizes' => '48px' ) ) : '';
				?>
				<li><button type="button" class="sc-wsc__pick<?php echo $thumb ? '' : ' sc-wsc__pick--text'; ?>" data-i="<?php echo (int) $i; ?>" aria-label="<?php echo esc_attr( $aria ); ?>"<?php echo $it['out'] ? ' disabled' : ''; ?>><?php echo $thumb; // phpcs:ignore WordPress.Security.EscapeOutput -- core image markup. ?><span class="sc-wsc__pick-text" aria-hidden="true"><b><?php echo esc_html( $it['name'] ); ?></b><span><?php echo esc_html( $weight ); ?><?php if ( $show_price ) : ?> &middot; <?php echo esc_html( wp_strip_all_tags( $it['money'] ) ); ?><?php endif; ?></span></span></button></li>
			<?php endforeach; ?>
		</ul>
		<div class="sc-wsc__tools">
			<?php if ( '' !== $add_label && $selling ) : ?><button type="button" class="sc-wsc__add btn btn-primary" disabled><?php echo esc_html( $add_label ); ?></button><?php endif; ?>
			<?php if ( '' !== $undo_label ) : ?><button type="button" class="sc-wsc__undo" disabled><?php echo esc_html( $undo_label ); ?></button><?php endif; ?>
			<?php if ( '' !== $clr_label ) : ?><button type="button" class="sc-wsc__clear" disabled><?php echo esc_html( $clr_label ); ?></button><?php endif; ?>
		</div>
		<p class="sc-wsc__result" role="status" aria-live="polite"></p>
	</div>
	<div class="sc-wsc__stage">
		<div class="sc-wsc__pile"><div class="sc-wsc__pile-in"></div><p class="sc-wsc__empty"><?php echo esc_html( $empty_text ); ?></p></div>
		<div class="sc-wsc__scale">
			<svg viewBox="0 0 420 380" aria-hidden="true" focusable="false">
				<path class="sc-wsc__plate" d="M58 0 H362 L350 14 Q348 18 340 18 H80 Q72 18 70 14 Z"/><path d="M62 2 H358" stroke="#fff" stroke-width="3" opacity=".6"/>
				<rect class="sc-wsc__dark" x="192" y="18" width="36" height="36" rx="4"/>
				<path class="sc-wsc__body" d="M60 70 Q60 52 82 52 H338 Q360 52 360 70 L392 352 Q394 372 372 372 H48 Q26 372 28 352 Z"/>
				<path d="M70 66 H350" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".18"/>
				<circle class="sc-wsc__dark" cx="210" cy="230" r="112"/>
				<circle class="sc-wsc__face" cx="210" cy="230" r="102"/>
				<g class="sc-wsc__ticks"><?php echo $ticks; // phpcs:ignore WordPress.Security.EscapeOutput -- numbers and escaped labels. ?></g>
				<?php if ( '' !== $dial ) : ?><text class="sc-wsc__brand" x="210" y="207"><?php echo esc_html( function_exists( 'mb_strtoupper' ) ? mb_strtoupper( $dial ) : strtoupper( $dial ) ); ?></text><?php endif; ?>
				<text class="sc-wsc__unit" x="210" y="318"><?php echo esc_html( $kg ? __( 'KILOGRAMS', 'fw' ) : __( 'GRAMS', 'fw' ) ); ?></text>
				<g class="sc-wsc__needle"><path class="sc-wsc__body" d="M206.5 246 L210 140 L213.5 246 Z"/><circle cx="210" cy="230" r="8" fill="#1b1816"/><circle cx="210" cy="230" r="3" fill="#f3b528"/></g>
				<circle cx="210" cy="230" r="102" fill="none" stroke="#fff" stroke-width="10" opacity=".25"/>
				<rect x="62" y="370" width="54" height="10" rx="4" fill="#1b1816"/><rect x="304" y="370" width="54" height="10" rx="4" fill="#1b1816"/>
			</svg>
		</div>
		<div class="sc-wsc__readout" aria-hidden="true">
			<div class="sc-wsc__grams"><b>0</b><span><?php esc_html_e( 'grams', 'fw' ); ?></span></div>
			<?php if ( $show_price ) : ?><div class="sc-wsc__total"><b><?php echo esc_html( wp_strip_all_tags( call_user_func( $money, 0 ) ) ); ?></b><span><?php esc_html_e( 'so far', 'fw' ); ?></span></div><?php endif; ?>
		</div>
	</div>
	<script type="application/json" class="sc-wsc__data"><?php echo wp_json_encode( array_map( function ( $it ) { unset( $it['thumb'] ); $it['money'] = wp_strip_all_tags( $it['money'] ); return $it; }, $items ), JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE ); ?></script>
</div>
