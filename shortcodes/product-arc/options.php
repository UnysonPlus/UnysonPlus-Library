<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

$slider = function ( $label, $desc, $value, $min, $max, $step ) {
	return array( 'type' => 'slider', 'label' => $label, 'desc' => $desc, 'value' => $value, 'properties' => array( 'min' => $min, 'max' => $max, 'step' => $step ) );
};
$switch = function ( $label, $desc, $value ) {
	return array(
		'type'         => 'switch',
		'label'        => $label,
		'desc'         => $desc,
		'value'        => $value,
		'left-choice'  => array( 'value' => 'no', 'label' => __( 'No', 'fw' ) ),
		'right-choice' => array( 'value' => 'yes', 'label' => __( 'Yes', 'fw' ) ),
	);
};
$color = function ( $label, $desc ) {
	return function_exists( 'sc_color_field_compact' )
		? sc_color_field_compact( array( 'label' => $label, 'desc' => $desc ) )
		: array( 'type' => 'color-picker', 'label' => $label, 'desc' => $desc, 'value' => '' );
};
$text = function ( $label, $desc ) {
	return array( 'type' => 'text', 'label' => $label, 'desc' => $desc );
};

$options = array(
	'tab_products' => array(
		'type'    => 'tab',
		'title'   => __( 'Products', 'fw' ),
		'options' => array(
			'group_source' => array(
				'type'    => 'group',
				'options' => array(
					'source'     => array(
						'type'    => 'select',
						'label'   => __( 'Show', 'fw' ),
						'desc'    => __( 'The products come from Shop > Products, so the board follows when you edit them there.', 'fw' ),
						'value'   => 'featured',
						'choices' => array(
							'featured' => __( 'Featured products', 'fw' ),
							'category' => __( 'Products in these categories', 'fw' ),
							'picked'   => __( 'These products', 'fw' ),
							'all'      => __( 'All products', 'fw' ),
						),
					),
					'categories' => array(
						'type'       => 'multi-select',
						'label'      => __( 'Categories', 'fw' ),
						'desc'       => __( 'Used when Show is "Products in these categories".', 'fw' ),
						'population' => 'taxonomy',
						'source'     => 'fw_product_cat',
						'value'      => array(),
					),
					'products'   => array(
						'type'       => 'multi-select',
						'label'      => __( 'Products', 'fw' ),
						'desc'       => __( 'Used when Show is "These products", in this order.', 'fw' ),
						'population' => 'posts',
						'source'     => 'fw_product',
						'value'      => array(),
					),
					'count'      => $slider( __( 'How many', 'fw' ), __( 'At most this many on the board.', 'fw' ), 7, 3, 24, 1 ),
					'orderby'    => array(
						'type'    => 'select',
						'label'   => __( 'Order', 'fw' ),
						'value'   => 'menu',
						'choices' => array(
							'menu'       => __( 'Your own order, then newest', 'fw' ),
							'date'       => __( 'Newest first', 'fw' ),
							'title'      => __( 'Name', 'fw' ),
							'price'      => __( 'Price, lowest first', 'fw' ),
							'price-desc' => __( 'Price, highest first', 'fw' ),
						),
					),
					'in_stock'   => $switch( __( 'Leave out what is out of stock', 'fw' ), '', 'no' ),
					'start'      => array(
						'type'    => 'select',
						'label'   => __( 'In the middle first', 'fw' ),
						'value'   => 'middle',
						'choices' => array(
							'middle' => __( 'The middle product of the list', 'fw' ),
							'first'  => __( 'The first product', 'fw' ),
						),
					),
				),
			),
		),
	),
	'tab_board'    => array(
		'type'    => 'tab',
		'title'   => __( 'Board', 'fw' ),
		'options' => array(
			'group_size'   => array(
				'type'    => 'group',
				'options' => array(
					'size'       => $slider( __( 'Middle item size', 'fw' ), __( 'In px, on a computer. Best with see-through, top-down pictures.', 'fw' ), 320, 160, 520, 10 ),
					'size_phone' => $slider( __( 'Middle item size on phones', 'fw' ), __( 'In px.', 'fw' ), 230, 120, 340, 10 ),
					'side_scale' => $slider( __( 'Size of the items beside it', 'fw' ), __( 'In % of the middle one.', 'fw' ), 62, 30, 100, 1 ),
					'curve'      => $slider( __( 'Curve', 'fw' ), __( 'How far the items drop towards the sides. 0 = a nearly straight row.', 'fw' ), 60, 0, 100, 1 ),
				),
			),
			'group_sides'  => array(
				'type'    => 'group',
				'options' => array(
					'sides'        => $slider( __( 'Items on each side: computer', 'fw' ), __( 'Items that would not fit whole fade out instead of being cut off.', 'fw' ), 2, 0, 4, 1 ),
					'sides_tablet' => $slider( __( 'Items on each side: tablet', 'fw' ), '', 2, 0, 4, 1 ),
					'sides_phone'  => $slider( __( 'Items on each side: phone', 'fw' ), '', 1, 0, 3, 1 ),
				),
			),
			'group_motion' => array(
				'type'    => 'group',
				'options' => array(
					'roll'   => $switch( __( 'Roll the items', 'fw' ), __( 'Each item turns slowly, and rolls as the board turns. Good for round things seen from above (a pizza, a plate, a vinyl record); switch it off for bottles, shoes and other upright things.', 'fw' ), 'yes' ),
					'path'   => $switch( __( 'Show the circle', 'fw' ), __( 'A faint line along the circle the items travel on.', 'fw' ), 'yes' ),
					'shadow' => $switch( __( 'Shadow under each item', 'fw' ), '', 'yes' ),
					'intro'  => array(
						'type'    => 'select',
						'label'   => __( 'Opening', 'fw' ),
						'desc'    => __( 'Played once, when the board first comes into view.', 'fw' ),
						'value'   => 'burst',
						'choices' => array(
							'burst' => __( 'A ball pops in, the items burst out of it in a ring, then swing into the arc', 'fw' ),
							'rise'  => __( 'The items rise into place one after the other', 'fw' ),
							'none'  => __( 'None', 'fw' ),
						),
					),
					'ball_colour' => $color( __( 'Ball colour', 'fw' ), __( 'For the first opening. Empty = dough.', 'fw' ) ),
				),
			),
		),
	),
	'tab_panel'    => array(
		'type'    => 'tab',
		'title'   => __( 'Panel', 'fw' ),
		'options' => array(
			'group_panel' => array(
				'type'    => 'group',
				'options' => array(
					'heading_tag'  => array(
						'type'    => 'select',
						'label'   => __( 'Product name tag', 'fw' ),
						'value'   => 'h2',
						'choices' => array( 'h2' => 'h2', 'h3' => 'h3', 'h4' => 'h4', 'p' => 'p' ),
					),
					'show_text'    => $switch( __( 'Short description', 'fw' ), '', 'yes' ),
					'show_options' => $switch( __( 'Option buttons', 'fw' ), __( 'Size, colour and so on, from the product\'s variants.', 'fw' ), 'yes' ),
					'show_price'   => $switch( __( 'Price', 'fw' ), __( 'For the chosen options. The shop\'s own price settings still apply.', 'fw' ), 'yes' ),
					'button_label' => $text( __( 'Button words', 'fw' ), __( 'Empty = "Add to cart". While the shop is not selling online the button opens the product\'s page instead ("See it").', 'fw' ) ),
					'fly'          => $switch( __( 'The picture flies to the cart', 'fw' ), __( 'Into the header\'s cart, when the page has one (anything marked data-fw-shop-count, like the Shop\'s cart link).', 'fw' ), 'yes' ),
					'prev_label'   => $text( __( 'Previous button, for screen readers', 'fw' ), __( 'Empty = "Previous product".', 'fw' ) ),
					'next_label'   => $text( __( 'Next button, for screen readers', 'fw' ), __( 'Empty = "Next product".', 'fw' ) ),
				),
			),
		),
	),
	'tab_advanced' => array(
		'title'   => __( 'Advanced', 'fw' ),
		'type'    => 'tab',
		'options' => array(
			'advanced_settings' => array(
				'type'    => 'group',
				'options' => function_exists( 'sc_get_advanced_tab' ) ? sc_get_advanced_tab() : array(),
			),
		),
	),
);
