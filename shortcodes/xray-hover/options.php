<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

$slider = function ( $label, $desc, $value, $min, $max, $step ) {
	return array( 'type' => 'slider', 'label' => $label, 'desc' => $desc, 'value' => $value, 'properties' => array( 'min' => $min, 'max' => $max, 'step' => $step ) );
};
$color = function ( $label, $desc ) {
	return function_exists( 'sc_color_field_compact' )
		? sc_color_field_compact( array( 'label' => $label, 'desc' => $desc ) )
		: array( 'type' => 'color-picker', 'label' => $label, 'desc' => $desc, 'value' => '' );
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
	'tab_pictures' => array(
		'type'    => 'tab',
		'title'   => __( 'Pictures', 'fw' ),
		'options' => array(
			'group_front' => array(
				'type'    => 'group',
				'options' => array(
					'front'     => array(
						'type'        => 'upload',
						'label'       => __( 'Picture', 'fw' ),
						'desc'        => __( 'What visitors see: the finished machine, the wall, the painting.', 'fw' ),
						'images_only' => true,
					),
					'front_alt' => array(
						'type'  => 'text',
						'label' => __( 'Its alt text', 'fw' ),
						'desc'  => __( 'Empty = the alt text from the Media Library.', 'fw' ),
					),
				),
			),
			'group_under' => array(
				'type'    => 'group',
				'options' => array(
					'under'     => array(
						'type'        => 'upload',
						'label'       => __( 'Picture underneath', 'fw' ),
						'desc'        => __( 'What the window shows: the inside, the frame, the sketch. Use the same size and framing as the first picture, so the two line up.', 'fw' ),
						'images_only' => true,
					),
					'under_alt' => array(
						'type'  => 'text',
						'label' => __( 'Its alt text', 'fw' ),
						'desc'  => __( 'Empty = the alt text from the Media Library.', 'fw' ),
					),
				),
			),
			'group_shape' => array(
				'type'    => 'group',
				'options' => array(
					'ratio'  => array(
						'type'    => 'select',
						'label'   => __( 'Shape', 'fw' ),
						'value'   => 'own',
						'choices' => array(
							'own'  => __( "The first picture's own", 'fw' ),
							'16-9' => '16:9',
							'3-2'  => '3:2',
							'4-3'  => '4:3',
							'1-1'  => __( 'Square', 'fw' ),
							'4-5'  => '4:5',
						),
					),
					'radius' => $slider( __( 'Rounded corners', 'fw' ), __( 'In px.', 'fw' ), 0, 0, 60, 1 ),
				),
			),
		),
	),
	'tab_window' => array(
		'type'    => 'tab',
		'title'   => __( 'Window', 'fw' ),
		'options' => array(
			'group_window' => array(
				'type'    => 'group',
				'options' => array(
					'shape'  => array(
						'type'    => 'select',
						'label'   => __( 'Window', 'fw' ),
						'value'   => 'round',
						'choices' => array(
							'round'  => __( 'Round', 'fw' ),
							'square' => __( 'Square', 'fw' ),
						),
					),
					'size'   => $slider( __( 'Size', 'fw' ), __( 'In % of the picture width.', 'fw' ), 28, 8, 70, 1 ),
					'edge'   => $slider( __( 'Soft edge', 'fw' ), __( 'In %. 0 = a sharp edge.', 'fw' ), 18, 0, 100, 1 ),
					'ring'   => $switch( __( 'Ring', 'fw' ), __( 'A thin line round the window, like a lens.', 'fw' ), 'yes' ),
					'ring_colour' => $color( __( 'Ring colour', 'fw' ), __( 'Empty = white.', 'fw' ) ),
					'follow' => $slider( __( 'How closely it follows', 'fw' ), __( 'In %. 100 = right under the pointer; lower = it glides after it.', 'fw' ), 70, 10, 100, 1 ),
					'start_x' => $slider( __( 'Where it waits: across', 'fw' ), __( 'In % of the width, before the pointer comes and after it leaves.', 'fw' ), 50, 0, 100, 1 ),
					'start_y' => $slider( __( 'Where it waits: down', 'fw' ), __( 'In % of the height.', 'fw' ), 50, 0, 100, 1 ),
				),
			),
			'group_still' => array(
				'type'    => 'group',
				'options' => array(
					'drift' => $switch( __( 'On phones, drift by itself', 'fw' ), __( 'The window wanders slowly over the picture until it is touched; then it follows the finger.', 'fw' ), 'yes' ),
					'still' => array(
						'type'    => 'select',
						'label'   => __( 'With less motion', 'fw' ),
						'desc'    => __( 'For visitors who ask their device for less motion.', 'fw' ),
						'value'   => 'switch',
						'choices' => array(
							'switch' => __( 'One picture, with a button to switch', 'fw' ),
							'side'   => __( 'The two pictures side by side', 'fw' ),
						),
					),
					'switch_label' => array(
						'type'  => 'text',
						'label' => __( 'Button words', 'fw' ),
						'desc'  => __( 'Empty = "Show what is underneath".', 'fw' ),
					),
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
