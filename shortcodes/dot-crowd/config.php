<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Dot Crowd — page-builder registration. A grid of dots that light up in a ranked, slightly clustered order up to a
 * percentage: on a loop through stages, once on view, with the scroll, or when another script tells it.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Dot Crowd', 'fw' ),
	'description' => __( 'A crowd of dots that lights up to a percentage: a rollout, people reached, seats filling.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'medium',

	'title_template' => '
		{{ var l = ( o && o["label"] ) ? String( o["label"] ).replace( /<[^>]*>/g, "" ) : ""; var m = ( o && o["mode"] ) || "loop"; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{- l ? l + " · " : "" }}{{- m }}</div>',
);
