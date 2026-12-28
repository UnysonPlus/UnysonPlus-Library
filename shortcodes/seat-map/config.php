<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Seat Map — page-builder registration. A seating plan drawn from a Shop performance (a product sold seat by seat):
 * visitors pick their seats, or ask for the best N together, and add them to the cart.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Seat Map', 'fw' ),
	'description' => __( 'A seating plan for a performance: visitors pick their seats on the map and add them to the cart.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'large',

	'title_template' => '
		{{ var s = ( o && o["source"] ) ? o["source"] : "one"; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{- s === "category" ? "Performances in categories" : "One performance" }}</div>',
);
