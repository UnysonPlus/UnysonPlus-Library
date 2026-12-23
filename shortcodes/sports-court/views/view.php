<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Sports Court — frontend render.
 *
 * The court is drawn here in HTML and CSS 3D, measured in metres (CSS var --m = one metre in px, set by
 * the stylesheet from the size of the stage with container units), so it needs no script to show. The
 * stylesheet holds it at the finished camera view; sports-court.js lifts it to the view from above and
 * plays the camera and the ball. Everything is decoration (aria-hidden): the section's words stay ordinary.
 *
 * @var array $atts
 */

$num  = function ( $k, $def, $min, $max ) use ( $atts ) {
	$v = isset( $atts[ $k ] ) && is_numeric( $atts[ $k ] ) ? 0 + $atts[ $k ] : $def;
	return max( $min, min( $max, $v ) );
};
$pick = function ( $k, $list, $def ) use ( $atts ) {
	return in_array( $atts[ $k ] ?? '', $list, true ) ? $atts[ $k ] : $def;
};
$yes  = function ( $k ) use ( $atts ) {
	return ( $atts[ $k ] ?? 'yes' ) !== 'no';
};
$f    = function ( $n ) {
	return rtrim( rtrim( number_format( (float) $n, 3, '.', '' ), '0' ), '.' );
};

$court = $pick( 'court', array( 'padel', 'tennis', 'pickleball', 'five' ), 'padel' );
$place = $pick( 'place', array( 'section', 'block' ), 'section' );
$land  = $pick( 'land', array( 'heading', 'target', 'court' ), 'heading' );

// Each court: width (across) and length (along) in metres, the ground around it (sides, ends), line width,
// net height, the default ball path (across, along, height), and colours.
$specs = array(
	'padel'      => array( 'W' => 10, 'L' => 20, 'apron' => array( 1.2, 1.2 ), 'lw' => 0.05, 'net' => 0.88, 'netw' => 10,
		'path' => array( array( 7.2, 19.2, 1.0 ), array( 2.6, 6.2, 0 ), array( 1.6, 0.02, 1.7 ) ), 'peak' => 1.4,
		'c' => array( '#1f4fb6', '#1a2f63', '#f5f7fb', 'rgba(214,226,240,.55)', '#d8f23b' ) ),
	'tennis'     => array( 'W' => 10.97, 'L' => 23.77, 'apron' => array( 3.66, 6.4 ), 'lw' => 0.05, 'net' => 0.914, 'netw' => 12.8,
		'path' => array( array( 8.6, 24.3, 2.7 ), array( 3.4, 4.4, 0 ), array( 2.2, -2.6, 1.7 ) ), 'peak' => 1.6,
		'c' => array( '#2e64a8', '#3f7d58', '#f5f7fb', 'rgba(214,226,240,.55)', '#d8f23b' ) ),
	'pickleball' => array( 'W' => 6.1, 'L' => 13.41, 'apron' => array( 3, 2.4 ), 'lw' => 0.05, 'net' => 0.86, 'netw' => 6.7,
		'path' => array( array( 4.6, 13.7, 0.5 ), array( 1.8, 3.0, 0 ), array( 1.2, -1.2, 1.0 ) ), 'peak' => 1.1,
		'c' => array( '#2a7d8f', '#1d4f63', '#f5f7fb', 'rgba(214,226,240,.55)', '#d8f23b' ) ),
	'five'       => array( 'W' => 18, 'L' => 36, 'apron' => array( 1, 1 ), 'lw' => 0.08, 'net' => 0, 'netw' => 0,
		'path' => array( array( 9, 30, 0.1 ), array( 6.5, 12, 0 ), array( 8.4, 0.6, 1.1 ) ), 'peak' => 2.2,
		'c' => array( '#2f8a47', '#236a38', '#f5f7fb', 'rgba(240,242,245,.9)', '#f8f8f6' ) ),
);
$s = $specs[ $court ];
$W = $s['W'];
$L = $s['L'];

