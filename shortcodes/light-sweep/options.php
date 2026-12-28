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
$colour = function ( $label, $desc, $value ) {
	return array( 'type' => 'color-picker', 'label' => $label, 'desc' => $desc, 'value' => $value );
};
$styles  = function_exists( 'sc_get_button_style_choices' ) ? sc_get_button_style_choices() + sc_get_button_style_choices( true ) : array( '' => __( 'Default', 'fw' ) );
$sizes   = function_exists( 'sc_get_button_size_choices' ) ? sc_get_button_size_choices() : array( '' => __( 'Normal', 'fw' ) );
$style_1 = function_exists( 'sc_get_button_style_default' ) ? sc_get_button_style_default() : '';
$style_2 = '';
foreach ( array_keys( $styles ) as $k ) {
	if ( 0 === strpos( (string) $k, 'btn-outline-' ) ) {
		$style_2 = (string) $k;
		break;
	}
}
$button = function ( $n, $label, $style ) use ( $styles, $sizes ) {
	return array(
		'type'    => 'group',
		'options' => array(
			'button' . $n . '_label' => array( 'type' => 'text', 'label' => sprintf( __( 'Button %d words', 'fw' ), $n ), 'desc' => __( 'Empty = no button.', 'fw' ), 'value' => $label ),
			'button' . $n . '_link'  => array( 'type' => 'text', 'label' => sprintf( __( 'Button %d link', 'fw' ), $n ), 'desc' => __( 'An address, or #id for a part of this page.', 'fw' ) ),
			'button' . $n . '_style' => array(
				'type'         => 'button-style-picker',
				'label'        => sprintf( __( 'Button %d style', 'fw' ), $n ),
				'desc'         => __( 'From Theme Settings → General → Buttons.', 'fw' ),
				'choices'      => $styles,
				'value'        => $style,
				'allow_none'   => false,
				'preview_text' => __( 'Button', 'fw' ),
			),
			'button' . $n . '_size'  => array(
				'type'         => 'button-style-picker',
				'label'        => sprintf( __( 'Button %d size', 'fw' ), $n ),
				'choices'      => $sizes,
				'preview_text' => __( 'Button', 'fw' ),
				'preview_base' => 'btn btn-primary',
			),
		),
	);
};

