<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Light Sweep — page-builder registration. A full-screen before-and-after hero: a tilted bar of light sweeps across
 * the picture on load and scrolling carries it the rest of the way, leaving the after picture behind it.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Light Sweep', 'fw' ),
	'description' => __( 'A full-screen before-and-after hero that a bar of light sweeps across as the page scrolls.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'medium',

	'title_template' => '
		{{ var h = ( o && o["heading"] ) ? String( o["heading"] ).replace( /<[^>]*>/g, "" ) : "Light Sweep"; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{- h }}</div>',
);
