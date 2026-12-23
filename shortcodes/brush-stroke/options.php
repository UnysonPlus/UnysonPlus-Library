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
	'tab_content' => array(
		'type'    => 'tab',
		'title'   => __( 'Content', 'fw' ),
		'options' => array(
			'group_words' => array(
				'type'    => 'group',
				'options' => array(
					'words' => array(
						'type'  => 'text',
						'label' => __( 'Words', 'fw' ),
						'desc'  => __( 'The brush circles or underlines them. Leave empty for the stroke on its own.', 'fw' ),
						'value' => __( 'Made by hand', 'fw' ),
					),
					'tag' => array(
						'type'    => 'select',
						'label'   => __( 'Words are a', 'fw' ),
						'value'   => 'h2',
						'choices' => array( 'h1' => 'H1', 'h2' => 'H2', 'h3' => 'H3', 'h4' => 'H4', 'p' => __( 'Paragraph', 'fw' ) ),
					),
					'align' => array(
						'type'    => 'select',
						'label'   => __( 'Alignment', 'fw' ),
						'value'   => 'center',
						'choices' => array( 'left' => __( 'Left', 'fw' ), 'center' => __( 'Centre', 'fw' ), 'right' => __( 'Right', 'fw' ) ),
					),
				),
			),
			'group_path' => array(
				'type'    => 'group',
				'options' => array(
					'path' => array(
						'type'    => 'select',
						'label'   => __( 'Path', 'fw' ),
						'value'   => 'circle',
						'choices' => array(
							'circle'    => __( 'Circle round the words', 'fw' ),
							'underline' => __( 'Underline', 'fw' ),
							'signature' => __( 'Signature flourish', 'fw' ),
							'own'       => __( 'A shape of my own', 'fw' ),
						),
					),
					'shape' => array(
						'type'  => 'vector-svg',
						'label' => __( 'Your shape', 'fw' ),
						'desc'  => __( 'Used by "A shape of my own". Draw it with Draw / edit shape, or paste SVG code: the brush follows its first line or path, from where it starts. With words, the shape is fitted round them.', 'fw' ),
						'value' => '',
					),
					'width' => $slider( __( 'Width without words', 'fw' ), __( 'In px. The size of the stroke when there are no words.', 'fw' ), 420, 120, 1200, 10 ),
				),
			),
		),
	),

	'tab_look' => array(
		'type'    => 'tab',
		'title'   => __( 'Look', 'fw' ),
		'options' => array(
			'group_ink' => array(
				'type'    => 'group',
				'options' => array(
					'ink'       => $color( __( 'Ink colour', 'fw' ), __( 'Empty = the text colour around it.', 'fw' ) ),
					'thickness' => $slider( __( 'Thickness', 'fw' ), __( 'In px, where the brush presses hardest.', 'fw' ), 18, 2, 80, 1 ),
					'dryness'   => $slider( __( 'Dryness', 'fw' ), __( '0 = wet, solid ink. Higher = the brush runs dry and the bristles leave streaks, more towards the end.', 'fw' ), 35, 0, 100, 5 ),
				),
			),
			'group_brush' => array(
				'type'    => 'group',
				'options' => array(
					'brush' => array(
						'type'         => 'switch',
						'label'        => __( 'Show the brush', 'fw' ),
						'value'        => 'yes',
						'left-choice'  => array( 'value' => 'no', 'label' => __( 'No', 'fw' ) ),
						'right-choice' => array( 'value' => 'yes', 'label' => __( 'Yes', 'fw' ) ),
					),
					'brush_image' => array(
						'type'        => 'upload',
						'label'       => __( 'Brush picture', 'fw' ),
						'desc'        => __( 'Empty = an ink brush, its tip dipped in the ink colour. Use a see-through PNG, WebP or SVG.', 'fw' ),
						'images_only' => true,
					),
					'tip_x'      => $slider( __( 'Tip across', 'fw' ), __( 'Where the tip is in your picture, in % from the left. Not used by the ink brush.', 'fw' ), 12, 0, 100, 1 ),
					'tip_y'      => $slider( __( 'Tip down', 'fw' ), __( 'Where the tip is in your picture, in % from the top.', 'fw' ), 96, 0, 100, 1 ),
					'brush_size' => $slider( __( 'Brush size', 'fw' ), __( 'Its height in px. It is made smaller on small screens.', 'fw' ), 150, 40, 400, 5 ),
				),
			),
		),
	),

	'tab_motion' => array(
		'type'    => 'tab',
		'title'   => __( 'Motion', 'fw' ),
		'options' => array(
			'group_motion' => array(
				'type'    => 'group',
				'options' => array(
					'trigger' => array(
						'type'    => 'select',
						'label'   => __( 'It paints', 'fw' ),
						'value'   => 'arrival',
						'choices' => array(
							'arrival' => __( 'When it comes into view', 'fw' ),
							'scroll'  => __( 'With the scroll', 'fw' ),
						),
					),
					'duration' => $slider( __( 'Duration', 'fw' ), __( 'In seconds, when it paints on arrival.', 'fw' ), 1.6, 0.4, 6, 0.1 ),
					'delay'    => $slider( __( 'Delay', 'fw' ), __( 'In seconds, after it comes into view.', 'fw' ), 0.2, 0, 3, 0.1 ),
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
