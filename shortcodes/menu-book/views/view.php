<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Menu Book — frontend render.
 *
 * Every page is printed here: one tab per Shop category (chosen, or every top-level category that has products, in
 * the order they were made), and per category a list of its products (name, short description, weight in grams,
 * the default variant's price, Add). The right page shows the photo of the line pointed at; the photos ride in each
 * line's data and load when first needed. The script turns the page (or fades it), keeps the photo with the pointer
 * and focus, adds to the cart through the Shop's REST API (fw-shop/v1/cart/add) and stamps the line. Without
 * JavaScript every category's page is shown, one under the other.
 *
 * @var array $atts
 */

$editor = function_exists( 'fw_is_editor_context' ) && fw_is_editor_context();
$note   = function ( $text ) use ( $editor ) {
	if ( ! $editor ) {
		return;
	}
	echo function_exists( 'sc_editor_notice' ) ? sc_editor_notice( $text ) : '<div class="sc-mbk__note">' . esc_html( $text ) . '</div>'; // phpcs:ignore WordPress.Security.EscapeOutput
};

if ( ! class_exists( 'FW_Shop_Products' ) || ! class_exists( 'FW_Shop_Settings' ) ) {
	$note( __( 'Menu Book needs the Shop extension. Switch it on in Extensions.', 'fw' ) );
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
$yes  = function ( $k ) use ( $atts ) {
	return 'no' !== ( $atts[ $k ] ?? 'yes' );
};
$word = function ( $k, $def ) use ( $atts ) {
	$v = trim( (string) ( $atts[ $k ] ?? '' ) );
	return '' !== $v ? $v : $def;
};

/* ------------------------------------------------------------------ The categories */

$tax    = FW_Shop_Products::CATEGORY;
$chosen = array_filter( array_map( 'intval', (array) ( $atts['categories'] ?? array() ) ) );
$terms  = array();
if ( $chosen ) {
	foreach ( $chosen as $tid ) {
		$t = get_term( $tid, $tax );
		if ( $t && ! is_wp_error( $t ) ) {
			$terms[] = $t;
		}
	}
} else {
	$got   = get_terms( array( 'taxonomy' => $tax, 'hide_empty' => true, 'parent' => 0, 'orderby' => 'term_id' ) );
	$terms = is_array( $got ) ? $got : array();
}
$terms = array_slice( $terms, 0, 8 );

$selling = FW_Shop_Settings::selling();
$unit    = (string) FW_Shop_Settings::get( 'weight_unit' );
$factor  = array( 'kg' => 1000, 'g' => 1, 'lb' => 453.59237, 'oz' => 28.349523125 );
$factor  = $factor[ $unit ] ?? 1;
$per     = (int) $num( 'per_page', 6, 1, 12 );

$pages = array();
foreach ( $terms as $t ) {
	$q     = FW_Shop_Products::query( array( 'category' => array( (int) $t->term_id ), 'per_page' => $per, 'orderby' => 'menu' ) );
	$lines = array();
	foreach ( $q->posts as $post ) {
		$p = FW_Shop_Products::get( $post->ID );
		if ( ! $p ) {
			continue;
		}
		$v      = FW_Shop_Products::default_variant( $p );
		$groups = class_exists( 'FW_Shop_Addons' ) && ! empty( $p['addons'] ) ? (array) FW_Shop_Addons::clean( $p['addons'] ) : array();
		$needs  = (bool) array_filter( $groups, function ( $g ) {
			return ! empty( $g['min'] );
		} );
		$shows  = ( ! class_exists( 'FW_Shop_Catalog_Mode' ) || FW_Shop_Catalog_Mode::shows_price( $p ) ) && empty( $p['price_hidden'] );
		$raw    = $v && null !== ( $v['weight'] ?? null ) && '' !== $v['weight'] ? $v['weight'] : $p['weight'];
		$img    = null;
		if ( $p['image_id'] ) {
			$src = wp_get_attachment_image_src( $p['image_id'], 'large' );
			if ( $src ) {
				$img = array( 'src' => $src[0], 'w' => (int) $src[1], 'h' => (int) $src[2], 'srcset' => (string) wp_get_attachment_image_srcset( $p['image_id'], 'large' ), 'alt' => (string) get_post_meta( $p['image_id'], '_wp_attachment_image_alt', true ) );
			}
		}
		$lines[] = array(
			'name'    => html_entity_decode( $p['title'], ENT_QUOTES, 'UTF-8' ),
			'url'     => $p['url'],
			'text'    => wp_strip_all_tags( $p['excerpt'] ),
			'g'       => is_numeric( $raw ) && (float) $raw > 0 ? (int) round( (float) $raw * $factor ) : 0,
			'price'   => $v && $shows ? wp_strip_all_tags( FW_Shop_Settings::money( (float) $v['current'] ) ) : '',
			'variant' => $v ? (int) $v['id'] : 0,
			'buy'     => $selling && $v && $shows && ! $needs && 'out' !== ( $v['status'] ?? '' ),
			'needs'   => $needs,
			'out'     => $v && 'out' === ( $v['status'] ?? '' ),
			'img'     => $img,
		);
	}
	if ( $lines ) {
		$pages[] = array( 'term' => $t, 'lines' => $lines );
	}
}

if ( ! $pages ) {
	$note( __( 'Menu Book: no products to show. Put products in categories in Shop > Products, or choose other categories.', 'fw' ) );
	return;
}
if ( $selling && class_exists( 'FW_Shop_Render' ) ) {
	FW_Shop_Render::assets(); // the shop's own script keeps every cart count and the header cart right
}

/* ------------------------------------------------------------------ Settings */

$n       = count( $pages );
$start   = 'last' === $pick( 'start', array( 'first', 'last' ), 'first' ) ? $n - 1 : 0;
$tag     = $pick( 'title_tag', array( 'h2', 'h3', 'h4', 'p' ), 'h3' );
$uid     = 'mbk-' . substr( md5( wp_json_encode( array( $atts, $n ) ) . wp_rand() ), 0, 6 );
$stamp   = $word( 'stamp_text', __( 'ADDED', 'fw' ) );
$choose  = $word( 'choose_label', __( 'Choose', 'fw' ) );
$data    = array(
	'start'  => $start,
	'turn'   => $yes( 'turn' ),
	'after'  => $pick( 'after_add', array( 'bump', 'open' ), 'bump' ),
	'api'    => $selling ? esc_url_raw( rest_url( 'fw-shop/v1/' ) ) : '',
	'ajax'   => esc_url_raw( admin_url( 'admin-ajax.php' ) ),
	'stamp'  => $stamp,
	/* translators: %s: product name */
	'added'  => __( '%s is in your cart.', 'fw' ),
	'failed' => __( 'That could not be added. Please try again.', 'fw' ),
	/* translators: %s: weight */
	'of'     => __( '%s of it', 'fw' ),
);

$css = array();
foreach ( array( 'paper_colour' => '--mbk-paper', 'ink_colour' => '--mbk-ink', 'accent' => '--mbk-accent', 'tab_colour' => '--mbk-tab' ) as $k => $var ) {
	$c = function_exists( 'sc_color_to_css' ) ? sc_color_to_css( $atts[ $k ] ?? '', '' ) : '';
	if ( '' !== $c ) {
		$css[] = $var . ':' . $c;
	}
}
$style = $css ? implode( ';', $css ) . ';' : '';

$upw_wrap  = function_exists( 'sc_build_wrapper_attr' ) ? (array) sc_build_wrapper_attr( $atts ) : array();
$upw_wcls  = isset( $upw_wrap['class'] ) && '' !== $upw_wrap['class'] ? ' ' . $upw_wrap['class'] : '';
$upw_wid   = isset( $upw_wrap['id'] ) ? (string) $upw_wrap['id'] : '';
$upw_wsty  = isset( $upw_wrap['style'] ) && '' !== $upw_wrap['style'] ? rtrim( $upw_wrap['style'], '; ' ) . ';' : '';
unset( $upw_wrap['class'], $upw_wrap['id'], $upw_wrap['style'] );
$upw_wrest = ( $upw_wrap && function_exists( 'fw_attr_to_html' ) ) ? ' ' . fw_attr_to_html( $upw_wrap ) : '';

$first     = $pages[ $start ]['lines'][0];
$first_img = null;
foreach ( $pages[ $start ]['lines'] as $l ) {
	if ( $l['img'] ) {
		$first     = $l;
		$first_img = $l['img'];
		break;
	}
}
?>
<div class="sc-mbk<?php echo esc_attr( $upw_wcls ); ?>" id="<?php echo esc_attr( '' !== $upw_wid ? $upw_wid : $uid ); ?>" style="<?php echo esc_attr( $upw_wsty . $style ); ?>"<?php echo $upw_wrest; // phpcs:ignore WordPress.Security.EscapeOutput -- built by fw_attr_to_html(). ?> data-mbk="<?php echo esc_attr( wp_json_encode( $data ) ); ?>">
	<?php if ( $n > 1 ) : ?>
	<div class="sc-mbk__tabs" role="tablist" aria-label="<?php esc_attr_e( 'Menu sections', 'fw' ); ?>" hidden>
		<?php foreach ( $pages as $i => $pg ) : ?>
			<button type="button" role="tab" class="sc-mbk__tab" id="<?php echo esc_attr( $uid . '-t' . $i ); ?>" aria-controls="<?php echo esc_attr( $uid . '-p' . $i ); ?>" aria-selected="<?php echo $i === $start ? 'true' : 'false'; ?>" tabindex="<?php echo $i === $start ? '0' : '-1'; ?>"><?php echo esc_html( $pg['term']->name ); ?></button>
		<?php endforeach; ?>
	</div>
	<?php endif; ?>
	<div class="sc-mbk__book">
		<div class="sc-mbk__page sc-mbk__page--l">
			<?php foreach ( $pages as $i => $pg ) : ?>
				<div class="sc-mbk__panel" id="<?php echo esc_attr( $uid . '-p' . $i ); ?>"<?php echo $n > 1 ? ' role="tabpanel" aria-labelledby="' . esc_attr( $uid . '-t' . $i ) . '"' : ''; ?> data-i="<?php echo (int) $i; ?>">
					<<?php echo esc_html( $tag ); ?> class="sc-mbk__title"><?php echo esc_html( $pg['term']->name ); ?></<?php echo esc_html( $tag ); ?>>
					<?php if ( '' !== trim( (string) $pg['term']->description ) ) : ?><p class="sc-mbk__sub"><?php echo esc_html( wp_strip_all_tags( $pg['term']->description ) ); ?></p><?php endif; ?>
					<ul class="sc-mbk__items">
						<?php
						foreach ( $pg['lines'] as $j => $l ) :
							$weight = $l['g'] ? number_format_i18n( $l['g'] ) . ' g' : '';
							$meta   = array_filter( array( $yes( 'show_weight' ) ? $weight : '', $yes( 'show_price' ) ? $l['price'] : '' ) );
							$info   = array( 'img' => $l['img'], 'name' => $l['name'], 'g' => $yes( 'show_weight' ) ? $weight : '' );
							?>
							<li class="sc-mbk__item<?php echo $l['out'] ? ' is-out' : ''; ?>" data-j="<?php echo (int) $j; ?>" data-line="<?php echo esc_attr( wp_json_encode( $info ) ); ?>">
								<span class="sc-mbk__name"><a class="sc-mbk__link" href="<?php echo esc_url( $l['url'] ); ?>"><b><?php echo esc_html( $l['name'] ); ?></b></a><?php if ( $yes( 'show_text' ) && '' !== $l['text'] ) : ?><span><?php echo esc_html( $l['text'] ); ?></span><?php endif; ?><span class="sc-mbk__stamp" aria-hidden="true"><?php echo esc_html( $stamp ); ?></span></span>
								<?php if ( $meta ) : ?><span class="sc-mbk__gp"><?php echo esc_html( $yes( 'show_weight' ) && $weight ? $weight : $l['price'] ); ?><?php if ( $yes( 'show_weight' ) && $weight && $yes( 'show_price' ) && '' !== $l['price'] ) : ?><em><?php echo esc_html( $l['price'] ); ?></em><?php endif; ?></span><?php endif; ?>
								<?php if ( $l['buy'] ) : ?>
									<button type="button" class="sc-mbk__add" data-variant="<?php echo (int) $l['variant']; ?>" aria-label="<?php echo esc_attr( sprintf( /* translators: %s: product name */ __( 'Add %s to the cart', 'fw' ), $l['name'] ) ); ?>"><span aria-hidden="true">+</span></button>
								<?php elseif ( $l['needs'] && $selling ) : ?>
									<a class="sc-mbk__choose" href="<?php echo esc_url( $l['url'] ); ?>"><?php echo esc_html( $choose ); ?></a>
								<?php endif; ?>
							</li>
						<?php endforeach; ?>
					</ul>
				</div>
			<?php endforeach; ?>
			<p class="sc-mbk__result" role="status" aria-live="polite"></p>
		</div>
		<i class="sc-mbk__spine" aria-hidden="true"></i>
		<div class="sc-mbk__page sc-mbk__page--r" aria-hidden="true">
			<figure class="sc-mbk__feature">
				<?php if ( $first_img ) : ?>
					<img class="sc-mbk__photo" src="<?php echo esc_url( $first_img['src'] ); ?>" srcset="<?php echo esc_attr( $first_img['srcset'] ); ?>" sizes="(max-width: 760px) 80vw, 420px" width="<?php echo (int) $first_img['w']; ?>" height="<?php echo (int) $first_img['h']; ?>" alt="" loading="lazy" decoding="async">
				<?php else : ?>
					<img class="sc-mbk__photo" alt="" hidden>
				<?php endif; ?>
				<figcaption class="sc-mbk__caption"><strong><?php echo esc_html( $first['name'] ); ?></strong><?php echo $first['g'] && $yes( 'show_weight' ) ? ' &middot; ' . esc_html( sprintf( $data['of'], number_format_i18n( $first['g'] ) . ' g' ) ) : ''; ?></figcaption>
			</figure>
		</div>
		<div class="sc-mbk__leaf" aria-hidden="true"><i></i><i></i></div>
	</div>
</div>
