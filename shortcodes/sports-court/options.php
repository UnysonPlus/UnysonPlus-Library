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
$point = function ( $label, $desc ) {
	return array( 'type' => 'text', 'label' => $label, 'desc' => $desc, 'value' => '' );
};

$options = array(
	'tab_court' => array(
		'type'    => 'tab',
		'title'   => __( 'Court', 'fw' ),
		'options' => array(
			'group_court' => array(
				'type'    => 'group',
				'options' => array(
					'court' => array(
						'type'    => 'select',
						'label'   => __( 'Court', 'fw' ),
						'value'   => 'padel',
						'choices' => array(
							'padel'      => __( 'Padel (10 x 20 m, glass ends)', 'fw' ),
							'tennis'     => __( 'Tennis (10.97 x 23.77 m)', 'fw' ),
							'pickleball' => __( 'Pickleball (6.1 x 13.41 m)', 'fw' ),
							'five'       => __( 'Five-a-side football (18 x 36 m, boards)', 'fw' ),
						),
					),
					'place' => array(
						'type'    => 'select',
						'label'   => __( 'Place', 'fw' ),
						'value'   => 'section',
						'choices' => array(
							'section' => __( 'Behind the section it is in (fills it)', 'fw' ),
							'block'   => __( 'On its own, as a block', 'fw' ),
						),
					),
					'height' => $slider( __( 'Height on its own', 'fw' ), __( 'In px, when it is placed on its own.', 'fw' ), 560, 240, 1200, 10 ),
					'walls'  => $switch( __( 'Walls', 'fw' ), __( 'Padel: glass ends and side mesh. Five-a-side: low boards and goals. Tennis and pickleball have none.', 'fw' ), 'yes' ),
					'word'   => array(
						'type'  => 'text',
						'label' => __( 'Word on the floor', 'fw' ),
						'desc'  => __( 'Painted faintly down the middle of the court, such as your club name. Empty = none.', 'fw' ),
					),
					'fill'   => $slider( __( 'Size from above', 'fw' ), __( 'In %. How much of the screen the court fills when seen from straight above.', 'fw' ), 84, 40, 100, 1 ),
				),
			),
			'group_colours' => array(
				'type'    => 'group',
				'options' => array(
					'surface'  => $color( __( 'Court colour', 'fw' ), __( 'Empty = blue for padel and tennis, teal for pickleball, green for five-a-side.', 'fw' ) ),
					'surround' => $color( __( 'Colour around it', 'fw' ), __( 'The ground outside the lines.', 'fw' ) ),
					'lines'    => $color( __( 'Lines', 'fw' ), __( 'Empty = white.', 'fw' ) ),
					'glass'    => $color( __( 'Walls', 'fw' ), __( 'The glass frames, mesh and boards. Empty = a pale grey.', 'fw' ) ),
					'ball'     => $color( __( 'Ball', 'fw' ), __( 'Empty = optic yellow (white for five-a-side).', 'fw' ) ),
				),
			),
		),
	),

	'tab_camera' => array(
		'type'    => 'tab',
		'title'   => __( 'Camera', 'fw' ),
		'options' => array(
			'group_start' => array(
				'type'    => 'group',
				'options' => array(
					'start'  => array(
						'type'    => 'select',
						'label'   => __( 'It starts', 'fw' ),
						'value'   => 'view',
						'choices' => array(
							'view' => __( 'When it comes into view', 'fw' ),
							'load' => __( 'As soon as the page opens', 'fw' ),
						),
					),
					'speed'  => $slider( __( 'Speed', 'fw' ), __( 'In %. 100 = the camera takes about 2 seconds and the ball lands after about 3.', 'fw' ), 100, 40, 250, 5 ),
				),
			),
			'group_wide' => array(
				'type'    => 'group',
				'options' => array(
					'w_tilt'   => $slider( __( 'Wide screens: tilt', 'fw' ), __( 'In degrees. 0 = still straight above.', 'fw' ), 60, 0, 80, 1 ),
					'w_turn'   => $slider( __( 'Wide screens: turn', 'fw' ), __( 'In degrees. 90 = the court lies across the screen, as it starts.', 'fw' ), 68, -180, 180, 1 ),
					'w_size'   => $slider( __( 'Wide screens: size', 'fw' ), __( 'In % of the view from above.', 'fw' ), 60, 20, 150, 1 ),
					'w_across' => $slider( __( 'Wide screens: move right', 'fw' ), __( 'In % of the width. Negative = left.', 'fw' ), 17, -50, 50, 1 ),
					'w_down'   => $slider( __( 'Wide screens: move down', 'fw' ), __( 'In % of the height. Negative = up.', 'fw' ), 10, -50, 50, 1 ),
				),
			),
			'group_tall' => array(
				'type'    => 'group',
				'options' => array(
					't_tilt'   => $slider( __( 'Tall screens (phones): tilt', 'fw' ), '', 60, 0, 80, 1 ),
					't_turn'   => $slider( __( 'Tall screens: turn', 'fw' ), __( 'In degrees. 0 = the court stands end-on, as it starts.', 'fw' ), -6, -180, 180, 1 ),
					't_size'   => $slider( __( 'Tall screens: size', 'fw' ), __( 'In %.', 'fw' ), 80, 20, 150, 1 ),
					't_across' => $slider( __( 'Tall screens: move right', 'fw' ), __( 'In %.', 'fw' ), 0, -50, 50, 1 ),
					't_down'   => $slider( __( 'Tall screens: move down', 'fw' ), __( 'In %.', 'fw' ), 24, -50, 50, 1 ),
				),
			),
		),
	),

	'tab_ball' => array(
		'type'    => 'tab',
		'title'   => __( 'Ball', 'fw' ),
		'options' => array(
			'group_ball' => array(
				'type'    => 'group',
				'options' => array(
					'ball_on' => $switch( __( 'Ball', 'fw' ), '', 'yes' ),
					'land'    => array(
						'type'    => 'select',
						'label'   => __( 'It lands', 'fw' ),
						'value'   => 'heading',
						'choices' => array(
							'heading' => __( "At the end of the section's heading, as its full stop", 'fw' ),
							'target'  => __( 'On an element I choose', 'fw' ),
							'court'   => __( 'Back on the court', 'fw' ),
						),
					),
					'target'  => array(
						'type'  => 'text',
						'label' => __( 'Element', 'fw' ),
						'desc'  => __( 'Used by "On an element I choose": a CSS class or ID, such as .ball-spot or #dot. An empty span works well. The ball takes its size.', 'fw' ),
					),
					'trail'   => $switch( __( 'Trail', 'fw' ), __( 'A short fading trail behind the ball.', 'fw' ), 'yes' ),
				),
			),
			'group_path' => array(
				'type'    => 'group',
				'options' => array(
					'serve'  => $point( __( 'Served from', 'fw' ), __( 'In metres: across, along, height (such as 7.2, 19.2, 1). Across runs from the left side line, along from the far end. Empty = a serve that suits the court.', 'fw' ) ),
					'bounce' => $point( __( 'Bounces at', 'fw' ), __( 'In metres: across, along. Empty = in the far service box.', 'fw' ) ),
					'leave'  => $point( __( 'Leaves from', 'fw' ), __( 'In metres: across, along, height. For padel, along 0 is the back glass. Empty = off the back glass (padel) or past the far line.', 'fw' ) ),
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
