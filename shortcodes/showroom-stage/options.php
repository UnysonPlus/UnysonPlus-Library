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
$colour = function ( $label, $desc, $value = '' ) {
	return array( 'type' => 'color-picker', 'label' => $label, 'desc' => $desc, 'value' => $value );
};
$text = function ( $label, $desc = '', $value = '' ) {
	return array( 'type' => 'text', 'label' => $label, 'desc' => $desc, 'value' => $value );
};
$sub = function ( $title, $options ) {
	return array( 'type' => 'tab', 'title' => $title, 'options' => $options );
};

$options = array(
	'tab_picks'   => array(
		'type'    => 'tab',
		'title'   => __( 'Picks', 'fw' ),
		'options' => array(
			'rows'      => array(
				'type'            => 'addable-popup',
				'label'           => __( 'Picks', 'fw' ),
				'desc'            => __( 'Two to eight. Photograph them all in the same room from the same place, so only the product changes when the picture does. The first photo is the one the page opens on: use a large, wide one (about 2400 x 1340).', 'fw' ),
				'popup-title'     => __( 'Add / Edit Pick', 'fw' ),
				'size'            => 'medium',
				'add-button-text' => __( 'Add pick', 'fw' ),
				'template'        => '{{- name || "Pick" }}',
				'value'           => array(),
				'popup-options'   => array(
					'tab_photo' => $sub(
						__( 'Photo', 'fw' ),
						array(
							'image'       => array( 'type' => 'upload', 'label' => __( 'Photo', 'fw' ), 'desc' => __( 'The room with this product in it.', 'fw' ), 'images_only' => true ),
							'image_phone' => array( 'type' => 'upload', 'label' => __( 'Phone photo', 'fw' ), 'desc' => __( 'Optional. A smaller copy (about 1200 wide) for phones. Empty = the photo above.', 'fw' ), 'images_only' => true ),
							'alt'         => $text( __( 'Alt text', 'fw' ), __( 'What the photo shows. Empty = the alt text saved with the image.', 'fw' ) ),
							'video'       => array(
								'type'        => 'upload',
								'label'       => __( 'Clip', 'fw' ),
								'desc'        => __( 'Optional. A short muted loop filmed from the same place (the product turning, say). It plays while this pick shows, over the photo. Not on phones, and not when the visitor asks for less motion.', 'fw' ),
								'images_only' => false,
								'files_ext'   => array( 'mp4', 'webm' ),
							),
						)
					),
					'tab_words' => $sub(
						__( 'Words', 'fw' ),
						array(
							'name' => $text( __( 'Name', 'fw' ), __( 'On the pick button.', 'fw' ), __( 'Pick', 'fw' ) ),
							'note' => $text( __( 'Note', 'fw' ), __( 'A small line under the name. Empty = none.', 'fw' ) ),
							'link' => $text( __( 'Link', 'fw' ), __( 'Optional. Where the photo goes when clicked (the product page). Empty = no link.', 'fw' ) ),
						)
					),
				),
			),
			'seconds'   => $slider( __( 'Seconds per pick', 'fw' ), __( 'The stage moves on by itself until the visitor picks one; then it stays.', 'fw' ), 7, 3, 20, 1 ),
			'auto'      => $switch( __( 'Move on by itself', 'fw' ), __( 'Off = it stays on the first pick until the visitor chooses.', 'fw' ), 'yes' ),
			'picker'    => $switch( __( 'Show the picks', 'fw' ), __( 'The frosted bar at the bottom.', 'fw' ), 'yes' ),
			'pick_label' => $text( __( 'Picks label', 'fw' ), __( 'Read out by screen readers.', 'fw' ), __( 'Choose one to see it in the room', 'fw' ) ),
			'focus'     => $slider( __( 'Picture focus (down)', 'fw' ), __( 'Where the picture is cut when the screen is a different shape: 0 = keep the top, 100 = keep the bottom.', 'fw' ), 62, 0, 100, 1 ),
		),
	),
	'tab_words'   => array(
		'type'    => 'tab',
		'title'   => __( 'Heading', 'fw' ),
		'options' => array(
			'kicker'     => $text( __( 'Small line', 'fw' ), __( 'Above the title. Empty = none.', 'fw' ), __( 'The house · open daily', 'fw' ) ),
			'title'      => $text( __( 'Title', 'fw' ), __( 'Put the second line in &lt;em&gt;…&lt;/em&gt; to start it on its own line, in the second colour.', 'fw' ), __( 'Welcome to the <em>house.</em>', 'fw' ) ),
			'title_tag'  => array(
				'type'    => 'select',
				'label'   => __( 'Title tag', 'fw' ),
				'desc'    => __( 'H1 when this is the first screen of the page.', 'fw' ),
				'value'   => 'h1',
				'choices' => array( 'h1' => 'H1', 'h2' => 'H2', 'p' => __( 'Paragraph', 'fw' ) ),
			),
			'title_size' => $slider( __( 'Title size (px)', 'fw' ), __( 'On a wide screen. It gets smaller on narrow ones.', 'fw' ), 88, 32, 140, 1 ),
			'top'        => $slider( __( 'Space above the heading (px)', 'fw' ), __( 'Leave room for a header that sits over the picture.', 'fw' ), 118, 24, 260, 2 ),
			'text_color' => $colour( __( 'Text colour', 'fw' ), '', '#ffffff' ),
			'em_color'   => $colour( __( 'Second line colour', 'fw' ), __( 'For the &lt;em&gt; part of the title. Empty = the text colour.', 'fw' ), '#f1d7c6' ),
			'shade'      => $slider( __( 'Shade', 'fw' ), __( 'Darkens the top and bottom of the picture so the words read. 0 = none.', 'fw' ), 60, 0, 100, 1 ),
		),
	),
	'tab_opening' => array(
		'type'    => 'tab',
		'title'   => __( 'Opening', 'fw' ),
		'options' => array(
			'opening'     => array(
				'type'    => 'select',
				'label'   => __( 'Opening', 'fw' ),
				'desc'    => __( 'How the page opens. Doors: a plain screen counts to 100% while the first photo loads, then two glass doors slide apart. Use it on the first screen only, once a page. Visitors who ask for less motion get no opening.', 'fw' ),
				'value'   => 'settle',
				'choices' => array(
					'none'   => __( 'None', 'fw' ),
					'settle' => __( 'Settle: the picture eases back into place', 'fw' ),
					'doors'  => __( 'Doors: a count, then glass doors slide apart', 'fw' ),
				),
			),
			'speed'       => array(
				'type'    => 'select',
				'label'   => __( 'Opening speed', 'fw' ),
				'desc'    => __( 'Quick: the whole opening is over about a second after the first photo is ready (the doors slide and the words arrive faster), so the first screen settles sooner. That helps the page\'s speed score.', 'fw' ),
				'value'   => 'normal',
				'choices' => array(
					'normal' => __( 'Normal', 'fw' ),
					'quick'  => __( 'Quick', 'fw' ),
				),
			),
			'brand'       => $text( __( 'Brand word', 'fw' ), __( 'Doors only. On the loading screen, and etched across the two doors (split in half).', 'fw' ), __( 'SHOWROOM', 'fw' ) ),
			'loader_bg'   => $colour( __( 'Loading screen colour', 'fw' ), __( 'Doors only.', 'fw' ), '#e7ddcd' ),
			'loader_ink'  => $colour( __( 'Loading screen text', 'fw' ), __( 'Doors only.', 'fw' ), '#141416' ),
			'door_tint'   => $colour( __( 'Door tint', 'fw' ), __( 'Doors only. The colour of the glass.', 'fw' ), '#1e2428' ),
		),
	),
	'tab_size'    => array(
		'type'    => 'tab',
		'title'   => __( 'Size', 'fw' ),
		'options' => array(
			'height'      => $slider( __( 'Height (% of the screen)', 'fw' ), '', 100, 50, 100, 1 ),
			'min_height'  => $slider( __( 'Smallest height (px)', 'fw' ), '', 640, 360, 1000, 10 ),
			'full_width'  => $switch( __( 'Full width of the screen', 'fw' ), __( 'Reach both edges of the window even inside a boxed section.', 'fw' ), 'yes' ),
			'phone_photo' => $slider( __( 'Phone: photo height (% of the screen)', 'fw' ), __( 'On phones the whole photo is shown, top to bottom, at this height, and fades into the background above and below.', 'fw' ), 50, 30, 80, 1 ),
			'phone_bg'    => $colour( __( 'Phone: background colour', 'fw' ), __( 'Around the photo on phones. Pick the darkest colour of the room.', 'fw' ), '#1d1a17' ),
		),
	),
);