$options = array(
	'tab_pictures' => array(
		'type'    => 'tab',
		'title'   => __( 'Pictures', 'fw' ),
		'options' => array(
			'group_pictures' => array(
				'type'    => 'group',
				'options' => array(
					'after'  => array(
						'type'        => 'upload',
						'label'       => __( 'After picture', 'fw' ),
						'desc'        => __( 'The finished result, left behind by the light. It loads first, as the page\'s main picture.', 'fw' ),
						'images_only' => true,
					),
					'before' => array(
						'type'        => 'upload',
						'label'       => __( 'Before picture', 'fw' ),
						'desc'        => __( 'The same view before: the same size and framing as the after picture, so the two line up.', 'fw' ),
						'images_only' => true,
					),
					'alt'    => array(
						'type'  => 'text',
						'label' => __( 'Alt text', 'fw' ),
						'desc'  => __( 'Describes the after picture. Empty = its alt text from the Media Library. The before picture is decoration.', 'fw' ),
					),
				),
			),
			'group_focus'    => array(
				'type'    => 'group',
				'options' => array(
					'focus'       => array(
						'type'  => 'text',
						'label' => __( 'Focal point', 'fw' ),
						'desc'  => __( 'Which part of the pictures stays in view when the screen crops them: across then down, e.g. "62% 60%". Empty = the middle.', 'fw' ),
						'value' => '50% 50%',
					),
					'focus_phone' => array(
						'type'  => 'text',
						'label' => __( 'Focal point on phones', 'fw' ),
						'desc'  => __( 'Screens up to 860 px wide. Empty = the same.', 'fw' ),
					),
					'zoom'        => $switch( __( 'Settle as it sweeps', 'fw' ), __( 'The pictures start a little zoomed in and settle to full size as the light crosses.', 'fw' ), 'yes' ),
				),
			),
		),
	),
	'tab_words'    => array(
		'type'    => 'tab',
		'title'   => __( 'Words', 'fw' ),
		'options' => array(
			'group_words'   => array(
				'type'    => 'group',
				'options' => array(
					'overline'    => array( 'type' => 'text', 'label' => __( 'Small line above', 'fw' ), 'desc' => __( 'Optional.', 'fw' ) ),
					'heading'     => array(
						'type'  => 'textarea',
						'label' => __( 'Heading', 'fw' ),
						'desc'  => __( 'Put a word in &lt;em&gt;…&lt;/em&gt; to show it in the accent colour, e.g. Bring the &lt;em&gt;gloss&lt;/em&gt; back.', 'fw' ),
					),
					'heading_tag' => array(
						'type'    => 'select',
						'label'   => __( 'Heading level', 'fw' ),
						'desc'    => __( 'H1 when this is the page\'s main heading.', 'fw' ),
						'value'   => 'h1',
						'choices' => array( 'h1' => 'H1', 'h2' => 'H2', 'p' => __( 'Not a heading', 'fw' ) ),
					),
					'heading_size' => array(
						'type'    => 'select',
						'label'   => __( 'Heading size', 'fw' ),
						'value'   => 'large',
						'choices' => array(
							'large' => __( 'Large, for a hero', 'fw' ),
							'theme' => __( 'The theme\'s own size', 'fw' ),
						),
					),
					'lead'        => array( 'type' => 'textarea', 'label' => __( 'Words under it', 'fw' ), 'desc' => __( 'Optional.', 'fw' ) ),
				),
			),
			'group_button1' => $button( 1, __( 'Book now', 'fw' ), $style_1 ),
			'group_button2' => $button( 2, '', $style_2 ),
		),
	),
	'tab_light'    => array(
		'type'    => 'tab',
		'title'   => __( 'Light', 'fw' ),
		'options' => array(
			'group_light' => array(
				'type'    => 'group',
				'options' => array(
					'start'     => $slider( __( 'Sweep in on load to', 'fw' ), __( 'In % across the picture. 0 = no sweep on load: the light comes only with scrolling.', 'fw' ), 30, 0, 90, 1 ),
					'length'    => $slider( __( 'Scroll length', 'fw' ), __( 'In % of the screen height. The hero stays on screen while it is scrolled, and the light crosses over this distance. 100 = no hold.', 'fw' ), 250, 100, 500, 10 ),
					'tilt'      => $slider( __( 'Tilt', 'fw' ), __( 'In degrees.', 'fw' ), 9, -30, 30, 1 ),
					'width'     => $slider( __( 'Light width', 'fw' ), __( 'In % of the screen width (between 90 and 180 px).', 'fw' ), 11, 4, 20, 1 ),
					'colour_1'  => $colour( __( 'Leading colour', 'fw' ), __( 'The fringe on the side the light has not reached yet.', 'fw' ), '#f06a1f' ),
					'colour_2'  => $colour( __( 'Trailing colour', 'fw' ), __( 'The fringe on the side it leaves behind.', 'fw' ), '#5fd4e6' ),
				),
			),
		),
	),
	'tab_extras'   => array(
		'type'    => 'tab',
		'title'   => __( 'Extras', 'fw' ),
		'options' => array(
			'group_look'   => array(
				'type'    => 'group',
				'options' => array(
					'text_colour' => $colour( __( 'Text colour', 'fw' ), '', '#f4f6f8' ),
					'accent'      => $colour( __( 'Accent colour', 'fw' ), __( 'Words in &lt;em&gt; in the heading, and the after label.', 'fw' ), '#5fd4e6' ),
					'shade'       => $switch( __( 'Shade', 'fw' ), __( 'Darkens the top and the bottom of the pictures, so the words and labels read on any picture.', 'fw' ), 'yes' ),
					'top'         => $slider( __( 'Room for the header', 'fw' ), __( 'In px. When the site\'s header sits over the hero, the labels start below it.', 'fw' ), 0, 0, 200, 1 ),
				),
			),
			'group_labels' => array(
				'type'    => 'group',
				'options' => array(
					'labels'       => $switch( __( 'Corner labels', 'fw' ), __( 'Each hides when the light comes near it.', 'fw' ), 'yes' ),
					'label_after'  => array( 'type' => 'text', 'label' => __( 'After label', 'fw' ), 'desc' => __( 'Top left. Empty = "After".', 'fw' ) ),
					'label_before' => array( 'type' => 'text', 'label' => __( 'Before label', 'fw' ), 'desc' => __( 'Top right. Empty = "Before".', 'fw' ) ),
				),
			),
			'group_readout' => array(
				'type'    => 'group',
				'options' => array(
					'readout'       => $switch( __( 'Readout', 'fw' ), __( 'A big number in the bottom right that counts up with the light, e.g. "64%". Hidden on phones.', 'fw' ), 'no' ),
					'readout_words' => array( 'type' => 'text', 'label' => __( 'Words under the number', 'fw' ), 'desc' => __( 'E.g. "Swirls removed". Empty = "Revealed".', 'fw' ) ),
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
