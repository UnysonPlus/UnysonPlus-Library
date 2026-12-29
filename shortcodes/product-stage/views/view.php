<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Product Stage — frontend render.
 *
 * The first product is printed whole (its picture, words, price and button, the word behind it and the glow), so the
 * first paint needs no script and the picture can be the page's main one. Every product's data rides in data-pst for
 * the script, which builds the garnish, swaps on a pick, auto-advances and talks to the Shop. A Shop product is found
 * by its SKU (or its id), so a template imported into another site still finds it; its price and its "can it be
 * bought" come from the Shop. Without JavaScript, in the page builder and the Live Editor, the first product stands still.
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
	return 'yes' === ( isset( $atts[ $k ] ) && '' !== $atts[ $k ] ? (string) $atts[ $k ] : $def );
};
$hue = function ( $v, $def ) {
	$v = trim( (string) $v );
	return preg_match( '/^(#[0-9a-fA-F]{3,8}|rgba?\([0-9.,\s%]+\)|hsla?\([0-9.,\s%deg]+\))$/', $v ) ? $v : $def;
};
$pic = function ( $p ) {
	$p   = is_array( $p ) ? $p : array();
	$id  = (int) ( $p['attachment_id'] ?? 0 );
	$url = ! empty( $p['url'] ) ? esc_url_raw( $p['url'] ) : '';
	if ( $id && ! $url ) {
		$url = (string) wp_get_attachment_url( $id );
	}
	return array( $id, $url );
};
$href = function ( $link ) {
	$link = trim( (string) $link );
	if ( '' === $link ) {
		return '';
	}
	return 0 === strpos( $link, '#' ) ? '#' . sanitize_html_class( substr( $link, 1 ) ) : esc_url( $link );
};
$editor = function_exists( 'fw_is_editor_context' ) && fw_is_editor_context();
$kses   = array( 'del' => array(), 'ins' => array(), 'span' => array( 'class' => true ), 'em' => array(), 'strong' => array(), 'br' => array() );

/* ------------------------------------------------------------------ The Shop (optional) */

$shop_on = class_exists( 'FW_Shop_Products' ) && class_exists( 'FW_Shop_Render' );
$selling = $shop_on && class_exists( 'FW_Shop_Settings' ) && FW_Shop_Settings::selling();
$shop    = function ( $ref ) use ( $shop_on ) {
	$ref = trim( (string) $ref );
	if ( ! $shop_on || '' === $ref ) {
		return array( null, null );
	}
	$p = null;
	$v = null;
	if ( class_exists( 'FW_Shop_Variants' ) ) {
		$row = FW_Shop_Variants::by_sku( $ref );
		if ( $row ) {
			$p = FW_Shop_Products::get( (int) $row['product_id'] );
			foreach ( $p ? $p['variants'] : array() as $x ) {
				if ( (int) $x['id'] === (int) $row['id'] ) {
					$v = $x;
				}
			}
		}
	}
	if ( ! $p && ctype_digit( $ref ) ) {
		$p = FW_Shop_Products::get( (int) $ref );
		$v = $p ? FW_Shop_Products::default_variant( $p ) : null;
	}
	return ( $p && 'publish' === $p['status'] ) ? array( $p, $v ) : array( null, null );
};

/* ------------------------------------------------------------------ The products */

