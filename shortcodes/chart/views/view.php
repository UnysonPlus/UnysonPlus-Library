<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Chart — frontend render.
 *
 * The chart is drawn here, in its FINAL state, as SVG paths and positioned HTML (the bars, dots and labels), so it
 * is sharp at any size and reads without the script, in the page builder and the Live Editor. The script puts it
 * back to the start and draws it in when it comes into view, and shows the values under the pointer. Screen readers
 * get a summary and the values as a table; the drawing itself is hidden from them.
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
$words = function ( $k, $def = '' ) use ( $atts ) {
	return trim( wp_strip_all_tags( (string) ( isset( $atts[ $k ] ) ? $atts[ $k ] : $def ) ) );
};
$yes    = function ( $k, $def ) use ( $atts ) {
	return 'yes' === ( isset( $atts[ $k ] ) ? $atts[ $k ] : $def );
};
$editor = function_exists( 'fw_is_editor_context' ) && fw_is_editor_context();

$type   = $pick( 'type', array( 'line', 'area', 'bars', 'stacked', 'donut' ), 'line' );
$tag    = $pick( 'title_tag', array( 'h2', 'h3', 'h4', 'p' ), 'h3' );
$title  = $words( 'title' );
$note   = $words( 'note' );
$before = isset( $atts['before'] ) ? wp_strip_all_tags( (string) $atts['before'] ) : '';
$after  = isset( $atts['after'] ) ? wp_strip_all_tags( (string) $atts['after'] ) : '';
$is_xy  = 'donut' !== $type;
$is_ln  = 'line' === $type || 'area' === $type;

// ---- the table: series names, then rows of a label and one number per series
$names = array_values( array_filter( array_map( 'trim', explode( ',', $words( 'series', 'Last year, This year' ) ) ), 'strlen' ) );
$names = array_slice( $names ? $names : array( __( 'Value', 'fw' ) ), 0, 3 );
if ( 'donut' === $type ) {
	$names = array_slice( $names, 0, 1 );
}
$ns   = count( $names );
$rows = array();
$dec  = 0;
foreach ( preg_split( '/\r\n|\r|\n/', (string) ( $atts['data'] ?? "Jan | 18 | 24\nFeb | 22 | 31\nMar | 31 | 42\nApr | 28 | 47\nMay | 36 | 58\nJun | 41 | 73" ) ) as $line ) {
	$cells = array_map( 'trim', explode( '|', wp_strip_all_tags( $line ) ) );
	if ( count( $cells ) < 2 || '' === $cells[0] ) {
		continue;
	}
	$vals = array();
	for ( $s = 0; $s < $ns; $s++ ) {
		$raw = isset( $cells[ $s + 1 ] ) ? str_replace( array( ',', ' ' ), '', $cells[ $s + 1 ] ) : '';
		$v   = is_numeric( $raw ) ? max( 0, (float) $raw ) : 0;
		if ( is_numeric( $raw ) && false !== strpos( $raw, '.' ) ) {
			$dec = max( $dec, min( 3, strlen( rtrim( substr( $raw, strpos( $raw, '.' ) + 1 ), '0' ) ) ) );
		}
		$vals[] = $v;
	}
	$rows[] = array( $cells[0], $vals );
	if ( count( $rows ) >= 24 ) {
		break;
	}
}
if ( ! $rows ) {
	$rows = array( array( 'A', array_fill( 0, $ns, 1 ) ) );
}
$n   = count( $rows );
$fmt = function ( $v, $d = null ) use ( $before, $after, $dec ) {
	$d = null === $d ? $dec : $d;
	return $before . ( function_exists( 'number_format_i18n' ) ? number_format_i18n( $v, $d ) : number_format( $v, $d ) ) . $after;
};

$top = 0;
foreach ( $rows as $r ) {
	$top = max( $top, 'stacked' === $type ? array_sum( $r[1] ) : max( $r[1] ) );
}
// ---- the scale: the smallest round step that reaches the top in five steps or fewer
$step  = 1;
$steps = 4;
if ( $top > 0 ) {
	$mag = pow( 10, floor( log10( $top / 5 ) ) );
	foreach ( array( 1, 2, 2.5, 5, 10, 20 ) as $m ) {
		if ( ceil( $top / ( $m * $mag ) - 1e-9 ) <= 5 ) {
			$step = $m * $mag;
			break;
		}
	}
	$steps = max( 2, (int) ceil( $top / $step - 1e-9 ) );
}
$top      = $step * $steps;
$step_dec = 0;
while ( $step_dec < 3 && abs( round( $step, $step_dec ) - $step ) > 1e-9 ) {
	$step_dec++;
}
$y        = function ( $v ) use ( $top ) {
	return $top > 0 ? $v / $top : 0;
};
$x        = function ( $i ) use ( $n ) {
	return $n > 1 ? $i / ( $n - 1 ) : 0.5;
};
$pc       = function ( $f ) {
	return rtrim( rtrim( number_format( $f * 100, 3, '.', '' ), '0' ), '.' ) . '%';
};

