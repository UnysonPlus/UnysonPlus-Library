<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * App Card — frontend render.
 *
 * A card with a small product picture and words. The picture is rendered in its FINAL state (bars at their heights,
 * the switch on, the slot lit, the first log lines), so it reads without the script, in the page builder and the Live
 * Editor. The script puts it back to the start and plays it when the card comes into view.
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
$hue = function ( $k ) use ( $atts ) {
	$v = trim( (string) ( $atts[ $k ] ?? '' ) );
	return preg_match( '/^(#[0-9a-fA-F]{3,8}|rgba?\([0-9.,\s%]+\)|hsla?\([0-9.,\s%deg]+\))$/', $v ) ? $v : '';
};
// Options sit inside groups; the builder may flatten them or keep the group key.
$raw = function ( $k, $def = '' ) use ( $atts ) {
	if ( isset( $atts[ $k ] ) ) {
		return (string) $atts[ $k ];
	}
	foreach ( array( 'ab_group', 'sw_group', 'grid_group', 'log_group' ) as $g ) {
		if ( isset( $atts[ $g ][ $k ] ) ) {
			return (string) $atts[ $g ][ $k ];
		}
	}
	return $def;
};
$words = function ( $k, $def = '' ) use ( $raw ) {
	return trim( wp_strip_all_tags( $raw( $k, $def ) ) );
};
$editor = function_exists( 'fw_is_editor_context' ) && fw_is_editor_context();

$pic   = $pick( 'picture', array( 'ab', 'switch', 'grid', 'log' ), 'ab' );
$look  = $pick( 'look', array( 'light', 'dark', 'plain' ), 'light' );
$tag   = $pick( 'title_tag', array( 'h2', 'h3', 'h4', 'p' ), 'h3' );
$title = $words( 'title' );
$text  = trim( wp_strip_all_tags( (string) ( $atts['text'] ?? '' ) ) );
$alt   = $words( 'alt' );
$data  = array(
	'pic'    => $pic,
	'replay' => 'yes' === ( $atts['replay'] ?? 'no' ),
	'still'  => $editor,
);

$style = array(
	'--apc-h:' . (int) $num( 'pic_h', 170, 110, 320 ) . 'px',
	'--apc-r:' . (int) $num( 'radius', 16, 0, 32 ) . 'px',
);
foreach ( array( 'accent' => '--apc-accent', 'card_bg' => '--apc-bg', 'card_text' => '--apc-ink' ) as $k => $var ) {
	if ( '' !== $hue( $k ) ) {
		$style[] = $var . ':' . $hue( $k );
	}
}

$cls = array( 'sc-apc', 'sc-apc--' . $look, 'sc-apc--' . $pic );
if ( 'bottom' === ( $atts['order'] ?? 'top' ) ) {
	$cls[] = 'sc-apc--pic-bottom';
}

