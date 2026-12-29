<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Code Tabs — frontend render.
 *
 * A window with a tab row and one panel a tab. Every panel holds its whole code twice: once for the eye (a <pre>
 * the script colours and types into, hidden from screen readers) and once for screen readers and the copy button
 * (visually hidden, never typed). The panels share one grid cell, so the window is as tall as its longest tab and
 * never jumps while the code types. Without the script, in the page builder and the Live Editor, the first tab shows
 * in plain colours.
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
$yes = function ( $k, $def = 'yes' ) use ( $atts ) {
	return 'yes' === ( isset( $atts[ $k ] ) ? (string) $atts[ $k ] : $def );
};
$hue = function ( $k ) use ( $atts ) {
	$v = trim( (string) ( $atts[ $k ] ?? '' ) );
	return preg_match( '/^(#[0-9a-fA-F]{3,8}|rgba?\([0-9.,\s%]+\)|hsla?\([0-9.,\s%deg]+\))$/', $v ) ? $v : '';
};
$words = function ( $k, $def = '' ) use ( $atts ) {
	$v = trim( wp_strip_all_tags( (string) ( $atts[ $k ] ?? '' ) ) );
	return '' !== $v ? $v : $def;
};
$editor = function_exists( 'fw_is_editor_context' ) && fw_is_editor_context();

$names = array(
	'js' => 'JavaScript', 'ts' => 'TypeScript', 'python' => 'Python', 'go' => 'Go', 'ruby' => 'Ruby', 'php' => 'PHP',
	'java' => 'Java', 'csharp' => 'C#', 'rust' => 'Rust', 'swift' => 'Swift', 'kotlin' => 'Kotlin', 'bash' => 'Shell',
	'json' => 'JSON', 'yaml' => 'YAML', 'html' => 'HTML', 'css' => 'CSS', 'sql' => 'SQL', 'plain' => 'Text',
);

$tabs = array();
foreach ( (array) ( $atts['tabs'] ?? array() ) as $t ) {
	if ( ! is_array( $t ) ) {
		continue;
	}
	$code = str_replace( array( "\r\n", "\r", "\t" ), array( "\n", "\n", '    ' ), (string) ( $t['code'] ?? '' ) );
	$code = rtrim( $code );
	if ( '' === trim( $code ) ) {
		continue;
	}
	$lang   = isset( $t['lang'], $names[ $t['lang'] ] ) ? $t['lang'] : 'plain';
	$label  = trim( wp_strip_all_tags( (string) ( $t['label'] ?? '' ) ) );
	$tabs[] = array(
		'label' => '' !== $label ? $label : $names[ $lang ],
		'lang'  => $lang,
		'file'  => trim( wp_strip_all_tags( (string) ( $t['file'] ?? '' ) ) ),
		'code'  => $code,
	);
}
if ( ! $tabs ) {
	if ( $editor ) {
		echo '<div class="sc-ctb sc-ctb--empty">' . esc_html__( 'Code Tabs: add a tab with some code.', 'fw' ) . '</div>';
	}
	return;
}

$uid    = function_exists( 'wp_unique_id' ) ? wp_unique_id( 'sc-ctb-' ) : 'sc-ctb-' . wp_rand( 1000, 99999 );
$theme  = $pick( 'theme', array( 'dark', 'light' ), 'dark' );
$chrome = $pick( 'chrome', array( 'dots', 'plain', 'none' ), 'dots' );
$typing = $pick( 'typing', array( 'view', 'tabs', 'off' ), 'view' );
$lines  = 0;
foreach ( $tabs as $t ) {
	$lines = max( $lines, substr_count( $t['code'], "\n" ) + 1 );
}

$cls = array( 'sc-ctb', 'sc-ctb--' . $theme, 'sc-ctb--chrome-' . $chrome );
if ( 'none' === $chrome && count( $tabs ) < 2 ) {
	$cls[] = 'sc-ctb--bare'; // no title bar and no tabs: the code alone, with the copy button in its corner
}
if ( $yes( 'numbers', 'no' ) ) {
	$cls[] = 'sc-ctb--numbers';
}
if ( $yes( 'shadow' ) ) {
	$cls[] = 'sc-ctb--shadow';
}
if ( count( $tabs ) < 2 ) {
	$cls[] = 'sc-ctb--single';
}

$style = array(
	'--ctb-size:' . $num( 'font_size', 14, 11, 22 ) . 'px',
	'--ctb-radius:' . $num( 'radius', 12, 0, 32 ) . 'px',
	'--ctb-lines:' . max( $lines, (int) $num( 'min_lines', 4, 1, 40 ) ),
);
$max = (int) $num( 'max_height', 0, 0, 1200 );
if ( $max > 0 ) {
	$style[] = '--ctb-max:' . $max . 'px';
}
foreach ( array( 'bg' => '--ctb-bg', 'text' => '--ctb-ink', 'accent' => '--ctb-accent' ) as $k => $var ) {
	if ( '' !== $hue( $k ) ) {
		$style[] = $var . ':' . $hue( $k );
	}
}