$over_all = trim( (string) ( $atts['overline'] ?? '' ) );
$items    = array();
$any_shop = false;
foreach ( (array) ( $atts['items'] ?? array() ) as $it ) {
	if ( ! is_array( $it ) ) {
		continue;
	}
	list( $id, $url ) = $pic( $it['image'] ?? null );
	if ( ! $id && '' === $url ) {
		continue;
	}
	list( $p, $v ) = $shop( $it['shop'] ?? '' );
	$name  = trim( (string) ( $it['name'] ?? '' ) );
	$name2 = trim( (string) ( $it['name_2'] ?? '' ) );
	if ( '' === $name && $p ) {
		$name = html_entity_decode( $p['title'], ENT_QUOTES, 'UTF-8' );
	}
	$alt = trim( (string) ( $it['alt'] ?? '' ) );
	if ( '' === $alt && $id ) {
		$alt = trim( (string) get_post_meta( $id, '_wp_attachment_image_alt', true ) );
	}
	if ( '' === $alt ) {
		$alt = trim( $name . ' ' . $name2 );
	}
	$price = trim( (string) ( $it['price'] ?? '' ) );
	$price = '' !== $price ? esc_html( $price ) : ( $p ? FW_Shop_Render::price_html( $p, $v ) : '' );
	$buy   = $p && $v && $selling && FW_Shop_Catalog_Mode::shows_price( $p ) && empty( $p['price_hidden'] ) && 'out' !== $v['status'];
	$link  = $href( $it['btn_link'] ?? '' );
	$label = trim( (string) ( $it['btn_text'] ?? '' ) );
	if ( '' !== $link ) {
		$buy = false; // a link of its own wins over the cart
	} elseif ( $p ) {
		$link = esc_url( $p['url'] );
	}
	if ( '' === $label && $p ) {
		$label = $buy ? __( 'Add to cart', 'fw' ) : __( 'See it', 'fw' );
	}
	$any_shop = $any_shop || $buy;
	$garnish  = array();
	foreach ( array( 1, 2, 3, 4 ) as $g ) {
		list( $gid, $gurl ) = $pic( $it[ 'garnish_' . $g ] ?? null );
		if ( $gid ) {
			$small = wp_get_attachment_image_url( $gid, 'medium_large' );
			$gurl  = $small ? $small : $gurl;
		}
		if ( '' !== $gurl ) {
			$garnish[] = esc_url_raw( $gurl );
		}
	}
	$w = 0;
	$h = 0;
	if ( $id ) {
		$meta = wp_get_attachment_metadata( $id );
		$w    = (int) ( $meta['width'] ?? 0 );
		$h    = (int) ( $meta['height'] ?? 0 );
	}
	$thumb  = $id ? wp_get_attachment_image_url( $id, 'medium' ) : '';
	$note   = trim( (string) ( $it['pick_note'] ?? '' ) );
	$colour = $hue( $it['colour'] ?? '', '#e2621b' );
	$word   = trim( (string) ( $it['word'] ?? '' ) );
	$over   = trim( (string) ( $it['overline'] ?? '' ) );
	$items[] = array(
		'id'      => $id,
		'src'     => esc_url_raw( $url ),
		'srcset'  => $id ? (string) wp_get_attachment_image_srcset( $id, 'full' ) : '',
		'w'       => $w,
		'h'       => $h,
		'thumb'   => esc_url_raw( $thumb ? $thumb : $url ),
		'alt'     => $alt,
		'over'    => '' !== $over ? $over : $over_all,
		'name'    => $name,
		'name2'   => $name2,
		'pick'    => '' !== trim( (string) ( $it['pick_label'] ?? '' ) ) ? trim( (string) $it['pick_label'] ) : trim( $name . ' ' . $name2 ),
		'note'    => '' !== $note ? esc_html( $note ) : $price,
		'text'    => trim( (string) ( $it['text'] ?? '' ) ),
		'price'   => wp_kses( $price, $kses ),
		'label'   => $label,
		'link'    => $link,
		'buy'     => $buy,
		'variant' => $buy ? (int) $v['id'] : 0,
		'c'       => $colour,
		'deep'    => $hue( $it['deep'] ?? '', '' ),
		'word'    => '' !== $word ? $word : trim( $name ),
		'g'       => $garnish,
	);
}

if ( ! $items ) {
	if ( $editor ) {
		echo '<div class="sc-pst__empty">' . esc_html__( 'Product Stage: add a product with its picture in the settings.', 'fw' ) . '</div>';
	}
	return;
}
if ( $any_shop || ( $editor && $shop_on ) ) {
	FW_Shop_Render::assets(); // the shop's own script keeps every cart count on the page right
}

/* ------------------------------------------------------------------ Garnish places */

