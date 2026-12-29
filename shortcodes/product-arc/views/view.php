<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Product Arc — frontend render.
 *
 * Reads products from the Shop extension (FW_Shop_Products), prints them as a list of linked pictures (the board) and
 * a panel for the product in the middle: name, short description, option buttons, the price of the chosen variant and
 * the button. Every variant's finished price HTML comes from the Shop (FW_Shop_Render::price_html), in a JSON block,
 * so the script never works a price out. Without JavaScript, in the page builder and in the Live Editor the board is a
 * plain row of pictures that link to the products, and the panel shows the first product.
 *
 * @var array $atts
 */

$editor = function_exists( 'fw_is_editor_context' ) && fw_is_editor_context();

if ( ! class_exists( 'FW_Shop_Products' ) || ! class_exists( 'FW_Shop_Render' ) ) {
	if ( $editor ) {
		echo '<div class="sc-parc__empty">' . esc_html__( 'Product Arc needs the Shop extension. Switch it on in Extensions.', 'fw' ) . '</div>';
	}
	return;
}

$num = function ( $k, $def, $min, $max ) use ( $atts ) {
	$v = isset( $atts[ $k ] ) && is_numeric( $atts[ $k ] ) ? 0 + $atts[ $k ] : $def;
	return max( $min, min( $max, $v ) );
};
$pick = function ( $k, $list, $def ) use ( $atts ) {
	$v = isset( $atts[ $k ] ) ? (string) $atts[ $k ] : $def;
	return in_array( $v, $list, true ) ? $v : $def;
};
$yes = function ( $k, $def = 'yes' ) use ( $atts ) {
	return ( isset( $atts[ $k ] ) ? (string) $atts[ $k ] : $def ) === 'yes';
};

/* ------------------------------------------------------------------ Which products */

$source = $pick( 'source', array( 'featured', 'category', 'picked', 'all' ), 'featured' );
$count  = (int) $num( 'count', 7, 3, 24 );
$args   = array(
	'per_page' => $count,
	'orderby'  => $pick( 'orderby', array( 'menu', 'date', 'title', 'price', 'price-desc' ), 'menu' ),
	'in_stock' => $yes( 'in_stock', 'no' ),
);
if ( 'featured' === $source ) {
	$args['featured'] = true;
} elseif ( 'category' === $source ) {
	$args['category'] = array_map( 'intval', (array) ( $atts['categories'] ?? array() ) );
} elseif ( 'picked' === $source ) {
	$ids = array_filter( array_map( 'intval', (array) ( $atts['products'] ?? array() ) ) );
	if ( ! $ids ) {
		$ids = array( 0 );
	}
	$args['ids'] = $ids;
	unset( $args['orderby'] );
}
$query    = FW_Shop_Products::query( $args );
$products = array();
foreach ( $query->posts as $post ) {
	$p = FW_Shop_Products::get( $post->ID );
	if ( $p ) {
		$products[] = $p;
	}
}
if ( count( $products ) < 1 ) {
	if ( $editor ) {
		echo '<div class="sc-parc__empty">' . esc_html__( 'Product Arc: no products match. Add products in Shop > Products, or change what it shows.', 'fw' ) . '</div>';
	}
	return;
}

/* ------------------------------------------------------------------ What each product carries */

$selling = class_exists( 'FW_Shop_Settings' ) && FW_Shop_Settings::selling();
if ( $selling || $editor ) {
	FW_Shop_Render::assets(); // the shop's own script keeps every cart count on the page right
}
$label = trim( (string) ( $atts['button_label'] ?? '' ) );
$label = '' !== $label ? $label : __( 'Add to cart', 'fw' );
$see   = __( 'See it', 'fw' );

$items = array();
foreach ( $products as $p ) {
	$first = FW_Shop_Products::default_variant( $p );
	$vars  = array();
	foreach ( $p['variants'] as $v ) {
		if ( ! $v['enabled'] ) {
			continue;
		}
		$vars[] = array(
			'id'    => (int) $v['id'],
			'attrs' => (object) $v['attrs'],
			'price' => FW_Shop_Render::price_html( $p, $v ),
			'out'   => 'out' === $v['status'],
			'stock' => FW_Shop_Render::stock_label( $v, $p ),
		);
	}
	$opts = array();
	if ( $p['has_options'] ) {
		foreach ( $p['options'] as $o ) {
			$opts[] = array( 'name' => $o['name'], 'values' => array_values( $o['values'] ), 'style' => $o['style'], 'colors' => (object) $o['colors'] );
		}
	}
	$buy     = $selling && FW_Shop_Catalog_Mode::shows_price( $p ) && empty( $p['price_hidden'] );
	$items[] = array(
		'id'      => (int) $p['id'],
		'name'    => html_entity_decode( $p['title'], ENT_QUOTES, 'UTF-8' ),
		'url'     => $p['url'],
		'text'    => wp_strip_all_tags( $p['excerpt'] ),
		'options' => $opts,
		'first'   => $first ? (object) $first['attrs'] : new stdClass(),
		'vars'    => $vars,
		'buy'     => $buy,
		'image'   => (int) $p['image_id'],
	);
}

