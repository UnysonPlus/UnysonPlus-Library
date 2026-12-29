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
$area = function ( $label, $desc, $value ) {
	return array( 'type' => 'textarea', 'label' => $label, 'desc' => $desc, 'value' => $value );
};

$options = array(
	'tab_card'    => array(
		'type'    => 'tab',
		'title'   => __( 'Card', 'fw' ),
		'options' => array(
			'picture'   => array(
				'type'    => 'select',
				'label'   => __( 'Picture', 'fw' ),
				'desc'    => __( 'Each has its own settings in the Picture tab.', 'fw' ),
				'value'   => 'ab',
				'choices' => array(
					'ab'     => __( 'A/B test: bars grow, the result counts up', 'fw' ),
					'switch' => __( 'Settings: a switch flips on', 'fw' ),
					'grid'   => __( 'Week grid: busy hours, quiet hours, one slot lights up', 'fw' ),
					'log'    => __( 'Activity log: lines arrive one by one', 'fw' ),
				),
			),
			'title'     => $text( __( 'Title', 'fw' ), '', __( 'Test before you ship', 'fw' ) ),
			'title_tag' => array(
				'type'    => 'select',
				'label'   => __( 'Title tag', 'fw' ),
				'value'   => 'h3',
				'choices' => array( 'h2' => 'H2', 'h3' => 'H3', 'h4' => 'H4', 'p' => __( 'Paragraph', 'fw' ) ),
			),
			'text'      => $area( __( 'Text', 'fw' ), __( 'Under the title. Empty = none.', 'fw' ), __( 'Show the new version to half your visitors and keep the one that wins.', 'fw' ) ),
			'order'     => array(
				'type'    => 'select',
				'label'   => __( 'Picture place', 'fw' ),
				'value'   => 'top',
				'choices' => array(
					'top'    => __( 'Above the words', 'fw' ),
					'bottom' => __( 'Below the words', 'fw' ),
				),
			),
			'alt'       => $text( __( 'Description for screen readers', 'fw' ), __( 'Read out for the picture, e.g. "Version B converts 12.4% better than A." Empty = the picture is hidden from screen readers (the words still read).', 'fw' ) ),
			'replay'    => $switch( __( 'Play again each time it comes into view', 'fw' ), __( 'Off: it plays once. The activity log always keeps going while on screen.', 'fw' ), 'no' ),
		),
	),
	'tab_picture' => array(
		'type'    => 'tab',
		'title'   => __( 'Picture', 'fw' ),
		'options' => array(
			'ab_group'     => array(
				'type'    => 'group',
				'options' => array(
					'ab_html'   => array( 'type' => 'html', 'label' => false, 'html' => '<strong>' . esc_html__( 'A/B test', 'fw' ) . '</strong>' ),
					'ab_values' => $area( __( 'Bars', 'fw' ), __( 'Heights in %, in pairs: A, B, A, B… (up to 24 bars).', 'fw' ), '34, 40, 30, 52, 38, 61, 44, 58, 41, 70, 46, 76' ),
					'ab_a'      => $text( __( 'A label', 'fw' ), '', __( 'A · current', 'fw' ) ),
					'ab_b'      => $text( __( 'B label', 'fw' ), '', __( 'B · new', 'fw' ) ),
					'ab_number' => $text( __( 'Result', 'fw' ), __( 'The number that counts up, e.g. 12.4.', 'fw' ), '12.4' ),
					'ab_before' => $text( __( 'Before the number', 'fw' ), '', '+' ),
					'ab_after'  => $text( __( 'After the number', 'fw' ), '', '%' ),
					'ab_words'  => $text( __( 'Under the number', 'fw' ), '', __( 'sign-ups, B over A', 'fw' ) ),
				),
			),
			'sw_group'     => array(
				'type'    => 'group',
				'options' => array(
					'sw_html' => array( 'type' => 'html', 'label' => false, 'html' => '<strong>' . esc_html__( 'Settings', 'fw' ) . '</strong>' ),
					'sw_rows' => $area( __( 'Rows', 'fw' ), __( 'One a line: the words, then | on or | off. Put | flip on the row whose switch turns on as the card plays.', 'fw' ), "Require approval for production | flip\nTell the team in chat | on\nAllow releases at weekends | off" ),
					'sw_note' => $text( __( 'Line under the rows', 'fw' ), __( 'Shown once the switch is on. Empty = none.', 'fw' ), __( 'Approved by Maya · 2 min ago', 'fw' ) ),
				),
			),
			'grid_group'   => array(
				'type'    => 'group',
				'options' => array(
					'grid_html'  => array( 'type' => 'html', 'label' => false, 'html' => '<strong>' . esc_html__( 'Week grid', 'fw' ) . '</strong>' ),
					'grid_rows'  => $text( __( 'Row names', 'fw' ), __( 'Separated by commas (2 to 7).', 'fw' ), __( 'Mon, Tue, Wed, Thu, Fri', 'fw' ) ),
					'grid_cols'  => $slider( __( 'Slots a row', 'fw' ), '', 12, 4, 24, 1 ),
					'grid_busy'  => $text( __( 'Busy slots', 'fw' ), __( 'From–to slot numbers, e.g. 4-9: the busy middle of each day.', 'fw' ), '4-9' ),
					'grid_quiet' => $text( __( 'Quiet slots', 'fw' ), __( 'Row:from-to, separated by commas, drawn dashed, e.g. 5:8-12 = Friday from slot 8.', 'fw' ), '5:8-12' ),
					'grid_go'    => $text( __( 'Slot that lights up', 'fw' ), __( 'Row:slot, e.g. 2:2.', 'fw' ), '2:2' ),
					'grid_keys'  => $text( __( 'Key', 'fw' ), __( 'Three words: busy, quiet, the lit slot. Separated by commas. Empty = no key.', 'fw' ), __( 'busy, quiet hours, goes out', 'fw' ) ),
				),
			),
			'log_group'    => array(
				'type'    => 'group',
				'options' => array(
					'log_html'  => array( 'type' => 'html', 'label' => false, 'html' => '<strong>' . esc_html__( 'Activity log', 'fw' ) . '</strong>' ),
					'log_lines' => $area( __( 'Lines', 'fw' ), __( 'One a line: a time, then | and the words. They arrive in this order and start again at the end.', 'fw' ), "09:41 | Maya turned on new-checkout for 10%\n09:52 | Errors steady at 0.2%\n10:05 | Raised to 50%\n10:31 | Jon approved the release\n10:32 | Everyone has new-checkout\n10:40 | Old checkout switched off" ),
					'log_show'  => $slider( __( 'Lines shown', 'fw' ), '', 4, 2, 8, 1 ),
					'log_every' => $slider( __( 'Seconds between lines', 'fw' ), '', 1.8, 0.6, 6, 0.1 ),
				),
			),
		),
	),
	'tab_look'    => array(
		'type'    => 'tab',
		'title'   => __( 'Look', 'fw' ),
		'options' => array(
			'look'      => array(
				'type'    => 'select',
				'label'   => __( 'Card', 'fw' ),
				'value'   => 'light',
				'choices' => array(
					'light' => __( 'Light', 'fw' ),
					'dark'  => __( 'Dark', 'fw' ),
					'plain' => __( 'No card (the picture and words only)', 'fw' ),
				),
			),
			'pic_h'     => $slider( __( 'Picture height', 'fw' ), __( 'In pixels.', 'fw' ), 170, 110, 320, 5 ),
			'radius'    => $slider( __( 'Corner rounding', 'fw' ), __( 'In pixels.', 'fw' ), 16, 0, 32, 1 ),
			'accent'    => $colour( __( 'Accent', 'fw' ), __( 'Bars B, the switch, the lit slot, the newest line. Empty = the site\'s accent colour.', 'fw' ) ),
			'card_bg'   => $colour( __( 'Card background', 'fw' ), __( 'Empty = white (light) or near-black (dark).', 'fw' ) ),
			'card_text' => $colour( __( 'Text colour', 'fw' ), __( 'Empty = the card\'s own.', 'fw' ) ),
		),
	),
);