$slots = $pick( 'slots', array( 'around', 'few', 'custom', 'none' ), 'around' );
$own   = array();
if ( 'custom' === $slots ) {
	foreach ( preg_split( '/\r?\n/', (string) ( $atts['slots_custom'] ?? '' ) ) as $line ) {
		$n = array_map( 'floatval', array_filter( array_map( 'trim', explode( ',', $line ) ), 'is_numeric' ) );
		if ( count( $n ) >= 3 && count( $own ) < 8 ) {
			$own[] = array(
				max( -1, min( 1, $n[0] ) ),
				max( -1, min( 1, $n[1] ) ),
				max( 0.05, min( 0.4, $n[2] ) ),
				(int) max( 1, min( 4, $n[3] ?? 1 ) ),
				max( 0, min( 1, $n[4] ?? 0.5 ) ),
				! empty( $n[5] ) ? 1 : 0,
				! empty( $n[6] ) ? 1 : 0,
			);
		}
	}
	if ( ! $own ) {
		$slots = 'around';
	}
}

$n      = count( $items );
$first  = $items[0];
$uid    = 'pst-' . substr( md5( wp_json_encode( array( $atts, $n ) ) . wp_rand() ), 0, 6 );
$layout = $pick( 'layout', array( 'right', 'left', 'under' ), 'right' );
$tag    = $pick( 'name_tag', array( 'h1', 'h2', 'h3', 'p' ), 'h1' );
$auto   = (int) $num( 'auto', 7, 0, 20 );
$speed  = (int) $num( 'word_speed', 40, 0, 120 );
$brand  = trim( (string) ( $atts['label_text'] ?? '' ) );
$word   = $yes( 'word_on' );

$data = array(
	'items'  => $items,
	'slots'  => 'custom' === $slots ? $own : $slots,
	'gsize'  => $num( 'garnish_size', 100, 50, 150 ) / 100,
	'auto'   => $auto,
	'drift'  => $yes( 'drift' ),
	'accent' => $yes( 'accent', 'no' ),
	'brand'  => '' !== $brand,
	'editor' => $editor,
	'api'    => $any_shop ? esc_url_raw( rest_url( 'fw-shop/v1/' ) ) : '',
	'ajax'   => esc_url_raw( admin_url( 'admin-ajax.php' ) ),
	'failed' => __( 'That could not be added. Please try again.', 'fw' ),
	'added'  => __( 'Added to the cart.', 'fw' ),
);

$classes = array( 'sc-pst', 'sc-pst--' . $layout );
if ( 'auto' !== $pick( 'height', array( 'screen', 'auto' ), 'screen' ) ) {
	$classes[] = 'sc-pst--screen';
}
if ( $yes( 'entrance' ) && ! $editor ) {
	$classes[] = 'sc-pst--in';
}
if ( ! $yes( 'bob' ) ) {
	$classes[] = 'sc-pst--calm';
}
$classes[] = 'sc-pst--font-' . $pick( 'word_font', array( 'heading', 'serif', 'same' ), 'heading' );
if ( $editor ) {
	$classes[] = 'is-pst-still';
}

$style  = '--pst-c:' . $first['c'] . ';' . ( '' !== $first['deep'] ? '--pst-deep:' . $first['deep'] . ';' : '' );
$style .= '--pst-bg:' . $hue( $atts['bg'] ?? '', '#14100d' ) . ';--pst-ink:' . $hue( $atts['ink'] ?? '', '#f4ecdd' ) . ';';
$style .= '--pst-glow:' . ( $num( 'glow', 55, 0, 100 ) / 100 ) . ';--pst-word-a:' . $num( 'word_alpha', 7.5, 2, 30 ) . '%;';
$style .= '--pst-size:' . (int) $num( 'size', 76, 40, 90 ) . ';--pst-top:' . (int) $num( 'top', 100, 0, 200 ) . 'px;';
$style .= '--pst-word-t:' . ( $speed ? $speed : 40 ) . 's;' . ( $speed ? '' : '--pst-word-play:paused;' );
$style .= '--pst-label-y:' . $num( 'label_y', 55, 5, 95 ) . '%;--pst-auto:' . max( 1, $auto ) . 's;';
if ( $first['w'] && $first['h'] ) {
	$style .= '--pst-ratio:' . round( $first['w'] / $first['h'], 4 ) . ';';
}