$n     = count( $items );
$start = 'first' === $pick( 'start', array( 'middle', 'first' ), 'middle' ) ? 0 : (int) floor( ( $n - 1 ) / 2 );
$uid   = 'parc-' . substr( md5( wp_json_encode( array( $atts, $n ) ) . wp_rand() ), 0, 6 );
$tag   = $pick( 'heading_tag', array( 'h2', 'h3', 'h4', 'p' ), 'h2' );
$size  = (int) $num( 'size', 320, 160, 520 );

/* ------------------------------------------------------------------ The panel for one product (also printed by the script) */

$options_html = function ( array $it ) use ( $uid ) {
	$html = '';
	foreach ( $it['options'] as $k => $o ) {
		$name   = $uid . '-' . $it['id'] . '-' . $k;
		$picked = (string) ( $it['first']->{$o['name']} ?? '' );
		$html  .= '<fieldset class="sc-parc__option"><legend class="sc-parc__legend">' . esc_html( $o['name'] ) . '</legend><div class="sc-parc__values">';
		foreach ( $o['values'] as $value ) {
			$color = 'swatch' === $o['style'] ? (string) ( $o['colors']->{$value} ?? '' ) : '';
			$html .= '<label class="sc-parc__choice' . ( '' !== $color ? ' sc-parc__choice--swatch' : '' ) . '"><input type="radio" name="' . esc_attr( $name ) . '" value="' . esc_attr( $value ) . '" data-opt="' . esc_attr( $o['name'] ) . '"' . checked( $picked, $value, false ) . '>';
			$html .= '' !== $color
				? '<span style="--parc-swatch:' . esc_attr( $color ) . '" title="' . esc_attr( $value ) . '"><span class="screen-reader-text">' . esc_html( $value ) . '</span></span>'
				: '<span>' . esc_html( $value ) . '</span>';
			$html .= '</label>';
		}
		$html .= '</div></fieldset>';
	}
	return $html;
};
$variant_of = function ( array $it ) {
	foreach ( $it['vars'] as $v ) {
		$ok = true;
		foreach ( $it['options'] as $o ) {
			if ( (string) ( $v['attrs']->{$o['name']} ?? '' ) !== (string) ( $it['first']->{$o['name']} ?? '' ) ) {
				$ok = false;
				break;
			}
		}
		if ( $ok ) {
			return $v;
		}
	}
	return $it['vars'] ? $it['vars'][0] : null;
};

$cur = $items[ $start ];
$var = $variant_of( $cur );

$data = array(
	'start'  => $start,
	'size'   => $size,
	'sizeM'  => (int) $num( 'size_phone', 230, 120, 340 ),
	'side'   => $num( 'side_scale', 62, 30, 100 ) / 100,
	'curve'  => $num( 'curve', 60, 0, 100 ) / 100,
	'sides'  => array( (int) $num( 'sides', 2, 0, 4 ), (int) $num( 'sides_tablet', 2, 0, 4 ), (int) $num( 'sides_phone', 1, 0, 3 ) ),
	'roll'   => $yes( 'roll' ),
	'intro'  => $pick( 'intro', array( 'burst', 'rise', 'none' ), 'burst' ),
	'fly'    => $yes( 'fly' ),
	'text'   => $yes( 'show_text' ),
	'opts'   => $yes( 'show_options' ),
	'price'  => $yes( 'show_price' ),
	'label'  => $label,
	'see'    => $see,
	'uid'    => $uid,
	'editor' => $editor,
	'api'    => $selling ? esc_url_raw( rest_url( 'fw-shop/v1/' ) ) : '',
	'ajax'   => esc_url_raw( admin_url( 'admin-ajax.php' ) ),
	'failed' => __( 'That could not be added. Please try again.', 'fw' ),
);

