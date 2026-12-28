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
	'tab_menu'     => array(
		'type'    => 'tab',
		'title'   => __( 'Menu', 'fw' ),
		'options' => array(
			'group_menu' => array(
				'type'    => 'group',
				'options' => array(
					'categories'  => array(
						'type'       => 'multi-select',
						'label'      => __( 'Categories', 'fw' ),
						'desc'       => __( 'One tab (one page) each, in this order. Empty = every category that has products, in Shop order. The tab shows the category\'s name and the page its description.', 'fw' ),
						'population' => 'taxonomy',
						'source'     => 'fw_product_cat',
						'value'      => array(),
					),
					'per_page'    => $slider( __( 'Products on a page', 'fw' ), __( 'At most this many, in your own order (Shop > Products).', 'fw' ), 6, 1, 12, 1 ),
					'start'       => array(
						'type'    => 'select',
						'label'   => __( 'Open at', 'fw' ),
						'value'   => 'first',
						'choices' => array(
							'first' => __( 'The first category', 'fw' ),
							'last'  => __( 'The last category', 'fw' ),
						),
					),
					'title_tag'   => array(
						'type'    => 'select',
						'label'   => __( 'Category title tag', 'fw' ),
						'value'   => 'h3',
						'choices' => array( 'h2' => 'h2', 'h3' => 'h3', 'h4' => 'h4', 'p' => 'p' ),
					),
					'show_text'   => $switch( __( 'Line under each product', 'fw' ), __( 'Its short description.', 'fw' ), 'yes' ),
					'show_weight' => $switch( __( 'Weight', 'fw' ), __( 'From the product\'s Weight field (Shipping), in grams. Products without one show no weight.', 'fw' ), 'yes' ),
					'show_price'  => $switch( __( 'Price', 'fw' ), '', 'yes' ),
				),
			),
		),
	),
	'tab_book'     => array(
		'type'    => 'tab',
		'title'   => __( 'Book', 'fw' ),
		'options' => array(
			'group_book' => array(
				'type'    => 'group',
				'options' => array(
					'turn'         => $switch( __( 'Turn the page', 'fw' ), __( 'A page turns when the tab changes. Off = the pages fade. Phones and visitors who ask for less motion always get the fade.', 'fw' ), 'yes' ),
					'paper_colour' => $color( __( 'Paper', 'fw' ), __( 'Empty = warm off-white.', 'fw' ) ),
					'ink_colour'   => $color( __( 'Text on the paper', 'fw' ), __( 'Empty = near-black.', 'fw' ) ),
					'accent'       => $color( __( 'Accent', 'fw' ), __( 'Category titles, the line pointed at and the ADDED stamp. Empty = tomato red.', 'fw' ) ),
					'tab_colour'   => $color( __( 'Chosen tab', 'fw' ), __( 'Empty = the accent.', 'fw' ) ),
				),
			),
		),
	),
	'tab_buttons'  => array(
		'type'    => 'tab',
		'title'   => __( 'Buttons', 'fw' ),
		'options' => array(
			'group_buttons' => array(
				'type'    => 'group',
				'options' => array(
					'stamp_text' => $text( __( 'Stamp', 'fw' ), __( 'Printed across a line once it is in the cart; a second add makes it "ADDED ×2". Empty = "ADDED". Keep it to a word or two: a longer stamp wraps onto two lines.', 'fw' ) ),
					'after_add'  => array(
						'type'    => 'select',
						'label'   => __( 'After adding', 'fw' ),
						'value'   => 'bump',
						'choices' => array(
							'bump' => __( 'Stamp the line and bump the header\'s cart', 'fw' ),
							'open' => __( 'Also open the header\'s cart (when it can be seen)', 'fw' ),
						),
					),
					'choose_label' => $text( __( 'Button for products that need choices', 'fw' ), __( 'A product whose add-ons must be picked opens its own page instead. Empty = "Choose".', 'fw' ) ),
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
