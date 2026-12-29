<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Showroom Stage — frontend render.
 *
 * Every pick is real content in the page: its photo (the first one eager and high priority, as it is the largest
 * thing on the first screen), the heading, and the picks as links to each photo. Without JavaScript the first
 * photo shows and a pick link shows its photo through :target. showroom-stage.js turns the links into tabs, moves
 * the stage on by itself, plays the clips and runs the opening.
 *
 * @var array $atts
 */

$css = function ( $v ) {
	return function_exists( 'sc_color_to_css' ) ? (string) sc_color_to_css( $v, '' ) : ( is_string( $v ) ? $v : '' );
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
// An upload value -> url, width, height, saved alt.
$img = function ( $v ) {
	if ( ! is_array( $v ) ) {
		return null;
	}
	$id  = (int) ( $v['attachment_id'] ?? 0 );
	$url = '';
	$w   = 0;
	$h   = 0;
	if ( $id ) {
		$src = wp_get_attachment_image_src( $id, 'full' );
		if ( $src ) {
			list( $url, $w, $h ) = $src;
		}
	}
	if ( ! $url && ! empty( $v['url'] ) ) {
		$url = (string) $v['url'];
	}
	if ( ! $url ) {
		return null;
	}
	return array(
		'url' => $url,
		'w'   => (int) $w,
		'h'   => (int) $h,
		'alt' => $id ? (string) get_post_meta( $id, '_wp_attachment_image_alt', true ) : '',
		// Every size WordPress made of it, so a phone does not fetch the full-size photo.
		'set' => $id ? (string) wp_get_attachment_image_srcset( $id, 'full' ) : '',
	);
};
$file = function ( $v ) {
	if ( ! is_array( $v ) ) {
		return '';
	}
	$id = (int) ( $v['attachment_id'] ?? 0 );
	$u  = $id ? wp_get_attachment_url( $id ) : '';
	return $u ? $u : (string) ( $v['url'] ?? '' );
};

$rows = array();
foreach ( (array) ( $atts['rows'] ?? array() ) as $r ) {
	if ( ! is_array( $r ) ) {
		continue;
	}
	$main = $img( $r['image'] ?? null );
	if ( ! $main ) {
		continue;
	}
	$alt    = trim( (string) ( $r['alt'] ?? '' ) );
	$rows[] = array(
		'img'   => $main,
		'phone' => $img( $r['image_phone'] ?? null ),
		'video' => $file( $r['video'] ?? null ),
		'name'  => trim( (string) ( $r['name'] ?? '' ) ),
		'note'  => trim( (string) ( $r['note'] ?? '' ) ),
		'link'  => trim( (string) ( $r['link'] ?? '' ) ),
		'alt'   => '' !== $alt ? $alt : $main['alt'],
	);
	if ( count( $rows ) >= 8 ) {
		break;
	}
}

if ( ! $rows ) {
	if ( is_admin() || ( defined( 'REST_REQUEST' ) && REST_REQUEST ) || current_user_can( 'edit_posts' ) ) {
		echo '<div class="sc-shst-empty" style="padding:48px 24px;text-align:center;background:#1d1a17;color:#fff;border-radius:6px">' . esc_html__( 'Showroom Stage: add two or more picks, each with a photo of the room.', 'fw' ) . '</div>';
	}
	return;
}

$uid     = 'shst-' . substr( md5( wp_json_encode( $atts ) . wp_rand() ), 0, 8 );
$opening = $tag( 'opening', 'settle', array( 'none', 'settle', 'doors' ) );
$first   = $rows[0];
$ar      = ( $first['img']['w'] && $first['img']['h'] ) ? $first['img']['w'] . '/' . $first['img']['h'] : '16/9';
$arp     = ( $first['phone'] && $first['phone']['w'] && $first['phone']['h'] ) ? $first['phone']['w'] . '/' . $first['phone']['h'] : $ar;
// What the photo is drawn at: the full width on a computer; on phones (820px and under) the whole photo at
// phone_photo % of the screen's height, in the first phone photo's shape (so it can be wider than the screen).
$arp_n    = ( $first['phone'] && $first['phone']['w'] && $first['phone']['h'] ) ? $first['phone']['w'] / $first['phone']['h'] : ( ( $first['img']['w'] && $first['img']['h'] ) ? $first['img']['w'] / $first['img']['h'] : 16 / 9 );
$sz_phone = 'calc(' . $num( 'phone_photo', 50, 30, 80 ) . 'vh * ' . round( $arp_n, 4 ) . ')';
$sz_img   = '(max-width: 820px) ' . $sz_phone . ', 100vw';

$ink   = $css( $atts['text_color'] ?? '#ffffff' );
$em    = $css( $atts['em_color'] ?? '#f1d7c6' );
$pbg   = $css( $atts['phone_bg'] ?? '#1d1a17' );
$style = array(
	'--shst-n:' . count( $rows ),
	'--shst-h:' . $num( 'height', 100, 50, 100 ),
	'--shst-min:' . $num( 'min_height', 640, 360, 1000 ) . 'px',
	'--shst-t:' . ( $num( 'seconds', 7, 3, 20 ) * 1000 ) . 'ms',
	'--shst-top:' . $num( 'top', 118, 24, 260 ) . 'px',
	'--shst-size:' . $num( 'title_size', 88, 32, 140 ) . 'px',
	'--shst-shade:' . ( $num( 'shade', 60, 0, 100 ) / 60 ),
	'--shst-fy:' . $num( 'focus', 62, 0, 100 ) . '%',
	'--shst-ph:' . $num( 'phone_photo', 50, 30, 80 ),
	'--shst-ar:' . $ar,
	'--shst-arp:' . $arp,
);
if ( $ink ) {
	$style[] = '--shst-ink:' . $ink;
}
if ( $em ) {
	$style[] = '--shst-em:' . $em;
}
if ( $pbg ) {
	$style[] = '--shst-pbg:' . $pbg;
}
$veil = array();
if ( 'doors' === $opening ) {
	$lb = $css( $atts['loader_bg'] ?? '#e7ddcd' );
	$li = $css( $atts['loader_ink'] ?? '#141416' );
	$dt = $css( $atts['door_tint'] ?? '#1e2428' );
	if ( $lb ) {
		$veil[] = '--shst-lbg:' . $lb;
	}
	if ( $li ) {
		$veil[] = '--shst-link:' . $li;
	}
	if ( $dt ) {
		$veil[] = '--shst-door:' . $dt;
	}
}

$classes = array( 'sc-shst', 'sc-shst--' . $opening );
if ( 'none' !== $opening && 'quick' === $tag( 'speed', 'normal', array( 'normal', 'quick' ) ) ) {
	$classes[] = 'sc-shst--quick';
}
if ( $yes( 'full_width', 'yes' ) ) {
	$classes[] = 'sc-shst--full';
}
if ( ! empty( $atts['class'] ) ) {
	$classes[] = (string) $atts['class'];
}

$kicker    = trim( (string) ( $atts['kicker'] ?? '' ) );
$title     = wp_kses( (string) ( $atts['title'] ?? '' ), array( 'em' => array(), 'br' => array(), 'strong' => array(), 'span' => array( 'class' => true ) ) );
$title_tag = $tag( 'title_tag', 'h1', array( 'h1', 'h2', 'p' ) );
$picker    = $yes( 'picker', 'yes' ) && count( $rows ) > 1;
$label     = trim( (string) ( $atts['pick_label'] ?? '' ) );
$brand     = trim( (string) ( $atts['brand'] ?? '' ) );
$aria      = $label ? $label : wp_strip_all_tags( $title );
?>
<section id="<?php echo esc_attr( ! empty( $atts['id'] ) ? $atts['id'] : $uid ); ?>" class="<?php echo esc_attr( implode( ' ', $classes ) ); ?>" style="<?php echo esc_attr( implode( ';', $style ) ); ?>" data-auto="<?php echo $yes( 'auto', 'yes' ) ? '1' : '0'; ?>"<?php echo $aria ? ' aria-roledescription="' . esc_attr__( 'showroom', 'fw' ) . '" aria-label="' . esc_attr( $aria ) . '"' : ''; ?>>
	<?php
	if ( 'doors' === $opening ) :
		$mark = $brand;
		$len  = function_exists( 'mb_strlen' ) ? mb_strlen( $mark ) : strlen( $mark );
		$cut  = (int) ceil( $len / 2 );
		$left = function_exists( 'mb_substr' ) ? mb_substr( $mark, 0, $cut ) : substr( $mark, 0, $cut );
		$rest = function_exists( 'mb_substr' ) ? mb_substr( $mark, $cut ) : substr( $mark, $cut );
		?>
	<div class="sc-shst__veil<?php echo in_array( 'sc-shst--quick', $classes, true ) ? ' sc-shst__veil--quick' : ''; ?>" aria-hidden="true" style="<?php echo esc_attr( implode( ';', $veil ) ); ?>">
	<div class="sc-shst__loader">
		<?php if ( '' !== $mark ) : ?><div class="sc-shst__mark"><?php echo esc_html( $mark ); ?></div><?php endif; ?>
		<div class="sc-shst__count"><span>0</span>%</div>
		<div class="sc-shst__bar"><i></i></div>
	</div>
	<div class="sc-shst__doors">
		<div class="sc-shst__door sc-shst__door--l"><span class="sc-shst__etch"><?php echo esc_html( $left ); ?></span><i class="sc-shst__handle"></i></div>
		<div class="sc-shst__door sc-shst__door--r"><span class="sc-shst__etch"><?php echo esc_html( $rest ); ?></span><i class="sc-shst__handle"></i></div>
	</div>
	</div>
	<?php endif; ?>
	<?php if ( 'none' !== $opening ) : // Hide the stage for the opening at once, lift the doors onto the page, and open anyway after 7 s if the script never runs. ?>
	<script>(function(s){var v=s.querySelector('.sc-shst__veil');s.classList.add('is-js','is-wait');if(v){document.body.appendChild(v);v.classList.add('is-on');s.__veil=v;}setTimeout(function(){s.classList.add('is-open');s.classList.remove('is-wait');if(v){v.classList.add('is-open');}},7000);})(document.currentScript.parentNode);</script>
	<?php endif; ?>

	<div class="sc-shst__stage">
		<?php
		foreach ( $rows as $i => $r ) :
			$pid = $uid . '-p' . ( $i + 1 );
			?>
		<figure class="sc-shst__shot<?php echo 0 === $i ? ' is-on' : ''; ?>" id="<?php echo esc_attr( $pid ); ?>" data-i="<?php echo (int) $i; ?>">
			<?php if ( $r['link'] ) : ?><a class="sc-shst__link" href="<?php echo esc_url( $r['link'] ); ?>"><?php endif; ?>
			<?php
			// The first photo loads at once; the others wait in data- attributes until the script needs them (after the
			// opening, on a pick's hover or focus, or just before the auto-advance), so a phone fetches one photo first.
			// A <noscript> copy keeps every photo for visitors without the script (the pick links show them by :target).
			$pic = '<picture>';
			if ( $r['phone'] ) {
				$pic .= '<source media="(max-width: 820px)" srcset="' . esc_attr( '' !== $r['phone']['set'] ? $r['phone']['set'] : esc_url( $r['phone']['url'] ) ) . '"'
					. ( '' !== $r['phone']['set'] ? ' sizes="' . esc_attr( $sz_phone ) . '"' : '' )
					. ( $r['phone']['w'] ? ' width="' . (int) $r['phone']['w'] . '" height="' . (int) $r['phone']['h'] . '"' : '' ) . '>';
			}
			$pic .= '<img src="' . esc_url( $r['img']['url'] ) . '"'
				. ( '' !== $r['img']['set'] ? ' srcset="' . esc_attr( $r['img']['set'] ) . '" sizes="' . esc_attr( $sz_img ) . '"' : '' )
				. ' alt="' . esc_attr( $r['alt'] ) . '"'
				. ( $r['img']['w'] ? ' width="' . (int) $r['img']['w'] . '" height="' . (int) $r['img']['h'] . '"' : '' )
				. ( 0 === $i ? ' fetchpriority="high"' : ' loading="lazy"' ) . ' decoding="async"></picture>';
			if ( 0 === $i ) {
				echo $pic; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- every part escaped above.
			} else {
				$wait = preg_replace( '/ (srcset|src|sizes)="/', ' data-$1="', $pic );
				echo str_replace( '<picture>', '<picture data-defer>', $wait ) . '<noscript>' . $pic . '</noscript>'; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escaped above.
			}
			?>
			<?php if ( $r['link'] ) : ?></a><?php endif; ?>
			<?php if ( $r['video'] ) : ?>
			<video data-src="<?php echo esc_url( $r['video'] ); ?>" muted playsinline loop preload="none" aria-hidden="true" tabindex="-1"></video>
			<?php endif; ?>
		</figure>
		<?php endforeach; ?>
		<div class="sc-shst__shade"></div>
	</div>

	<?php if ( '' !== $kicker || '' !== trim( wp_strip_all_tags( $title ) ) ) : ?>
	<div class="sc-shst__copy">
		<?php if ( '' !== $kicker ) : ?><p class="sc-shst__kick"><?php echo esc_html( $kicker ); ?></p><?php endif; ?>
		<?php if ( '' !== trim( wp_strip_all_tags( $title ) ) ) : ?><<?php echo esc_html( $title_tag ); ?> class="sc-shst__title"><?php echo $title; // phpcs:ignore WordPress.Security.EscapeOutput -- kses above. ?></<?php echo esc_html( $title_tag ); ?>><?php endif; ?>
	</div>
	<?php endif; ?>

	<?php if ( $picker ) : ?>
	<div class="sc-shst__picker" role="group"<?php echo $label ? ' aria-label="' . esc_attr( $label ) . '"' : ''; ?>>
		<?php foreach ( $rows as $i => $r ) : ?>
		<a class="sc-shst__pick" href="#<?php echo esc_attr( $uid . '-p' . ( $i + 1 ) ); ?>" data-i="<?php echo (int) $i; ?>"><b><?php echo esc_html( $r['name'] ? $r['name'] : sprintf( /* translators: %d: pick number */ __( 'Pick %d', 'fw' ), $i + 1 ) ); ?></b><?php if ( $r['note'] ) : ?><span><?php echo esc_html( $r['note'] ); ?></span><?php endif; ?><i class="sc-shst__fill" aria-hidden="true"></i></a>
		<?php endforeach; ?>
	</div>
	<?php endif; ?>
</section>
