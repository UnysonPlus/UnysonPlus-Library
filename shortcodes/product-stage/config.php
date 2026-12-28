<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Product Stage — page-builder registration. One big cut-out product on a stage with a pick for each product: picking
 * one swaps the product, the backdrop colour, the word behind it, the words and the garnish around it.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Product Stage', 'fw' ),
	'description' => __( 'One big product on a stage, a pick for each product; picking one swaps the product, its colour and its words.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'large',

	'title_template' => '
		{{ var n = ( o && o["items"] && o["items"].length ) ? o["items"].length : 0; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{- n }} {{- n === 1 ? "product" : "products" }}</div>',
);
