<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Showroom Stage — page-builder registration. A full-screen photo of one room where one product at a time stands,
 * with a frosted bar of picks that changes it, the page heading over it, and an optional opening (doors).
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Showroom Stage', 'fw' ),
	'description' => __( 'A first screen: one room, one product at a time, picked from a frosted bar.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'medium',

	'title_template' => '
		{{ var t = ( o && o["title"] ) ? String( o["title"] ).replace( /<[^>]*>/g, " " ) : ""; var n = ( o && o["rows"] && o["rows"].length ) || 0; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{- t ? t + " · " : "" }}{{- n }} {{- n === 1 ? "pick" : "picks" }}</div>',
);
