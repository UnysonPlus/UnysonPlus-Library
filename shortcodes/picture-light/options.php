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

$options = array(
	'tab_picture' => array(
		'type'    => 'tab',
		'title'   => __( 'Picture', 'fw' ),
		'options' => array(
			'group_picture' => array(
				'type'    => 'group',
				'options' => array(
					'picture' => array(
						'type'        => 'upload',
						'label'       => __( 'Picture', 'fw' ),
						'images_only' => true,
					),
					'alt'     => array(
						'type'  => 'text',
						'label' => __( 'Alt text', 'fw' ),
						'desc'  => __( 'What the picture shows, for screen readers and search engines. Empty = the alt text from the Media Library.', 'fw' ),
					),
					'ratio'   => array(
						'type'    => 'select',
						'label'   => __( 'Shape', 'fw' ),
						'value'   => 'own',
						'choices' => array(
							'own'    => __( "The picture's own", 'fw' ),
							'16-9'   => '16:9',
							'3-2'    => '3:2',
							'4-3'    => '4:3',
							'1-1'    => __( 'Square', 'fw' ),
							'4-5'    => '4:5',
							'9-16'   => '9:16',
							'screen' => __( 'The height of the screen', 'fw' ),
						),
					),
					'focus'   => array(
						'type'    => 'select',
						'label'   => __( 'Keep in view', 'fw' ),
						'desc'    => __( 'Which part of the picture stays when the shape cuts it.', 'fw' ),
						'value'   => 'center',
						'choices' => array(
							'center' => __( 'The middle', 'fw' ),
							'top'    => __( 'The top', 'fw' ),
							'bottom' => __( 'The bottom', 'fw' ),
							'left'   => __( 'The left', 'fw' ),
							'right'  => __( 'The right', 'fw' ),
						),
					),
					'radius'  => $slider( __( 'Rounded corners', 'fw' ), __( 'In px.', 'fw' ), 0, 0, 60, 1 ),
				),
			),
		),
	),

	'tab_light' => array(
		'type'    => 'tab',
		'title'   => __( 'Light', 'fw' ),
		'options' => array(
			'group_light' => array(
				'type'    => 'group',
				'options' => array(
					'kind'      => array(
						'type'    => 'select',
						'label'   => __( 'Kind of light', 'fw' ),
						'value'   => 'water',
						'choices' => array(
							'water' => __( 'Water light (the moving net of light at the bottom of a pool)', 'fw' ),
							'rays'  => __( 'Sun rays (beams through a window or the trees)', 'fw' ),
						),
					),
					'colour'    => $color( __( 'Colour', 'fw' ), __( 'Empty = a cool white for water, a warm white for sun rays.', 'fw' ) ),
					'strength'  => $slider( __( 'Strength', 'fw' ), '', 60, 5, 100, 5 ),
					'scale'     => $slider( __( 'Size', 'fw' ), __( 'In %. Bigger = larger ripples or wider beams.', 'fw' ), 100, 30, 300, 10 ),
					'direction' => $slider( __( 'Direction', 'fw' ), __( 'In degrees. Sun rays: where the light comes from (0 = straight above, 90 = from the right). Water light: where it drifts to.', 'fw' ), 20, 0, 359, 1 ),
					'speed'     => $slider( __( 'Speed', 'fw' ), __( 'In %. 0 = it stands still.', 'fw' ), 100, 0, 300, 10 ),
				),
			),
		),
	),

	'tab_area' => array(
		'type'    => 'tab',
		'title'   => __( 'Where', 'fw' ),
		'options' => array(
			'group_area' => array(
				'type'    => 'group',
				'options' => array(
					'area'     => array(
						'type'    => 'select',
						'label'   => __( 'Light falls on', 'fw' ),
						'value'   => 'all',
						'choices' => array(
							'all'    => __( 'The whole picture', 'fw' ),
							'below'  => __( 'Below a line (under a waterline)', 'fw' ),
							'above'  => __( 'Above a line', 'fw' ),
							'left'   => __( 'Left of a line', 'fw' ),
							'right'  => __( 'Right of a line', 'fw' ),
							'shape'  => __( 'A shape I draw', 'fw' ),
							'mask'   => __( 'The white of a mask picture', 'fw' ),
						),
					),
					'line'     => $slider( __( 'Where the line is', 'fw' ), __( 'In % from the top (below, above) or from the left (left, right).', 'fw' ), 45, 0, 100, 1 ),
					'soft'     => $slider( __( 'Soft edge', 'fw' ), __( 'In % of the picture. How gently the light fades out at the edge of its area.', 'fw' ), 8, 0, 40, 1 ),
					'fade'     => array(
						'type'         => 'switch',
						'label'        => __( 'Fade with distance', 'fw' ),
						'desc'         => __( 'Below a line: the light weakens deeper down. Sun rays: the beams weaken away from where they come in.', 'fw' ),
						'value'        => 'yes',
						'left-choice'  => array( 'value' => 'no', 'label' => __( 'No', 'fw' ) ),
						'right-choice' => array( 'value' => 'yes', 'label' => __( 'Yes', 'fw' ) ),
					),
					'shape'    => array(
						'type'  => 'vector-svg',
						'label' => __( 'Your shape', 'fw' ),
						'desc'  => __( 'Used by "A shape I draw". Draw over the area the light falls on (a window, a pool): its filled parts get the light. The shape is stretched to the whole picture.', 'fw' ),
						'value' => '',
					),
					'mask'     => array(
						'type'        => 'upload',
						'label'       => __( 'Mask picture', 'fw' ),
						'desc'        => __( 'Used by "The white of a mask picture". The same size as the picture: white = light, black = none, greys in between. Upload it to your own Media Library.', 'fw' ),
						'images_only' => true,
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