// ---- colours
$style = array(
	'--chart-h:' . (int) $num( 'height', 300, 160, 600 ) . 'px',
	'--chart-r:' . (int) $num( 'radius', 4, 0, 16 ) . 'px',
);
foreach ( array( 'color_1' => '--c1', 'color_2' => '--c2', 'color_3' => '--c3', 'color_4' => '--c4', 'color_5' => '--c5', 'text' => '--chart-ink' ) as $k => $var ) {
	if ( '' !== $hue( $k ) ) {
		$style[] = $var . ':' . $hue( $k );
	}
}
// Slice i of a donut: the five colours in turn, each round a little lighter.
$slice = function ( $i ) {
	$base = 'var(--c' . ( 1 + $i % 5 ) . ')';
	$mix  = (int) floor( $i / 5 ) * 22;
	return $mix ? 'color-mix(in srgb, ' . $base . ' ' . max( 20, 100 - $mix ) . '%, #fff)' : $base;
};

$cls = array( 'sc-chart', 'sc-chart--' . $type );
if ( '' !== $hue( 'text' ) ) {
	$cls[] = 'has-ink';
}
$grid = $is_xy && $yes( 'grid', 'yes' );
if ( $grid ) {
	$cls[] = 'has-grid';
}
if ( $n > 8 ) {
	$cls[] = 'is-many';
}

// ---- for the script: what the pointer shows
$data = array(
	'type'   => $type,
	'replay' => $yes( 'replay', 'no' ),
	'still'  => $editor,
	'names'  => $names,
	'ns'     => $ns,
	'rows'   => array(),
);
$total = 0;
foreach ( $rows as $r ) {
	$total += $r[1][0];
}
foreach ( $rows as $r ) {
	$cells = array();
	foreach ( $r[1] as $v ) {
		$cells[] = $fmt( $v );
	}
	if ( 'donut' === $type ) {
		$cells[0] .= $total > 0 ? ' · ' . ( function_exists( 'number_format_i18n' ) ? number_format_i18n( 100 * $r[1][0] / $total, 1 ) : round( 100 * $r[1][0] / $total, 1 ) ) . '%' : '';
	}
	if ( 'stacked' === $type && $ns > 1 ) {
		$cells[] = $fmt( array_sum( $r[1] ) );
	}
	$data['rows'][] = array( $r[0], $cells, round( $y( 'stacked' === $type ? array_sum( $r[1] ) : max( $r[1] ) ), 4 ) );
}
if ( 'stacked' === $type && $ns > 1 ) {
	$data['names'][] = __( 'Total', 'fw' );
}

