<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Weigh Scale — page-builder registration. Shop products as buttons beside a kitchen scale: each tap drops the dish
 * on the scale, the needle swings, the grams and price count up, and one button adds the whole pile to the cart.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Weigh Scale', 'fw' ),
	'description' => __( 'Shop products piled on a kitchen scale: the needle shows the weight, the price counts up, one button adds the pile to the cart.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'medium',

	'title_template' => '
		{{ var s = { category: "Products in categories", picked: "Picked products", all: "All products" }[ ( o && o["source"] ) || "all" ] || "All products"; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{= s }}</div>',
);
