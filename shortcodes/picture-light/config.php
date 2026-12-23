<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Light on a Picture — page-builder registration. Moving water light or sun rays drawn over a photo,
 * only in the area chosen (a side, a shape or a mask picture).
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Light on a Picture', 'fw' ),
	'description' => __( 'Moving water light or sun rays over a photo, only where you want them: below a waterline, through a window, across a wall.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'medium',

	'title_template' => '
		{{ var k = ( o && o["kind"] === "rays" ) ? "Sun rays" : "Water light"; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{= k }}</div>',
);
