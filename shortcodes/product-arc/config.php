<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Product Arc — page-builder registration. Shop products on a big turning board: the middle one large, the others
 * smaller towards the sides, with a panel underneath that adds the middle one to the cart.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Product Arc', 'fw' ),
	'description' => __( 'Shop products on a turning board, with the middle one\'s options, price and Add to cart underneath.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'medium',

	'title_template' => '
		{{ var s = { featured: "Featured products", category: "Products in categories", picked: "Picked products", all: "All products" }[ ( o && o["source"] ) || "featured" ] || "Featured products"; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{= s }}</div>',
);
