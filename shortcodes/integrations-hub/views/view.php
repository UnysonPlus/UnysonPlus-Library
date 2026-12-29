<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Integrations Hub — frontend render.
 *
 * Everything is worked out here: each logo's place (in a ring, two rings, or two side columns) and the SVG line from
 * it to the middle. The logos are a real list of links, so it reads and works without the script; integrations-hub.js
 * only plays the entrance, starts the pulses when it comes into view, and lights a logo's line on hover and focus.
 * "Two sides" carries a second set of places (the ring) and a second drawing for phones.
 *
 * @var array $atts
 */

$css = function ( $v, $default = '' ) {
	$c = function_exists( 'sc_color_to_css' ) ? (string) sc_color_to_css( $v, '' ) : ( is_string( $v ) ? $v : '' );
	return $c !== '' ? $c : $default;
};
$num = function ( $k, $default, $min, $max ) use ( $atts ) {
	$v = $atts[ $k ] ?? $default;
	return max( $min, min( $max, is_numeric( $v ) ? (float) $v : $default ) );
};
$tag = function ( $k, $default, $allowed ) use ( $atts ) {
	$v = (string) ( $atts[ $k ] ?? $default );
	return in_array( $v, $allowed, true ) ? $v : $default;
};
$yes = function ( $k, $default ) use ( $atts ) {
	return ( (string) ( $atts[ $k ] ?? $default ) ) === 'yes';
};
$img = function ( $v ) {
	if ( ! is_array( $v ) ) {
		return '';
	}
	$id = (int) ( $v['attachment_id'] ?? 0 );
	$u  = $id ? wp_get_attachment_image_url( $id, 'medium' ) : '';
	return $u ? $u : (string) ( $v['url'] ?? '' );
};
$initials = function ( $name ) {
	$w = preg_split( '/\s+/u', trim( (string) $name ), -1, PREG_SPLIT_NO_EMPTY );
	if ( ! $w ) {
		return '?';
	}
	$s = mb_substr( $w[0], 0, 1 ) . ( isset( $w[1] ) ? mb_substr( $w[1], 0, 1 ) : mb_substr( $w[0], 1, 1 ) );
	return mb_strtoupper( $s );
};

$apps = array();
foreach ( (array) ( $atts['apps'] ?? array() ) as $a ) {
	if ( ! is_array( $a ) ) {
		continue;
	}
	$name = trim( (string) ( $a['name'] ?? '' ) );
	$logo = $img( $a['logo'] ?? null );
	if ( '' === $name && '' === $logo ) {
		continue;
	}
	$apps[] = array(
		'name' => '' !== $name ? $name : __( 'App', 'fw' ),
		'logo' => $logo,
		'url'  => trim( (string) ( $a['url'] ?? '' ) ),
		'tab'  => ( (string) ( $a['new_tab'] ?? 'no' ) ) === 'yes',
	);
	if ( count( $apps ) >= 16 ) {
		break;
	}
}
if ( ! $apps ) {
	return;
}

$n      = count( $apps );
$layout = $tag( 'layout', 'orbit', array( 'orbit', 'sides' ) );
$curved = $tag( 'lines', 'curved', array( 'curved', 'straight' ) ) === 'curved';
$width  = (int) $num( 'width', 640, 280, 1200 );

