<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * @var array $atts
 *
 * Loan Calculator. The first result is worked out HERE, on the server, with the same formula the
 * script uses — so the card shows real figures before any JavaScript runs, nothing shifts when the
 * script loads, and a visitor without scripts still sees the repayment for the starting values.
 */

if ( ! function_exists( 'fw_sc_lc_num' ) ) {
	/** A stored option as a float; '' and junk become the fallback. Commas are tolerated ("50,000"). */
	function fw_sc_lc_num( $atts, $key, $fallback ) {
		if ( ! isset( $atts[ $key ] ) || '' === $atts[ $key ] ) {
			return (float) $fallback;
		}
		$v = str_replace( array( ',', ' ' ), '', (string) $atts[ $key ] );
		return is_numeric( $v ) ? (float) $v : (float) $fallback;
	}
}

if ( ! function_exists( 'fw_sc_lc_calc' ) ) {
	/**
	 * The repayment. Mirrors static/js/loan-calculator.js — change one, change the other.
	 *
	 * @param string $formula amortised | flat | balloon
	 * @param float  $amount  the amount or price
	 * @param float  $deposit taken off before anything is financed
	 * @param float  $apr     yearly rate in percent
	 * @param float  $term    in $unit
	 * @param string $unit    months | years | weeks
	 * @param float  $balloon percent of the AMOUNT left as a final payment (balloon formula only)
	 * @return array payment, total, interest, final, payments
	 */
	function fw_sc_lc_calc( $formula, $amount, $deposit, $apr, $term, $unit, $balloon ) {
		$per_year = ( 'weeks' === $unit ) ? 52 : 12;
		$n        = ( 'years' === $unit ) ? $term * 12 : $term;
		$n        = max( 1, (int) round( $n ) );
		$p        = max( 0, $amount - $deposit );
		$r        = max( 0, $apr ) / 100 / $per_year;
		$final    = 0;

		if ( 'flat' === $formula ) {
			$interest = $p * ( max( 0, $apr ) / 100 ) * ( $n / $per_year );
			$payment  = ( $p + $interest ) / $n;
		} elseif ( 'balloon' === $formula ) {
			$final = min( $p, max( 0, $amount * $balloon / 100 ) );
			if ( $r > 0 ) {
				$payment = ( $p - $final / pow( 1 + $r, $n ) ) * $r / ( 1 - pow( 1 + $r, -$n ) );
			} else {
				$payment = ( $p - $final ) / $n;
			}
		} else {
			$payment = ( $r > 0 ) ? $p * $r / ( 1 - pow( 1 + $r, -$n ) ) : $p / $n;
		}

		$total = $payment * $n + $final;
		return array(
			'payment'  => $payment,
			'total'    => $total,
			'interest' => max( 0, $total - $p ),
			'final'    => $final,
			'payments' => $n,
		);
	}
}

if ( ! function_exists( 'fw_sc_lc_money' ) ) {
	function fw_sc_lc_money( $n, $symbol, $position, $decimals = 0 ) {
		$s = number_format( (float) $n, $decimals, '.', ',' );
		return ( 'after' === $position ) ? $s . $symbol : $symbol . $s;
	}
}

/* ---------------------------------------------------------------- options */
$yes = function ( $key, $default = 'no' ) use ( $atts ) {
	$v = isset( $atts[ $key ] ) ? $atts[ $key ] : $default;
	return 'yes' === $v || true === $v;
};
$txt = function ( $key, $default = '' ) use ( $atts ) {
	return isset( $atts[ $key ] ) ? trim( (string) $atts[ $key ] ) : $default;
};

$formula = in_array( $txt( 'formula', 'amortised' ), array( 'amortised', 'flat', 'balloon' ), true ) ? $txt( 'formula', 'amortised' ) : 'amortised';
$unit    = in_array( $txt( 'term_unit', 'months' ), array( 'months', 'years', 'weeks' ), true ) ? $txt( 'term_unit', 'months' ) : 'months';
$mode    = in_array( $txt( 'rate_mode', 'example' ), array( 'fixed', 'range', 'visitor', 'example' ), true ) ? $txt( 'rate_mode', 'example' ) : 'example';

