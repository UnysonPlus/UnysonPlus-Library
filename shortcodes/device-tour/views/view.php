<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Device Tour — frontend render.
 *
 * Everything is real content in the page: the screenshots inside a frame drawn in HTML and CSS, a numbered mark on the
 * screenshot for every callout, and the callouts as an ordered list. Without JavaScript the frame is a box the visitor
 * scrolls, every mark shows, and the screen tabs and list items are links that show their screen through :target.
 * device-tour.js keeps the tour on screen while the page scrolls the screenshot (or scrolls it by itself), and lights
 * the callout nearest the middle of the screen.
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
// An upload value -> url, width, height, saved alt, every size.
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
		'set' => $id ? (string) wp_get_attachment_image_srcset( $id, 'full' ) : '',
	);
};

$device  = $tag( 'device', 'laptop', array( 'laptop', 'browser', 'phone' ) );
$address = trim( (string) ( $atts['address'] ?? 'app.example.com' ) );

$screens = array();
$k       = 0;
foreach ( (array) ( $atts['screens'] ?? array() ) as $s ) {
	if ( ! is_array( $s ) ) {
		continue;
	}
	$shot = $img( $s['image'] ?? null );
	if ( ! $shot ) {
		continue;
	}
	$calls = array();
	foreach ( preg_split( '/\r\n|\r|\n/', (string) ( $s['callouts'] ?? '' ) ) as $line ) {
		$parts = array_map( 'trim', explode( '|', $line ) );
		if ( count( $parts ) < 2 || '' === $parts[1] ) {
			continue;
		}
		preg_match_all( '/-?\d+(?:\.\d+)?/', $parts[0], $m );
		$y       = isset( $m[0][0] ) ? max( 0, min( 100, (float) $m[0][0] ) ) : 50;
		$x       = isset( $m[0][1] ) ? max( 0, min( 100, (float) $m[0][1] ) ) : 50;
		$calls[] = array(
			'k'     => $k++,
			'y'     => $y,
			'x'     => $x,
			'title' => $parts[1],
			'words' => isset( $parts[2] ) ? implode( ' | ', array_slice( $parts, 2 ) ) : '',
		);
	}
	usort(
		$calls,
		function ( $a, $b ) {
			return $a['y'] <=> $b['y'];
		}
	);
	$alt       = trim( (string) ( $s['alt'] ?? '' ) );
	$addr      = trim( (string) ( $s['address'] ?? '' ) );
	$screens[] = array(
		'img'     => $shot,
		'alt'     => '' !== $alt ? $alt : $shot['alt'],
		'name'    => trim( (string) ( $s['name'] ?? '' ) ),
		'address' => '' !== $addr ? $addr : $address,
		'calls'   => $calls,
	);
	if ( count( $screens ) >= 5 ) {
		break;
	}
}

if ( ! $screens ) {
	if ( is_admin() || ( defined( 'REST_REQUEST' ) && REST_REQUEST ) || current_user_can( 'edit_posts' ) ) {
		echo '<div class="sc-dvt-empty" style="padding:48px 24px;text-align:center;background:#0f172a;color:#fff;border-radius:6px">' . esc_html__( 'Device Tour: add a screen with a screenshot of your app.', 'fw' ) . '</div>';
	}
	return;
}

// Number the callouts down the page, screen after screen (sorting may have changed the typed order).
$n = 0;
foreach ( $screens as &$scr ) {
	foreach ( $scr['calls'] as &$c ) {
		$c['k'] = $n++;
	}
	unset( $c );
}
unset( $scr );

$uid    = 'dvt-' . substr( md5( wp_json_encode( $atts ) . wp_rand() ), 0, 8 );
$mode   = $tag( 'mode', 'scroll', array( 'scroll', 'auto', 'still' ) );
$width  = $num( 'width', 860, 320, 1400 );
$list   = $yes( 'list', 'yes' ) && $n > 0;
$side   = $tag( 'side', 'right', array( 'right', 'left' ) );
$finish = $tag( 'finish', 'dark', array( 'dark', 'silver' ) );
$sizes  = 'phone' === $device ? '(max-width: 400px) 86vw, 340px' : '(max-width: ' . (int) $width . 'px) 92vw, ' . (int) $width . 'px';