$btn_cls = array( 'btn', 'sc-pst__btn' );
foreach ( array( 'button_style', 'button_size' ) as $s ) {
	$c = function_exists( 'sc_sanitize_class' ) ? sc_sanitize_class( (string) ( $atts[ $s ] ?? '' ) ) : sanitize_html_class( (string) ( $atts[ $s ] ?? '' ) );
	if ( '' !== $c ) {
		$btn_cls[] = $c;
	} elseif ( 'button_style' === $s ) {
		$btn_cls[] = 'sc-pst__btn--own';
	}
}
$more_text = trim( (string) ( $atts['more_text'] ?? '' ) );
$more_link = $href( $atts['more_link'] ?? '' );
$picks_lbl = trim( (string) ( $atts['picks_label'] ?? '' ) );
$picks_lbl = '' !== $picks_lbl ? $picks_lbl : __( 'Choose a product', 'fw' );

// The first product's picture: an ordinary image, the page's main one (never lazy).
$img_attr = array( 'class' => 'sc-pst__img', 'alt' => $first['alt'], 'decoding' => 'async', 'loading' => 'eager', 'fetchpriority' => 'high', 'sizes' => '(max-width: 760px) 60vw, 34vw' );
$img      = $first['id'] && wp_attachment_is_image( $first['id'] )
	? wp_get_attachment_image( $first['id'], 'full', false, $img_attr )
	: '<img class="sc-pst__img" src="' . esc_url( $first['src'] ) . '" alt="' . esc_attr( $first['alt'] ) . '" decoding="async" fetchpriority="high">';

