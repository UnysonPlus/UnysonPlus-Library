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
$ratios = array(
	'own'  => __( "The picture's own", 'fw' ),
	'16-9' => '16:9',
	'3-2'  => '3:2',
	'4-3'  => '4:3',
	'1-1'  => __( 'Square', 'fw' ),
	'4-5'  => '4:5',
	'3-4'  => '3:4',
	'fill' => __( 'Fill the height of its column', 'fw' ),
);

$options = array(
	'tab_picture' => array(
		'type'    => 'tab',
		'title'   => __( 'Picture', 'fw' ),
		'options' => array(
			'group_picture' => array(
				'type'    => 'group',
				'options' => array(
					'picture'       => array(
						'type'        => 'upload',
						'label'       => __( 'Picture', 'fw' ),
						'desc'        => __( 'The clean picture under the dirt. It is an ordinary picture, so it can be the first thing the page shows.', 'fw' ),
						'images_only' => true,
					),
					'picture_phone' => array(
						'type'        => 'upload',
						'label'       => __( 'Picture for phones', 'fw' ),
						'desc'        => __( 'Optional: shown on screens up to 767 px wide.', 'fw' ),
						'images_only' => true,
					),
					'alt'           => array(
						'type'  => 'text',
						'label' => __( 'Alt text', 'fw' ),
						'desc'  => __( 'Empty = the alt text from the Media Library.', 'fw' ),
					),
				),
			),
			'group_shape' => array(
				'type'    => 'group',
				'options' => array(
					'ratio'       => array(
						'type'    => 'select',
						'label'   => __( 'Shape', 'fw' ),
						'value'   => 'own',
						'choices' => $ratios,
					),
					'ratio_phone' => array(
						'type'    => 'select',
						'label'   => __( 'Shape on phones', 'fw' ),
						'value'   => 'same',
						'choices' => array( 'same' => __( 'The same', 'fw' ) ) + $ratios,
					),
					'radius'      => $slider( __( 'Rounded corners', 'fw' ), __( 'In px.', 'fw' ), 0, 0, 60, 1 ),
				),
			),
		),
	),
	'tab_dirt'    => array(
		'type'    => 'tab',
		'title'   => __( 'Dirt', 'fw' ),
		'options' => array(
			'group_dirt'  => array(
				'type'    => 'group',
				'options' => array(
					'dirt'     => array(
						'type'    => 'select',
						'label'   => __( 'Dirt', 'fw' ),
						'desc'    => __( 'Laid over the picture the same way the picture fills its box, so it stays in place at every size.', 'fw' ),
						'value'   => 'dust',
						'choices' => array(
							'dust'   => __( 'Dust, rain marks and water spots', 'fw' ),
							'film'   => __( 'Light dust', 'fw' ),
							'grease' => __( 'Grease and fingerprints', 'fw' ),
							'steam'  => __( 'Steam', 'fw' ),
							'own'    => __( 'Your own picture', 'fw' ),
						),
					),
					'dirt_own' => array(
						'type'        => 'upload',
						'label'       => __( 'Your dirt picture', 'fw' ),
						'desc'        => __( 'A see-through picture (PNG or WebP with transparency). Used when Dirt is "Your own picture".', 'fw' ),
						'images_only' => true,
					),
				),
			),
			'group_brush' => array(
				'type'    => 'group',
				'options' => array(
					'brush'    => $slider( __( 'Cloth size', 'fw' ), __( 'In % of the picture\'s shorter side.', 'fw' ), 9, 3, 25, 1 ),
					'softness' => $slider( __( 'Soft edge', 'fw' ), __( 'In %. 0 = a sharp edge.', 'fw' ), 45, 0, 100, 1 ),
					'cursor'   => array(
						'type'    => 'select',
						'label'   => __( 'Pointer', 'fw' ),
						'desc'    => __( 'What follows the mouse over the picture. Touch screens show nothing.', 'fw' ),
						'value'   => 'cloth',
						'choices' => array(
							'cloth' => __( 'A cloth', 'fw' ),
							'none'  => __( 'The normal pointer', 'fw' ),
							'own'   => __( 'Your own picture', 'fw' ),
						),
					),
					'cursor_own' => array(
						'type'        => 'upload',
						'label'       => __( 'Your pointer picture', 'fw' ),
						'desc'        => __( 'A small see-through picture, shown about 64 px wide, centred on the pointer.', 'fw' ),
						'images_only' => true,
					),
					'hint'     => array(
						'type'  => 'text',
						'label' => __( 'Label on the picture', 'fw' ),
						'desc'  => __( 'Optional, e.g. "Wipe". A small label in the top-left corner that fades once it is clean.', 'fw' ),
					),
				),
			),
		),
	),
	'tab_finish'  => array(
		'type'    => 'tab',
		'title'   => __( 'Finish', 'fw' ),
		'options' => array(
			'group_finish' => array(
				'type'    => 'group',
				'options' => array(
					'done'   => $slider( __( 'Clean enough at', 'fw' ), __( 'In % of the picture wiped. Then the rest clears by itself.', 'fw' ), 55, 20, 95, 1 ),
					'finish' => array(
						'type'    => 'select',
						'label'   => __( 'How the rest clears', 'fw' ),
						'value'   => 'squeegee',
						'choices' => array(
							'squeegee' => __( 'Pulled down, like a squeegee', 'fw' ),
							'fade'     => __( 'Fades away', 'fw' ),
							'none'     => __( 'At once', 'fw' ),
						),
					),
					'glint'  => $switch( __( 'A glint when clean', 'fw' ), __( 'A light sweeps across the clean picture once.', 'fw' ), 'yes' ),
				),
			),
			'group_extras' => array(
				'type'    => 'group',
				'options' => array(
					'meter'        => $switch( __( 'Show how clean it is', 'fw' ), __( 'A number under the picture, e.g. "73% clean", read out by screen readers as it changes.', 'fw' ), 'no' ),
					'meter_words'  => array(
						'type'  => 'text',
						'label' => __( 'Words after the number', 'fw' ),
						'desc'  => __( 'Empty = "clean".', 'fw' ),
					),
					'button'       => $switch( __( 'A button that cleans it', 'fw' ), __( 'For keyboards and screen readers, and anyone who would rather not wipe.', 'fw' ), 'yes' ),
					'button_label' => array(
						'type'  => 'text',
						'label' => __( 'Button words', 'fw' ),
						'desc'  => __( 'Empty = "Clean it for me".', 'fw' ),
					),
					'demo'         => $switch( __( 'Show how: one wipe by itself', 'fw' ), __( 'The cloth makes one stroke on its own, unless the visitor has already wiped.', 'fw' ), 'yes' ),
					'demo_delay'   => $slider( __( 'After', 'fw' ), __( 'Seconds after the picture comes into view.', 'fw' ), 1.8, 0, 8, 0.1 ),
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
