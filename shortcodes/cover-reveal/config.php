<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Cover Reveal — page-builder registration. A product under a cloth; the visitor clicks and the cover lifts away.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Cover Reveal', 'fw' ),
	'description' => __( 'A product under a cover; one click lifts it away and shows the product.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'medium',

	'title_template' => '
		{{ var t = ( o && o["caption"] ) ? String( o["caption"] ).replace( /<[^>]*>/g, "" ) : ""; var k = ( o && o["lift"] ) || "up"; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{- t ? t + " · " : "" }}{{- k }}</div>',
);
