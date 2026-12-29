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
$area = function ( $label, $desc = '', $value = '' ) {
	return array( 'type' => 'textarea', 'label' => $label, 'desc' => $desc, 'value' => $value );
};
$select = function ( $label, $desc, $value, $choices ) {
	return array( 'type' => 'select', 'label' => $label, 'desc' => $desc, 'value' => $value, 'choices' => $choices );
};

$options = array(
	'tab_screens' => array(
		'type'    => 'tab',
		'title'   => __( 'Screens', 'fw' ),
		'options' => array(
			'screens' => array(
				'type'            => 'addable-popup',
				'label'           => __( 'Screens', 'fw' ),
				'desc'            => __( 'One to five screenshots of your app, shown one after the other. A full-page screenshot that is taller than the frame scrolls inside it; 1440 wide works well for a laptop or browser, 390 wide (at 2x, 780) for a phone.', 'fw' ),
				'popup-title'     => __( 'Add / Edit Screen', 'fw' ),
				'size'            => 'medium',
				'add-button-text' => __( 'Add screen', 'fw' ),
				'template'        => '{{- name || "Screen" }}',
				'value'           => array(),
				'popup-options'   => array(
					'image'    => array( 'type' => 'upload', 'label' => __( 'Screenshot', 'fw' ), 'desc' => __( 'The whole page of the app, as tall as it is.', 'fw' ), 'images_only' => true ),
					'alt'      => $text( __( 'Alt text', 'fw' ), __( 'What the screen shows. Empty = the alt text saved with the image.', 'fw' ) ),
					'name'     => $text( __( 'Name', 'fw' ), __( 'On the screen tabs, when there is more than one screen.', 'fw' ), __( 'Dashboard', 'fw' ) ),
					'address'  => $text( __( 'Address', 'fw' ), __( 'Browser frame only: the address shown in the bar. Empty = the one on the Device tab.', 'fw' ) ),
					'callouts' => $area(
						__( 'Callouts', 'fw' ),
						__( 'One per line, in the order they come down the screen: where it points (how far down the screenshot, then how far across, both in %), the title, then a sentence. For example: 18, 70 | Live revenue | Updated every minute, straight from your shop.', 'fw' ),
						"12, 72 | Live numbers | The figures that matter, updated every minute.\n48, 30 | One clear chart | See this month against the last at a glance.\n80, 60 | Recent activity | Every order and sign-up as it happens."
					),
				),
			),
		),
	),
	'tab_device'  => array(
		'type'    => 'tab',
		'title'   => __( 'Device', 'fw' ),
		'options' => array(
			'device'  => $select(
				__( 'Frame', 'fw' ),
				__( 'What the screenshots are shown in.', 'fw' ),
				'laptop',
				array(
					'laptop'  => __( 'Laptop', 'fw' ),
					'browser' => __( 'Browser window', 'fw' ),
					'phone'   => __( 'Phone', 'fw' ),
				)
			),
			'finish'  => $select(
				__( 'Frame finish', 'fw' ),
				'',
				'dark',
				array(
					'dark'   => __( 'Dark', 'fw' ),
					'silver' => __( 'Silver', 'fw' ),
				)
			),
			'address' => $text( __( 'Address', 'fw' ), __( 'Browser frame only: shown in the bar. Each screen can have its own.', 'fw' ), 'app.example.com' ),
			'width'   => $slider( __( 'Frame width (px)', 'fw' ), __( 'The widest the frame gets. A phone frame is never wider than 360. It also shrinks to fit the screen height while the page scrolls it.', 'fw' ), 860, 320, 1400, 10 ),
		),
	),
	'tab_motion'  => array(
		'type'    => 'tab',
		'title'   => __( 'Motion', 'fw' ),
		'options' => array(
			'mode'    => $select(
				__( 'How it moves', 'fw' ),
				__( 'With the page: the tour stays on screen while the page scrolls the screenshot. By itself: it scrolls slowly while it is in view, and stops while the visitor points at it. Visitors scroll it: a plain frame they scroll inside. Visitors who ask for less motion always get the last one.', 'fw' ),
				'scroll',
				array(
					'scroll' => __( 'With the page', 'fw' ),
					'auto'   => __( 'By itself', 'fw' ),
					'still'  => __( 'Visitors scroll it', 'fw' ),
				)
			),
			'length'  => $slider( __( 'Scroll length per screen (%)', 'fw' ), __( 'With the page: how far the page scrolls for each screen, in screen heights (100 = one screen height).', 'fw' ), 200, 100, 500, 10 ),
			'seconds' => $slider( __( 'Seconds per screen', 'fw' ), __( 'By itself: how long each screen takes to scroll from top to bottom.', 'fw' ), 12, 4, 40, 1 ),
			'top'     => $slider( __( 'Room for the site header (px)', 'fw' ), __( 'With the page: the space kept free at the top while the tour stays on screen, so a fixed site header does not cover it.', 'fw' ), 80, 0, 200, 1 ),
		),
	),
	'tab_words'   => array(
		'type'    => 'tab',
		'title'   => __( 'Words', 'fw' ),
		'options' => array(
			'kicker'    => $text( __( 'Small line', 'fw' ), __( 'Above the title. Empty = none.', 'fw' ), __( 'Product tour', 'fw' ) ),
			'title'     => $text( __( 'Title', 'fw' ), __( 'Empty = none.', 'fw' ), __( 'Everything in one place', 'fw' ) ),
			'title_tag' => $select( __( 'Title tag', 'fw' ), '', 'h2', array( 'h2' => 'H2', 'h3' => 'H3', 'h4' => 'H4', 'p' => __( 'Paragraph', 'fw' ) ) ),
			'intro'     => $area( __( 'Intro', 'fw' ), __( 'Under the title. Empty = none.', 'fw' ), '' ),
			'list'      => $switch( __( 'Show the callout list', 'fw' ), __( 'The numbered list beside the frame (under it on phones). Off = only the numbers on the screen, with the current callout written under the frame.', 'fw' ), 'yes' ),
			'side'      => $select( __( 'List side', 'fw' ), '', 'right', array( 'right' => __( 'Right', 'fw' ), 'left' => __( 'Left', 'fw' ) ) ),
			'list_label' => $text( __( 'List label', 'fw' ), __( 'Read out by screen readers.', 'fw' ), __( 'What the screen shows', 'fw' ) ),
		),
	),
	'tab_look'    => array(
		'type'    => 'tab',
		'title'   => __( 'Look', 'fw' ),
		'options' => array(
			'accent'     => $colour( __( 'Accent colour', 'fw' ), __( 'The numbers on the screen and the current callout.', 'fw' ), '#2563eb' ),
			'text_color' => $colour( __( 'Text colour', 'fw' ), __( 'Empty = the page text colour.', 'fw' ) ),
			'muted'      => $colour( __( 'Second text colour', 'fw' ), __( 'The callout sentences and the intro. Empty = the text colour, a little lighter.', 'fw' ) ),
			'screen_bg'  => $colour( __( 'Screen colour', 'fw' ), __( 'Shown behind a screenshot shorter than the frame.', 'fw' ), '#ffffff' ),
		),
	),
);
