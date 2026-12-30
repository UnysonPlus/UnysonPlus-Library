<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Quote Estimator — frontend render.
 *
 * Real radio buttons, a range slider and tick boxes, with the starting estimate worked out HERE with the same sums the
 * script uses (static/js/quote-estimator.js: change one, change the other). So the card shows a real price before any
 * script runs, nothing shifts when it loads, and the button already carries the starting choices.
 *
 * @var array $atts
 */

if ( ! function_exists( 'fw_sc_qe_num' ) ) {
	/** A typed price or size as a float: commas, spaces and a currency sign are tolerated; junk = the fallback. */
	function fw_sc_qe_num( $v, $fallback = 0.0 ) {
		$v = preg_replace( '/[^0-9.\-]/', '', (string) $v );
		return ( '' !== $v && is_numeric( $v ) ) ? (float) $v : (float) $fallback;
	}
}
if ( ! function_exists( 'fw_sc_qe_money' ) ) {
	function fw_sc_qe_money( $n, $symbol, $after ) {
		$s = number_format( (float) $n, ( floor( $n ) == $n ) ? 0 : 2, '.', ',' );
		return $after ? $s . ' ' . $symbol : $symbol . $s;
	}
}
if ( ! function_exists( 'fw_sc_qe_range' ) ) {
	function fw_sc_qe_range( $lo, $hi, $symbol, $after ) {
		return ( abs( $hi - $lo ) < 0.005 ) ? fw_sc_qe_money( $lo, $symbol, $after ) : fw_sc_qe_money( $lo, $symbol, $after ) . ' – ' . fw_sc_qe_money( $hi, $symbol, $after );
	}
}

$css = function ( $v, $default = '' ) {
	$c = function_exists( 'sc_color_to_css' ) ? (string) sc_color_to_css( $v, '' ) : ( is_string( $v ) ? $v : '' );
	return $c !== '' ? $c : $default;
};
$yes = function ( $k, $default ) use ( $atts ) {
	return ( (string) ( $atts[ $k ] ?? $default ) ) === 'yes';
};
$txt = function ( $k, $default = '' ) use ( $atts ) {
	return isset( $atts[ $k ] ) ? trim( (string) $atts[ $k ] ) : $default;
};

/* ---------------------------------------------------------------- the price list */
$services = array();
foreach ( (array) ( $atts['services'] ?? array() ) as $s ) {
	if ( ! is_array( $s ) || '' === trim( (string) ( $s['name'] ?? '' ) ) ) {
		continue;
	}
	$bf   = fw_sc_qe_num( $s['base_from'] ?? 0 );
	$uf   = fw_sc_qe_num( $s['unit_from'] ?? 0 );
	$one  = trim( (string) ( $s['unit_one'] ?? '' ) );
	$min  = fw_sc_qe_num( $s['size_min'] ?? 1, 1 );
	$max  = max( $min, fw_sc_qe_num( $s['size_max'] ?? 10, 10 ) );
	$step = max( 0.01, fw_sc_qe_num( $s['size_step'] ?? 1, 1 ) );
	$services[] = array(
		'n'     => trim( (string) $s['name'] ),
		't'     => trim( (string) ( $s['text'] ?? '' ) ),
		'bf'    => $bf,
		'bt'    => max( $bf, fw_sc_qe_num( ( $s['base_to'] ?? '' ) !== '' ? $s['base_to'] : $bf, $bf ) ),
		'u1'    => $one,
		'u2'    => '' !== trim( (string) ( $s['unit_many'] ?? '' ) ) ? trim( (string) $s['unit_many'] ) : $one,
		'min'   => $min,
		'max'   => $max,
		'step'  => $step,
		'start' => min( $max, max( $min, fw_sc_qe_num( $s['size_start'] ?? $min, $min ) ) ),
		'uf'    => $uf,
		'ut'    => max( $uf, fw_sc_qe_num( ( $s['unit_to'] ?? '' ) !== '' ? $s['unit_to'] : $uf, $uf ) ),
	);
}
if ( ! $services ) {
	return;
}

$lower = function ( $s ) {
	return function_exists( 'mb_strtolower' ) ? mb_strtolower( trim( $s ) ) : strtolower( trim( $s ) );
};
$names = array();
foreach ( $services as $i => $s ) {
	$names[ $lower( $s['n'] ) ] = $i;
}