$data = array(
	'typing' => $editor ? 'off' : $typing,
	'speed'  => $num( 'speed', 90, 20, 400 ),
	'cycle'  => $yes( 'cycle', 'no' ) && count( $tabs ) > 1,
	'hold'   => $num( 'hold', 3, 1, 12 ),
	'caret'  => $yes( 'caret' ),
	'copied' => $words( 'copied', __( 'Copied', 'fw' ) ),
);
$show_file = 'none' !== $chrome;
?>
<div class="<?php echo esc_attr( implode( ' ', $cls ) ); ?>" id="<?php echo esc_attr( $uid ); ?>" style="<?php echo esc_attr( implode( ';', $style ) ); ?>" data-ctb="<?php echo esc_attr( wp_json_encode( $data ) ); ?>">
	<div class="sc-ctb__bar">
		<?php if ( 'dots' === $chrome ) : ?><span class="sc-ctb__dots" aria-hidden="true"><i></i><i></i><i></i></span><?php endif; ?>
		<?php if ( count( $tabs ) > 1 ) : ?>
		<div class="sc-ctb__tabs" role="tablist" aria-label="<?php echo esc_attr( $words( 'aria', __( 'Language', 'fw' ) ) ); ?>">
			<?php foreach ( $tabs as $i => $t ) : ?>
			<button type="button" class="sc-ctb__tab<?php echo 0 === $i ? ' is-on' : ''; ?>" role="tab" id="<?php echo esc_attr( $uid . '-t' . $i ); ?>" aria-controls="<?php echo esc_attr( $uid . '-p' . $i ); ?>" aria-selected="<?php echo 0 === $i ? 'true' : 'false'; ?>" tabindex="<?php echo 0 === $i ? '0' : '-1'; ?>"><?php echo esc_html( $t['label'] ); ?></button>
			<?php endforeach; ?>
		</div>
		<?php elseif ( ! $show_file || '' === $tabs[0]['file'] ) : ?>
		<span class="sc-ctb__name"><?php echo esc_html( $tabs[0]['label'] ); ?></span>
		<?php endif; ?>
		<?php if ( $show_file ) : ?>
		<span class="sc-ctb__file" aria-hidden="true"><?php echo esc_html( $tabs[0]['file'] ); ?></span>
		<?php endif; ?>
		<?php if ( $yes( 'copy' ) ) : ?>
		<button type="button" class="sc-ctb__copy" hidden><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M5 5V2.5A1.5 1.5 0 0 1 6.5 1h7A1.5 1.5 0 0 1 15 2.5v7a1.5 1.5 0 0 1-1.5 1.5H11M2.5 5h7A1.5 1.5 0 0 1 11 6.5v7A1.5 1.5 0 0 1 9.5 15h-7A1.5 1.5 0 0 1 1 13.5v-7A1.5 1.5 0 0 1 2.5 5z" fill="none" stroke="currentColor" stroke-width="1.4"/></svg><span><?php esc_html_e( 'Copy', 'fw' ); ?></span></button>
		<?php endif; ?>
	</div>
	<div class="sc-ctb__body">
		<?php foreach ( $tabs as $i => $t ) : ?>
		<div class="sc-ctb__panel<?php echo 0 === $i ? ' is-on' : ''; ?>" id="<?php echo esc_attr( $uid . '-p' . $i ); ?>"<?php echo count( $tabs ) > 1 ? ' role="tabpanel" aria-labelledby="' . esc_attr( $uid . '-t' . $i ) . '"' : ''; ?> data-lang="<?php echo esc_attr( $t['lang'] ); ?>" data-file="<?php echo esc_attr( $t['file'] ); ?>"<?php echo 0 === $i ? '' : ' hidden'; ?>>
			<pre class="sc-ctb__code" aria-hidden="true"><code><?php
			foreach ( explode( "\n", $t['code'] ) as $line ) {
				echo '<span class="sc-ctb__ln">' . esc_html( $line ) . "\n</span>"; // phpcs:ignore WordPress.Security.EscapeOutput -- escaped above.
			}
			?></code></pre>
			<pre class="sc-ctb__sr"><code><?php echo esc_html( $t['code'] ); ?></code></pre>
		</div>
		<?php endforeach; ?>
	</div>
	<span class="sc-ctb__live" aria-live="polite"></span>
</div>