$upw_wrap  = function_exists( 'sc_build_wrapper_attr' ) ? (array) sc_build_wrapper_attr( $atts ) : array();
$upw_wcls  = isset( $upw_wrap['class'] ) && '' !== $upw_wrap['class'] ? ' ' . $upw_wrap['class'] : '';
$upw_wid   = isset( $upw_wrap['id'] ) ? (string) $upw_wrap['id'] : '';
$upw_wsty  = isset( $upw_wrap['style'] ) && '' !== $upw_wrap['style'] ? rtrim( $upw_wrap['style'], '; ' ) . ';' : '';
unset( $upw_wrap['class'], $upw_wrap['id'], $upw_wrap['style'] );
$upw_wrest = ( $upw_wrap && function_exists( 'fw_attr_to_html' ) ) ? ' ' . fw_attr_to_html( $upw_wrap ) : '';
$pad       = function ( $i ) {
	return str_pad( (string) $i, 2, '0', STR_PAD_LEFT );
};
?>
<?php if ( $data['accent'] ) : ?><style>:root{--stage-tint:<?php echo esc_html( $first['c'] ); ?>;--stage-tint-deep:<?php echo esc_html( '' !== $first['deep'] ? $first['deep'] : 'color-mix(in srgb,' . $first['c'] . ' 32%,#000)' ); ?>}</style><?php endif; ?>
<div<?php echo '' !== $upw_wid ? ' id="' . esc_attr( $upw_wid ) . '"' : ''; ?> class="<?php echo esc_attr( implode( ' ', $classes ) ); ?><?php echo esc_attr( $upw_wcls ); ?>" style="<?php echo esc_attr( $upw_wsty . $style ); ?>"<?php echo $upw_wrest; // phpcs:ignore WordPress.Security.EscapeOutput -- built by fw_attr_to_html(). ?> role="region" aria-label="<?php echo esc_attr( $picks_lbl ); ?>" data-pst="<?php echo esc_attr( wp_json_encode( $data ) ); ?>">
	<div class="sc-pst__glow" aria-hidden="true"></div>
	<?php if ( $word ) : ?>
	<div class="sc-pst__word" aria-hidden="true"><div class="sc-pst__track"><?php echo str_repeat( '<span>' . esc_html( $first['word'] ) . '</span>', 6 ); // phpcs:ignore WordPress.Security.EscapeOutput -- escaped inside. ?></div></div>
	<?php endif; ?>
	<div class="sc-pst__garnish" aria-hidden="true"></div>

	<div class="sc-pst__copy" id="<?php echo esc_attr( $uid ); ?>-panel" role="tabpanel" aria-live="polite">
		<p class="sc-pst__over sc-pst__swap"<?php echo '' === $first['over'] ? ' hidden' : ''; ?>><?php echo esc_html( $first['over'] ); ?></p>
		<<?php echo $tag; // phpcs:ignore WordPress.Security.EscapeOutput -- one of h1, h2, h3, p. ?> class="sc-pst__name sc-pst__swap"><span class="sc-pst__n1"><?php echo esc_html( $first['name'] ); ?></span> <em class="sc-pst__n2"<?php echo '' === $first['name2'] ? ' hidden' : ''; ?>><?php echo esc_html( $first['name2'] ); ?></em></<?php echo $tag; // phpcs:ignore WordPress.Security.EscapeOutput -- as above. ?>>
		<p class="sc-pst__text sc-pst__swap"<?php echo '' === $first['text'] ? ' hidden' : ''; ?>><?php echo esc_html( $first['text'] ); ?></p>
		<div class="sc-pst__buy sc-pst__swap">
			<span class="sc-pst__price"<?php echo '' === $first['price'] ? ' hidden' : ''; ?>><?php echo $first['price']; // phpcs:ignore WordPress.Security.EscapeOutput -- kses above. ?></span>
			<a class="<?php echo esc_attr( implode( ' ', $btn_cls ) ); ?>" href="<?php echo esc_attr( '' !== $first['link'] ? $first['link'] : '#' ); ?>"<?php echo '' === $first['label'] ? ' hidden' : ''; ?>><span class="btn__label"><?php echo esc_html( $first['label'] ); ?></span></a>
		</div>
		<?php if ( '' !== $more_text ) : ?><a class="sc-pst__more" href="<?php echo esc_attr( '' !== $more_link ? $more_link : '#' ); ?>"><?php echo esc_html( $more_text ); ?> <span aria-hidden="true">→</span></a><?php endif; ?>
		<p class="sc-pst__note screen-reader-text" role="status"></p>
	</div>

	<div class="sc-pst__stage">
		<div class="sc-pst__shadow" aria-hidden="true"></div>
		<div class="sc-pst__prod">
			<?php echo $img; // phpcs:ignore WordPress.Security.EscapeOutput -- core image markup. ?>
			<?php if ( '' !== $brand ) : ?><span class="sc-pst__label" aria-hidden="true"><b><?php echo esc_html( $brand ); ?></b><i>No. 1</i></span><?php endif; ?>
		</div>
	</div>

	<?php if ( $n > 1 ) : ?>
	<div class="sc-pst__picks" role="tablist" aria-label="<?php echo esc_attr( $picks_lbl ); ?>">
		<?php foreach ( $items as $i => $it ) : ?>
		<button type="button" class="sc-pst__pick" role="tab" aria-selected="<?php echo 0 === $i ? 'true' : 'false'; ?>" aria-controls="<?php echo esc_attr( $uid ); ?>-panel" tabindex="<?php echo 0 === $i ? '0' : '-1'; ?>" style="--pst-pc:<?php echo esc_attr( $it['c'] ); ?>">
			<span class="sc-pst__pimg"><img src="<?php echo esc_url( $it['thumb'] ); ?>" alt="" decoding="async"></span>
			<span class="sc-pst__ptext"><b><?php echo esc_html( $it['pick'] ); ?></b><?php if ( '' !== $it['note'] ) : ?><small><?php echo wp_kses( $it['note'], $kses ); ?></small><?php endif; ?></span>
			<span class="sc-pst__bar" aria-hidden="true"><i></i></span>
		</button>
		<?php endforeach; ?>
	</div>
	<?php if ( $yes( 'counter' ) ) : ?><p class="sc-pst__count" aria-hidden="true"><b><?php echo esc_html( $pad( 1 ) ); ?></b> / <?php echo esc_html( $pad( $n ) ); ?></p><?php endif; ?>
	<?php endif; ?>
</div>
<?php if ( ! $editor ) : ?><script>document.querySelectorAll('.sc-pst:not(.is-pst-still)').forEach(function(e){e.classList.add('is-pst-js');if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)e.classList.add('is-pst-still')})</script><?php endif; ?>