$accent = $css( $atts['accent'] ?? '#2563eb' );
$ink    = $css( $atts['text_color'] ?? '' );
$muted  = $css( $atts['muted'] ?? '' );
$sbg    = $css( $atts['screen_bg'] ?? '#ffffff' );
$style  = array(
	'--dvt-n:' . count( $screens ),
	'--dvt-w:' . (int) $width . 'px',
	'--dvt-len:' . $num( 'length', 200, 100, 500 ),
	'--dvt-t:' . ( $num( 'seconds', 12, 4, 40 ) * 1000 ) . 'ms',
	'--dvt-top:' . $num( 'top', 80, 0, 200 ) . 'px',
);
if ( '' !== $accent ) {
	$style[] = '--dvt-accent:' . $accent;
}
if ( '' !== $ink ) {
	$style[] = '--dvt-ink:' . $ink;
}
if ( '' !== $muted ) {
	$style[] = '--dvt-muted:' . $muted;
	$style[] = '--dvt-mo:1';
}
if ( '' !== $sbg ) {
	$style[] = '--dvt-screen:' . $sbg;
}

$classes = array( 'sc-dvt', 'sc-dvt--' . $device, 'sc-dvt--' . $finish, 'sc-dvt--list-' . $side );
if ( ! $list ) {
	$classes[] = 'sc-dvt--nolist';
}
if ( count( $screens ) > 1 ) {
	$classes[] = 'sc-dvt--multi';
}