// ---- the drawing
ob_start();
if ( $is_ln ) {
	$smooth = $yes( 'smooth', 'yes' );
	$path   = function ( $pts ) use ( $smooth ) {
		$c = count( $pts );
		$d = 'M' . $pts[0][0] . ' ' . $pts[0][1];
		if ( ! $smooth || $c < 3 ) {
			for ( $i = 1; $i < $c; $i++ ) {
				$d .= 'L' . $pts[ $i ][0] . ' ' . $pts[ $i ][1];
			}
			return $d;
		}
		// Monotone cubic (Fritsch–Carlson): smooth, and never swings past a point or below the floor.
		$dx = array();
		$m  = array();
		for ( $i = 0; $i < $c - 1; $i++ ) {
			$dx[ $i ] = $pts[ $i + 1 ][0] - $pts[ $i ][0];
			$m[ $i ]  = $dx[ $i ] ? ( $pts[ $i + 1 ][1] - $pts[ $i ][1] ) / $dx[ $i ] : 0;
		}
		$t = array( $m[0] );
		for ( $i = 1; $i < $c - 1; $i++ ) {
			$t[ $i ] = ( $m[ $i - 1 ] * $m[ $i ] <= 0 ) ? 0 : ( $m[ $i - 1 ] + $m[ $i ] ) / 2;
		}
		$t[ $c - 1 ] = $m[ $c - 2 ];
		for ( $i = 0; $i < $c - 1; $i++ ) {
			if ( 0 == $m[ $i ] ) { // phpcs:ignore WordPress.PHP.StrictComparisons.LooseComparison
				$t[ $i ]     = 0;
				$t[ $i + 1 ] = 0;
				continue;
			}
			$a = $t[ $i ] / $m[ $i ];
			$b = $t[ $i + 1 ] / $m[ $i ];
			$h = $a * $a + $b * $b;
			if ( $h > 9 ) {
				$k           = 3 / sqrt( $h );
				$t[ $i ]     = $k * $a * $m[ $i ];
				$t[ $i + 1 ] = $k * $b * $m[ $i ];
			}
		}
		for ( $i = 0; $i < $c - 1; $i++ ) {
			$h  = $dx[ $i ] / 3;
			$d .= 'C' . round( $pts[ $i ][0] + $h, 2 ) . ' ' . round( $pts[ $i ][1] + $t[ $i ] * $h, 2 ) . ' '
				. round( $pts[ $i + 1 ][0] - $h, 2 ) . ' ' . round( $pts[ $i + 1 ][1] - $t[ $i + 1 ] * $h, 2 ) . ' '
				. $pts[ $i + 1 ][0] . ' ' . $pts[ $i + 1 ][1];
		}
		return $d;
	};
	echo '<svg class="sc-chart__svg" viewBox="0 0 1000 1000" preserveAspectRatio="none" focusable="false">';
	for ( $s = $ns - 1; $s >= 0; $s-- ) { // the first series on top
		$pts = array();
		foreach ( $rows as $i => $r ) {
			$pts[] = array( round( 1000 * $x( $i ), 2 ), round( 1000 - 1000 * $y( $r[1][ $s ] ), 2 ) );
		}
		$d = $path( $pts );
		if ( 'area' === $type ) {
			echo '<path class="sc-chart__fill" style="--c:var(--c' . ( $s + 1 ) . ')" d="' . esc_attr( $d . 'L' . $pts[ count( $pts ) - 1 ][0] . ' 1000L' . $pts[0][0] . ' 1000Z' ) . '"/>';
		}
		echo '<path class="sc-chart__line" style="--c:var(--c' . ( $s + 1 ) . ')" d="' . esc_attr( $d ) . '"/>';
	}
	echo '</svg>';
	if ( $yes( 'dots', 'yes' ) ) {
		foreach ( $rows as $i => $r ) {
			for ( $s = $ns - 1; $s >= 0; $s-- ) {
				echo '<i class="sc-chart__dot" data-i="' . (int) $i . '" style="left:' . esc_attr( $pc( $x( $i ) ) ) . ';bottom:' . esc_attr( $pc( $y( $r[1][ $s ] ) ) ) . ';--c:var(--c' . ( $s + 1 ) . ');--x:' . esc_attr( round( $x( $i ), 3 ) ) . '"></i>';
			}
		}
	}
	echo '<i class="sc-chart__guide"></i>';
} elseif ( $is_xy ) {
	$show_vals = 'bars' === $type && $yes( 'values', 'no' );
	echo '<div class="sc-chart__groups" style="--n:' . (int) $n . ';--s:' . (int) $ns . '">';
	foreach ( $rows as $i => $r ) {
		echo '<div class="sc-chart__group" data-i="' . (int) $i . '" style="--i:' . (int) $i . '">';
		if ( 'stacked' === $type ) {
			echo '<div class="sc-chart__stack" style="height:' . esc_attr( $pc( $y( array_sum( $r[1] ) ) ) ) . '">';
			$sum = array_sum( $r[1] );
			foreach ( $r[1] as $s => $v ) {
				if ( $v > 0 ) {
					echo '<i class="sc-chart__seg" style="height:' . esc_attr( $pc( $sum > 0 ? $v / $sum : 0 ) ) . ';--c:var(--c' . ( $s + 1 ) . ')"></i>';
				}
			}
			echo '</div>';
		} else {
			foreach ( $r[1] as $s => $v ) {
				echo '<i class="sc-chart__bar" style="height:' . esc_attr( $pc( $y( $v ) ) ) . ';--c:var(--c' . ( $s + 1 ) . ')">'
					. ( $show_vals ? '<b>' . esc_html( $fmt( $v ) ) . '</b>' : '' ) . '</i>';
			}
		}
		echo '</div>';
	}
	echo '</div>';
}
$drawing = ob_get_clean();