$a_min = fw_sc_lc_num( $atts, 'amount_min', 1000 );
$a_max = max( $a_min, fw_sc_lc_num( $atts, 'amount_max', 50000 ) );
$a_stp = max( 1, fw_sc_lc_num( $atts, 'amount_step', 500 ) );
$a_val = min( $a_max, max( $a_min, fw_sc_lc_num( $atts, 'amount_default', 15000 ) ) );

$t_min = max( 1, fw_sc_lc_num( $atts, 'term_min', 12 ) );
$t_max = max( $t_min, fw_sc_lc_num( $atts, 'term_max', 60 ) );
$t_stp = max( 1, fw_sc_lc_num( $atts, 'term_step', 6 ) );
$t_val = min( $t_max, max( $t_min, fw_sc_lc_num( $atts, 'term_default', 36 ) ) );

$dep_on = $yes( 'deposit_show' );
$d_max  = max( 0, fw_sc_lc_num( $atts, 'deposit_max', 10000 ) );
$d_stp  = max( 1, fw_sc_lc_num( $atts, 'deposit_step', 250 ) );
$d_val  = $dep_on ? min( $d_max, max( 0, fw_sc_lc_num( $atts, 'deposit_default', 0 ) ) ) : 0;

$r_val = max( 0, fw_sc_lc_num( $atts, 'rate_value', 9.9 ) );
$r_min = max( 0, fw_sc_lc_num( $atts, 'rate_min', 5 ) );
$r_max = max( $r_min, fw_sc_lc_num( $atts, 'rate_max', 25 ) );
if ( 'range' === $mode ) {
	$r_val = min( $r_max, max( $r_min, $r_val ) );
}
$balloon = min( 90, max( 0, fw_sc_lc_num( $atts, 'balloon_percent', 35 ) ) );

$symbol   = $txt( 'currency', '$' );
$position = ( 'after' === $txt( 'currency_position', 'before' ) ) ? 'after' : 'before';

$unit_words = array(
	'months' => array( __( 'month', 'fw' ), __( 'months', 'fw' ) ),
	'years'  => array( __( 'year', 'fw' ), __( 'years', 'fw' ) ),
	'weeks'  => array( __( 'week', 'fw' ), __( 'weeks', 'fw' ) ),
);
$term_text = function ( $v ) use ( $unit_words, $unit ) {
	return ( 0 + $v ) . ' ' . ( 1 == $v ? $unit_words[ $unit ][0] : $unit_words[ $unit ][1] );
};

$res = fw_sc_lc_calc( $formula, $a_val, $d_val, $r_val, $t_val, $unit, $balloon );

/* ---------------------------------------------------------------- wrapper */
$accent = '';
if ( ! empty( $atts['accent_color'] ) && function_exists( 'sc_color_to_css' ) ) {
	$accent = (string) sc_color_to_css( $atts['accent_color'], '' );
} elseif ( ! empty( $atts['accent_color'] ) && is_string( $atts['accent_color'] ) ) {
	$accent = $atts['accent_color'];
}

$preset  = ! empty( $atts['border_preset'] ) ? preg_replace( '/[^A-Za-z0-9_-]/', '', (string) $atts['border_preset'] ) : '';
$uid     = 'lc-' . substr( md5( wp_json_encode( array( $a_min, $a_max, $t_min, $t_max, $formula ) ) . ( isset( $atts['unique_id'] ) ? $atts['unique_id'] : wp_rand() ) ), 0, 8 );
$classes = 'fw-loan-calc' . ( '' !== $preset ? ' ' . $preset : ' fw-loan-calc--card' );
if ( ! empty( $atts['css_class'] ) ) {
	$classes .= ' ' . $atts['css_class'];
}

