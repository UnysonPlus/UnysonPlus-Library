<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * X-ray Hover — page-builder registration. A window follows the pointer over a picture and shows a
 * second picture lined up underneath.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'X-ray Hover', 'fw' ),
	'description' => __( 'A window follows the pointer over a picture and shows a second picture lined up underneath.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'medium',

	'title_template' => '
		{{ var s = ( o && o["shape"] === "square" ) ? "Square window" : "Round window"; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{= s }}</div>',
);
