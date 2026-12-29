<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Command Palette — frontend render.
 *
 * The whole window is real markup: a search box and a grouped list of results (links where a link is set), so it reads
 * and works as a plain list without the script. command-palette.js filters the list as letters are typed (by the
 * visitor, or by itself through the queries), shows the matches one by one, and moves the chosen row.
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
$word = function ( $k, $default ) use ( $atts ) {
	$v = trim( (string) ( $atts[ $k ] ?? '' ) );
	return '' !== $v ? $v : $default;
};

$icons = array(
	'home'     => 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
	'file'     => 'M14 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7zM14 3v4h4M9 12h6M9 16h6',
	'user'     => 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5',
	'chart'    => 'M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3',
	'plus'     => 'M12 5v14M5 12h14',
	'mail'     => 'M4 6h16v12H4zM4 7l8 6 8-6',
	'download' => 'M12 4v11M7 10l5 5 5-5M5 20h14',
	'card'     => 'M3 6h18v12H3zM3 10h18M7 15h3',
	'bell'     => 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0',
	'key'      => 'M14 10a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM13 12l7 7M17 16l2-2M19 18l1.5-1.5',
	'gear'     => 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1',
	'search'   => 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l4 4',
	'bolt'     => 'M13 3L5 14h6l-1 7 8-11h-6z',
);
$svg = function ( $d, $cls ) {
	return '<svg class="' . $cls . '" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' . esc_attr( $d ) . '"/></svg>';
};

$items = array();
foreach ( (array) ( $atts['items'] ?? array() ) as $it ) {
	if ( ! is_array( $it ) ) {
		continue;
	}
	$label = trim( (string) ( $it['label'] ?? '' ) );
	if ( '' === $label ) {
		continue;
	}
	$items[] = array(
		'label' => $label,
		'group' => trim( (string) ( $it['group'] ?? '' ) ),
		'keys'  => preg_split( '/\s+/u', trim( (string) ( $it['keys'] ?? '' ) ), -1, PREG_SPLIT_NO_EMPTY ),
		'icon'  => (string) ( $it['icon'] ?? 'file' ),
		'url'   => trim( (string) ( $it['url'] ?? '' ) ),
		'tab'   => ( (string) ( $it['new_tab'] ?? 'no' ) ) === 'yes',
	);
	if ( count( $items ) >= 30 ) {
		break;
	}
}
if ( ! $items ) {
	return;
}

// Groups in the order of their first result.
$groups = array();
foreach ( $items as $i => $it ) {
	$groups[ $it['group'] ][] = $i;
}

$queries = array();
foreach ( preg_split( '/\r\n|\r|\n/', (string) ( $atts['queries'] ?? '' ) ) as $q ) {
	$q = trim( $q );
	if ( '' !== $q ) {
		$queries[] = mb_substr( $q, 0, 40 );
	}
	if ( count( $queries ) >= 8 ) {
		break;
	}
}

