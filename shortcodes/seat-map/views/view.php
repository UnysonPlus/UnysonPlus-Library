<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Seat Map — frontend render.
 *
 * Prints the shell: the heading, the performance picker, the price key, an empty stage for the plan and the
 * summary bar. The plan of the first performance rides along in data-seats (FW_Shop_Seats::map(): bands, rows,
 * seats and whether each is free), so it draws at once; the script then reads it again over REST
 * (fw-shop/v1/seats, never cached) for what is taken now, and adds seats with POST fw-shop/v1/seats/add.
 * Without the script, each performance is a link to its own page, where the seats are a list to choose from.
 *
 * @var array $atts
 */

$editor = function_exists( 'fw_is_editor_context' ) && fw_is_editor_context();
if ( ! class_exists( 'FW_Shop_Seats' ) ) {
	if ( $editor ) {
		echo '<div class="sc-seats__empty">' . esc_html__( 'Seat Map needs the Shop extension 1.0.11 or later. Switch it on (or update it) in Extensions.', 'fw' ) . '</div>';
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

/* ------------------------------------------------------------------ Which performances */

$ids = array();
if ( 'category' === $pick( 'source', array( 'one', 'category' ), 'one' ) ) {
	$cats  = array_filter( array_map( 'intval', (array) ( $atts['categories'] ?? array() ) ) );
	$order = $pick( 'orderby', array( 'menu', 'title', 'date' ), 'menu' );
	$q     = array(
		'post_type'      => FW_Shop_Products::POST_TYPE,
		'post_status'    => 'publish',
		'posts_per_page' => 60,
		'fields'         => 'ids',
		'orderby'        => 'menu' === $order ? array( 'menu_order' => 'ASC', 'date' => 'ASC' ) : ( 'title' === $order ? 'title' : 'date' ),
		'order'          => 'title' === $order ? 'ASC' : ( 'date' === $order ? 'DESC' : 'ASC' ),
		'no_found_rows'  => true,
	);
	if ( $cats ) {
		$q['tax_query'] = array( array( 'taxonomy' => FW_Shop_Products::CATEGORY, 'field' => 'term_id', 'terms' => $cats ) ); // phpcs:ignore WordPress.DB.SlowDBQuery
	}
	$ids = get_posts( $q );
} else {
	$ids = array_slice( array_filter( array_map( 'intval', (array) ( $atts['products'] ?? array() ) ) ), 0, 1 );
}
$ids = array_values( array_filter( array_map( 'intval', $ids ), array( 'FW_Shop_Seats', 'is_seated' ) ) );

if ( ! $ids ) {
	if ( $editor ) {
		echo '<div class="sc-seats__empty">' . esc_html__( 'Seat Map: choose a performance, a Shop product whose Seating plan box is ticked.', 'fw' ) . '</div>';
	}
	return;
}

$shows = array();
foreach ( $ids as $id ) {
	// Shop 1.0.15+: a performance has a short label ("Fri 8 May, 7:30 pm") and belongs to a show; older Shops: the title.
	$nm      = method_exists( 'FW_Shop_Seats', 'names' ) ? FW_Shop_Seats::names( $id ) : null;
	$shows[] = array(
		'id'    => $id,
		'title' => $nm ? (string) $nm['label'] : html_entity_decode( get_the_title( $id ), ENT_QUOTES, 'UTF-8' ),
		'show'  => $nm ? (string) $nm['show'] : '',
		'url'   => get_permalink( $id ),
	);
}
$first = FW_Shop_Seats::map( $ids[0] );
if ( ! $first ) {
	return;
}

/* ------------------------------------------------------------------ Settings for the script */

$uid      = 'seats-' . substr( md5( wp_json_encode( $atts ) . $ids[0] ), 0, 8 );
$selling  = class_exists( 'FW_Shop_Settings' ) && FW_Shop_Settings::selling();
$label    = trim( (string) ( $atts['button_label'] ?? '' ) );
$heading  = trim( (string) ( $atts['heading'] ?? '' ) );
$h_tag    = $pick( 'heading_tag', array( 'h2', 'h3', 'p' ), 'h2' );
$sample   = '';
foreach ( $first['bands'] as $b ) {
	if ( '' !== $b['price_html'] ) {
		$sample = trim( wp_strip_all_tags( $b['price_html'] ) );
		break;
	}
}

$room = false;
$phone = $pick( 'room_phone', array( 'tap', 'show', 'none' ), 'tap' );
if ( $yes( 'room' ) && ! $editor ) {
	$bd   = $atts['room_backdrop'] ?? array();
	$room = array(
		'phone'    => $phone,
		'look'     => $pick( 'room_look', array( 'theatre', 'cinema', 'hall' ), 'theatre' ),
		'seats'    => $pick( 'room_seats', array( 'band', 'velvet' ), 'band' ),
		'light'    => $pick( 'room_light', array( 'lit', 'flat' ), 'lit' ),
		'chandelier' => $yes( 'room_chandelier' ),
		'boxes'    => $yes( 'room_boxes' ),
		'curve'    => (int) $num( 'room_curve', 60, 0, 100 ),
		'curtains' => $yes( 'room_curtains' ),
		'fly'      => $yes( 'room_fly' ),
		'finish'   => $pick( 'room_finish', array( 'simple', 'rich' ), 'simple' ),
		'view'     => $pick( 'room_view', array( 'close', 'house' ), 'close' ),
		'curtainStart' => $pick( 'room_curtain_start', array( 'part', 'closed' ), 'part' ),
		'plan'     => $pick( 'room_plan', array( 'below', 'button' ), 'below' ),
		'backdrop' => is_array( $bd ) && ! empty( $bd['url'] ) ? esc_url_raw( $bd['url'] ) : '',
		'colours'  => array(
			'wall'    => $hue( 'room_wall' ),
			'curtain' => $hue( 'room_curtain' ),
			'trim'    => $hue( 'room_trim' ),
			'seat'    => $hue( 'room_seat' ),
			'free'    => $hue( 'room_free' ),
			'pick'    => $hue( 'picked' ),
		),
	);
}

$data = array(
	'shows'    => $shows,
	'map'      => $first,
	'api'      => esc_url_raw( rest_url( 'fw-shop/v1/' ) ),
	'ajax'     => esc_url_raw( admin_url( 'admin-ajax.php' ) ),
	'cart'     => class_exists( 'FW_Shop_Cart' ) ? FW_Shop_Cart::url() : '',
	'selling'  => $selling,
	'editor'   => $editor,
	'shape'    => $pick( 'shape', array( 'chair', 'round' ), 'chair' ),
	'numbers'  => $yes( 'numbers', 'no' ),
	'best'     => $yes( 'best' ),
	'orphan'   => $yes( 'no_orphan' ),
	'refresh'  => (int) $num( 'refresh', 20, 10, 120 ),
	'heading'  => $heading,
	'money'    => $sample, // "$65.00": the number format of this shop, for the total
	'uid'      => $uid,
	'room'     => $room,
	't'        => array(
		'add'       => '' !== $label ? $label : __( 'Add to cart', 'fw' ),
		'adding'    => __( 'Adding…', 'fw' ),
		'added'     => __( 'Added to your cart.', 'fw' ),
		'view'      => __( 'View cart', 'fw' ),
		'see'       => __( 'See it', 'fw' ),
		'clear'     => __( 'Clear', 'fw' ),
		'none'      => __( 'Pick your seats on the plan.', 'fw' ),
		'seats'     => __( '%d seats', 'fw' ),
		'seat'      => __( '1 seat', 'fw' ),
		'total'     => __( 'Total', 'fw' ),
		'free'      => __( 'Free', 'fw' ),
		'taken'     => __( 'Taken', 'fw' ),
		'house'     => __( 'Not on sale', 'fw' ),
		'mine'      => __( 'In your cart', 'fw' ),
		'picked'    => __( 'Your pick', 'fw' ),
		'wheel'     => __( 'Wheelchair space', 'fw' ),
		'comp'      => __( 'Companion seat', 'fw' ),
		'restr'     => __( 'Restricted view', 'fw' ),
		'row'       => __( 'Row %s', 'fw' ),
		'limit'     => __( 'You can book up to %d seats for this performance.', 'fw' ),
		'gone'      => __( 'Seat %s was just taken, so it was taken out of your pick.', 'fw' ),
		'goneN'     => __( 'Seats %s were just taken, so they were taken out of your pick.', 'fw' ),
		'find'      => __( 'Find me', 'fw' ),
		'findBtn'   => __( 'Best seats', 'fw' ),
		'together'  => __( 'seats together', 'fw' ),
		'noRun'     => __( 'There are not %d free seats together any more. Pick them on the plan instead.', 'fw' ),
		'found'     => __( 'We picked %s for you.', 'fw' ),
		'standing'  => __( '%d left', 'fw' ),
		'soldOut'   => __( 'Sold out', 'fw' ),
		'failed'    => __( 'That could not be added. Please try again.', 'fw' ),
		'left'      => __( '%1$d of %2$d seats free', 'fw' ),
		'planLabel' => __( 'Seating plan for %s. Use the arrow keys to move between seats and Enter to pick one.', 'fw' ),
		'notSell'   => __( 'Booking opens soon.', 'fw' ),
		'viewFrom'  => __( 'The view from %s', 'fw' ),
		'roomLabel' => __( 'The room in 3D, with the stage and the seats in their price colours. The seating plan below lists every seat and is the way to pick them with a keyboard.', 'fw' ),
	),
);

$classes = array( 'sc-seats', 'sc-seats--' . $data['shape'] );
if ( $editor ) {
	$classes[] = 'is-seats-still';
}
$vars = '';
foreach ( array( 'panel_bg' => '--seats-bg', 'text_colour' => '--seats-ink', 'picked' => '--seats-pick', 'taken' => '--seats-taken', 'stage_colour' => '--seats-stage' ) as $k => $var ) {
	$c = $hue( $k );
	if ( '' !== $c ) {
		$vars .= $var . ':' . $c . ';';
	}
}
if ( '' !== $hue( 'panel_bg' ) ) {
	$classes[] = 'sc-seats--boxed';
}

$btn_cls   = array( 'btn', 'sc-seats__add' );
$bs        = function_exists( 'sc_sanitize_class' ) ? sc_sanitize_class( (string) ( $atts['button_style'] ?? '' ) ) : sanitize_html_class( (string) ( $atts['button_style'] ?? '' ) );
$btn_cls[] = '' !== $bs ? $bs : 'sc-seats__add--plain';
$picker    = trim( (string) ( $atts['picker_label'] ?? '' ) );

$upw_wrap  = function_exists( 'sc_build_wrapper_attr' ) ? (array) sc_build_wrapper_attr( $atts ) : array();
$upw_wcls  = isset( $upw_wrap['class'] ) && '' !== $upw_wrap['class'] ? ' ' . $upw_wrap['class'] : '';
$upw_wid   = isset( $upw_wrap['id'] ) ? (string) $upw_wrap['id'] : '';
$upw_wsty  = isset( $upw_wrap['style'] ) && '' !== $upw_wrap['style'] ? rtrim( $upw_wrap['style'], '; ' ) . ';' : '';
unset( $upw_wrap['class'], $upw_wrap['id'], $upw_wrap['style'] );
$upw_wrest = ( $upw_wrap && function_exists( 'fw_attr_to_html' ) ) ? ' ' . fw_attr_to_html( $upw_wrap ) : '';
?>
<div<?php echo '' !== $upw_wid ? ' id="' . esc_attr( $upw_wid ) . '"' : ''; ?> class="<?php echo esc_attr( implode( ' ', $classes ) ); ?><?php echo esc_attr( $upw_wcls ); ?>" style="<?php echo esc_attr( $upw_wsty . $vars ); ?>"<?php echo $upw_wrest; // phpcs:ignore WordPress.Security.EscapeOutput -- built by fw_attr_to_html(). ?> data-seats="<?php echo esc_attr( wp_json_encode( $data ) ); ?>">
	<div class="sc-seats__head">
		<<?php echo $h_tag; // phpcs:ignore WordPress.Security.EscapeOutput -- one of h2, h3, p. ?> class="sc-seats__title"><?php echo esc_html( '' !== $heading ? $heading : ( '' !== $shows[0]['show'] ? $shows[0]['show'] : $shows[0]['title'] ) ); ?></<?php echo $h_tag; // phpcs:ignore WordPress.Security.EscapeOutput -- as above. ?>>
		<p class="sc-seats__count" aria-live="polite"><?php echo esc_html( sprintf( $data['t']['left'], $first['free'], $first['total'] ) ); ?></p>
	</div>
	<?php if ( count( $shows ) > 1 ) : ?>
	<div class="sc-seats__shows" role="group" aria-label="<?php echo esc_attr( '' !== $picker ? $picker : __( 'Choose a performance', 'fw' ) ); ?>">
		<?php if ( '' !== $picker ) : ?><span class="sc-seats__shows-label"><?php echo esc_html( $picker ); ?></span><?php endif; ?>
		<?php foreach ( $shows as $i => $s ) : ?>
			<a class="sc-seats__show<?php echo 0 === $i ? ' is-on' : ''; ?>" href="<?php echo esc_url( $s['url'] ); ?>" data-show="<?php echo esc_attr( (string) $s['id'] ); ?>"<?php echo 0 === $i ? ' aria-current="true"' : ''; ?>><?php echo esc_html( $s['title'] ); ?></a>
		<?php endforeach; ?>
	</div>
	<?php endif; ?>
	<?php if ( $room ) : ?>
	<div class="sc-seats__room<?php echo 'tap' === $phone ? ' is-room-tap' : ''; ?><?php echo 'none' === $phone ? ' is-room-nophone' : ''; ?>" data-room style="--room-h:<?php echo esc_attr( (string) $num( 'room_height', 62, 40, 90 ) ); ?>vh">
		<div class="sc-seats__room-stage" data-room-stage></div>
		<div class="sc-seats__room-load" aria-hidden="true"><span><?php echo esc_html( 'cinema' === $room['look'] ? __( 'Opening the cinema…', 'fw' ) : ( 'hall' === $room['look'] ? __( 'Opening the hall…', 'fw' ) : __( 'Opening the theatre…', 'fw' ) ) ); ?></span><i><b data-room-bar></b></i></div>
		<div class="sc-seats__room-tip" data-room-tip hidden></div>
		<div class="sc-seats__room-bar">
			<p class="sc-seats__room-view" data-room-view aria-live="polite"></p>
			<button type="button" class="sc-seats__room-back" data-room-back><?php esc_html_e( 'Back to the room', 'fw' ); ?></button>
		</div>
		<button type="button" class="sc-seats__room-open" data-room-open><?php esc_html_e( 'See the room in 3D', 'fw' ); ?></button>
		<p class="sc-seats__room-fail"><?php esc_html_e( 'The 3D room could not open on this device. The plan below has every seat.', 'fw' ); ?></p>
	</div>
	<?php if ( 'button' === $room['plan'] ) : ?>
	<p class="sc-seats__fold"><button type="button" class="sc-seats__fold-btn" data-fold aria-expanded="true" aria-controls="<?php echo esc_attr( $uid ); ?>-plan" data-open="<?php esc_attr_e( 'See the seating plan', 'fw' ); ?>" data-close="<?php esc_attr_e( 'Hide the seating plan', 'fw' ); ?>"><?php esc_html_e( 'Hide the seating plan', 'fw' ); ?></button></p>
	<?php endif; ?>
	<?php endif; ?>
	<?php if ( $yes( 'legend' ) ) : ?>
	<ul class="sc-seats__key" aria-label="<?php esc_attr_e( 'Prices', 'fw' ); ?>">
		<?php foreach ( $first['bands'] as $b ) : ?>
			<li><i style="background:<?php echo esc_attr( '' !== $b['color'] ? $b['color'] : '#7b8794' ); ?>"></i><?php echo esc_html( $b['name'] ); ?><?php if ( '' !== $b['price_html'] ) : ?> <b><?php echo wp_kses_post( $b['price_html'] ); ?></b><?php endif; ?></li>
		<?php endforeach; ?>
		<li class="sc-seats__key-state"><i class="is-taken"></i><?php echo esc_html( $data['t']['taken'] ); ?></li>
		<li class="sc-seats__key-state"><i class="is-picked"></i><?php echo esc_html( $data['t']['picked'] ); ?></li>
	</ul>
	<?php endif; ?>
	<div class="sc-seats__plan" data-plan id="<?php echo esc_attr( $uid ); ?>-plan">
		<noscript><p><?php esc_html_e( 'Choose your seats on the performance\'s page:', 'fw' ); ?> <?php foreach ( $shows as $s ) : ?><a href="<?php echo esc_url( $s['url'] ); ?>"><?php echo esc_html( $s['title'] ); ?></a> <?php endforeach; ?></p></noscript>
	</div>
	<div class="sc-seats__tip" role="tooltip" id="<?php echo esc_attr( $uid ); ?>-tip" hidden></div>
	<div class="sc-seats__bar">
		<?php if ( $data['best'] ) : ?>
		<form class="sc-seats__best" data-best>
			<label for="<?php echo esc_attr( $uid ); ?>-n"><?php echo esc_html( $data['t']['find'] ); ?></label>
			<input id="<?php echo esc_attr( $uid ); ?>-n" type="number" min="1" max="<?php echo esc_attr( (string) ( $first['limit'] ? $first['limit'] : 10 ) ); ?>" value="2" inputmode="numeric">
			<span><?php echo esc_html( $data['t']['together'] ); ?></span>
			<button type="submit" class="sc-seats__find"><?php echo esc_html( $data['t']['findBtn'] ); ?></button>
		</form>
		<?php endif; ?>
		<div class="sc-seats__standing" data-standing hidden></div>
		<div class="sc-seats__sum" aria-live="polite">
			<p class="sc-seats__picked" data-picked><?php echo esc_html( $data['t']['none'] ); ?></p>
			<p class="sc-seats__total" data-total></p>
		</div>
		<div class="sc-seats__go">
			<button type="button" class="sc-seats__clear" data-clear hidden><?php echo esc_html( $data['t']['clear'] ); ?></button>
			<?php if ( $selling ) : ?>
				<button type="button" class="<?php echo esc_attr( implode( ' ', $btn_cls ) ); ?>" data-add disabled><?php echo esc_html( $data['t']['add'] ); ?></button>
			<?php else : ?>
				<a class="<?php echo esc_attr( implode( ' ', $btn_cls ) ); ?>" data-see href="<?php echo esc_url( $shows[0]['url'] ); ?>"><?php echo esc_html( $data['t']['see'] ); ?></a>
			<?php endif; ?>
		</div>
		<p class="sc-seats__note" data-note role="status" aria-live="polite"></p>
	</div>
</div>
