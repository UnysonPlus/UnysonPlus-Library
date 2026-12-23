<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Brush Stroke — page-builder registration. A brush travels along a path (a circle round the words, an
 * underline, a flourish or a shape of your own) and leaves ink behind it, on arrival or with the scroll.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Brush Stroke', 'fw' ),
	'description' => __( 'A brush travels along a path and leaves real ink behind it: a circle round your words, an underline, a flourish or a shape of your own.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'medium',

	'title_template' => '
		{{ var w = ( o && o["words"] ) || ""; }}
		<div style="margin-top:.4rem;color:#5b6b7b;font-weight:600;">{{- w }}</div>',
);
