<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Menu Book — page-builder registration. Shop products as an open menu book: categories are tabs that turn a page,
 * the left page lists the products with an Add button, the right page shows the photo of the dish pointed at.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Menu Book', 'fw' ),
	'description' => __( 'Shop products as an open menu book: category tabs turn the page, each line has an Add button, the photo follows the pointer.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'medium',

	'title_template' => '
		{{ var n = ( o && o["categories"] && o["categories"].length ) || 0; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{= n ? n + " categories" : "Every category with products" }}</div>',
);