$extras = array();
foreach ( (array) ( $atts['extras'] ?? array() ) as $x ) {
	if ( ! is_array( $x ) || '' === trim( (string) ( $x['name'] ?? '' ) ) ) {
		continue;
	}
	$only = null;
	$list = trim( (string) ( $x['only'] ?? '' ) );
	if ( '' !== $list ) {
		$only = array();
		foreach ( explode( ',', $list ) as $want ) {
			if ( isset( $names[ $lower( $want ) ] ) ) {
				$only[] = $names[ $lower( $want ) ];
			}
		}
	}
	$f        = fw_sc_qe_num( $x['from'] ?? 0 );
	$extras[] = array(
		'n'    => trim( (string) $x['name'] ),
		'f'    => $f,
		't'    => max( $f, fw_sc_qe_num( ( $x['to'] ?? '' ) !== '' ? $x['to'] : $f, $f ) ),
		'pu'   => ( (string) ( $x['per_unit'] ?? 'no' ) ) === 'yes',
		'only' => $only,
		'tick' => ( (string) ( $x['ticked'] ?? 'no' ) ) === 'yes',
	);
}

$symbol  = $txt( 'currency', '$' );
$after   = $yes( 'cur_after', 'no' );
$round   = (int) $txt( 'round', '5' );
$round   = in_array( $round, array( 1, 5, 10, 25, 50, 100 ), true ) ? $round : 5;
$minimum = max( 0, fw_sc_qe_num( $txt( 'minimum', '' ), 0 ) );

/* ---------------------------------------------------------------- the starting estimate */
$svc   = $services[0];
$size  = $svc['start'];
$has_u = '' !== $svc['u1'];
$mult  = $has_u ? $size : 1;
$lo    = $svc['bf'] + ( $has_u ? $svc['uf'] * $size : 0 );
$hi    = $svc['bt'] + ( $has_u ? $svc['ut'] * $size : 0 );
$lines = array( array( $svc['n'] . ( $has_u ? ', ' . ( 0 + $size ) . ' ' . ( 1 == $size ? $svc['u1'] : $svc['u2'] ) : '' ), $lo, $hi ) );
foreach ( $extras as $x ) {
	if ( ! $x['tick'] || ( null !== $x['only'] && ! in_array( 0, $x['only'], true ) ) ) {
		continue;
	}
	$m       = $x['pu'] ? $mult : 1;
	$lo     += $x['f'] * $m;
	$hi     += $x['t'] * $m;
	$lines[] = array( $x['n'], $x['f'] * $m, $x['t'] * $m );
}
$lo = max( $minimum, round( $lo / $round ) * $round );
$hi = max( $minimum, round( $hi / $round ) * $round );
$hi = max( $lo, $hi );

/* ---------------------------------------------------------------- the button */
$btn_label = $txt( 'btn_label', '' );
$btn_link  = $txt( 'btn_link', '' );
$btn_field = preg_replace( '/[^A-Za-z0-9_\-\[\]]/', '', $txt( 'btn_field', 'message' ) );
$btn_class = preg_replace( '/[^A-Za-z0-9 _-]/', '', $txt( 'btn_class', 'btn-primary' ) );
$summary   = implode( ', ', array_map( function ( $l ) { return $l[0]; }, $lines ) ) . '. ' . $txt( 'est_label', __( 'Your estimate', 'fw' ) ) . ': ' . fw_sc_qe_range( $lo, $hi, $symbol, $after );
$href      = '' !== $btn_link ? $btn_link : '#';
if ( '' !== $btn_field && '#' !== substr( $href, 0, 1 ) ) {
	$href = add_query_arg( $btn_field, rawurlencode( $summary ), $href );
}

/* ---------------------------------------------------------------- the wrapper */
$uid     = function_exists( 'wp_unique_id' ) ? wp_unique_id( 'qe-' ) : 'qe-' . wp_rand( 1000, 99999 );
$layout  = 'stacked' === $txt( 'layout', 'side' ) ? 'stacked' : 'side';
$classes = array( 'sc-qe', 'sc-qe--' . $layout );
if ( $yes( 'count', 'yes' ) ) {
	$classes[] = 'sc-qe--count';
}
if ( $yes( 'arrive', 'yes' ) ) {
	$classes[] = 'sc-qe--arrive';
}
$width = max( 360, min( 1400, (int) fw_sc_qe_num( $atts['width'] ?? 1040, 1040 ) ) );
$style = array(
	'--qe-w:' . $width . 'px',
	'--qe-card:' . $css( $atts['card_bg'] ?? '', '#ffffff' ),
);
$acc = $css( $atts['accent'] ?? '', '' );
if ( '' !== $acc ) {
	$style[] = '--qe-acc:' . $acc;
}
$pan = $css( $atts['panel'] ?? '', '' );
if ( '' !== $pan ) {
	$style[] = '--qe-panel:' . $pan;
}
$tc = $css( $atts['text'] ?? '', '' );
if ( '' !== $tc ) {
	$style[] = '--qe-text:' . $tc;
}

