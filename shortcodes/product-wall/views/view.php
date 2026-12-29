<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Product Wall — frontend render.
 *
 * The wall is printed whole: one link per product (to its page, so the wall works with no script), its picture and its
 * tag. The stage (the dialog a product opens in) is printed empty and filled by the script from data-pwl: every
 * product's pictures, words, options, variants and their finished price HTML (FW_Shop_Render::price_html). Adding to the
 * cart goes through the Shop's REST API (fw-shop/v1/cart/add), like Product Arc. No price is worked out here.
 *
 * @var array $atts
 */

$editor = function_exists( 'fw_is_editor_context' ) && fw_is_editor_context();
if ( ! class_exists( 'FW_Shop_Products' ) || ! class_exists( 'FW_Shop_Render' ) ) {
	if ( $editor ) {
		echo '<div class="sc-pwall__empty">' . esc_html__( 'Product Wall needs the Shop extension. Switch it on in Extensions.', 'fw' ) . '</div>';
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
	return 'yes' === ( isset( $atts[ $k ] ) && '' !== $atts[ $k ] ? (string) $atts[ $k ] : $def );
};
$hue = function ( $k ) use ( $atts ) {
	$v = $atts[ $k ] ?? '';
	if ( function_exists( 'sc_color_to_css' ) ) {
		return (string) sc_color_to_css( $v, '' );
	}
	$v = trim( (string) $v );
	return preg_match( '/^(#[0-9a-fA-F]{3,8}|rgba?\([0-9.,\s%]+\)|hsla?\([0-9.,\s%deg]+\))$/', $v ) ? $v : '';
};

/* ------------------------------------------------------------------ Which products */

$source = $pick( 'source', array( 'featured', 'category', 'picked', 'all' ), 'featured' );
$args   = array(
	'per_page' => (int) $num( 'count', 6, 2, 24 ),
	'orderby'  => $pick( 'orderby', array( 'menu', 'date', 'title', 'price', 'price-desc' ), 'menu' ),
);
if ( 'featured' === $source ) {
	$args['featured'] = true;
} elseif ( 'category' === $source ) {
	$args['category'] = array_map( 'intval', (array) ( $atts['categories'] ?? array() ) );
} elseif ( 'picked' === $source ) {
	$ids = array_filter( array_map( 'intval', (array) ( $atts['products'] ?? array() ) ) );
	$args['ids'] = $ids ? $ids : array( 0 );
	unset( $args['orderby'] );
}
$products = array();
foreach ( FW_Shop_Products::query( $args )->posts as $post ) {
	$p = FW_Shop_Products::get( $post->ID );
	if ( $p ) {
		$products[] = $p;
	}
}
if ( ! $products ) {
	if ( $editor ) {
		echo '<div class="sc-pwall__empty">' . esc_html__( 'Product Wall: no products match. Add products in Shop > Products, or change what it shows.', 'fw' ) . '</div>';
	}
	return;
}

$selling = class_exists( 'FW_Shop_Settings' ) && FW_Shop_Settings::selling();
if ( $selling || $editor ) {
	FW_Shop_Render::assets(); // the shop's own script keeps every cart count on the page right
}

/* ------------------------------------------------------------------ What each product carries */

$wall_src  = $pick( 'wall_image', array( 'featured', 'gallery' ), 'featured' );
$stage_src = $pick( 'stage_image', array( 'featured', 'gallery', 'second' ), 'featured' );
$pic_of    = function ( array $p, $which ) {
	$g = array_values( array_filter( array_map( 'intval', (array) ( $p['gallery'] ?? array() ) ) ) );
	if ( 'gallery' === $which && ! empty( $g[0] ) ) {
		return $g[0];
	}
	if ( 'second' === $which && ! empty( $g[1] ) ) {
		return $g[1];
	}
	return (int) $p['image_id'];
};
$kind_on = 'category' === $pick( 'kind', array( 'category', 'none' ), 'category' );
$spec_on = $yes( 'spec' );
$cols    = (int) $num( 'columns', 3, 1, 6 );

$items = array();
foreach ( $products as $p ) {
	$tid = $pic_of( $p, $wall_src );
	$sid = $pic_of( $p, $stage_src );
	if ( ! $tid && ! $sid ) {
		continue;
	}
	$tid  = $tid ? $tid : $sid;
	$sid  = $sid ? $sid : $tid;
	$smeta = wp_get_attachment_metadata( $sid );
	$vars = array();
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
	$first   = FW_Shop_Products::default_variant( $p );
	$excerpt = trim( (string) $p['excerpt'] );
	$alt     = trim( (string) get_post_meta( $tid, '_wp_attachment_image_alt', true ) );
	$items[] = array(
		'id'      => (int) $p['id'],
		'name'    => html_entity_decode( $p['title'], ENT_QUOTES, 'UTF-8' ),
		'url'     => $p['url'],
		'kind'    => $kind_on && ! empty( $p['categories'][0] ) ? $p['categories'][0]->name : '',
		'spec'    => $spec_on && '' !== $excerpt ? nl2br( wp_kses( $excerpt, array( 'br' => array(), 'em' => array(), 'strong' => array() ) ) ) : '',
		'price'   => FW_Shop_Render::price_html( $p ),
		'options' => $opts,
		'first'   => $first ? (object) $first['attrs'] : new stdClass(),
		'vars'    => $vars,
		'buy'     => $selling && FW_Shop_Catalog_Mode::shows_price( $p ) && empty( $p['price_hidden'] ),
		'tile'    => $tid,
		'alt'     => '' !== $alt ? $alt : html_entity_decode( $p['title'], ENT_QUOTES, 'UTF-8' ),
		'stage'   => array(
			'src'    => (string) wp_get_attachment_url( $sid ),
			'srcset' => (string) wp_get_attachment_image_srcset( $sid, 'full' ),
			'w'      => (int) ( $smeta['width'] ?? 0 ),
			'h'      => (int) ( $smeta['height'] ?? 0 ),
		),
	);
}
if ( ! $items ) {
	if ( $editor ) {
		echo '<div class="sc-pwall__empty">' . esc_html__( 'Product Wall: the products have no pictures yet.', 'fw' ) . '</div>';
	}
	return;
}

$n     = count( $items );
$uid   = 'pwl-' . substr( md5( wp_json_encode( array( $atts, $n ) ) . wp_rand() ), 0, 6 );
$label = trim( (string) ( $atts['button_label'] ?? '' ) );
$back  = trim( (string) ( $atts['back_label'] ?? '' ) );
$fly   = $pick( 'fly', array( 'picture', 'icon', 'none' ), 'picture' );
$icon  = '';
if ( 'icon' === $fly ) {
	$ic   = is_array( $atts['fly_icon'] ?? null ) ? $atts['fly_icon'] : array();
	$icon = ! empty( $ic['url'] ) ? esc_url_raw( $ic['url'] ) : ( ! empty( $ic['attachment_id'] ) ? (string) wp_get_attachment_url( (int) $ic['attachment_id'] ) : '' );
	if ( '' === $icon ) {
		$fly = 'picture';
	}
}
$data = array(
	'items'  => array_map( function ( $it ) {
		unset( $it['tile'] );
		return $it;
	}, $items ),
	'x'      => $num( 'stage_x', 33, 20, 80 ) / 100,
	'y'      => $num( 'stage_y', 50, 30, 70 ) / 100,
	'zoom'   => $num( 'stage_zoom', 106, 90, 160 ) / 100,
	'zoomM'  => $num( 'phone_zoom', 80, 60, 140 ) / 100,
	'ms'     => (int) $num( 'flight', 1100, 500, 2000 ),
	'fly'    => $fly,
	'icon'   => $icon,
	'label'  => '' !== $label ? $label : __( 'Add to cart', 'fw' ),
	'see'    => __( 'See it', 'fw' ),
	'added'  => __( 'Added', 'fw' ),
	'editor' => $editor,
	'api'    => $selling ? esc_url_raw( rest_url( 'fw-shop/v1/' ) ) : '',
	'ajax'   => esc_url_raw( admin_url( 'admin-ajax.php' ) ),
	'failed' => __( 'That could not be added. Please try again.', 'fw' ),
	'choose' => __( 'Choose an option first.', 'fw' ),
	'uid'    => $uid,
);

$classes = array( 'sc-pwall' );
if ( 'auto' !== $pick( 'height', array( 'screen', 'auto' ), 'screen' ) ) {
	$classes[] = 'sc-pwall--screen';
}
if ( $yes( 'entrance' ) && ! $editor ) {
	$classes[] = 'sc-pwall--in';
}
$tags = $pick( 'tags', array( 'always', 'hover', 'none' ), 'always' );
$classes[] = 'sc-pwall--tags-' . $tags;
if ( $yes( 'dim' ) ) {
	$classes[] = 'sc-pwall--dim';
}
if ( $editor ) {
	$classes[] = 'is-pwl-still';
}

$focus = trim( (string) ( $atts['focus'] ?? '' ) );
$focus = preg_match( '/^-?\d{1,3}(\.\d+)?%\s+-?\d{1,3}(\.\d+)?%$/', $focus ) ? $focus : '50% 50%';
$rows  = (int) ceil( $n / $cols );
$rowsm = (int) ceil( $n / (int) $num( 'columns_phone', 2, 1, 3 ) );
$vars  = '--pwl-cols:' . $cols . ';--pwl-cols-m:' . (int) $num( 'columns_phone', 2, 1, 3 ) . ';--pwl-rows:' . $rows . ';--pwl-rows-m:' . $rowsm . ';';
$vars .= '--pwl-gap:' . (int) $num( 'gap', 3, 0, 24 ) . 'px;--pwl-focus:' . $focus . ';';
$seam  = $hue( 'seam_colour' );
$vars .= '--pwl-seam:' . ( '' !== $seam ? $seam : '#050506' ) . ';';
$skin  = '';
foreach ( array( 'panel_bg' => '--pwl-panel', 'text_colour' => '--pwl-ink', 'accent' => '--pwl-accent' ) as $k => $var ) {
	$c = $hue( $k );
	if ( '' !== $c ) {
		$skin .= $var . ':' . $c . ';';
	}
}
$skin .= '--pwl-seam:' . ( '' !== $seam ? $seam : '#050506' ) . ';--pwl-focus:' . $focus . ';';

$btn_cls = array( 'btn', 'sc-pwall__add' );
$bs      = function_exists( 'sc_sanitize_class' ) ? sc_sanitize_class( (string) ( $atts['button_style'] ?? '' ) ) : sanitize_html_class( (string) ( $atts['button_style'] ?? '' ) );
$btn_cls[] = '' !== $bs ? $bs : 'sc-pwall__add--plain';
$name_tag = $pick( 'name_tag', array( 'h2', 'h3', 'p' ), 'h2' );
$ov_tag   = $pick( 'overlay_tag', array( 'h1', 'h2', 'p' ), 'h1' );
$overlay  = trim( (string) ( $atts['overlay'] ?? '' ) );
$logo     = is_array( $atts['overlay_logo'] ?? null ) ? $atts['overlay_logo'] : array();
$logo_url = ! empty( $logo['url'] ) ? esc_url( $logo['url'] ) : ( ! empty( $logo['attachment_id'] ) ? esc_url( (string) wp_get_attachment_url( (int) $logo['attachment_id'] ) ) : '' );
$hint     = trim( (string) ( $atts['hint'] ?? '' ) );
$details  = trim( (string) ( $atts['details'] ?? '' ) );
$see_up   = __( 'See it up close', 'fw' );

$upw_wrap  = function_exists( 'sc_build_wrapper_attr' ) ? (array) sc_build_wrapper_attr( $atts ) : array();
$upw_wcls  = isset( $upw_wrap['class'] ) && '' !== $upw_wrap['class'] ? ' ' . $upw_wrap['class'] : '';
$upw_wid   = isset( $upw_wrap['id'] ) ? (string) $upw_wrap['id'] : '';
$upw_wsty  = isset( $upw_wrap['style'] ) && '' !== $upw_wrap['style'] ? rtrim( $upw_wrap['style'], '; ' ) . ';' : '';
unset( $upw_wrap['class'], $upw_wrap['id'], $upw_wrap['style'] );
$upw_wrest = ( $upw_wrap && function_exists( 'fw_attr_to_html' ) ) ? ' ' . fw_attr_to_html( $upw_wrap ) : '';
$arrow     = function ( $d ) {
	return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="' . ( 'l' === $d ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7' ) . '"/></svg>';
};
?>
<div<?php echo '' !== $upw_wid ? ' id="' . esc_attr( $upw_wid ) . '"' : ''; ?> class="<?php echo esc_attr( implode( ' ', $classes ) ); ?><?php echo esc_attr( $upw_wcls ); ?>" style="<?php echo esc_attr( $upw_wsty . $vars ); ?>"<?php echo $upw_wrest; // phpcs:ignore WordPress.Security.EscapeOutput -- built by fw_attr_to_html(). ?> data-pwl="<?php echo esc_attr( wp_json_encode( $data ) ); ?>">
	<div class="sc-pwall__grid">
		<?php foreach ( $items as $i => $it ) : ?>
		<?php
		$price_txt = trim( wp_strip_all_tags( $it['price'] ) );
		$img       = wp_get_attachment_image(
			$it['tile'],
			'large',
			false,
			array(
				'class'         => 'sc-pwall__img',
				'alt'           => $it['alt'],
				'sizes'         => '(max-width: 760px) ' . round( 100 / max( 1, (int) $num( 'columns_phone', 2, 1, 3 ) ) ) . 'vw, ' . round( 100 / $cols ) . 'vw',
				'loading'       => $i < $cols ? 'eager' : 'lazy',
				'fetchpriority' => $i < $cols ? 'high' : 'auto',
				'decoding'      => 'async',
			)
		);
		?>
		<a class="sc-pwall__tile" href="<?php echo esc_url( $it['url'] ); ?>" data-i="<?php echo (int) $i; ?>" aria-label="<?php echo esc_attr( $it['name'] . ( '' !== $price_txt ? ', ' . $price_txt : '' ) . '. ' . $see_up ); ?>">
			<?php echo $img; // phpcs:ignore WordPress.Security.EscapeOutput -- core image markup. ?>
			<?php if ( 'none' !== $tags ) : ?><span class="sc-pwall__tag" aria-hidden="true"><b><?php echo esc_html( $it['name'] ); ?></b><?php echo esc_html( $price_txt ); ?></span><?php endif; ?>
		</a>
		<?php endforeach; ?>
	</div>
	<?php if ( '' !== $overlay || '' !== $logo_url ) : ?>
	<div class="sc-pwall__mark">
		<?php if ( '' !== $logo_url ) : ?><img class="sc-pwall__logo" src="<?php echo esc_url( $logo_url ); ?>" alt="" decoding="async"><?php endif; ?>
		<?php if ( '' !== $overlay ) : ?><<?php echo $ov_tag; // phpcs:ignore WordPress.Security.EscapeOutput -- one of h1, h2, p. ?> class="sc-pwall__words"><?php echo esc_html( $overlay ); ?></<?php echo $ov_tag; // phpcs:ignore WordPress.Security.EscapeOutput -- as above. ?>><?php endif; ?>
	</div>
	<?php endif; ?>
	<?php if ( '' !== $hint ) : ?><p class="sc-pwall__hint"><?php echo esc_html( $hint ); ?></p><?php endif; ?>

	<?php if ( ! $editor ) : ?>
	<div class="sc-pwall__stage<?php echo $yes( 'over_header', 'no' ) ? ' sc-pwall__stage--top' : ''; ?><?php echo $data['x'] > 0.5 ? ' sc-pwall__stage--left' : ''; ?><?php echo '' !== $hue( 'panel_bg' ) ? ' sc-pwall__stage--boxed' : ''; ?>" id="<?php echo esc_attr( $uid ); ?>" role="dialog" aria-modal="true" aria-label="" style="<?php echo esc_attr( $skin ); ?>" hidden>
		<div class="sc-pwall__box"></div>
		<div class="sc-pwall__shade" aria-hidden="true"></div>
		<div class="sc-pwall__panel">
			<p class="sc-pwall__kind"></p>
			<<?php echo $name_tag; // phpcs:ignore WordPress.Security.EscapeOutput -- one of h2, h3, p. ?> class="sc-pwall__name"></<?php echo $name_tag; // phpcs:ignore WordPress.Security.EscapeOutput -- as above. ?>>
			<p class="sc-pwall__price"></p>
			<p class="sc-pwall__spec"></p>
			<div class="sc-pwall__opts"></div>
			<div class="sc-pwall__buy">
				<button type="button" class="<?php echo esc_attr( implode( ' ', $btn_cls ) ); ?>"><?php echo esc_html( $data['label'] ); ?></button>
				<a class="btn sc-pwall__see <?php echo esc_attr( '' !== $bs ? $bs : 'sc-pwall__add--plain' ); ?>" hidden><?php echo esc_html( $data['see'] ); ?></a>
			</div>
			<?php if ( '' !== $details ) : ?><a class="sc-pwall__details"><?php echo esc_html( $details ); ?> <span aria-hidden="true">→</span></a><?php endif; ?>
			<p class="sc-pwall__note" role="status"></p>
		</div>
		<div class="sc-pwall__nav">
			<button type="button" class="sc-pwall__back"><?php echo $arrow( 'l' ); // phpcs:ignore WordPress.Security.EscapeOutput -- fixed markup. ?><span><?php echo esc_html( '' !== $back ? $back : __( 'Back to the wall', 'fw' ) ); ?></span></button>
			<?php if ( $yes( 'counter' ) && $n > 1 ) : ?><span class="sc-pwall__count" aria-hidden="true"></span><?php endif; ?>
			<?php if ( $n > 1 ) : ?>
			<div class="sc-pwall__arrows">
				<button type="button" class="sc-pwall__prev" aria-label="<?php esc_attr_e( 'Previous', 'fw' ); ?>"><?php echo $arrow( 'l' ); // phpcs:ignore WordPress.Security.EscapeOutput -- fixed markup. ?></button>
				<button type="button" class="sc-pwall__next" aria-label="<?php esc_attr_e( 'Next', 'fw' ); ?>"><?php echo $arrow( 'r' ); // phpcs:ignore WordPress.Security.EscapeOutput -- fixed markup. ?></button>
			</div>
			<?php endif; ?>
		</div>
	</div>
	<?php endif; ?>
</div>
<?php if ( ! $editor ) : ?><script>document.querySelectorAll('.sc-pwall:not(.is-pwl-still)').forEach(function(e){e.classList.add('is-pwl-js');if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)e.classList.add('is-pwl-still')})</script><?php endif; ?>