$classes = array( 'sc-parc' );
if ( ! $yes( 'shadow' ) ) {
	$classes[] = 'sc-parc--flat';
}
$style = '--parc-size:' . $size . 'px;';
$ball  = function_exists( 'sc_color_to_css' ) ? sc_color_to_css( $atts['ball_colour'] ?? '', '' ) : '';
if ( '' !== $ball ) {
	$style .= '--parc-ball:' . $ball . ';';
}
$prev = trim( (string) ( $atts['prev_label'] ?? '' ) );
$next = trim( (string) ( $atts['next_label'] ?? '' ) );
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
<div class="<?php echo esc_attr( implode( ' ', $classes ) ); ?><?php echo esc_attr( $upw_wcls ); ?>" id="<?php echo esc_attr( '' !== $upw_wid ? $upw_wid : $uid ); ?>" style="<?php echo esc_attr( $upw_wsty . $style ); ?>"<?php echo $upw_wrest; // phpcs:ignore WordPress.Security.EscapeOutput -- built by fw_attr_to_html(). ?> data-parc="<?php echo esc_attr( wp_json_encode( $data ) ); ?>">
	<div class="sc-parc__board" role="region" tabindex="0" aria-roledescription="carousel" aria-label="<?php esc_attr_e( 'Products. Use the left and right arrow keys to turn the board.', 'fw' ); ?>">
		<?php if ( $yes( 'path' ) ) : ?><i class="sc-parc__path" aria-hidden="true"></i><?php endif; ?>
		<i class="sc-parc__ball" aria-hidden="true"></i>
		<ul class="sc-parc__items">
			<?php
			foreach ( $items as $i => $it ) :
				$img = $it['image'] ? wp_get_attachment_image(
					$it['image'],
					'large',
					false,
					array(
						'class'    => 'sc-parc__img',
						'sizes'    => $size . 'px',
						'decoding' => 'async',
						'loading'  => $i === $start ? 'eager' : 'lazy',
					)
				) : '<span class="sc-parc__noimg"></span>';
				?>
				<li class="sc-parc__item<?php echo $i === $start ? ' is-current' : ''; ?>" data-i="<?php echo (int) $i; ?>"><a href="<?php echo esc_url( $it['url'] ); ?>" aria-label="<?php echo esc_attr( $it['name'] ); ?>"><?php echo $img; // phpcs:ignore WordPress.Security.EscapeOutput -- core image markup. ?></a></li>
			<?php endforeach; ?>
		</ul>
	</div>
	<div class="sc-parc__panel">
		<button class="sc-parc__nav sc-parc__nav--prev" type="button" hidden aria-label="<?php echo esc_attr( '' !== $prev ? $prev : __( 'Previous product', 'fw' ) ); ?>"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
		<button class="sc-parc__nav sc-parc__nav--next" type="button" hidden aria-label="<?php echo esc_attr( '' !== $next ? $next : __( 'Next product', 'fw' ) ); ?>"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
		<div class="sc-parc__info" aria-live="polite">
			<<?php echo esc_html( $tag ); ?> class="sc-parc__name"><a href="<?php echo esc_url( $cur['url'] ); ?>"><?php echo esc_html( $cur['name'] ); ?></a></<?php echo esc_html( $tag ); ?>>
			<?php if ( $data['text'] ) : ?><p class="sc-parc__text"><?php echo esc_html( $cur['text'] ); ?></p><?php endif; ?>
		</div>
		<div class="sc-parc__buy">
			<div class="sc-parc__options"><?php echo $data['opts'] ? $options_html( $cur ) : ''; // phpcs:ignore WordPress.Security.EscapeOutput -- escaped above. ?></div>
			<?php if ( $data['price'] ) : ?><p class="sc-parc__price"><?php echo $var ? wp_kses_post( $var['price'] ) : ''; ?></p><?php endif; ?>
			<?php if ( $cur['buy'] ) : ?>
				<button type="button" class="sc-parc__add btn btn-primary" hidden><?php echo esc_html( $label ); ?></button>
			<?php endif; ?>
			<a class="sc-parc__see btn btn-primary" href="<?php echo esc_url( $cur['url'] ); ?>"><?php echo esc_html( $see ); ?></a>
		</div>
		<p class="sc-parc__result" role="status" aria-live="polite"></p>
	</div>
	<script type="application/json" class="sc-parc__data"><?php echo wp_json_encode( $items, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE ); ?></script>
</div>
