<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Device Tour — page-builder registration. Real app screenshots in a laptop, browser or phone frame; the screen
 * scrolls inside the frame and numbered callouts light up one by one.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Device Tour', 'fw' ),
	'description' => __( 'App screenshots in a laptop, browser or phone frame that scroll inside it, with numbered callouts.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'medium',

	'title_template' => '
		{{ var t = ( o && o["title"] ) ? String( o["title"] ).replace( /<[^>]*>/g, "" ) : ""; var d = ( o && o["device"] ) || "laptop"; var n = ( o && o["screens"] && o["screens"].length ) || 0; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{- t ? t + " · " : "" }}{{- d }} · {{- n }} screen{{- n === 1 ? "" : "s" }}</div>',
);