if ( function_exists( 'sc_build_wrapper_attr' ) ) {
	$atts['base_class']       = 'fw-loan-calc-wrap';
	$atts['unique_id_prefix'] = 'lc-';
	$atts['css_class']        = $classes;
	$attr                     = sc_build_wrapper_attr( $atts );
} else {
	$attr = array( 'class' => 'fw-loan-calc-wrap ' . $classes );
	if ( ! empty( $atts['css_id'] ) ) {
		$attr['id'] = $atts['css_id'];
	}
}
if ( '' !== $accent ) {
	$own           = '--lc-accent:' . $accent . ';';
	$attr['style'] = empty( $attr['style'] ) ? $own : rtrim( $attr['style'], '; ' ) . ';' . $own;
}

$config = array(
	'formula'  => $formula,
	'unit'     => $unit,
	'balloon'  => $balloon,
	'rate'     => $r_val,
	'symbol'   => $symbol,
	'position' => $position,
	'words'    => $unit_words[ $unit ],
	'pass'     => $yes( 'button_pass', 'yes' ),
);
$attr['data-loan-calc'] = wp_json_encode( $config );

$tag = in_array( $txt( 'title_tag', 'h3' ), array( 'h2', 'h3', 'h4', 'div' ), true ) ? $txt( 'title_tag', 'h3' ) : 'h3';

/** One slider row. $name is also the query-string key the button carries. */
$slider = function ( $name, $label, $min, $max, $step, $value, $shown ) use ( $uid ) {
	$id = $uid . '-' . $name;
	?>
	<div class="fw-loan-calc__field">
		<div class="fw-loan-calc__field-head">
			<label class="fw-loan-calc__label" for="<?php echo esc_attr( $id ); ?>"><?php echo esc_html( $label ); ?></label>
			<output class="fw-loan-calc__value" for="<?php echo esc_attr( $id ); ?>" data-lc-out="<?php echo esc_attr( $name ); ?>"><?php echo esc_html( $shown ); ?></output>
		</div>
		<input class="fw-loan-calc__range" type="range" id="<?php echo esc_attr( $id ); ?>" name="<?php echo esc_attr( $name ); ?>"
			min="<?php echo esc_attr( $min ); ?>" max="<?php echo esc_attr( $max ); ?>" step="<?php echo esc_attr( $step ); ?>" value="<?php echo esc_attr( $value ); ?>"
			style="--lc-fill:<?php echo esc_attr( $max > $min ? round( ( $value - $min ) / ( $max - $min ) * 100, 2 ) : 0 ); ?>%">
	</div>
	<?php
};

