<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

$slider = function ( $label, $desc, $value, $min, $max, $step ) {
	return array( 'type' => 'slider', 'label' => $label, 'desc' => $desc, 'value' => $value, 'properties' => array( 'min' => $min, 'max' => $max, 'step' => $step ) );
};
$zip = function ( $label, $desc ) {
	return array( 'type' => 'upload', 'label' => $label, 'desc' => $desc, 'images_only' => false, 'files_ext' => array( 'zip' ) );
};
$pics = function ( $label, $desc ) {
	return array( 'type' => 'multi-upload', 'label' => $label, 'desc' => $desc, 'images_only' => true );
};

$options = array(
	'tab_content' => array(
		'type'    => 'tab',
		'title'   => __( 'Content', 'fw' ),
		'options' => array(
			'group_press' => array(
				'type'    => 'group',
				'options' => array(
					'label' => array(
						'type'  => 'text',
						'label' => __( 'Button label', 'fw' ),
						'value' => __( 'Hold to spray', 'fw' ),
						'desc'  => __( 'One press at once, then one every 0.42 seconds while it is held. Space and Enter work too.', 'fw' ),
					),
					'button_preset' => array(
						'type'         => 'button-style-picker',
						'label'        => __( 'Button Preset', 'fw' ),
						'choices'      => function_exists( 'sc_get_button_style_choices' ) ? sc_get_button_style_choices() : array(),
						'value'        => '',
						'allow_none'   => true,
						'preview_text' => __( 'Hold to spray', 'fw' ),
						'desc'         => __( 'A Button Preset from Theme Settings → General → Buttons, so the button matches the site. None = the theme\'s plain button.', 'fw' ),
					),
					'full'  => $slider( __( 'Presses in a full one', 'fw' ), __( 'The number it counts down from.', 'fw' ), 90, 1, 500, 1 ),
					'ml'    => array(
						'type'  => 'text',
						'label' => __( 'Amount per press', 'fw' ),
						'value' => '0.1',
						'desc'  => __( 'Only used where a line says {ml}: presses left × this, with one decimal.', 'fw' ),
					),
					'lines' => array(
						'type'  => 'textarea',
						'label' => __( 'The line under the number', 'fw' ),
						'value' => "0 | presses in a full glass\n1 | presses left, {ml} ml\n3 | presses left. That is plenty.\n7 | presses left. People will notice.\n14 | presses left. Please open a window.\n31 | presses left. The rest is out of sight.\n46 | presses left. Please open a window.\n90 | All gone. Time for a new glass.",
						'desc'  => __( 'One per line: "from this many presses | say this". The line with the highest number not above the presses so far is shown. {left} = presses left, {used} = presses so far, {ml} = what is left in ml.', 'fw' ),
					),
				),
			),
			'group_refill' => array(
				'type'    => 'group',
				'options' => array(
					'again'     => array(
						'type'  => 'text',
						'label' => __( 'Refill button', 'fw' ),
						'value' => __( 'Fill it up again', 'fw' ),
						'desc'  => __( 'Appears after the first press and fills it back up (in about a second). Empty = no refill button.', 'fw' ),
					),
					'shop_text' => array(
						'type'  => 'text',
						'label' => __( 'Refill link text', 'fw' ),
						'desc'  => __( 'Optional: a link to buy a refill, shown once it is empty.', 'fw' ),
					),
					'shop_url'  => array(
						'type'  => 'text',
						'label' => __( 'Refill link address', 'fw' ),
					),
				),
			),
			'group_layout' => array(
				'type'    => 'group',
				'options' => array(
					'layout' => array(
						'type'    => 'select',
						'label'   => __( 'Layout', 'fw' ),
						'value'   => 'split',
						'choices' => array(
							'split' => __( 'Button left, number right (a gap for the product in the middle)', 'fw' ),
							'stack' => __( 'One under the other', 'fw' ),
						),
						'desc'    => __( 'Phones always stack them at the bottom. Each part has its own class to move it yourself: sc-hspray__press, sc-hspray__count, sc-hspray__left, sc-hspray__line, sc-hspray__hold, sc-hspray__again, sc-hspray__shop.', 'fw' ),
					),
					'gap'    => $slider( __( 'Gap in the middle', 'fw' ), __( 'Split layout: % of the width kept free for the product.', 'fw' ), 34, 0, 70, 1 ),
				),
			),
		),
	),
	'tab_pictures' => array(
		'type'    => 'tab',
		'title'   => __( 'Pictures', 'fw' ),
		'options' => array(
			'group_still' => array(
				'type'    => 'group',
				'options' => array(
					'picture'       => array(
						'type'        => 'upload',
						'label'       => __( 'Still picture', 'fw' ),
						'desc'        => __( 'Only when it is NOT in the last scene of a Scrollytelling Stage with a film behind it: the picture the mist and the pressed pictures go over. In a Stage, leave it empty: it uses the film\'s last picture.', 'fw' ),
						'images_only' => true,
					),
					'picture_phone' => array(
						'type'        => 'upload',
						'label'       => __( 'Still picture for phones', 'fw' ),
						'images_only' => true,
					),
					'alt'           => array( 'type' => 'text', 'label' => __( 'Alt text', 'fw' ) ),
					'ratio'         => array(
						'type'    => 'select',
						'label'   => __( 'Shape', 'fw' ),
						'value'   => 'own',
						'choices' => array(
							'own'    => __( "The picture's own", 'fw' ),
							'screen' => __( 'Full screen height', 'fw' ),
							'fill'   => __( 'Fill the height of its column', 'fw' ),
						),
					),
				),
			),
			'group_pressed' => array(
				'type'    => 'group',
				'options' => array(
					'pressed'           => $pics( __( 'Pressed pictures', 'fw' ), __( 'The pictures after the last one, the button going down (3 is usual: a little, more, all the way). The same size as the film\'s pictures.', 'fw' ) ),
					'pressed_zip'       => $zip( __( 'Or as a .zip', 'fw' ), __( 'The same pictures in one .zip, in name order. Used when the list above is empty.', 'fw' ) ),
					'pressed_phone'     => $pics( __( 'Pressed pictures for phones', 'fw' ), __( 'Optional, matching the phone film.', 'fw' ) ),
					'pressed_phone_zip' => $zip( __( 'Or as a .zip for phones', 'fw' ), '' ),
				),
			),
		),
	),
	'tab_mist' => array(
		'type'    => 'tab',
		'title'   => __( 'Mist', 'fw' ),
		'options' => array(
			'nozzle_x'       => $slider( __( 'Nozzle across', 'fw' ), __( 'Where the mist comes out, in % of the picture from the left.', 'fw' ), 50, 0, 100, 0.1 ),
			'nozzle_y'       => $slider( __( 'Nozzle down', 'fw' ), __( 'In % of the picture from the top.', 'fw' ), 20, 0, 100, 0.1 ),
			'nozzle_x_phone' => $slider( __( 'Nozzle across on phones', 'fw' ), __( 'For the phone pictures.', 'fw' ), 50, 0, 100, 0.1 ),
			'nozzle_y_phone' => $slider( __( 'Nozzle down on phones', 'fw' ), '', 30, 0, 100, 0.1 ),
			'mist_colour'    => array( 'type' => 'rgba-color-picker', 'label' => __( 'Colour', 'fw' ), 'value' => 'rgba(255,255,255,1)' ),
			'mist_amount'    => $slider( __( 'Amount', 'fw' ), __( 'How much mist each press makes.', 'fw' ), 1, 0.2, 3, 0.1 ),
			'mist_size'      => $slider( __( 'Size', 'fw' ), __( 'How far the cloud grows towards you.', 'fw' ), 1, 0.3, 2, 0.05 ),
		),
	),
	'tab_glass' => array(
		'type'    => 'tab',
		'title'   => __( 'Emptying', 'fw' ),
		'options' => array(
			'glass_zip'       => $zip( __( 'Levels (.zip)', 'fw' ), __( 'Optional: pictures of one area of the photo (the glass), from full to empty, all the same size, in name order. They are laid over the picture as it empties.', 'fw' ) ),
			'glass_x'         => array( 'type' => 'text', 'label' => __( 'Area left', 'fw' ), 'value' => '0', 'desc' => __( 'Where the area starts, in the photo\'s own pixels from the left.', 'fw' ) ),
			'glass_y'         => array( 'type' => 'text', 'label' => __( 'Area top', 'fw' ), 'value' => '0', 'desc' => __( 'In the photo\'s own pixels from the top.', 'fw' ) ),
			'glass_phone_zip' => $zip( __( 'Levels for phones (.zip)', 'fw' ), '' ),
			'glass_x_phone'   => array( 'type' => 'text', 'label' => __( 'Area left on phones', 'fw' ), 'value' => '0' ),
			'glass_y_phone'   => array( 'type' => 'text', 'label' => __( 'Area top on phones', 'fw' ), 'value' => '0' ),
			'empty_at'        => $slider( __( 'Last level after', 'fw' ), __( 'After how many presses the last level picture is reached (the rest may be out of sight).', 'fw' ), 31, 1, 500, 1 ),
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
