<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

$slider = function ( $label, $desc, $value, $min, $max, $step ) {
	return array( 'type' => 'slider', 'label' => $label, 'desc' => $desc, 'value' => $value, 'properties' => array( 'min' => $min, 'max' => $max, 'step' => $step ) );
};
$colour = function ( $label, $desc, $value = '' ) {
	return array( 'type' => 'color-picker', 'label' => $label, 'desc' => $desc, 'value' => $value );
};
$text = function ( $label, $desc = '', $value = '' ) {
	return array( 'type' => 'text', 'label' => $label, 'desc' => $desc, 'value' => $value );
};

$options = array(
	'tab_photos' => array(
		'type'    => 'tab',
		'title'   => __( 'Photos', 'fw' ),
		'options' => array(
			'covered'   => array( 'type' => 'upload', 'label' => __( 'Covered photo', 'fw' ), 'desc' => __( 'The product under its cover.', 'fw' ), 'images_only' => true ),
			'cover_alt' => $text( __( 'Covered photo alt text', 'fw' ), __( 'Empty = the alt text saved with the image.', 'fw' ) ),
			'uncovered' => array( 'type' => 'upload', 'label' => __( 'Uncovered photo', 'fw' ), 'desc' => __( 'The same product without the cover, taken from the same place, so only the cover goes.', 'fw' ), 'images_only' => true ),
			'alt'       => $text( __( 'Uncovered photo alt text', 'fw' ), __( 'Empty = the alt text saved with the image.', 'fw' ) ),
			'focus_x'   => $slider( __( 'Picture focus (across)', 'fw' ), __( 'Where the photos are cut when the box is a different shape: 0 = keep the left, 100 = keep the right.', 'fw' ), 50, 0, 100, 1 ),
			'focus_y'   => $slider( __( 'Picture focus (down)', 'fw' ), __( '0 = keep the top, 100 = keep the bottom.', 'fw' ), 62, 0, 100, 1 ),
		),
	),
	'tab_words'  => array(
		'type'    => 'tab',
		'title'   => __( 'Words', 'fw' ),
		'options' => array(
			'label'      => $text( __( 'Button label', 'fw' ), '', __( 'Click to lift the cover', 'fw' ) ),
			'caption'    => $text( __( 'Caption', 'fw' ), __( 'Appears once the cover is off. Put a part in &lt;em&gt;…&lt;/em&gt; for the second colour. Empty = none.', 'fw' ), __( 'Edition One <em>· 99 made</em>', 'fw' ) ),
			'caption_at' => array(
				'type'    => 'select',
				'label'   => __( 'Caption place', 'fw' ),
				'value'   => 'left',
				'choices' => array(
					'left'   => __( 'Bottom left', 'fw' ),
					'center' => __( 'Bottom centre', 'fw' ),
					'right'  => __( 'Bottom right', 'fw' ),
				),
			),
			'caption_color' => $colour( __( 'Caption colour', 'fw' ), __( 'Pick one that reads on the uncovered photo.', 'fw' ), '#141416' ),
			'em_color'      => $colour( __( 'Caption second colour', 'fw' ), __( 'For the &lt;em&gt; part. Empty = the caption colour.', 'fw' ), '#7a1f24' ),
			'button_color'  => $colour( __( 'Button colour', 'fw' ), __( 'The ring and the label text.', 'fw' ), '#ffffff' ),
		),
	),
	'tab_look'   => array(
		'type'    => 'tab',
		'title'   => __( 'Look', 'fw' ),
		'options' => array(
			'lift'   => array(
				'type'    => 'select',
				'label'   => __( 'How the cover goes', 'fw' ),
				'value'   => 'up',
				'choices' => array(
					'up'   => __( 'Lifts up and away', 'fw' ),
					'left' => __( 'Slides off to the left', 'fw' ),
					'fade' => __( 'Fades', 'fw' ),
				),
			),
			'ratio'  => array(
				'type'    => 'select',
				'label'   => __( 'Shape', 'fw' ),
				'desc'    => __( 'Fill the column: as tall as the column it is in (the column needs a height, or something beside it).', 'fw' ),
				'value'   => 'photo',
				'choices' => array(
					'photo' => __( 'The photo\'s own shape', 'fw' ),
					'16/9'  => '16:9',
					'3/2'   => '3:2',
					'4/3'   => '4:3',
					'1/1'   => __( 'Square', 'fw' ),
					'4/5'   => '4:5',
					'fill'  => __( 'Fill the column', 'fw' ),
				),
			),
			'min_height' => $slider( __( 'Smallest height (px)', 'fw' ), '', 300, 160, 800, 10 ),
			'radius'     => $slider( __( 'Corners (px)', 'fw' ), '', 0, 0, 40, 1 ),
			'bg'         => $colour( __( 'Background', 'fw' ), __( 'Shows only while the photos load.', 'fw' ), '#cfcfcd' ),
		),
	),
);
