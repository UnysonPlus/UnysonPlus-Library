<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Book Shelf — frontend render.
 *
 * The bookcase is printed whole: one shelf per Shop category, one book per product (its cover is the product picture,
 * its title a link to the product page, its price, and a + button), so it works and reads with no script. The script
 * turns each spine the colour of its cover's left edge, and on + pulls the book off, opens it to its first line and
 * drops it on the pile, a fixed tray it builds once per page. Adding goes through the Shop's REST API
 * (fw-shop/v1/cart/add), like Product Wall, so the header's cart count follows. No price is worked out here beyond
 * the pile's display total of the books added.
 *
 * @var array $atts
 */

$editor = function_exists( 'fw_is_editor_context' ) && fw_is_editor_context();
$note   = function ( $text ) use ( $editor ) {
	if ( $editor ) {
		echo function_exists( 'sc_editor_notice' ) ? sc_editor_notice( $text ) : '<div class="sc-bks__note">' . esc_html( $text ) . '</div>'; // phpcs:ignore WordPress.Security.EscapeOutput -- built escaped.
	}
};
if ( ! class_exists( 'FW_Shop_Products' ) || ! class_exists( 'FW_Shop_Render' ) ) {
	$note( __( 'Book Shelf needs the Shop extension. Switch it on in Extensions.', 'fw' ) );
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
$yes  = function ( $k, $def = 'yes' ) use ( $atts ) {
	return 'yes' === ( isset( $atts[ $k ] ) && '' !== $atts[ $k ] ? (string) $atts[ $k ] : $def );
};
$word = function ( $k, $def ) use ( $atts ) {
	$v = trim( (string) ( $atts[ $k ] ?? '' ) );
	return '' !== $v ? $v : $def;
};
$hue  = function ( $k ) use ( $atts ) {
	$v = $atts[ $k ] ?? '';
	if ( function_exists( 'sc_color_to_css' ) ) {
		return (string) sc_color_to_css( $v, '' );
	}
	$v = trim( (string) $v );
	return preg_match( '/^(#[0-9a-fA-F]{3,8}|rgba?\([0-9.,\s%]+\)|hsla?\([0-9.,\s%deg]+\))$/', $v ) ? $v : '';
};

/* ------------------------------------------------------------------ The shelves */

$tax     = FW_Shop_Products::CATEGORY;
$max_sh  = (int) $num( 'shelves', 4, 1, 12 );
$terms   = array();
if ( 'all' === $pick( 'source', array( 'category', 'all' ), 'category' ) ) {
	$got = get_terms( array( 'taxonomy' => $tax, 'hide_empty' => true, 'orderby' => 'name' ) );
	$terms = is_array( $got ) ? $got : array();
} else {
	foreach ( (array) ( $atts['categories'] ?? array() ) as $tid ) {
		$t = get_term( (int) $tid, $tax );
		if ( $t && ! is_wp_error( $t ) ) {
			$terms[] = $t;
		}
	}
	if ( ! $terms ) {
		$note( __( 'Book Shelf: choose the categories for the shelves (Books > Categories), or show every category.', 'fw' ) );
		return;
	}
}

$selling = class_exists( 'FW_Shop_Settings' ) && FW_Shop_Settings::selling();
if ( $selling || $editor ) {
	FW_Shop_Render::assets(); // the shop's own script keeps every cart count on the page right
}
$money   = array( 'FW_Shop_Settings', 'money' );
$a_min   = (int) $num( 'angle_min', 36, 10, 60 );
$a_max   = (int) $num( 'angle_max', 46, 10, 60 );
if ( $a_max < $a_min ) {
	list( $a_min, $a_max ) = array( $a_max, $a_min );
}
$per     = (int) $num( 'per_shelf', 12, 2, 30 );
$orderby = $pick( 'orderby', array( 'menu', 'date', 'title', 'price', 'price-desc' ), 'menu' );

// The first paragraph of the description, as plain text: the book's first line.
$first_line = function ( $content ) {
	$c = trim( strip_shortcodes( (string) $content ) );
	if ( '' === $c ) {
		return '';
	}
	$paras = preg_split( '/\n\s*\n|<\/p>|<br\s*\/?>\s*<br\s*\/?>/i', $c );
	foreach ( $paras as $p ) {
		$t = trim( preg_replace( '/\s+/', ' ', html_entity_decode( wp_strip_all_tags( $p ), ENT_QUOTES, 'UTF-8' ) ) );
		if ( '' !== $t ) {
			return function_exists( 'mb_strlen' ) && mb_strlen( $t ) > 240 ? rtrim( mb_substr( $t, 0, 236 ) ) . '…' : $t;
		}
	}
	return '';
};

$shelves = array();
$items   = array();
$skipped = array();
foreach ( $terms as $t ) {
	if ( count( $shelves ) >= $max_sh ) {
		break;
	}
	$q     = FW_Shop_Products::query( array( 'category' => array( (int) $t->term_id ), 'per_page' => $per, 'orderby' => $orderby ) );
	$books = array();
	foreach ( $q->posts as $post ) {
		$p = FW_Shop_Products::get( $post->ID );
		if ( ! $p || ! $p['image_id'] ) {
			if ( $p ) {
				$skipped[] = $p['title'];
			}
			continue;
		}
		$v      = FW_Shop_Products::default_variant( $p );
		$shows  = ( ! class_exists( 'FW_Shop_Catalog_Mode' ) || FW_Shop_Catalog_Mode::shows_price( $p ) ) && empty( $p['price_hidden'] );
		$groups = class_exists( 'FW_Shop_Addons' ) && ! empty( $p['addons'] ) ? (array) FW_Shop_Addons::clean( $p['addons'] ) : array();
		$needs  = (bool) array_filter( $groups, function ( $g ) {
			return ! empty( $g['min'] );
		} );
		$author = trim( preg_replace( '/\s+/', ' ', html_entity_decode( wp_strip_all_tags( (string) $p['excerpt'] ), ENT_QUOTES, 'UTF-8' ) ) );
		$title  = html_entity_decode( $p['title'], ENT_QUOTES, 'UTF-8' );
		$i      = count( $items );
		$items[] = array(
			'id'     => (int) $p['id'],
			'v'      => $v ? (int) $v['id'] : 0,
			'title'  => $title,
			'author' => $author,
			'line'   => $first_line( $p['content'] ),
			'price'  => $v ? (float) $v['current'] : 0,
			'buy'    => $selling && $shows && $v && ! $needs && 'out' !== $v['status'],
			'out'    => $v && 'out' === $v['status'],
		);
		$books[] = array(
			'i'     => $i,
			'p'     => $p,
			'title' => $title,
			'price' => $shows ? trim( wp_strip_all_tags( FW_Shop_Render::price_html( $p ) ) ) : '',
		);
	}
	if ( $books ) {
		$shelves[] = array( 'name' => $t->name, 'books' => $books );
	}
}
if ( ! $shelves ) {
	$note( __( 'Book Shelf: these categories have no products with a picture yet. Add products in Shop > Products.', 'fw' ) );
	return;
}

/* ------------------------------------------------------------------ Words and data for the script */

$code = class_exists( 'FW_Shop_Settings' ) ? FW_Shop_Settings::currency() : '';
global $wp_locale;
$fmt  = array(
	'sym' => class_exists( 'FW_Shop_Settings' ) ? ( FW_Shop_Settings::SYMBOLS[ $code ] ?? $code . ' ' ) : '',
	'dec' => class_exists( 'FW_Shop_Settings' ) ? (int) FW_Shop_Settings::decimals( $code ) : 2,
	'ts'  => isset( $wp_locale->number_format['thousands_sep'] ) ? $wp_locale->number_format['thousands_sep'] : ',',
	'dp'  => isset( $wp_locale->number_format['decimal_point'] ) ? $wp_locale->number_format['decimal_point'] : '.',
);
$look  = $pick( 'look', array( 'painted', 'walnut', 'black' ), 'painted' );
$spine = $hue( 'spine' );
$data  = array(
	'items'  => $items,
	'money'  => $fmt,
	'api'    => $selling ? esc_url_raw( rest_url( 'fw-shop/v1/' ) ) : '',
	'ajax'   => esc_url_raw( admin_url( 'admin-ajax.php' ) ),
	'cart'   => class_exists( 'FW_Shop_Cart' ) ? esc_url_raw( FW_Shop_Cart::url() ) : '',
	'editor' => $editor,
	'pile'   => $yes( 'pile' ),
	'show'   => $pick( 'pile_show', array( 'first', 'always' ), 'first' ),
	'open'   => $yes( 'open' ),
	'look'   => $look,
	'spine'  => '' !== $spine ? $spine : '#2f4a40',
	'w'      => array(
		'title'  => $word( 'pile_title', __( 'Your pile', 'fw' ) ),
		'empty'  => $word( 'pile_empty', __( 'Your pile starts here', 'fw' ) ),
		'hint'   => $word( 'pile_hint', __( 'Tap + on any book', 'fw' ) ),
		'link'   => $word( 'pile_link', __( 'View pile', 'fw' ) ),
		'note'   => trim( (string) ( $atts['pile_note'] ?? '' ) ),
		'first'  => $word( 'first_label', __( 'Chapter one', 'fw' ) ),
		'plate'  => $word( 'bookplate', get_bloginfo( 'name' ) ),
		'plate2' => trim( (string) ( $atts['bookplate_2'] ?? '' ) ),
		'none'   => __( 'Nothing yet', 'fw' ),
		/* translators: %d: number of books */
		'one'    => __( '%d book', 'fw' ),
		/* translators: %d: number of books */
		'many'   => __( '%d books', 'fw' ),
		/* translators: 1: book title, 2: "3 books", 3: total */
		'added'  => __( '%1$s added to your pile. %2$s, %3$s.', 'fw' ),
		'failed' => __( 'That book could not be added. Please try again.', 'fw' ),
	),
);

$classes = array( 'sc-bks', 'sc-bks--' . $look );
if ( $yes( 'entrance' ) && ! $editor ) {
	$classes[] = 'sc-bks--rise';
}
$vars  = '--bks-across:' . (int) $num( 'across', 12, 5, 18 ) . ';';
$vars .= '--bks-radius:' . (int) $num( 'radius', 14, 0, 40 ) . 'px;';
$vars .= '--bks-spine:' . $data['spine'] . ';';

$upw_wrap  = function_exists( 'sc_build_wrapper_attr' ) ? (array) sc_build_wrapper_attr( $atts ) : array();
$upw_wcls  = isset( $upw_wrap['class'] ) && '' !== $upw_wrap['class'] ? ' ' . $upw_wrap['class'] : '';
$upw_wid   = isset( $upw_wrap['id'] ) ? (string) $upw_wrap['id'] : '';
$upw_wsty  = isset( $upw_wrap['style'] ) && '' !== $upw_wrap['style'] ? rtrim( $upw_wrap['style'], '; ' ) . ';' : '';
unset( $upw_wrap['class'], $upw_wrap['id'], $upw_wrap['style'] );
$upw_wrest = ( $upw_wrap && function_exists( 'fw_attr_to_html' ) ) ? ' ' . fw_attr_to_html( $upw_wrap ) : '';
/* translators: %s: book title */
$add_aria = __( 'Add %s to your pile', 'fw' );
$angles   = array();
$span     = $a_max - $a_min;
foreach ( array( 0.6, 0, 1, 0.2, 0.8, 0.4, 0.9, 0.1 ) as $f ) {
	$angles[] = round( $a_min + $span * $f );
}
$n_book = 0;
?>
<div<?php echo '' !== $upw_wid ? ' id="' . esc_attr( $upw_wid ) . '"' : ''; ?> class="<?php echo esc_attr( implode( ' ', $classes ) ); ?><?php echo esc_attr( $upw_wcls ); ?>" style="<?php echo esc_attr( $upw_wsty . $vars ); ?>"<?php echo $upw_wrest; // phpcs:ignore WordPress.Security.EscapeOutput -- built by fw_attr_to_html(). ?> data-bks="<?php echo esc_attr( wp_json_encode( $data ) ); ?>">
	<div class="sc-bks__case">
		<?php if ( $yes( 'lights' ) ) : ?><span class="sc-bks__lamp sc-bks__lamp--1" aria-hidden="true"></span><span class="sc-bks__lamp sc-bks__lamp--2" aria-hidden="true"></span><span class="sc-bks__lamp sc-bks__lamp--3" aria-hidden="true"></span><?php endif; ?>
		<?php foreach ( $shelves as $si => $sh ) : ?>
		<div class="sc-bks__shelf" role="group" aria-label="<?php echo esc_attr( $sh['name'] ); ?>">
			<ul class="sc-bks__row">
				<?php foreach ( $sh['books'] as $bi => $b ) : ?>
				<?php
				$it  = $items[ $b['i'] ];
				$alt = trim( (string) get_post_meta( $b['p']['image_id'], '_wp_attachment_image_alt', true ) );
				$img = wp_get_attachment_image(
					$b['p']['image_id'],
					'medium',
					false,
					array(
						'class'    => 'sc-bks__img',
						'alt'      => '' !== $alt ? $alt : ( $b['title'] . ( '' !== $it['author'] ? ', ' . $it['author'] : '' ) ),
						'sizes'    => '150px',
						'loading'  => 0 === $si ? 'eager' : 'lazy',
						'decoding' => 'async',
					)
				);
				$ang  = $angles[ $n_book % count( $angles ) ];
				$sur  = '' !== $it['author'] ? preg_replace( '/^.*\s/u', '', $it['author'] ) : '';
				$rise = round( $si * 0.12 + $bi * 0.05, 2 );
				++$n_book;
				?>
				<li class="sc-bks__book" data-i="<?php echo (int) $b['i']; ?>" style="--ang:<?php echo (int) $ang; ?>deg;--rise:<?php echo esc_attr( (string) $rise ); ?>s">
					<a class="sc-bks__b3d" href="<?php echo esc_url( $b['p']['url'] ); ?>">
						<span class="sc-bks__cover"><?php echo $img; // phpcs:ignore WordPress.Security.EscapeOutput -- core image markup. ?></span>
						<span class="sc-bks__sp" aria-hidden="true"><span><?php echo esc_html( $b['title'] ); ?></span><?php if ( '' !== $sur ) : ?><small><?php echo esc_html( $sur ); ?></small><?php endif; ?></span>
						<span class="screen-reader-text sc-bks__sr"><?php echo esc_html( $b['title'] . ( '' !== $it['author'] ? ', ' . $it['author'] : '' ) . ( '' !== $b['price'] ? ', ' . $b['price'] : '' ) ); ?></span>
					</a>
					<span class="sc-bks__tag">
						<?php if ( '' !== $b['price'] ) : ?><span class="sc-bks__price" aria-hidden="true"><?php echo esc_html( $b['price'] ); ?></span><?php endif; ?>
						<?php if ( $it['buy'] ) : ?><button type="button" class="sc-bks__add" aria-label="<?php echo esc_attr( sprintf( $add_aria, $b['title'] ) ); ?>"><span aria-hidden="true">+</span></button><?php endif; ?>
					</span>
				</li>
				<?php endforeach; ?>
			</ul>
			<?php if ( $yes( 'labels' ) ) : ?><span class="sc-bks__label" aria-hidden="true"><?php echo esc_html( $sh['name'] ); ?></span><?php endif; ?>
		</div>
		<?php endforeach; ?>
	</div>
	<p class="sc-bks__live screen-reader-text" aria-live="polite"></p>
	<?php if ( $editor && $skipped ) : ?>
		<?php /* translators: %s: product names */ $note( sprintf( __( 'Left out because they have no picture: %s.', 'fw' ), implode( ', ', array_slice( $skipped, 0, 8 ) ) ) ); ?>
	<?php endif; ?>
</div>