$uid      = 'sc-cmdk-' . substr( md5( wp_json_encode( $atts ) . wp_rand() ), 0, 8 );
$interact = $yes( 'interact', 'yes' );
$dark     = ( (string) ( $atts['look'] ?? 'light' ) ) === 'dark';
$rows     = (int) $num( 'rows', 7, 4, 12 );
$data     = array(
	'q'     => $queries,
	'auto'  => $yes( 'auto', 'yes' ) && $queries,
	'speed' => $num( 'speed', 9, 3, 20 ),
	'hold'  => $num( 'hold', 2.2, 0.8, 6 ),
	'type'  => $interact,
);
$classes  = array( 'sc-cmdk', $dark ? 'sc-cmdk--dark' : 'sc-cmdk--light' );
if ( ! $interact ) {
	$classes[] = 'sc-cmdk--still';
}
$style = array(
	'--cmdk-w:' . (int) $num( 'width', 620, 320, 900 ) . 'px',
	'--cmdk-rows:' . $rows,
	'--cmdk-acc:' . $css( $atts['accent'] ?? '', '#6d5efc' ),
);
?>
<div class="<?php echo esc_attr( implode( ' ', $classes ) ); ?>" style="<?php echo esc_attr( implode( ';', $style ) ); ?>" data-cmdk="<?php echo esc_attr( wp_json_encode( $data ) ); ?>">
	<div class="sc-cmdk__win">
		<div class="sc-cmdk__bar">
			<?php echo $svg( $icons['search'], 'sc-cmdk__glass' ); // phpcs:ignore -- fixed markup. ?>
			<div class="sc-cmdk__field">
				<input class="sc-cmdk__in" type="text" role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls="<?php echo esc_attr( $uid ); ?>-list" aria-label="<?php echo esc_attr( $word( 'placeholder', __( 'Search or jump to…', 'fw' ) ) ); ?>" placeholder="<?php echo esc_attr( $word( 'placeholder', __( 'Search or jump to…', 'fw' ) ) ); ?>" autocomplete="off" spellcheck="false"<?php echo $interact ? '' : ' tabindex="-1" readonly'; ?>>
				<span class="sc-cmdk__echo" aria-hidden="true"></span>
			</div>
			<kbd class="sc-cmdk__esc">esc</kbd>
		</div>
		<ul class="sc-cmdk__list" id="<?php echo esc_attr( $uid ); ?>-list" role="listbox" aria-label="<?php esc_attr_e( 'Results', 'fw' ); ?>">
			<?php foreach ( $groups as $g => $idx ) : ?>
				<?php if ( '' !== $g ) : ?>
					<li class="sc-cmdk__group" role="presentation"><?php echo esc_html( $g ); ?></li>
				<?php endif; ?>
				<?php
				foreach ( $idx as $i ) :
					$it  = $items[ $i ];
					$tag = '' !== $it['url'] ? 'a' : 'span';
					?>
					<li class="sc-cmdk__item" id="<?php echo esc_attr( $uid . '-' . $i ); ?>" role="option" aria-selected="false" data-g="<?php echo esc_attr( $g ); ?>">
						<<?php echo $tag; ?> class="sc-cmdk__row"<?php echo '' !== $it['url'] ? ' href="' . esc_url( $it['url'] ) . '" tabindex="-1"' . ( $it['tab'] ? ' target="_blank" rel="noopener"' : '' ) : ''; ?>>
							<?php
							if ( 'none' !== $it['icon'] ) {
								echo $svg( $icons[ $it['icon'] ] ?? $icons['file'], 'sc-cmdk__ic' ); // phpcs:ignore -- fixed markup.
							}
							?>
							<span class="sc-cmdk__label"><?php echo esc_html( $it['label'] ); ?></span>
							<?php if ( $it['keys'] ) : ?>
								<span class="sc-cmdk__keys"><?php foreach ( $it['keys'] as $k ) : ?><kbd><?php echo esc_html( $k ); ?></kbd><?php endforeach; ?></span>
							<?php endif; ?>
						</<?php echo $tag; ?>>
					</li>
				<?php endforeach; ?>
			<?php endforeach; ?>
			<li class="sc-cmdk__none" role="presentation" hidden><?php echo esc_html( $word( 'empty', __( 'No results', 'fw' ) ) ); ?></li>
		</ul>
		<?php if ( $yes( 'footer', 'yes' ) ) : ?>
			<div class="sc-cmdk__foot" aria-hidden="true">
				<span><kbd>↑</kbd><kbd>↓</kbd> <?php esc_html_e( 'to move', 'fw' ); ?></span>
				<span><kbd>↵</kbd> <?php esc_html_e( 'to open', 'fw' ); ?></span>
				<span><kbd>esc</kbd> <?php esc_html_e( 'to close', 'fw' ); ?></span>
			</div>
		<?php endif; ?>
	</div>
</div>
