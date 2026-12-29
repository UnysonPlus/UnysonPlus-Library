<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * App Card — page-builder registration. A feature card with a small working product picture (A/B test, switches,
 * week grid, activity log) that plays when it comes into view.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'App Card', 'fw' ),
	'description' => __( 'A feature card with a small working picture: A/B bars, a switch, a week grid or a log.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'medium',

	'title_template' => '
		{{ var t = ( o && o["title"] ) ? String( o["title"] ).replace( /<[^>]*>/g, "" ) : ""; var k = ( o && o["picture"] ) || "ab"; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{- t ? t + " · " : "" }}{{- k }}</div>',
);