// ---- places: a ring (or two) in a 1000 x 1000 box ----
$ring = function () use ( $n ) {
	$pts = array();
	if ( $n <= 8 ) {
		for ( $i = 0; $i < $n; $i++ ) {
			$a     = -M_PI / 2 + $i * 2 * M_PI / $n;
			$pts[] = array( 500 + cos( $a ) * 360, 500 + sin( $a ) * 360 );
		}
		return array( $pts, 15 );
	}
	$in = (int) round( $n * 0.4 );
	$out = $n - $in;
	for ( $i = 0; $i < $in; $i++ ) {
		$a     = -M_PI / 2 + $i * 2 * M_PI / $in;
		$pts[] = array( 500 + cos( $a ) * 235, 500 + sin( $a ) * 235 );
	}
	for ( $i = 0; $i < $out; $i++ ) {
		$a     = -M_PI / 2 + ( $i + 0.5 ) * 2 * M_PI / $out;
		$pts[] = array( 500 + cos( $a ) * 430, 500 + sin( $a ) * 430 );
	}
	return array( $pts, 11 );
};
// ---- places: two side columns in a 1000 x H box ----
$sides = function () use ( $n ) {
	$left  = (int) ceil( $n / 2 );
	$right = $n - $left;
	$rows  = max( $left, $right );
	$h     = max( 420, 110 * $rows + 60 );
	$pts   = array();
	foreach ( array( array( $left, 90 ), array( $right, 910 ) ) as $col ) {
		for ( $i = 0; $i < $col[0]; $i++ ) {
			$pts[] = array( $col[1], $col[0] > 1 ? 70 + $i * ( $h - 140 ) / ( $col[0] - 1 ) : $h / 2 );
		}
	}
	return array( $pts, $h );
};
// ---- a line from an app to the middle (the pulses run app -> middle) ----
$path = function ( $p, $c, $kind, $trim = 0 ) use ( $curved ) {
	$f = function ( $v ) {
		return round( $v, 1 );
	};
	// Plain tiles: start the line at the logo's edge, so it never shows through an outline icon.
	if ( $trim > 0 ) {
		if ( ! $curved ) {
			$to = $c;
		} elseif ( 'sides' === $kind ) {
			$to = array( $c[0], $p[1] );
		} else {
			$to = array( ( $p[0] + $c[0] ) / 2 - ( $c[1] - $p[1] ) / 6, ( $p[1] + $c[1] ) / 2 + ( $c[0] - $p[0] ) / 6 );
		}
		$len = hypot( $to[0] - $p[0], $to[1] - $p[1] );
		if ( $len > $trim * 2 ) {
			$p = array( $p[0] + ( $to[0] - $p[0] ) / $len * $trim, $p[1] + ( $to[1] - $p[1] ) / $len * $trim );
		}
	}
	if ( ! $curved ) {
		return 'M' . $f( $p[0] ) . ' ' . $f( $p[1] ) . 'L' . $f( $c[0] ) . ' ' . $f( $c[1] );
	}
	if ( 'sides' === $kind ) {
		$dx = ( $c[0] - $p[0] ) * 0.55;
		return 'M' . $f( $p[0] ) . ' ' . $f( $p[1] ) . 'C' . $f( $p[0] + $dx ) . ' ' . $f( $p[1] ) . ' ' . $f( $c[0] - $dx ) . ' ' . $f( $c[1] ) . ' ' . $f( $c[0] ) . ' ' . $f( $c[1] );
	}
	// a gentle bow: the control point is the midpoint pushed sideways by a sixth of the length
	$mx = ( $p[0] + $c[0] ) / 2;
	$my = ( $p[1] + $c[1] ) / 2;
	$dx = $c[0] - $p[0];
	$dy = $c[1] - $p[1];
	return 'M' . $f( $p[0] ) . ' ' . $f( $p[1] ) . 'Q' . $f( $mx - $dy / 6 ) . ' ' . $f( $my + $dx / 6 ) . ' ' . $f( $c[0] ) . ' ' . $f( $c[1] );
};
$svg = function ( $pts, $c, $w, $h, $kind, $class, $trim = 0 ) use ( $path ) {
	$o = '<svg class="sc-ihub__lines ' . $class . '" viewBox="0 0 ' . $w . ' ' . round( $h ) . '" preserveAspectRatio="none" aria-hidden="true" focusable="false">';
	foreach ( $pts as $i => $p ) {
		$d  = $path( $p, $c, $kind, $trim );
		$o .= '<path class="sc-ihub__line" data-i="' . $i . '" d="' . $d . '" pathLength="100"/>';
		$o .= '<path class="sc-ihub__pulse" data-i="' . $i . '" d="' . $d . '" pathLength="100" style="--d:' . round( fmod( $i * 0.53, 2.4 ), 2 ) . 's"/>';
	}
	return $o . '</svg>';
};

list( $rp, $rt ) = $ring();
$tile_style = $tag( 'tile', 'card', array( 'card', 'circle', 'plain' ) );
$cut        = 'plain' === $tile_style ? 4.6 : 0; // x tile % = half the logo, in viewBox units
if ( 'sides' === $layout ) {
	list( $sp, $sh ) = $sides();
	$main  = $sp;
	$box_h = $sh;
	$tile  = 9; // % of the width
	$draw  = $svg( $sp, array( 500, $sh / 2 ), 1000, $sh, 'sides', 'sc-ihub__lines--wide', 9 * $cut ) . $svg( $rp, array( 500, 500 ), 1000, 1000, 'orbit', 'sc-ihub__lines--ring', $rt * $cut );
} else {
	$main  = $rp;
	$box_h = 1000;
	$tile  = $rt;
	$draw  = $svg( $rp, array( 500, 500 ), 1000, 1000, 'orbit', '', $rt * $cut );
}