$kicker = trim( (string) ( $atts['kicker'] ?? '' ) );
$title  = trim( (string) ( $atts['title'] ?? '' ) );
$ttag   = $tag( 'title_tag', 'h2', array( 'h2', 'h3', 'h4', 'p' ) );
$intro  = trim( (string) ( $atts['intro'] ?? '' ) );
$label  = trim( (string) ( $atts['list_label'] ?? '' ) );
$allow  = array(
	'em'     => array(),
	'strong' => array(),
	'br'     => array(),
	'span'   => array( 'class' => true ),
);
?>
<div class="<?php echo esc_attr( implode( ' ', $classes ) ); ?>" id="<?php echo esc_attr( $uid ); ?>" data-mode="<?php echo esc_attr( $mode ); ?>" style="<?php echo esc_attr( implode( ';', $style ) ); ?>">
	<?php if ( '' !== $kicker || '' !== $title || '' !== $intro ) : ?>
	<div class="sc-dvt__head">
		<?php if ( '' !== $kicker ) : ?><p class="sc-dvt__kick"><?php echo esc_html( $kicker ); ?></p><?php endif; ?>
		<?php if ( '' !== $title ) : ?><<?php echo esc_html( $ttag ); ?> class="sc-dvt__title"><?php echo wp_kses( $title, $allow ); ?></<?php echo esc_html( $ttag ); ?>><?php endif; ?>
		<?php if ( '' !== $intro ) : ?><p class="sc-dvt__intro"><?php echo wp_kses( $intro, $allow ); ?></p><?php endif; ?>
	</div>
	<?php endif; ?>
	<div class="sc-dvt__track">
		<div class="sc-dvt__stick">
			<div class="sc-dvt__body">
				<div class="sc-dvt__dev">
					<?php if ( count( $screens ) > 1 ) : ?>
					<div class="sc-dvt__tabs">
						<?php foreach ( $screens as $i => $s ) : ?>
						<a class="sc-dvt__tab" href="#<?php echo esc_attr( $uid . '-s' . ( $i + 1 ) ); ?>" data-s="<?php echo (int) $i; ?>"><?php echo esc_html( '' !== $s['name'] ? $s['name'] : sprintf( /* translators: %d: screen number */ __( 'Screen %d', 'fw' ), $i + 1 ) ); ?></a>
						<?php endforeach; ?>
					</div>
					<?php endif; ?>
					<div class="sc-dvt__frame">
						<?php if ( 'browser' === $device ) : ?>
						<div class="sc-dvt__bar" aria-hidden="true"><i></i><i></i><i></i><span class="sc-dvt__url"><?php echo esc_html( $screens[0]['address'] ); ?></span></div>
						<?php elseif ( 'phone' === $device ) : ?>
						<span class="sc-dvt__island" aria-hidden="true"></span>
						<?php endif; ?>
						<div class="sc-dvt__screens">
							<?php foreach ( $screens as $i => $s ) : ?>
							<div class="sc-dvt__scr<?php echo 0 === $i ? ' is-on' : ''; ?>" id="<?php echo esc_attr( $uid . '-s' . ( $i + 1 ) ); ?>" data-s="<?php echo (int) $i; ?>" data-address="<?php echo esc_attr( $s['address'] ); ?>">
								<div class="sc-dvt__view" tabindex="0" role="group" aria-label="<?php echo esc_attr( '' !== $s['name'] ? $s['name'] : $s['alt'] ); ?>">
									<div class="sc-dvt__page">
										<?php
										// The first screen loads with the page; the others wait in data- attributes until the script
										// needs them, with a <noscript> copy for visitors without the script.
										$tag_img = '<img src="' . esc_url( $s['img']['url'] ) . '"'
											. ( '' !== $s['img']['set'] ? ' srcset="' . esc_attr( $s['img']['set'] ) . '" sizes="' . esc_attr( $sizes ) . '"' : '' )
											. ' alt="' . esc_attr( $s['alt'] ) . '"'
											. ( $s['img']['w'] ? ' width="' . (int) $s['img']['w'] . '" height="' . (int) $s['img']['h'] . '"' : '' )
											. ' loading="lazy" decoding="async">';
										if ( 0 === $i ) {
											echo $tag_img; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escaped above.
										} else {
											echo str_replace( '<img ', '<img data-defer ', preg_replace( '/ (srcset|src|sizes)="/', ' data-$1="', $tag_img ) ) . '<noscript>' . $tag_img . '</noscript>'; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escaped above.
										}
										foreach ( $s['calls'] as $c ) :
											?>
										<span class="sc-dvt__mark" data-k="<?php echo (int) $c['k']; ?>" style="top:<?php echo esc_attr( $c['y'] ); ?>%;left:<?php echo esc_attr( $c['x'] ); ?>%" aria-hidden="true"><?php echo (int) $c['k'] + 1; ?></span>
										<?php endforeach; ?>
									</div>
								</div>
							</div>
							<?php endforeach; ?>
						</div>
					</div>
					<?php if ( 'laptop' === $device ) : ?><div class="sc-dvt__base" aria-hidden="true"></div><?php endif; ?>
					<p class="sc-dvt__cap" aria-hidden="true"></p>
				</div>
				<?php if ( $n > 0 ) : ?>
				<ol class="sc-dvt__list"<?php echo '' !== $label ? ' aria-label="' . esc_attr( $label ) . '"' : ''; ?>>
					<?php
					foreach ( $screens as $i => $s ) :
						foreach ( $s['calls'] as $c ) :
							?>
					<li class="sc-dvt__step" data-k="<?php echo (int) $c['k']; ?>" data-s="<?php echo (int) $i; ?>" data-y="<?php echo esc_attr( $c['y'] ); ?>">
						<a class="sc-dvt__go" href="#<?php echo esc_attr( $uid . '-s' . ( $i + 1 ) ); ?>">
							<span class="sc-dvt__num" aria-hidden="true"><?php echo (int) $c['k'] + 1; ?></span>
							<span class="sc-dvt__txt">
								<strong class="sc-dvt__name"><?php echo esc_html( $c['title'] ); ?></strong>
								<?php if ( '' !== $c['words'] ) : ?><span class="sc-dvt__words"><?php echo esc_html( $c['words'] ); ?></span><?php endif; ?>
							</span>
						</a>
					</li>
							<?php
						endforeach;
					endforeach;
					?>
				</ol>
				<?php endif; ?>
			</div>
		</div>
	</div>
</div>
