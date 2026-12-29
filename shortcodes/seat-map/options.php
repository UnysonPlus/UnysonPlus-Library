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
$text = function ( $label, $desc = '', $value = '' ) {
	return array( 'type' => 'text', 'label' => $label, 'desc' => $desc, 'value' => $value );
};
$styles = function_exists( 'sc_get_button_style_choices' ) ? sc_get_button_style_choices() + sc_get_button_style_choices( true ) : array( '' => __( 'Default', 'fw' ) );

$options = array(
	'tab_show'     => array(
		'type'    => 'tab',
		'title'   => __( 'Performance', 'fw' ),
		'options' => array(
			'source'       => array(
				'type'    => 'select',
				'label'   => __( 'Show', 'fw' ),
				'desc'    => __( 'A performance is a Shop product sold seat by seat (its Seating plan box). The seats, prices and what is taken come from there.', 'fw' ),
				'value'   => 'one',
				'choices' => array(
					'one'      => __( 'One performance', 'fw' ),
					'category' => __( 'The performances in these categories, with a picker', 'fw' ),
				),
			),
			'products'     => array(
				'type'       => 'multi-select',
				'label'      => __( 'Performance', 'fw' ),
				'desc'       => __( 'Used when Show is "One performance".', 'fw' ),
				'population' => 'posts',
				'source'     => 'fw_product',
				'limit'      => 1,
				'value'      => array(),
			),
			'categories'   => array(
				'type'       => 'multi-select',
				'label'      => __( 'Categories', 'fw' ),
				'desc'       => __( 'Used with the picker: put every performance of a show in one category. Only products with a seating plan are listed.', 'fw' ),
				'population' => 'taxonomy',
				'source'     => 'fw_product_cat',
				'value'      => array(),
			),
			'orderby'      => array(
				'type'    => 'select',
				'label'   => __( 'Order in the picker', 'fw' ),
				'value'   => 'menu',
				'choices' => array(
					'menu'  => __( 'Your own order, then oldest first', 'fw' ),
					'title' => __( 'Name', 'fw' ),
					'date'  => __( 'Newest first', 'fw' ),
				),
			),
			'picker_label' => $text( __( 'Picker label', 'fw' ), '', __( 'Choose a performance', 'fw' ) ),
		),
	),
	'tab_plan'     => array(
		'type'    => 'tab',
		'title'   => __( 'Plan', 'fw' ),
		'options' => array(
			'heading'     => $text( __( 'Heading', 'fw' ), __( 'Empty = the performance\'s name.', 'fw' ) ),
			'heading_tag' => array(
				'type'    => 'select',
				'label'   => __( 'Heading tag', 'fw' ),
				'value'   => 'h2',
				'choices' => array( 'h2' => 'H2', 'h3' => 'H3', 'p' => __( 'Paragraph', 'fw' ) ),
			),
			'shape'       => array(
				'type'    => 'select',
				'label'   => __( 'Seats', 'fw' ),
				'value'   => 'chair',
				'choices' => array(
					'chair' => __( 'Chairs (a back and a seat)', 'fw' ),
					'round' => __( 'Dots', 'fw' ),
				),
			),
			'numbers'     => $switch( __( 'Seat numbers on the seats', 'fw' ), __( 'Off: the number shows when a seat is pointed at.', 'fw' ), 'no' ),
			'legend'      => $switch( __( 'Price key', 'fw' ), __( 'The price bands with their colours, above the plan.', 'fw' ), 'yes' ),
			'best'        => $switch( __( 'Best available', 'fw' ), __( 'A "Find me N seats together" box that picks the best free seats.', 'fw' ), 'yes' ),
			'no_orphan'   => $switch( __( 'Leave no single seat', 'fw' ), __( 'Best available never leaves one empty seat alone between taken ones, where nobody could sit.', 'fw' ), 'yes' ),
			'refresh'     => $slider( __( 'Check what is taken every', 'fw' ), __( 'Seconds. The plan also checks when the visitor comes back to the tab.', 'fw' ), 20, 10, 120, 5 ),
		),
	),
	'tab_room'     => array(
		'type'    => 'tab',
		'title'   => __( '3D room', 'fw' ),
		'options' => array(
			'room'          => $switch( __( 'Show the room in 3D', 'fw' ), __( 'Above the plan: the stage, the stalls rising row by row and any balcony, the seats in their band colours. A click on a seat picks it and flies to it, to see the stage from there. The plan stays under it.', 'fw' ), 'yes' ),
			'room_look'     => array(
				'type'    => 'select',
				'label'   => __( 'Look', 'fw' ),
				'desc'    => __( 'Each look has its own room, light and materials. Your colours below still apply.', 'fw' ),
				'value'   => 'theatre',
				'choices' => array(
					'theatre' => __( 'Theatre: velvet, gilt, a chandelier and boxes', 'fw' ),
					'cinema'  => __( 'Cinema: a big screen and straight, steep rows', 'fw' ),
					'hall'    => __( 'Hall: a flat floor and a platform, for talks and concerts', 'fw' ),
				),
			),
			'room_seats'    => array(
				'type'    => 'select',
				'label'   => __( 'Seats', 'fw' ),
				'value'   => 'band',
				'choices' => array(
					'band'   => __( 'In their price colours (like the plan)', 'fw' ),
					'velvet' => __( 'Free seats in gold, taken ones in the seat colour', 'fw' ),
				),
			),
			'room_light'    => array(
				'type'    => 'select',
				'label'   => __( 'Light', 'fw' ),
				'value'   => 'lit',
				'choices' => array(
					'lit'  => __( 'Lit: lamps, a stage light and soft reflections', 'fw' ),
					'flat' => __( 'Flat: even light and plain colours, like a painted model (lighter on slow devices)', 'fw' ),
				),
			),
			'room_finish'   => array(
				'type'    => 'select',
				'label'   => __( 'Finish', 'fw' ),
				'desc'    => __( 'Rich adds about 0.9 MB of textures to load and asks more of the graphics card: best for a room that leads the page.', 'fw' ),
				'value'   => 'simple',
				'choices' => array(
					'simple' => __( 'Simple: plain shaded materials (the lightest)', 'fw' ),
					'rich'   => __( 'Rich: velvet, carpet, wood and carved gilt, soft shadows and glowing lamps', 'fw' ),
				),
			),
			'room_view'     => array(
				'type'    => 'select',
				'label'   => __( 'First view', 'fw' ),
				'value'   => 'close',
				'choices' => array(
					'close' => __( 'Over the seats, close to the stage', 'fw' ),
					'house' => __( 'From the back of the house: the whole arch and every row', 'fw' ),
				),
			),
			'room_curtain_start' => array(
				'type'    => 'select',
				'label'   => __( 'Curtain at the start', 'fw' ),
				'desc'    => __( 'Theatre look, with Curtains on.', 'fw' ),
				'value'   => 'part',
				'choices' => array(
					'part'   => __( 'Parts when the room has loaded', 'fw' ),
					'closed' => __( 'Stays closed under a spotlight, and rises when a seat is picked', 'fw' ),
				),
			),
			'room_plan'     => array(
				'type'    => 'select',
				'label'   => __( 'The seating plan', 'fw' ),
				'desc'    => __( 'Behind a button, the room leads; the plan, which works with a keyboard and a screen reader, is one click away. It always shows when the room cannot (phones that open the room on a tap, no 3D, an error).', 'fw' ),
				'value'   => 'below',
				'choices' => array(
					'below'  => __( 'Under the room', 'fw' ),
					'button' => __( 'Behind a "See the seating plan" button', 'fw' ),
				),
			),
			'room_chandelier' => $switch( __( 'Chandelier', 'fw' ), __( 'Theatre look: a lit chandelier over the stalls.', 'fw' ), 'yes' ),
			'room_boxes'    => $switch( __( 'Side boxes', 'fw' ), __( 'Theatre look: boxes on the side walls by the stage. They are part of the room, not seats to sell.', 'fw' ), 'yes' ),
			'room_phone'    => array(
				'type'    => 'select',
				'label'   => __( 'On phones', 'fw' ),
				'value'   => 'tap',
				'choices' => array(
					'tap'  => __( 'A button opens the room (the plan shows first)', 'fw' ),
					'show' => __( 'Show the room, like on a computer', 'fw' ),
					'none' => __( 'No room: the plan only', 'fw' ),
				),
			),
			'room_height'   => $slider( __( 'Height', 'fw' ), __( 'In % of the screen\'s height (at least 380 px).', 'fw' ), 62, 40, 90, 1 ),
			'room_curve'    => $slider( __( 'Curve of the rows', 'fw' ), __( '0 = straight rows. More curves them round the stage. The cinema and hall looks keep their rows straight.', 'fw' ), 60, 0, 100, 5 ),
			'room_backdrop' => array(
				'type'        => 'upload',
				'label'       => __( 'Backdrop', 'fw' ),
				'desc'        => __( 'A picture on the stage, such as the show\'s artwork (16:9 suits it). Empty = a lit evening sky.', 'fw' ),
				'images_only' => true,
			),
			'room_curtains' => $switch( __( 'Curtains', 'fw' ), __( 'Theatre look: curtains that part when the room has loaded.', 'fw' ), 'yes' ),
			'room_fly'      => $switch( __( 'Fly to a seat when it is picked', 'fw' ), __( 'Also when it is picked on the plan. Off: only the seat\'s colour changes.', 'fw' ), 'yes' ),
			'room_wall'     => $colour( __( 'Walls', 'fw' ), '', '' ),
			'room_curtain'  => $colour( __( 'Curtains and pelmet', 'fw' ), '', '' ),
			'room_trim'     => $colour( __( 'Gilt trim', 'fw' ), __( 'The arch, the stage lip, the balcony rails and the chandelier.', 'fw' ), '' ),
			'room_seat'     => $colour( __( 'Taken seat colour', 'fw' ), __( 'For "Free seats in gold". Empty = deep red velvet.', 'fw' ), '' ),
			'room_free'     => $colour( __( 'Free seat colour', 'fw' ), __( 'For "Free seats in gold". Empty = gold.', 'fw' ), '' ),
		),
	),
	'tab_look'     => array(
		'type'    => 'tab',
		'title'   => __( 'Colours', 'fw' ),
		'options' => array(
			'panel_bg'     => $colour( __( 'Background', 'fw' ), __( 'Empty = none: the section\'s own.', 'fw' ) ),
			'text_colour'  => $colour( __( 'Text colour', 'fw' ), __( 'Empty = the section\'s text colour.', 'fw' ) ),
			'picked'       => $colour( __( 'Picked seats', 'fw' ), __( 'Empty = the theme\'s main colour.', 'fw' ) ),
			'taken'        => $colour( __( 'Taken seats', 'fw' ), '', '' ),
			'stage_colour' => $colour( __( 'Stage', 'fw' ), '', '' ),
			'button_style' => array(
				'type'    => 'select',
				'label'   => __( 'Button style', 'fw' ),
				'desc'    => __( 'A Button preset from Theme Settings.', 'fw' ),
				'value'   => '',
				'choices' => $styles,
			),
			'button_label' => $text( __( 'Button label', 'fw' ), '', __( 'Add to cart', 'fw' ) ),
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
