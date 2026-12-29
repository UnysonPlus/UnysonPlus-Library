<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Chart — page-builder registration. A line, area, bar or donut chart typed in as a small table, drawn in when it
 * comes into view.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Chart', 'fw' ),
	'description' => __( 'A line, area, bar or donut chart from a small table, drawn in when it comes into view.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'medium',

	'title_template' => '
		{{ var t = ( o && o["title"] ) ? String( o["title"] ).replace( /<[^>]*>/g, "" ) : ""; var k = ( o && o["type"] ) || "line"; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{- t ? t + " · " : "" }}{{- k }}</div>',
);
