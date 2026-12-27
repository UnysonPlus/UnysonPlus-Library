<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Living Scene — options. One engine, many designs: the Design picks which layers are on and their starting values;
 * every layer can then be changed here. A layer the design does not use is simply left off ("None").
 */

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

$options = array(
	'tab_scene'    => array(
		'type'    => 'tab',
		'title'   => __( 'Scene', 'fw' ),
		'options' => array(
			'design'    => array(
				'type'    => 'select',
				'label'   => __( 'Design', 'fw' ),
				'desc'    => __( 'A ready-made scene. Every part of it can be changed in the other tabs.', 'fw' ),
				'value'   => 'koi_pond',
				'choices' => array(
					'koi_pond' => __( 'Koi pond', 'fw' ),
				),
			),
			'image'     => array(
				'type'        => 'upload',
				'label'       => __( 'Picture', 'fw' ),
				'desc'        => __( 'The photo the scene is drawn on: for the koi pond, the floor of the pond seen from above. Empty = the design\'s own picture. It shows at once as an ordinary image, and the scene starts over it.', 'fw' ),
				'images_only' => true,
			),
			'focus_x'   => $slider( __( 'Focal point across (%)', 'fw' ), __( 'The part of the picture that stays in view when the screen crops it.', 'fw' ), 50, 0, 100, 1 ),
			'focus_y'   => $slider( __( 'Focal point down (%)', 'fw' ), '', 50, 0, 100, 1 ),
			'placement' => array(
				'type'         => 'multi-picker',
				'label'        => false,
				'desc'         => false,
				'show_borders' => false,
				'value'        => array( 'mode' => 'inline' ),
				'picker'       => array(
					'mode' => array(
						'type'    => 'select',
						'label'   => __( 'Placement', 'fw' ),
						'desc'    => __( 'Section background = the scene fills its section, behind the heading and buttons you put in the same section (size it with the section\'s Min Height).', 'fw' ),
						'choices' => array(
							'inline'     => __( 'Inline element', 'fw' ),
							'background' => __( 'Section background', 'fw' ),
						),
					),
				),
				'choices'      => array(
					'inline' => array(
						'height' => array(
							'type'  => 'text',
							'label' => __( 'Height (px)', 'fw' ),
							'value' => '560',
						),
					),
				),
			),
		),
	),
	'tab_water'    => array(
		'type'    => 'tab',
		'title'   => __( 'Water & light', 'fw' ),
		'options' => array(
			'water'         => $switch( __( 'Water', 'fw' ), __( 'Slow waves bend the picture, as if seen through the surface.', 'fw' ), 'yes' ),
			'waves'         => $slider( __( 'Number of waves', 'fw' ), __( 'More waves = a busier, smaller ripple.', 'fw' ), 18, 4, 30, 1 ),
			'wave_speed'    => $slider( __( 'Wave speed', 'fw' ), '', 1, 0.1, 3, 0.1 ),
			'wave_strength' => $slider( __( 'Wave height', 'fw' ), '', 1, 0, 2, 0.05 ),
			'refraction'    => $slider( __( 'How much the picture bends', 'fw' ), '', 1, 0, 2, 0.05 ),
			'caustics'      => $switch( __( 'Light on the floor', 'fw' ), __( 'Moving lines of light, like sun through the water.', 'fw' ), 'yes' ),
			'caustic_power' => $slider( __( 'Light strength', 'fw' ), '', 1, 0, 2, 0.05 ),
			'caustic_scale' => $slider( __( 'Light pattern size', 'fw' ), '', 1, 0.4, 3, 0.05 ),
			'tint'          => array(
				'type'  => 'color-picker',
				'label' => __( 'Water tint', 'fw' ),
				'desc'  => __( 'Mixed lightly over the floor. Empty = the design\'s tint.', 'fw' ),
				'value' => '',
			),
		),
	),
	'tab_creatures' => array(
		'type'    => 'tab',
		'title'   => __( 'Creatures', 'fw' ),
		'options' => array(
			'creatures'   => array(
				'type'    => 'select',
				'label'   => __( 'Creatures', 'fw' ),
				'value'   => 'koi',
				'choices' => array(
					'koi'  => __( 'Koi', 'fw' ),
					'none' => __( 'None', 'fw' ),
				),
			),
			'count'       => $slider( __( 'How many', 'fw' ), __( 'Phones show about half.', 'fw' ), 5, 1, 12, 1 ),
			'size'        => $slider( __( 'Size', 'fw' ), '', 1, 0.4, 2.5, 0.05 ),
			'speed'       => $slider( __( 'Speed', 'fw' ), '', 1, 0.2, 3, 0.05 ),
			'koi_colours' => array(
				'type'    => 'select',
				'label'   => __( 'Koi colours', 'fw' ),
				'value'   => 'mixed',
				'choices' => array(
					'mixed' => __( 'Mixed (orange, white, black, gold)', 'fw' ),
					'red'   => __( 'Red and white', 'fw' ),
					'gold'  => __( 'Gold', 'fw' ),
					'white' => __( 'White and black', 'fw' ),
				),
			),
			'koi_picture' => array(
				'type'        => 'upload',
				'label'       => __( 'Your own fish picture', 'fw' ),
				'desc'        => __( 'Optional: one fish seen from straight above, head pointing right, on a transparent background (PNG or WebP). Every fish then uses it. Empty = the koi pictures for the colours above.', 'fw' ),
				'images_only' => true,
			),
			'depth'       => $slider( __( 'Depth', 'fw' ), __( 'How deep they swim: deeper = paler, softer and further from their shadow.', 'fw' ), 0.4, 0, 1, 0.05 ),
			'shadow'      => $slider( __( 'Shadow strength', 'fw' ), '', 0.6, 0, 1, 0.05 ),
		),
	),
	'tab_floating' => array(
		'type'    => 'tab',
		'title'   => __( 'Floating', 'fw' ),
		'options' => array(
			'floaters'       => array(
				'type'    => 'select',
				'label'   => __( 'On the surface', 'fw' ),
				'value'   => 'lily_pads',
				'choices' => array(
					'lily_pads' => __( 'Lily pads', 'fw' ),
					'none'      => __( 'Nothing', 'fw' ),
				),
			),
			'floater_count'  => $slider( __( 'How many', 'fw' ), '', 7, 1, 16, 1 ),
			'floater_size'   => $slider( __( 'Size', 'fw' ), '', 1, 0.4, 2.5, 0.05 ),
			'flowers'        => $switch( __( 'Flowers', 'fw' ), __( 'A water lily on some of the pads.', 'fw' ), 'yes' ),
			'flower_colour'  => array(
				'type'  => 'color-picker',
				'label' => __( 'Flower colour', 'fw' ),
				'value' => '#f6b8cf',
			),
		),
	),
	'tab_pointer'  => array(
		'type'    => 'tab',
		'title'   => __( 'Pointer', 'fw' ),
		'options' => array(
			'ripples'  => $switch( __( 'Ripples', 'fw' ), __( 'The pointer (or a finger) leaves rings on the water, and they push the floating pads.', 'fw' ), 'yes' ),
			'reaction' => array(
				'type'    => 'select',
				'label'   => __( 'The creatures', 'fw' ),
				'value'   => 'flee',
				'choices' => array(
					'flee'   => __( 'Dart away from the pointer', 'fw' ),
					'follow' => __( 'Come to the pointer', 'fw' ),
					'ignore' => __( 'Ignore it', 'fw' ),
				),
			),
			'pebble'   => $switch( __( 'Drop a pebble on click', 'fw' ), __( 'A click or a tap drops a bigger ring that scatters the creatures.', 'fw' ), 'yes' ),
			'parallax' => $slider( __( 'Depth with the pointer', 'fw' ), __( 'The surface shifts a little against the floor as the pointer moves. 0 = off.', 'fw' ), 0.3, 0, 1, 0.05 ),
		),
	),
	'tab_perf'     => array(
		'type'    => 'tab',
		'title'   => __( 'Quality', 'fw' ),
		'options' => array(
			'quality' => array(
				'type'    => 'select',
				'label'   => __( 'Quality', 'fw' ),
				'desc'    => __( 'Auto = sharp on a strong computer, lighter on a phone or a weak device. The scene always stops when it is off screen.', 'fw' ),
				'value'   => 'auto',
				'choices' => array(
					'auto'   => __( 'Auto', 'fw' ),
					'high'   => __( 'High', 'fw' ),
					'medium' => __( 'Medium', 'fw' ),
					'low'    => __( 'Low', 'fw' ),
				),
			),
			'priority' => $switch( __( 'Load the picture first', 'fw' ), __( 'Yes when the scene is the first thing on the page (a hero): the picture then loads before anything else.', 'fw' ), 'yes' ),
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
