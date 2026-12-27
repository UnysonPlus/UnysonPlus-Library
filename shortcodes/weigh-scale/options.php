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
						'desc'    => __( 'The products come from Shop > Products: each one\'s weight is its Weight field (Shipping), its price is its price, and its picture is its featured image. See-through pictures pile up best.', 'fw' ),
						'value'   => 'all',
						'choices' => array(
							'all'      => __( 'All products', 'fw' ),
							'category' => __( 'Products in these categories', 'fw' ),
							'picked'   => __( 'These products', 'fw' ),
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
					'count'      => $slider( __( 'How many', 'fw' ), __( 'At most this many buttons.', 'fw' ), 8, 1, 16, 1 ),
					'orderby'    => array(
						'type'    => 'select',
						'label'   => __( 'Order', 'fw' ),
						'value'   => 'menu',
						'choices' => array(
							'menu'       => __( 'Your own order, then newest', 'fw' ),
							'title'      => __( 'Name', 'fw' ),
							'price'      => __( 'Price, lowest first', 'fw' ),
							'price-desc' => __( 'Price, highest first', 'fw' ),
						),
					),
					'no_weight'  => array(
						'type'    => 'select',
						'label'   => __( 'Products with no weight', 'fw' ),
						'desc'    => __( 'The editor names any product left out, so you can give it a weight.', 'fw' ),
						'value'   => 'hide',
						'choices' => array(
							'hide' => __( 'Leave them out', 'fw' ),
							'zero' => __( 'Show them, weighing 0 g', 'fw' ),
						),
					),
				),
			),
		),
	),
	'tab_scale'    => array(
		'type'    => 'tab',
		'title'   => __( 'Scale', 'fw' ),
		'options' => array(
			'group_scale' => array(
				'type'    => 'group',
				'options' => array(
					'top'         => $slider( __( 'Top of the dial', 'fw' ), __( 'In grams. The needle stops here; the readout keeps counting.', 'fw' ), 2500, 500, 10000, 100 ),
					'body_colour' => $color( __( 'Scale colour', 'fw' ), __( 'The scale\'s body and needle. Empty = tomato red.', 'fw' ) ),
					'dial_label'  => $text( __( 'Name on the dial', 'fw' ), __( 'Empty = the site name. Keep it short.', 'fw' ) ),
					'show_price'  => $switch( __( 'Prices', 'fw' ), __( 'On the buttons and in the readout. The cart works out the real total when the pile is added.', 'fw' ), 'yes' ),
				),
			),
		),
	),
	'tab_words'    => array(
		'type'    => 'tab',
		'title'   => __( 'Buttons', 'fw' ),
		'options' => array(
			'group_words' => array(
				'type'    => 'group',
				'options' => array(
					'add_label'   => $text( __( 'Add button', 'fw' ), __( 'Empty = "Add the pile to the cart". Hidden while the shop is not selling online.', 'fw' ) ),
					'after_add'   => array(
						'type'    => 'select',
						'label'   => __( 'After adding', 'fw' ),
						'value'   => 'stay',
						'choices' => array(
							'stay' => __( 'Stay on the page (the header\'s cart opens when it can be seen)', 'fw' ),
							'cart' => __( 'Go to the cart page', 'fw' ),
						),
					),
					'undo_label'  => $text( __( 'Take-one-off button', 'fw' ), __( 'Empty = "Take the last one off". Type a single dash (-) to hide it.', 'fw' ) ),
					'clear_label' => $text( __( 'Clear button', 'fw' ), __( 'Empty = "Clear the scale". Type a single dash (-) to hide it.', 'fw' ) ),
					'empty_text'  => $text( __( 'Text on the empty scale', 'fw' ), __( 'Empty = "The scale is waiting."', 'fw' ) ),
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
