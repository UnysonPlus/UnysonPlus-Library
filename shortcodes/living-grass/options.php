<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Living Grass — options. A field of 3D grass that sways in the wind and bends away from the pointer.
 */

$slider = function ( $label, $desc, $value, $min, $max, $step ) {
	return array( 'type' => 'slider', 'label' => $label, 'desc' => $desc, 'value' => $value, 'properties' => array( 'min' => $min, 'max' => $max, 'step' => $step ) );
};
$color  = function ( $label, $desc, $value ) {
	return array( 'type' => 'color-picker', 'label' => $label, 'desc' => $desc, 'value' => $value );
};

$options = array(
	'tab_field'    => array(
		'type'    => 'tab',
		'title'   => __( 'Field', 'fw' ),
		'options' => array(
			'ground'    => array(
				'type'    => 'select',
				'label'   => __( 'Ground', 'fw' ),
				'value'   => 'hills',
				'choices' => array(
					'flat'  => __( 'Flat', 'fw' ),
					'hills' => __( 'Rolling hills', 'fw' ),
					'mound' => __( 'A mound in the middle (for a product)', 'fw' ),
				),
			),
			'blade_height' => $slider( __( 'Grass height', 'fw' ), '', 1, 0.4, 2.5, 0.05 ),
			'thickness'    => $slider( __( 'Blade thickness', 'fw' ), '', 1, 0.4, 2.5, 0.05 ),
			'density'      => $slider( __( 'How thick the field is', 'fw' ), __( 'The number of blades. Phones always draw fewer.', 'fw' ), 1, 0.3, 1.5, 0.05 ),
			'base_colour'  => $color( __( 'Colour at the roots', 'fw' ), '', '#1f4d1a' ),
			'tip_colour'   => $color( __( 'Colour at the tips', 'fw' ), '', '#9ccc4a' ),
			'variety'      => $slider( __( 'Colour variety', 'fw' ), __( 'How much the blades differ from each other.', 'fw' ), 0.5, 0, 1, 0.05 ),
		),
	),
	'tab_sky'      => array(
		'type'    => 'tab',
		'title'   => __( 'Sky', 'fw' ),
		'options' => array(
			'sky'        => array(
				'type'    => 'select',
				'label'   => __( 'Behind the grass', 'fw' ),
				'desc'    => __( 'Nothing = the section\'s own background shows above the field.', 'fw' ),
				'value'   => 'sky',
				'choices' => array(
					'sky'  => __( 'A sky (two colours)', 'fw' ),
					'none' => __( 'Nothing', 'fw' ),
				),
			),
			'sky_top'    => $color( __( 'Sky at the top', 'fw' ), '', '#7fb8e6' ),
			'sky_bottom' => $color( __( 'Sky at the horizon', 'fw' ), __( 'The far grass fades into this colour too.', 'fw' ), '#e8f1e0' ),
		),
	),
	'tab_motion'   => array(
		'type'    => 'tab',
		'title'   => __( 'Wind & pointer', 'fw' ),
		'options' => array(
			'wind'       => $slider( __( 'Wind', 'fw' ), __( 'How far the grass leans. 0 = still air.', 'fw' ), 0.5, 0, 1.5, 0.05 ),
			'wind_speed' => $slider( __( 'Wind speed', 'fw' ), '', 1, 0.2, 3, 0.05 ),
			'pointer'    => array(
				'type'         => 'switch',
				'label'        => __( 'Bend away from the pointer', 'fw' ),
				'desc'         => __( 'The grass parts where the pointer (or a finger) moves, then springs back.', 'fw' ),
				'value'        => 'yes',
				'left-choice'  => array( 'value' => 'no', 'label' => __( 'No', 'fw' ) ),
				'right-choice' => array( 'value' => 'yes', 'label' => __( 'Yes', 'fw' ) ),
			),
			'reach'      => $slider( __( 'Pointer reach', 'fw' ), '', 1, 0.4, 2.5, 0.05 ),
		),
	),
	'tab_place'    => array(
		'type'    => 'tab',
		'title'   => __( 'Placement', 'fw' ),
		'options' => array(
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
						'desc'    => __( 'Section background = the field fills its section, behind the heading and buttons you put in the same section (size it with the section\'s Min Height).', 'fw' ),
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
							'value' => '520',
						),
					),
				),
			),
			'still'     => array(
				'type'        => 'upload',
				'label'       => __( 'Picture without WebGL', 'fw' ),
				'desc'        => __( 'Shown where the field cannot be drawn (very old browsers), and to visitors who ask for less motion. Empty = they see a still frame of the field (or, without WebGL, the sky and a green ground).', 'fw' ),
				'images_only' => true,
			),
			'quality'   => array(
				'type'    => 'select',
				'label'   => __( 'Quality', 'fw' ),
				'desc'    => __( 'Auto = a full field on a strong computer, far fewer blades on a phone or a weak device. It always stops off screen.', 'fw' ),
				'value'   => 'auto',
				'choices' => array(
					'auto'   => __( 'Auto', 'fw' ),
					'high'   => __( 'High', 'fw' ),
					'medium' => __( 'Medium', 'fw' ),
					'low'    => __( 'Low', 'fw' ),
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