// Lines, in metres: a = a bar (x, y, w, h); o = an outline (x, y, w, h); c = a circle outline (cx, cy, r).
$lw    = $s['lw'];
$lines = array();
$bar   = function ( $x, $y, $w, $h ) use ( &$lines ) { $lines[] = array( 'a', $x, $y, $w, $h ); };
switch ( $court ) {
	case 'padel':
		$bar( 0, 3.05 - $lw / 2, $W, $lw );
		$bar( 0, 16.95 - $lw / 2, $W, $lw );
		$bar( $W / 2 - $lw / 2, 3.05, $lw, 13.9 );
		break;
	case 'tennis':
		$lines[] = array( 'o', 0, 0, $W, $L );
		$bar( 1.37, 0, $lw, $L );
		$bar( $W - 1.37 - $lw, 0, $lw, $L );
		$bar( 1.37, $L / 2 - 6.4 - $lw / 2, $W - 2.74, $lw );
		$bar( 1.37, $L / 2 + 6.4 - $lw / 2, $W - 2.74, $lw );
		$bar( $W / 2 - $lw / 2, $L / 2 - 6.4, $lw, 12.8 );
		$bar( $W / 2 - $lw / 2, 0, $lw, 0.1 );
		$bar( $W / 2 - $lw / 2, $L - 0.1, $lw, 0.1 );
		break;
	case 'pickleball':
		$lines[] = array( 'o', 0, 0, $W, $L );
		$bar( 0, $L / 2 - 2.13 - $lw / 2, $W, $lw );
		$bar( 0, $L / 2 + 2.13 - $lw / 2, $W, $lw );
		$bar( $W / 2 - $lw / 2, 0, $lw, $L / 2 - 2.13 );
		$bar( $W / 2 - $lw / 2, $L / 2 + 2.13, $lw, $L / 2 - 2.13 );
		break;
	case 'five':
		$lines[] = array( 'o', 0, 0, $W, $L );
		$bar( 0, $L / 2 - $lw / 2, $W, $lw );
		$lines[] = array( 'c', $W / 2, $L / 2, 3 );
		$lines[] = array( 'c', $W / 2, 0, 6 );
		$lines[] = array( 'c', $W / 2, $L, 6 );
		$lines[] = array( 'd', $W / 2, $L / 2, 0.15 );
		$lines[] = array( 'd', $W / 2, 6, 0.12 );
		$lines[] = array( 'd', $W / 2, $L - 6, 0.12 );
		break;
}

$m = function ( $n ) use ( $f ) {
	return 'calc(' . $f( $n ) . '*var(--m))';
};
$box = function ( $x, $y, $w, $h ) use ( $m ) {
	return 'left:' . $m( $x ) . ';top:' . $m( $y ) . ';width:' . $m( $w ) . ';height:' . $m( $h );
};

// Walls, as boxes in plan (x, y, w, h) with the side they stand on and their height in metres.
$walls = array();
if ( $yes( 'walls' ) ) {
	if ( 'padel' === $court ) {
		$walls[] = array( 'end', 'glass', 0, 0, $W, 3 );
		$walls[] = array( 'end', 'glass', 0, $L, $W, 3 );
		foreach ( array( 'l', 'r' ) as $side ) {
			$walls[] = array( $side, 'glass', 0, 0, 4, 3 );
			$walls[] = array( $side, 'mesh', 0, 4, 12, 3 );
			$walls[] = array( $side, 'glass', 0, 16, 4, 3 );
		}
	} elseif ( 'five' === $court ) {
		$walls[] = array( 'end', 'board', 0, 0, $W, 1 );
		$walls[] = array( 'end', 'board', 0, $L, $W, 1 );
		foreach ( array( 'l', 'r' ) as $side ) {
			$walls[] = array( $side, 'board', 0, 0, $L, 1 );
		}
	}
}