$title_html = '' !== $title ? '<' . $tag . ' class="sc-chart__title">' . esc_html( $title ) . '</' . $tag . '>' : '';
$summary    = $words( 'alt' );
$summary    = '' !== $summary ? $summary : $title;
?>
<figure class="<?php echo esc_attr( implode( ' ', $cls ) ); ?>" style="<?php echo esc_attr( implode( ';', $style ) ); ?>" data-chart="<?php echo esc_attr( wp_json_encode( $data ) ); ?>">
	<?php echo $title_html; // phpcs:ignore WordPress.Security.EscapeOutput -- escaped above. ?>
	<?php if ( $is_xy ) : ?>
	<div class="sc-chart__plot" aria-hidden="true">
		<?php if ( $grid ) : ?>
		<div class="sc-chart__grid">
			<?php for ( $g = 0; $g <= $steps; $g++ ) : ?>
			<span style="bottom:<?php echo esc_attr( $pc( $g / $steps ) ); ?>"><b><?php echo esc_html( $g ? $fmt( $step * $g, $step_dec ) : '0' ); ?></b></span>
			<?php endfor; ?>
		</div>
		<?php endif; ?>
		<div class="sc-chart__area"><?php echo $drawing; // phpcs:ignore WordPress.Security.EscapeOutput -- built from escaped parts above. ?></div>
		<div class="sc-chart__x">
			<?php foreach ( $rows as $i => $r ) : ?>
			<span<?php echo $is_ln ? ' style="left:' . esc_attr( $pc( $x( $i ) ) ) . '"' : ''; ?><?php echo ( $n > 8 && $i % 2 ) ? ' class="is-odd"' : ''; ?>><?php echo esc_html( $r[0] ); ?></span>
			<?php endforeach; ?>
		</div>
		<div class="sc-chart__tip" hidden></div>
	</div>
	<?php else : ?>
	<div class="sc-chart__donut" aria-hidden="true">
		<svg viewBox="0 0 100 100" focusable="false">
			<?php
			$at   = 0;
			$gap  = $n > 1 ? 0.6 : 0;
			$hole = $num( 'hole', 62, 0, 85 ) / 100; // the ring runs from the hole to the edge: its middle and its width
			$ring = 'r="' . round( 25 * ( 1 + $hole ), 3 ) . '" stroke-width="' . round( 50 * ( 1 - $hole ), 3 ) . '"';
			foreach ( $rows as $i => $r ) {
				$f = $total > 0 ? $r[1][0] / $total : 0;
				if ( $f <= 0 ) {
					continue;
				}
				$len = max( 0.01, 100 * $f - $gap );
				echo '<circle class="sc-chart__slice" data-i="' . (int) $i . '" cx="50" cy="50" ' . $ring . ' pathLength="100" transform="rotate(' . esc_attr( round( -90 + 360 * $at, 3 ) ) . ' 50 50)"'
					. ' style="--c:' . esc_attr( $slice( $i ) ) . ';--len:' . esc_attr( round( $len, 3 ) ) . ';--at:' . esc_attr( round( $at, 4 ) ) . ';--f:' . esc_attr( round( $f, 4 ) ) . '"></circle>';
				$at += $f;
			}
			?>
		</svg>
		<?php
		$cv = trim( (string) ( $atts['center_value'] ?? '' ) );
		$cv = '' === $cv ? $fmt( $total ) : ( '-' === $cv ? '' : wp_strip_all_tags( $cv ) );
		$cw = $words( 'center_words', __( 'in total', 'fw' ) );
		if ( ( '' !== $cv || '' !== $cw ) && $num( 'hole', 62, 0, 85 ) >= 40 ) :
			?>
		<div class="sc-chart__center"><?php echo '' !== $cv ? '<b>' . esc_html( $cv ) . '</b>' : ''; ?><?php echo '' !== $cw ? '<span>' . esc_html( $cw ) . '</span>' : ''; ?></div>
		<?php endif; ?>
		<div class="sc-chart__tip" hidden></div>
	</div>
	<?php endif; ?>
	<?php if ( $yes( 'legend', 'yes' ) && ( 'donut' === $type ? $n > 1 : $ns > 1 ) ) : ?>
	<ul class="sc-chart__key" aria-hidden="true">
		<?php if ( 'donut' === $type ) : ?>
			<?php foreach ( $rows as $i => $r ) : ?>
		<li style="--c:<?php echo esc_attr( $slice( $i ) ); ?>"><?php echo esc_html( $r[0] ); ?></li>
			<?php endforeach; ?>
		<?php else : ?>
			<?php foreach ( $names as $s => $nm ) : ?>
		<li style="--c:var(--c<?php echo (int) ( $s + 1 ); ?>)"><?php echo esc_html( $nm ); ?></li>
			<?php endforeach; ?>
		<?php endif; ?>
	</ul>
	<?php endif; ?>
	<div class="sc-chart__sr"><table class="sc-chart__table">
		<?php if ( '' !== $summary ) : ?><caption><?php echo esc_html( $summary ); ?></caption><?php endif; ?>
		<thead><tr><td></td><?php foreach ( $data['names'] as $nm ) : ?><th scope="col"><?php echo esc_html( $nm ); ?></th><?php endforeach; ?></tr></thead>
		<tbody>
			<?php foreach ( $data['rows'] as $r ) : ?>
			<tr><th scope="row"><?php echo esc_html( $r[0] ); ?></th><?php foreach ( $r[1] as $c ) : ?><td><?php echo esc_html( $c ); ?></td><?php endforeach; ?></tr>
			<?php endforeach; ?>
		</tbody>
	</table></div>
	<?php if ( '' !== $note ) : ?><figcaption class="sc-chart__note"><?php echo esc_html( $note ); ?></figcaption><?php endif; ?>
</figure>