$btn_label = $txt( 'button_label', __( 'Apply now', 'fw' ) );
$btn_link  = $txt( 'button_link', '' );
$btn_class = preg_replace( '/[^A-Za-z0-9 _-]/', '', $txt( 'button_style', 'btn-primary' ) );
$note      = $txt( 'disclaimer', '' );
$title     = $txt( 'title', '' );
?>
<div <?php echo fw_attr_to_html( $attr ); // phpcs:ignore WordPress.Security.EscapeOutput ?>>
	<?php if ( '' !== $title ) : ?>
		<<?php echo $tag; // phpcs:ignore WordPress.Security.EscapeOutput ?> class="fw-loan-calc__title"><?php echo esc_html( $title ); ?></<?php echo $tag; // phpcs:ignore WordPress.Security.EscapeOutput ?>>
	<?php endif; ?>

	<div class="fw-loan-calc__fields">
		<?php
		$slider( 'amount', $txt( 'amount_label', __( 'Amount', 'fw' ) ), $a_min, $a_max, $a_stp, $a_val, fw_sc_lc_money( $a_val, $symbol, $position ) );
		$slider( 'term', $txt( 'term_label', __( 'Term', 'fw' ) ), $t_min, $t_max, $t_stp, $t_val, $term_text( $t_val ) );
		if ( $dep_on ) {
			$slider( 'deposit', $txt( 'deposit_label', __( 'Deposit', 'fw' ) ), 0, $d_max, $d_stp, $d_val, fw_sc_lc_money( $d_val, $symbol, $position ) );
		}
		if ( 'range' === $mode ) {
			$slider( 'rate', $txt( 'rate_label', __( 'Interest rate', 'fw' ) ), $r_min, $r_max, 0.1, $r_val, rtrim( rtrim( number_format( $r_val, 1 ), '0' ), '.' ) . '%' );
		} elseif ( 'visitor' === $mode ) {
			$rid = $uid . '-rate';
			?>
			<div class="fw-loan-calc__field fw-loan-calc__field--number">
				<label class="fw-loan-calc__label" for="<?php echo esc_attr( $rid ); ?>"><?php echo esc_html( $txt( 'rate_label', __( 'Interest rate', 'fw' ) ) ); ?></label>
				<span class="fw-loan-calc__number"><input type="number" id="<?php echo esc_attr( $rid ); ?>" name="rate" min="0" max="999" step="0.1" value="<?php echo esc_attr( $r_val ); ?>" inputmode="decimal"><span aria-hidden="true">%</span></span>
			</div>
			<?php
		}
		?>
	</div>

	<dl class="fw-loan-calc__results" aria-live="polite">
		<div class="fw-loan-calc__row fw-loan-calc__row--main">
			<dt><?php echo esc_html( $txt( 'payment_label', __( 'Monthly payment', 'fw' ) ) ); ?></dt>
			<dd data-lc="payment"><?php echo esc_html( fw_sc_lc_money( $res['payment'], $symbol, $position, 2 ) ); ?></dd>
		</div>
		<?php if ( $yes( 'show_total', 'yes' ) ) : ?>
			<div class="fw-loan-calc__row">
				<dt><?php echo esc_html( $txt( 'total_label', __( 'Total to repay', 'fw' ) ) ); ?></dt>
				<dd data-lc="total"><?php echo esc_html( fw_sc_lc_money( $res['total'], $symbol, $position, 2 ) ); ?></dd>
			</div>
		<?php endif; ?>
		<?php if ( $yes( 'show_interest' ) ) : ?>
			<div class="fw-loan-calc__row">
				<dt><?php echo esc_html( $txt( 'interest_label', __( 'Cost of credit', 'fw' ) ) ); ?></dt>
				<dd data-lc="interest"><?php echo esc_html( fw_sc_lc_money( $res['interest'], $symbol, $position, 2 ) ); ?></dd>
			</div>
		<?php endif; ?>
		<?php if ( 'balloon' === $formula && $yes( 'show_final', 'yes' ) ) : ?>
			<div class="fw-loan-calc__row">
				<dt><?php echo esc_html( $txt( 'final_label', __( 'Final payment', 'fw' ) ) ); ?></dt>
				<dd data-lc="final"><?php echo esc_html( fw_sc_lc_money( $res['final'], $symbol, $position, 2 ) ); ?></dd>
			</div>
		<?php endif; ?>
		<?php if ( 'fixed' === $mode || 'example' === $mode ) : ?>
			<div class="fw-loan-calc__row fw-loan-calc__row--rate">
				<dt><?php echo esc_html( 'example' === $mode ? $txt( 'example_note', __( 'Representative example', 'fw' ) ) : $txt( 'rate_label', __( 'Interest rate', 'fw' ) ) ); ?></dt>
				<dd><?php echo esc_html( rtrim( rtrim( number_format( $r_val, 2 ), '0' ), '.' ) . '%' ); ?></dd>
			</div>
		<?php endif; ?>
	</dl>

	<?php if ( '' !== $btn_label ) : ?>
		<a class="fw-loan-calc__btn btn <?php echo esc_attr( $btn_class ); ?>" href="<?php echo esc_url( '' !== $btn_link ? $btn_link : '#' ); ?>" data-lc-btn><?php echo esc_html( $btn_label ); ?></a>
	<?php endif; ?>

	<?php if ( '' !== $note ) : ?>
		<p class="fw-loan-calc__note"><?php echo esc_html( $note ); ?></p>
	<?php endif; ?>
</div>