// Colours: CSS custom properties, so a theme colour stays linked to Theme Settings.
$vars    = array( 'surface', 'surround', 'lines', 'glass', 'ball' );
$style   = '--W:' . $f( $W ) . ';--L:' . $f( $L ) . ';--FW:' . $f( $W + 2 * $s['apron'][0] ) . ';--FL:' . $f( $L + 2 * $s['apron'][1] ) . ';--fill:' . ( $num( 'fill', 84, 40, 100 ) / 100 );
foreach ( $vars as $i => $k ) {
	$css    = function_exists( 'sc_color_to_css' ) ? sc_color_to_css( $atts[ $k ] ?? '', '' ) : '';
	$style .= ';--court-' . $k . ':' . ( '' !== $css ? $css : $s['c'][ $i ] );
}
// The finished camera, per shape of the stage (wide or tall), for the stylesheet.
foreach ( array( 'w' => array( 60, 68, 60, 17, 10 ), 't' => array( 60, -6, 80, 0, 24 ) ) as $p => $def ) {
	$style .= ';--' . $p . '-rx:' . $num( $p . '_tilt', $def[0], 0, 80 ) . 'deg';
	$style .= ';--' . $p . '-rz:' . $num( $p . '_turn', $def[1], -180, 180 ) . 'deg';
	$style .= ';--' . $p . '-s:' . ( $num( $p . '_size', $def[2], 20, 150 ) / 100 );
	$style .= ';--' . $p . '-x:' . $num( $p . '_across', $def[3], -50, 50 );
	$style .= ';--' . $p . '-y:' . $num( $p . '_down', $def[4], -50, 50 );
}
if ( 'block' === $place ) {
	$style .= ';height:' . $num( 'height', 560, 240, 1200 ) . 'px';
}

// A typed point ("7.2, 19.2, 1") or the court's own.
$pt = function ( $k, $def, $n ) use ( $atts ) {
	$raw = is_string( $atts[ $k ] ?? null ) ? $atts[ $k ] : '';
	if ( preg_match_all( '/-?\d+(?:\.\d+)?/', $raw, $mm ) && count( $mm[0] ) >= $n ) {
		$out = array_map( 'floatval', array_slice( $mm[0], 0, 3 ) );
		while ( count( $out ) < 3 ) {
			$out[] = 0;
		}
		return $out;
	}
	return $def;
};
$path = array( $pt( 'serve', $s['path'][0], 3 ), $pt( 'bounce', $s['path'][1], 2 ), $pt( 'leave', $s['path'][2], 3 ) );
$path[1][2] = 0;

$editor = function_exists( 'fw_is_editor_context' ) && fw_is_editor_context();
$target = trim( preg_replace( '/[^A-Za-z0-9_#.\-\s>:\[\]="\']/', '', (string) ( $atts['target'] ?? '' ) ) );
if ( 'target' === $land && '' === $target ) {
	$land = 'heading';
}

$data = array(
	'court' => $court,
	'W'     => $W,
	'L'     => $L,
	'path'  => $path,
	'peak'  => $s['peak'],
	'ball'  => $yes( 'ball_on' ),
	'land'  => $land,
	'tgt'   => $target,
	'trail' => $yes( 'trail' ),
	'start' => ( $atts['start'] ?? '' ) === 'load' ? 'load' : 'view',
	'speed' => $num( 'speed', 100, 40, 250 ) / 100,
	'still' => $editor,
	'wide'  => array( $num( 'w_tilt', 60, 0, 80 ), $num( 'w_turn', 68, -180, 180 ), $num( 'w_size', 60, 20, 150 ) / 100, $num( 'w_across', 17, -50, 50 ), $num( 'w_down', 10, -50, 50 ) ),
	'tall'  => array( $num( 't_tilt', 60, 0, 80 ), $num( 't_turn', -6, -180, 180 ), $num( 't_size', 80, 20, 150 ) / 100, $num( 't_across', 0, -50, 50 ), $num( 't_down', 24, -50, 50 ) ),
);

