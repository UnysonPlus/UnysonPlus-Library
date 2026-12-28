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
$colour = function ( $label, $desc, $value = '' ) {
	return array( 'type' => 'color-picker', 'label' => $label, 'desc' => $desc, 'value' => $value );
};
$text = function ( $label, $desc = '' ) {
	return array( 'type' => 'text', 'label' => $label, 'desc' => $desc );
};
$styles = function_exists( 'sc_get_button_style_choices' ) ? sc_get_button_style_choices() + sc_get_button_style_choices( true ) : array( '' => __( 'Default', 'fw' ) );

$options = array(
	'tab_products' => array(
		'type'    => 'tab',
		'title'   => __( 'Products', 'fw' ),
		'options' => array(
			'source'      => array(
				'type'    => 'select',
				'label'   => __( 'Show', 'fw' ),
				'desc'    => __( 'The products come from Shop > Products, so the wall follows when you edit them there.', 'fw' ),
				'value'   => 'featured',
				'choices' => array(
					'featured' => __( 'Featured products', 'fw' ),
					'category' => __( 'Products in these categories', 'fw' ),
					'picked'   => __( 'These products', 'fw' ),
					'all'      => __( 'All products', 'fw' ),
				),
			),
			'categories'  => array(
				'type'       => 'multi-select',
				'label'      => __( 'Categories', 'fw' ),
				'desc'       => __( 'Used when Show is "Products in these categories".', 'fw' ),
				'population' => 'taxonomy',
				'source'     => 'fw_product_cat',
				'value'      => array(),
			),
			'products'    => array(
				'type'       => 'multi-select',
				'label'      => __( 'Products', 'fw' ),
				'desc'       => __( 'Used when Show is "These products", in this order.', 'fw' ),
				'population' => 'posts',
				'source'     => 'fw_product',
				'value'      => array(),
			),
			'count'       => $slider( __( 'How many', 'fw' ), __( 'At most this many on the wall.', 'fw' ), 6, 2, 24, 1 ),
			'orderby'     => array(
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
			'wall_image'  => array(
				'type'    => 'select',
				'label'   => __( 'Picture on the wall', 'fw' ),
				'value'   => 'featured',
				'choices' => array(
					'featured' => __( 'The product\'s picture', 'fw' ),
					'gallery'  => __( 'The first picture of its gallery', 'fw' ),
				),
			),
			'stage_image' => array(
				'type'    => 'select',
				'label'   => __( 'Picture up close', 'fw' ),
				'desc'    => __( 'The one that fills the screen. Use the same view as the wall picture, larger (2000 px wide or more), so the flight lands on it without a jump. A product without a gallery picture uses its own picture.', 'fw' ),
				'value'   => 'featured',
				'choices' => array(
					'featured' => __( 'The product\'s picture', 'fw' ),
					'gallery'  => __( 'The first picture of its gallery', 'fw' ),
					'second'   => __( 'The second picture of its gallery', 'fw' ),
				),
			),
		),
	),
	'tab_wall'     => array(
		'type'    => 'tab',
		'title'   => __( 'Wall', 'fw' ),
		'options' => array(
			'columns'       => $slider( __( 'Columns', 'fw' ), '', 3, 1, 6, 1 ),
			'columns_phone' => $slider( __( 'Columns on phones', 'fw' ), '', 2, 1, 3, 1 ),
			'height'        => array(
				'type'    => 'select',
				'label'   => __( 'Height', 'fw' ),
				'value'   => 'screen',
				'choices' => array(
					'screen' => __( 'The height of the screen: the tiles share it', 'fw' ),
					'auto'   => __( 'Each tile 16:9', 'fw' ),
				),
			),
			'gap'           => $slider( __( 'Seams', 'fw' ), __( 'The gap between tiles, in pixels.', 'fw' ), 3, 0, 24, 1 ),
			'seam_colour'   => $colour( __( 'Seam colour', 'fw' ), __( 'Also the background behind the stage.', 'fw' ), '#050506' ),
			'focus'         => $text( __( 'Focal point', 'fw' ), __( 'Which part of the pictures stays in view on the wall and up close, across then down, such as <code>50% 60%</code>. Empty = the middle.', 'fw' ) ),
			'tags'          => array(
				'type'    => 'select',
				'label'   => __( 'Name and price on each tile', 'fw' ),
				'value'   => 'always',
				'choices' => array(
					'always' => __( 'Always', 'fw' ),
					'hover'  => __( 'On hover', 'fw' ),
					'none'   => __( 'None', 'fw' ),
				),
			),
			'dim'           => $switch( __( 'Dim the others on hover', 'fw' ), '', 'yes' ),
			'overlay'       => $text( __( 'Words over the wall', 'fw' ), __( 'Optional, centred over the wall: your name or a short headline. Hidden on phones (the header carries the name there).', 'fw' ) ),
			'overlay_logo'  => array( 'type' => 'upload', 'label' => __( 'Mark beside the words', 'fw' ), 'desc' => __( 'Optional: an SVG or PNG logo.', 'fw' ), 'images_only' => true ),
			'overlay_tag'   => array(
				'type'    => 'select',
				'label'   => __( 'The words are', 'fw' ),
				'value'   => 'h1',
				'choices' => array( 'h1' => 'H1', 'h2' => 'H2', 'p' => __( 'Plain text', 'fw' ) ),
			),
			'hint'          => $text( __( 'Hint under the wall', 'fw' ), __( 'Optional small line, such as "Click a helmet to see it up close".', 'fw' ) ),
		),
	),
	'tab_stage'    => array(
		'type'    => 'tab',
		'title'   => __( 'Up close', 'fw' ),
		'options' => array(
			'stage_x'     => $slider( __( 'Where the product sits', 'fw' ), __( 'Across the screen, in % (33). The panel takes the other side: past 50 it moves to the left. The picture grows as needed to reach both edges.', 'fw' ), 33, 20, 80, 1 ),
			'stage_y'     => $slider( __( 'Up or down', 'fw' ), __( 'In % from the top (50).', 'fw' ), 50, 30, 70, 1 ),
			'stage_zoom'  => $slider( __( 'Zoom', 'fw' ), __( 'In % of a full-screen picture (106).', 'fw' ), 106, 90, 160, 1 ),
			'phone_zoom'  => $slider( __( 'Zoom on phones', 'fw' ), __( 'On phones the picture fills the top of the screen and the panel sits under it.', 'fw' ), 80, 60, 140, 1 ),
			'kind'        => array(
				'type'    => 'select',
				'label'   => __( 'Small line above the name', 'fw' ),
				'value'   => 'category',
				'choices' => array(
					'category' => __( 'Its category', 'fw' ),
					'none'     => __( 'None', 'fw' ),
				),
			),
			'name_tag'    => array(
				'type'    => 'select',
				'label'   => __( 'The name is', 'fw' ),
				'value'   => 'h2',
				'choices' => array( 'h2' => 'H2', 'h3' => 'H3', 'p' => __( 'Plain text', 'fw' ) ),
			),
			'spec'        => $switch( __( 'Short description', 'fw' ), __( 'The product\'s short description (excerpt), one line each.', 'fw' ), 'yes' ),
			'details'     => $text( __( 'Link to the product\'s page', 'fw' ), __( 'Its words, such as "Full details". Empty = no link.', 'fw' ) ),
			'button_label' => $text( __( 'Button words', 'fw' ), __( 'Empty = "Add to cart". While the shop is not selling online the button opens the product\'s page ("See it").', 'fw' ) ),
			'button_style' => array(
				'type'         => 'button-style-picker',
				'label'        => __( 'Button style', 'fw' ),
				'desc'         => __( 'From Theme Settings → General → Buttons.', 'fw' ),
				'choices'      => $styles,
				'value'        => function_exists( 'sc_get_button_style_default' ) ? sc_get_button_style_default() : '',
				'allow_none'   => false,
				'preview_text' => __( 'Button', 'fw' ),
			),
			'back_label'  => $text( __( 'Back words', 'fw' ), __( 'Empty = "Back to the wall".', 'fw' ) ),
			'counter'     => $switch( __( 'Counter', 'fw' ), __( '"01 / 06" between Back and the arrows.', 'fw' ), 'yes' ),
			'over_header' => $switch( __( 'Cover the header', 'fw' ), __( 'No (the default) keeps the site\'s header, and its cart, on top while a product is up close.', 'fw' ), 'no' ),
			'panel_bg'    => $colour( __( 'Panel background', 'fw' ), __( 'Behind the panel\'s words. Empty = a dark shade over the picture, with no box.', 'fw' ) ),
			'text_colour' => $colour( __( 'Text colour', 'fw' ), __( 'Empty = near white.', 'fw' ) ),
			'accent'      => $colour( __( 'Accent', 'fw' ), __( 'The price, the small line above the name and the focus ring. Empty = the theme\'s primary colour.', 'fw' ) ),
		),
	),
	'tab_motion'   => array(
		'type'    => 'tab',
		'title'   => __( 'Motion', 'fw' ),
		'options' => array(
			'flight'    => $slider( __( 'Flight time', 'fw' ), __( 'In milliseconds (1100).', 'fw' ), 1100, 500, 2000, 50 ),
			'entrance'  => $switch( __( 'Entrance', 'fw' ), __( 'The tiles light up from 10% as the page opens.', 'fw' ), 'yes' ),
			'fly'       => array(
				'type'    => 'select',
				'label'   => __( 'When it goes in the cart', 'fw' ),
				'value'   => 'picture',
				'choices' => array(
					'picture' => __( 'The picture flies to the header\'s cart', 'fw' ),
					'icon'    => __( 'My own picture pops up and rides to the cart (below)', 'fw' ),
					'none'    => __( 'Nothing flies; the count changes', 'fw' ),
				),
			),
			'fly_icon'  => array( 'type' => 'upload', 'label' => __( 'Its picture', 'fw' ), 'desc' => __( 'A small line drawing that belongs with what you sell (a motorbike for helmets, a bike, a paper plane), SVG or PNG. It pops up from the button, leans back and rides to the cart.', 'fw' ), 'images_only' => true ),
		),
	),
	'tab_advanced' => array(
		'type'    => 'tab',
		'title'   => __( 'Advanced', 'fw' ),
		'options' => array(
			'advanced_settings' => array(
				'type'    => 'group',
				'options' => function_exists( 'sc_get_advanced_tab' ) ? sc_get_advanced_tab() : array(),
			),
		),
	),
);
