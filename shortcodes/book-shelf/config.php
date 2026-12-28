<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Book Shelf — page-builder registration. A bookcase of Shop products, one shelf per category; + pulls a book off,
 * opens it to its first line and drops it on the pile (the Shop cart).
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Book Shelf', 'fw' ),
	'description' => __( 'A bookcase of Shop products, one shelf per category; + opens a book to its first line and puts it on the pile.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'large',

	'title_template' => '
		{{ var s = ( o && o["source"] ) ? o["source"] : "category"; var l = ( o && o["look"] ) ? o["look"] : "painted"; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{- ( s === "all" ? "Every category" : "Chosen categories" ) + " · " + ( l === "walnut" ? "walnut" : ( l === "black" ? "black" : "painted" ) ) + " case" }}</div>',
);