$classes    = array( 'sc-ihub', 'sc-ihub--' . $layout, 'sc-ihub--' . $tile_style, 'sc-ihub--names-' . $tag( 'names', 'hover', array( 'hover', 'always' ) ) );
$pulses     = $tag( 'pulses', 'loop', array( 'loop', 'once', 'off' ) );
$classes[]  = 'sc-ihub--pulses-' . $pulses;
if ( $yes( 'entrance', 'yes' ) ) {
	$classes[] = 'sc-ihub--enter';
}
$accent = $css( $atts['accent'] ?? '', '#2563eb' );
$style  = array(
	'--ihub-w:' . $width . 'px',
	'--ihub-ratio:' . ( 'sides' === $layout ? '1000 / ' . round( $box_h ) : '1 / 1' ),
	'--ihub-t:' . $tile,
	'--ihub-rt:' . $rt,
	'--ihub-acc:' . $accent,
	'--ihub-line:' . $css( $atts['line'] ?? '', '#cbd5e1' ),
	'--ihub-bg:' . $css( $atts['tile_bg'] ?? '', '#ffffff' ),
);
$cbg = $css( $atts['centre_bg'] ?? '' );
if ( '' !== $cbg ) {
	$style[] = '--ihub-cbg:' . $cbg;
}
$tc = $css( $atts['text'] ?? '' );
if ( '' !== $tc ) {
	$style[] = '--ihub-text:' . $tc;
}
$me      = trim( (string) ( $atts['logo_alt'] ?? '' ) );
$me      = '' !== $me ? $me : __( 'Your app', 'fw' );
$me_logo = $img( $atts['logo'] ?? null );
$pc      = function ( $v, $of ) {
	return round( $v / $of * 100, 3 ) . '%';
};
?>
<div class="<?php echo esc_attr( implode( ' ', $classes ) ); ?>" style="<?php echo esc_attr( implode( ';', $style ) ); ?>">
	<div class="sc-ihub__stage">
		<?php echo $draw; // phpcs:ignore -- built above from numbers only. ?>
		<div class="sc-ihub__me" role="img" aria-label="<?php echo esc_attr( $me ); ?>">
			<?php if ( $me_logo ) : ?>
				<img src="<?php echo esc_url( $me_logo ); ?>" alt="" loading="lazy" decoding="async">
			<?php else : ?>
				<span class="sc-ihub__ini" aria-hidden="true"><?php echo esc_html( $initials( $me ) ); ?></span>
			<?php endif; ?>
		</div>
		<ul class="sc-ihub__apps" aria-label="<?php echo esc_attr( sprintf( /* translators: %s: the product's name */ __( 'Apps that connect to %s', 'fw' ), $me ) ); ?>">
			<?php
			foreach ( $apps as $i => $a ) :
				$p  = $main[ $i ];
				$r  = $rp[ $i ];
				$st = '--x:' . $pc( $p[0], 1000 ) . ';--y:' . $pc( $p[1], $box_h ) . ';--rx:' . $pc( $r[0], 1000 ) . ';--ry:' . $pc( $r[1], 1000 ) . ';--i:' . $i;
				$tagname = '' !== $a['url'] ? 'a' : 'span';
				?>
				<li class="sc-ihub__app" style="<?php echo esc_attr( $st ); ?>">
					<<?php echo $tagname; ?> class="sc-ihub__tile" data-i="<?php echo (int) $i; ?>"<?php echo '' !== $a['url'] ? ' href="' . esc_url( $a['url'] ) . '"' . ( $a['tab'] ? ' target="_blank" rel="noopener"' : '' ) : ''; ?>>
						<?php if ( $a['logo'] ) : ?>
							<img src="<?php echo esc_url( $a['logo'] ); ?>" alt="" loading="lazy" decoding="async">
						<?php else : ?>
							<span class="sc-ihub__ini" aria-hidden="true"><?php echo esc_html( $initials( $a['name'] ) ); ?></span>
						<?php endif; ?>
						<span class="sc-ihub__name"><?php echo esc_html( $a['name'] ); ?></span>
					</<?php echo $tagname; ?>>
				</li>
			<?php endforeach; ?>
		</ul>
	</div>
</div>
