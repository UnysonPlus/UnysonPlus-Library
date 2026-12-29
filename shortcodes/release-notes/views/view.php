<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Release Notes Feed — frontend render.
 *
 * A plain ordered list of the newest releases, readable and linkable without the script. release-notes.js only plays
 * the arrival: the newest release opens up at the top and pushes the others down when the list comes into view.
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
$yes = function ( $k, $default ) use ( $atts ) {
	return ( (string) ( $atts[ $k ] ?? $default ) ) === 'yes';
};

$tags = array(
	'new'      => __( 'New', 'fw' ),
	'improved' => __( 'Improved', 'fw' ),
	'fixed'    => __( 'Fixed', 'fw' ),
	'security' => __( 'Security', 'fw' ),
);

$count   = (int) $num( 'count', 4, 2, 10 );
$entries = array();
foreach ( (array) ( $atts['entries'] ?? array() ) as $e ) {
	if ( ! is_array( $e ) ) {
		continue;
	}
	$title   = trim( (string) ( $e['title'] ?? '' ) );
	$version = trim( (string) ( $e['version'] ?? '' ) );
	if ( '' === $title && '' === $version ) {
		continue;
	}
	$tag       = (string) ( $e['tag'] ?? 'new' );
	$entries[] = array(
		'version' => $version,
		'date'    => trim( (string) ( $e['date'] ?? '' ) ),
		'tag'     => isset( $tags[ $tag ] ) ? $tag : '',
		'title'   => $title,
		'text'    => trim( (string) ( $e['text'] ?? '' ) ),
		'url'     => trim( (string) ( $e['url'] ?? '' ) ),
		'tab'     => ( (string) ( $e['new_tab'] ?? 'no' ) ) === 'yes',
	);
	if ( count( $entries ) >= $count ) {
		break;
	}
}
if ( ! $entries ) {
	return;
}

$style_name = (string) ( $atts['style'] ?? 'timeline' );
$style_name = in_array( $style_name, array( 'timeline', 'cards', 'compact' ), true ) ? $style_name : 'timeline';
$heading    = trim( (string) ( $atts['heading'] ?? '' ) );
$all_label  = trim( (string) ( $atts['all_label'] ?? '' ) );
$all_url    = trim( (string) ( $atts['all_url'] ?? '' ) );

$classes = array( 'sc-rnf', 'sc-rnf--' . $style_name );
if ( $yes( 'slide', 'yes' ) && count( $entries ) > 1 ) {
	$classes[] = 'sc-rnf--slide';
}
if ( $yes( 'live', 'yes' ) ) {
	$classes[] = 'sc-rnf--live';
}
$style = array(
	'--rnf-w:' . (int) $num( 'width', 560, 280, 900 ) . 'px',
	'--rnf-acc:' . $css( $atts['accent'] ?? '', '#2563eb' ),
	'--rnf-card:' . $css( $atts['card_bg'] ?? '', '#ffffff' ),
);
$tc = $css( $atts['text'] ?? '', '' );
if ( '' !== $tc ) {
	$style[]   = '--rnf-text:' . $tc;
	$classes[] = 'sc-rnf--text';
}
?>
<div class="<?php echo esc_attr( implode( ' ', $classes ) ); ?>" style="<?php echo esc_attr( implode( ';', $style ) ); ?>">
	<?php if ( '' !== $heading ) : ?>
		<p class="sc-rnf__heading"><?php echo esc_html( $heading ); ?></p>
	<?php endif; ?>
	<ol class="sc-rnf__list">
		<?php
		foreach ( $entries as $i => $e ) :
			$tag = '' !== $e['url'] ? 'a' : 'div';
			?>
			<li class="sc-rnf__entry<?php echo 0 === $i ? ' sc-rnf__entry--first' : ''; ?>">
				<div class="sc-rnf__clip">
					<<?php echo $tag; ?> class="sc-rnf__card"<?php echo '' !== $e['url'] ? ' href="' . esc_url( $e['url'] ) . '"' . ( $e['tab'] ? ' target="_blank" rel="noopener"' : '' ) : ''; ?>>
						<span class="sc-rnf__meta">
							<?php if ( '' !== $e['tag'] ) : ?>
								<span class="sc-rnf__tag sc-rnf__tag--<?php echo esc_attr( $e['tag'] ); ?>"><?php echo esc_html( $tags[ $e['tag'] ] ); ?></span>
							<?php endif; ?>
							<?php if ( '' !== $e['version'] ) : ?>
								<span class="sc-rnf__ver"><?php echo esc_html( $e['version'] ); ?></span>
							<?php endif; ?>
							<?php if ( '' !== $e['date'] ) : ?>
								<span class="sc-rnf__date"><?php echo esc_html( $e['date'] ); ?></span>
							<?php endif; ?>
						</span>
						<?php if ( '' !== $e['title'] ) : ?>
							<span class="sc-rnf__title"><?php echo esc_html( $e['title'] ); ?></span>
						<?php endif; ?>
						<?php if ( '' !== $e['text'] && 'compact' !== $style_name ) : ?>
							<span class="sc-rnf__text"><?php echo esc_html( $e['text'] ); ?></span>
						<?php endif; ?>
					</<?php echo $tag; ?>>
				</div>
			</li>
		<?php endforeach; ?>
	</ol>
	<?php if ( '' !== $all_label && '' !== $all_url ) : ?>
		<a class="sc-rnf__all" href="<?php echo esc_url( $all_url ); ?>"><?php echo esc_html( $all_label ); ?> <span aria-hidden="true">→</span></a>
	<?php endif; ?>
</div>
