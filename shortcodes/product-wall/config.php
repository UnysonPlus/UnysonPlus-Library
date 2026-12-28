<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Product Wall — page-builder registration. A wall of Shop products; a click flies the picture up to fill the screen with
 * a panel (name, price, spec, options, Add to cart), arrows step through the others and Back flies it home.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Product Wall', 'fw' ),
	'description' => __( 'A wall of Shop products; click one and it flies up to fill the screen, with Add to cart beside it.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'large',

	'title_template' => '
		{{ var s = ( o && o["source"] ) ? o["source"] : "featured"; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{- s === "picked" ? "Chosen products" : ( s === "category" ? "Products in categories" : ( s === "all" ? "All products" : "Featured products" ) ) }}</div>',
);