$word    = trim( wp_strip_all_tags( (string) ( $atts['word'] ?? '' ) ) );
$classes = 'sc-court sc-court--' . $court . ' sc-court--' . $place . ( 'section' === $place ? ' upw-bg-layer' : '' ) . ( $editor ? ' is-end' : '' );
$a       = $s['apron'];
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
<div<?php echo '' !== $upw_wid ? ' id="' . esc_attr( $upw_wid ) . '"' : ''; ?> class="<?php echo esc_attr( $classes ); ?><?php echo esc_attr( $upw_wcls ); ?>" style="<?php echo esc_attr( $upw_wsty . $style ); ?>"<?php echo $upw_wrest; // phpcs:ignore WordPress.Security.EscapeOutput -- built by fw_attr_to_html(). ?> data-court="<?php echo esc_attr( wp_json_encode( $data ) ); ?>" aria-hidden="true">
	<div class="sc-court__stage">
		<div class="sc-court__plan">
			<div class="sc-court__apron" style="<?php echo esc_attr( $box( -$a[0], -$a[1], $W + 2 * $a[0], $L + 2 * $a[1] ) ); ?>"></div>
			<div class="sc-court__floor"></div>
			<div class="sc-court__lines">
				<?php
				foreach ( $lines as $l ) {
					if ( 'a' === $l[0] ) {
						echo '<i class="sc-court__ln" style="' . esc_attr( $box( $l[1], $l[2], $l[3], $l[4] ) ) . '"></i>';
					} elseif ( 'o' === $l[0] ) {
						echo '<i class="sc-court__ln sc-court__ln--o" style="' . esc_attr( $box( $l[1], $l[2], $l[3], $l[4] ) . ';--lw:' . $f( $lw ) ) . '"></i>';
					} elseif ( 'c' === $l[0] ) {
						echo '<i class="sc-court__ln sc-court__ln--o sc-court__ln--c" style="' . esc_attr( $box( $l[1] - $l[3], $l[2] - $l[3], 2 * $l[3], 2 * $l[3] ) . ';--lw:' . $f( $lw ) ) . '"></i>';
					} else {
						echo '<i class="sc-court__ln sc-court__ln--c" style="' . esc_attr( $box( $l[1] - $l[3], $l[2] - $l[3], 2 * $l[3], 2 * $l[3] ) ) . '"></i>';
					}
				}
				?>
			</div>
			<?php if ( '' !== $word ) : ?>
				<div class="sc-court__word"><?php echo esc_html( $word ); ?></div>
			<?php endif; ?>
			<?php
			foreach ( $walls as $wl ) {
				list( $side, $kind, , $y, $len, $h ) = $wl;
				if ( 'end' === $side ) {
					$st = 'left:0;top:' . $m( $y ) . ';width:' . $m( $len ) . ';height:' . $m( $h ) . ';transform:rotateX(90deg)';
				} elseif ( 'l' === $side ) {
					$st = 'left:0;top:' . $m( $y ) . ';width:' . $m( $h ) . ';height:' . $m( $len ) . ';transform-origin:left center;transform:rotateY(-90deg)';
				} else {
					$st = 'left:' . $m( $W - $h ) . ';top:' . $m( $y ) . ';width:' . $m( $h ) . ';height:' . $m( $len ) . ';transform-origin:right center;transform:rotateY(90deg)';
				}
				echo '<i class="sc-court__wall sc-court__wall--' . esc_attr( $kind ) . '" style="' . esc_attr( $st ) . '"></i>';
			}
			if ( 'five' === $court && $yes( 'walls' ) ) {
				foreach ( array( 0, $L ) as $gy ) {
					echo '<i class="sc-court__goal" style="' . esc_attr( 'left:' . $m( $W / 2 - 1.5 ) . ';top:' . $m( $gy ) . ';width:' . $m( 3 ) . ';height:' . $m( 2 ) . ';transform:rotateX(90deg)' ) . '"></i>';
				}
			}
			if ( $s['net'] > 0 ) {
				echo '<i class="sc-court__net" style="' . esc_attr( 'left:' . $m( ( $W - $s['netw'] ) / 2 ) . ';top:' . $m( $L / 2 ) . ';width:' . $m( $s['netw'] ) . ';height:' . $m( $s['net'] ) ) . '"></i>';
			}
			?>
			<i class="sc-court__shadow"></i>
			<i class="sc-court__proxy"></i>
		</div>
	</div>
</div>
<noscript><style>.sc-court .sc-court__plan{transform:var(--court-end)}</style></noscript>