$config = array(
	's'     => $services,
	'x'     => $extras,
	'cur'   => $symbol,
	'after' => $after,
	'round' => $round,
	'min'   => $minimum,
	'field' => $btn_field,
	'link'  => $btn_link,
	'label' => $txt( 'est_label', __( 'Your estimate', 'fw' ) ),
	/* translators: %s: unit name, e.g. bedroom */
	'per'   => __( 'per %s', 'fw' ),
);

$attr = array(
	'class'   => implode( ' ', $classes ),
	'style'   => implode( ';', $style ),
	'id'      => ! empty( $atts['css_id'] ) ? (string) $atts['css_id'] : $uid,
	'data-qe' => wp_json_encode( $config ),
);
if ( ! empty( $atts['css_class'] ) ) {
	$attr['class'] .= ' ' . preg_replace( '/[^A-Za-z0-9 _-]/', '', (string) $atts['css_class'] );
}

$heading = $txt( 'heading', '' );
$tag     = in_array( $txt( 'title_tag', 'h2' ), array( 'h2', 'h3', 'h4', 'div' ), true ) ? $txt( 'title_tag', 'h2' ) : 'h2';
$intro   = $txt( 'intro', '' );
$note    = $txt( 'note', '' );
$n       = 1;
$x_here  = array_filter( $extras, function ( $x ) { return null === $x['only'] || in_array( 0, $x['only'], true ); } );
?>
<div <?php echo fw_attr_to_html( $attr ); // phpcs:ignore WordPress.Security.EscapeOutput ?>>
	<?php if ( '' !== $heading || '' !== $intro ) : ?>
		<div class="sc-qe__head">
			<?php if ( '' !== $heading ) : ?>
				<<?php echo $tag; // phpcs:ignore WordPress.Security.EscapeOutput ?> class="sc-qe__title"><?php echo esc_html( $heading ); ?></<?php echo $tag; // phpcs:ignore WordPress.Security.EscapeOutput ?>>
			<?php endif; ?>
			<?php if ( '' !== $intro ) : ?>
				<p class="sc-qe__intro"><?php echo esc_html( $intro ); ?></p>
			<?php endif; ?>
		</div>
	<?php endif; ?>

	<div class="sc-qe__body">
		<div class="sc-qe__ask">
			<fieldset class="sc-qe__step">
				<legend class="sc-qe__q"><span class="sc-qe__n" aria-hidden="true"><?php echo (int) $n++; ?></span><?php echo esc_html( $txt( 'step1', __( 'What do you need?', 'fw' ) ) ); ?></legend>
				<div class="sc-qe__cards">
					<?php foreach ( $services as $i => $s ) : ?>
						<label class="sc-qe__card" style="--i:<?php echo (int) $i; ?>">
							<input class="sc-qe__radio" type="radio" name="<?php echo esc_attr( $uid ); ?>-svc" value="<?php echo (int) $i; ?>"<?php checked( 0, $i ); ?>>
							<span class="sc-qe__card-name"><?php echo esc_html( $s['n'] ); ?></span>
							<?php if ( '' !== $s['t'] ) : ?>
								<span class="sc-qe__card-text"><?php echo esc_html( $s['t'] ); ?></span>
							<?php endif; ?>
							<span class="sc-qe__card-from"><?php
								/* translators: %s: the lowest price for this service */
								printf( esc_html__( 'From %s', 'fw' ), esc_html( fw_sc_qe_money( max( $minimum, $s['bf'] + ( '' !== $s['u1'] ? $s['uf'] * $s['min'] : 0 ) ), $symbol, $after ) ) );
							?></span>
						</label>
					<?php endforeach; ?>
				</div>
			</fieldset>

			<div class="sc-qe__step sc-qe__size"<?php echo $has_u ? '' : ' hidden'; ?>>
				<div class="sc-qe__size-head">
					<label class="sc-qe__q" for="<?php echo esc_attr( $uid ); ?>-size"><span class="sc-qe__n" aria-hidden="true"><?php echo $has_u ? (int) $n++ : 2; ?></span><?php echo esc_html( $txt( 'step2', __( 'How big is it?', 'fw' ) ) ); ?></label>
					<output class="sc-qe__size-val" for="<?php echo esc_attr( $uid ); ?>-size"><?php echo esc_html( $has_u ? ( 0 + $size ) . ' ' . ( 1 == $size ? $svc['u1'] : $svc['u2'] ) : '' ); ?></output>
				</div>
				<input class="sc-qe__range" type="range" id="<?php echo esc_attr( $uid ); ?>-size"
					min="<?php echo esc_attr( $svc['min'] ); ?>" max="<?php echo esc_attr( $svc['max'] ); ?>" step="<?php echo esc_attr( $svc['step'] ); ?>" value="<?php echo esc_attr( $size ); ?>"
					style="--qe-fill:<?php echo esc_attr( $svc['max'] > $svc['min'] ? round( ( $size - $svc['min'] ) / ( $svc['max'] - $svc['min'] ) * 100, 2 ) : 0 ); ?>%">
			</div>

			<?php if ( $extras ) : ?>
				<fieldset class="sc-qe__step sc-qe__extras"<?php echo $x_here ? '' : ' hidden'; ?>>
					<legend class="sc-qe__q"><span class="sc-qe__n" aria-hidden="true"><?php echo (int) $n; ?></span><?php echo esc_html( $txt( 'step3', __( 'Anything else?', 'fw' ) ) ); ?></legend>
					<div class="sc-qe__ticks">
						<?php foreach ( $extras as $j => $x ) : ?>
							<?php
							$here = null === $x['only'] || in_array( 0, $x['only'], true );
							$m    = $x['pu'] ? $mult : 1;
							$each = ( $x['pu'] && $has_u ) ? ' ' . sprintf( /* translators: %s: unit name, e.g. bedroom */ esc_html__( 'per %s', 'fw' ), esc_html( $svc['u1'] ) ) : '';
							?>
							<label class="sc-qe__tick"<?php echo $here ? '' : ' hidden'; ?>>
								<input class="sc-qe__box" type="checkbox" value="<?php echo (int) $j; ?>"<?php checked( $x['tick'] && $here ); ?>>
								<span class="sc-qe__mark" aria-hidden="true"></span>
								<span class="sc-qe__tick-name"><?php echo esc_html( $x['n'] ); ?></span>
								<span class="sc-qe__tick-price">+<?php echo esc_html( fw_sc_qe_range( $x['f'], $x['t'], $symbol, $after ) ); ?><span class="sc-qe__per"><?php echo $each; // phpcs:ignore WordPress.Security.EscapeOutput -- escaped above ?></span></span>
							</label>
						<?php endforeach; ?>
					</div>
				</fieldset>
			<?php endif; ?>
			<div class="sc-qe__peek" aria-hidden="true"><div class="sc-qe__peek-bar"><span><?php echo esc_html( $config['label'] ); ?></span><b><?php echo esc_html( fw_sc_qe_range( $lo, $hi, $symbol, $after ) ); ?></b></div></div>
		</div>

		<div class="sc-qe__result">
			<div class="sc-qe__panel">
				<p class="sc-qe__est-label"><?php echo esc_html( $config['label'] ); ?></p>
				<p class="sc-qe__est"><span class="sc-qe__lo"><?php echo esc_html( fw_sc_qe_money( $lo, $symbol, $after ) ); ?></span><span class="sc-qe__to"<?php echo abs( $hi - $lo ) < 0.005 ? ' hidden' : ''; ?>><span class="sc-qe__dash"> – </span><span class="sc-qe__hi"><?php echo esc_html( fw_sc_qe_money( $hi, $symbol, $after ) ); ?></span></span></p>
				<?php if ( $yes( 'breakdown', 'yes' ) ) : ?>
					<ul class="sc-qe__lines">
						<?php foreach ( $lines as $l ) : ?>
							<li><span><?php echo esc_html( $l[0] ); ?></span><span><?php echo esc_html( fw_sc_qe_range( $l[1], $l[2], $symbol, $after ) ); ?></span></li>
						<?php endforeach; ?>
					</ul>
				<?php endif; ?>
				<?php if ( '' !== $btn_label ) : ?>
					<a class="sc-qe__btn btn <?php echo esc_attr( $btn_class ); ?>" href="<?php echo esc_url( $href ); ?>"><?php echo esc_html( $btn_label ); ?></a>
				<?php endif; ?>
				<?php if ( '' !== $note ) : ?>
					<p class="sc-qe__note"><?php echo esc_html( $note ); ?></p>
				<?php endif; ?>
				<p class="sc-qe__live" aria-live="polite"></p>
			</div>
		</div>
	</div>
</div>
