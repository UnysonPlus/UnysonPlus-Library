<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Hold to spray — page-builder registration. A button the visitor holds: mist comes from a nozzle in the picture,
 * the picture shows the button going down, a number counts the presses down and an optional glass empties.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Hold to spray', 'fw' ),
	'description' => __( 'A button you hold: mist from the product, a number that counts down, a glass that empties.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'medium',

	'title_template' => '
		{{ var l = ( o && o["label"] ) || "Hold to spray", n = ( o && o["full"] ) || 90; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{- l }} · {{= n }}</div>',
);