ob_start();
if ( 'ab' === $pic ) {
	$vals = array();
	foreach ( preg_split( '/[\s,;]+/', $raw( 'ab_values', '34, 40, 30, 52, 38, 61, 44, 58, 41, 70, 46, 76' ) ) as $v ) {
		if ( is_numeric( $v ) ) {
			$vals[] = max( 2, min( 100, (float) $v ) );
		}
	}
	$vals = array_slice( $vals ? $vals : array( 40, 60 ), 0, 24 );
	$n    = $words( 'ab_number', '12.4' );
	$n    = is_numeric( $n ) ? $n : '';
	?>
	<div class="sc-apc__ab">
		<div class="sc-apc__bars">
			<?php foreach ( $vals as $k => $v ) : ?><i class="<?php echo $k % 2 ? 'is-b' : 'is-a'; ?>" style="--v:<?php echo esc_attr( (string) $v ); ?>%"></i><?php endforeach; ?>
		</div>
		<div class="sc-apc__stat">
			<?php if ( '' !== $n ) : ?>
			<b><?php echo esc_html( $words( 'ab_before', '+' ) ); ?><span data-to="<?php echo esc_attr( $n ); ?>"><?php echo esc_html( $n ); ?></span><?php echo esc_html( $words( 'ab_after', '%' ) ); ?></b>
			<?php endif; ?>
			<small><?php echo esc_html( $words( 'ab_words' ) ); ?></small>
			<span class="sc-apc__key"><i class="is-a"></i><?php echo esc_html( $words( 'ab_a', 'A' ) ); ?></span>
			<span class="sc-apc__key"><i class="is-b"></i><?php echo esc_html( $words( 'ab_b', 'B' ) ); ?></span>
		</div>
	</div>
	<?php
} elseif ( 'switch' === $pic ) {
	$rows = array();
	foreach ( preg_split( '/\r\n|\r|\n/', $raw( 'sw_rows', "Require approval for production | flip\nTell the team in chat | on\nAllow releases at weekends | off" ) ) as $line ) {
		$parts = array_map( 'trim', explode( '|', $line ) );
		$label = wp_strip_all_tags( $parts[0] );
		if ( '' === $label ) {
			continue;
		}
		$state  = strtolower( $parts[1] ?? 'off' );
		$rows[] = array( $label, in_array( $state, array( 'on', 'flip' ), true ), 'flip' === $state );
		if ( count( $rows ) >= 6 ) {
			break;
		}
	}
	?>
	<div class="sc-apc__sw">
		<ul class="sc-apc__rows">
			<?php foreach ( $rows as $r ) : ?>
			<li<?php echo $r[2] ? ' data-flip' : ''; ?>><span><?php echo esc_html( $r[0] ); ?></span><i class="sc-apc__toggle<?php echo $r[1] ? ' is-on' : ''; ?>"></i></li>
			<?php endforeach; ?>
		</ul>
		<?php if ( '' !== $words( 'sw_note' ) ) : ?><p class="sc-apc__note"><i></i><?php echo esc_html( $words( 'sw_note' ) ); ?></p><?php endif; ?>
	</div>
	<?php
} elseif ( 'grid' === $pic ) {
	$names = array_slice( array_values( array_filter( array_map( 'trim', explode( ',', $words( 'grid_rows', 'Mon, Tue, Wed, Thu, Fri' ) ) ), 'strlen' ) ), 0, 7 );
	if ( count( $names ) < 2 ) {
		$names = array( 'Mon', 'Tue', 'Wed', 'Thu', 'Fri' );
	}
	$cols  = (int) $num( 'grid_cols', 12, 4, 24 );
	$range = function ( $s ) {
		return preg_match( '/^\s*(\d+)\s*-\s*(\d+)\s*$/', $s, $m ) ? array( (int) $m[1], (int) $m[2] ) : null;
	};
	$busy  = $range( $words( 'grid_busy', '4-9' ) );
	$quiet = array();
	foreach ( explode( ',', $words( 'grid_quiet', '5:8-12' ) ) as $q ) {
		if ( preg_match( '/^\s*(\d+)\s*:\s*(\d+)\s*-\s*(\d+)\s*$/', $q, $m ) ) {
			$quiet[] = array( (int) $m[1], (int) $m[2], (int) $m[3] );
		}
	}
	$go   = preg_match( '/^\s*(\d+)\s*:\s*(\d+)\s*$/', $words( 'grid_go', '2:2' ), $m ) ? array( (int) $m[1], (int) $m[2] ) : null;
	$keys = array_map( 'trim', explode( ',', $words( 'grid_keys', 'busy, quiet hours, goes out' ) ) );
	?>
	<div class="sc-apc__grid" style="--cols:<?php echo (int) $cols; ?>">
		<?php foreach ( $names as $ri => $name ) : $row = $ri + 1; ?>
		<span class="sc-apc__day"><?php echo esc_html( $name ); ?></span>
			<?php
			for ( $c = 1; $c <= $cols; $c++ ) {
				$cell = '';
				foreach ( $quiet as $q ) {
					if ( $q[0] === $row && $c >= $q[1] && $c <= $q[2] ) {
						$cell = 'is-quiet';
					}
				}
				if ( ! $cell && $busy && $c >= $busy[0] && $c <= $busy[1] && 0 !== ( $c + $row ) % 3 ) {
					$cell = 'is-busy';
				}
				if ( $go && $go[0] === $row && $go[1] === $c ) {
					$cell = 'is-go';
				}
				echo '<i' . ( $cell ? ' class="' . esc_attr( $cell ) . '"' : '' ) . '></i>';
			}
			?>
		<?php endforeach; ?>
	</div>
	<?php if ( '' !== implode( '', $keys ) ) : ?>
	<div class="sc-apc__keys">
		<?php foreach ( array( 'is-busy', 'is-quiet', 'is-go' ) as $k => $c ) : ?>
			<?php if ( ! empty( $keys[ $k ] ) ) : ?><span class="sc-apc__key"><i class="<?php echo esc_attr( $c ); ?>"></i><?php echo esc_html( $keys[ $k ] ); ?></span><?php endif; ?>
		<?php endforeach; ?>
	</div>
	<?php endif; ?>
	<?php
} else {
	$lines = array();
	foreach ( preg_split( '/\r\n|\r|\n/', $raw( 'log_lines', '' ) ) as $line ) {
		$parts = array_map( 'trim', explode( '|', $line, 2 ) );
		if ( count( $parts ) < 2 ) {
			$parts = array( '', $parts[0] );
		}
		$w = wp_strip_all_tags( $parts[1] );
		if ( '' !== $w ) {
			$lines[] = array( wp_strip_all_tags( $parts[0] ), $w );
		}
	}
	if ( ! $lines ) {
		$lines = array( array( '09:41', __( 'Maya turned on new-checkout for 10%', 'fw' ) ), array( '09:52', __( 'Errors steady at 0.2%', 'fw' ) ), array( '10:05', __( 'Raised to 50%', 'fw' ) ) );
	}
	$show              = (int) $num( 'log_show', 4, 2, 8 );
	$data['show']      = $show;
	$data['every']     = $num( 'log_every', 1.8, 0.6, 6 );
	$style[]           = '--rows:' . $show;
	?>
	<ol class="sc-apc__log">
		<?php foreach ( $lines as $i => $l ) : ?>
		<li<?php echo $i >= $show ? ' hidden' : ''; ?><?php echo $i === min( $show, count( $lines ) ) - 1 ? ' class="is-new"' : ''; ?>><time><?php echo esc_html( $l[0] ); ?></time><span><?php echo esc_html( $l[1] ); ?></span></li>
		<?php endforeach; ?>
	</ol>
	<?php
}
$picture = ob_get_clean();
?>
<div class="<?php echo esc_attr( implode( ' ', $cls ) ); ?>" style="<?php echo esc_attr( implode( ';', $style ) ); ?>" data-apc="<?php echo esc_attr( wp_json_encode( $data ) ); ?>">
	<div class="sc-apc__pic"<?php echo '' !== $alt ? ' role="img" aria-label="' . esc_attr( $alt ) . '"' : ' aria-hidden="true"'; ?>>
		<?php echo $picture; // phpcs:ignore WordPress.Security.EscapeOutput -- built from escaped parts above. ?>
	</div>
	<?php if ( '' !== $title || '' !== $text ) : ?>
	<div class="sc-apc__words">
		<?php if ( '' !== $title ) : ?><<?php echo $tag; // phpcs:ignore WordPress.Security.EscapeOutput -- one of h2, h3, h4, p. ?> class="sc-apc__title"><?php echo esc_html( $title ); ?></<?php echo $tag; // phpcs:ignore WordPress.Security.EscapeOutput -- as above. ?>><?php endif; ?>
		<?php if ( '' !== $text ) : ?><p class="sc-apc__text"><?php echo esc_html( $text ); ?></p><?php endif; ?>
	</div>
	<?php endif; ?>
</div>
