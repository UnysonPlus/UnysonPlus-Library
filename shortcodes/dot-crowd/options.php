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

$options = array(
	'tab_crowd' => array(
		'type'    => 'tab',
		'title'   => __( 'Crowd', 'fw' ),
		'options' => array(
			'mode'    => array(
				'type'    => 'select',
				'label'   => __( 'How it moves', 'fw' ),
				'value'   => 'loop',
				'choices' => array(
					'loop'   => __( 'Loop through the stages (pauses while off screen)', 'fw' ),
					'view'   => __( 'Light up to the target once, when it comes into view', 'fw' ),
					'scroll' => __( 'Follow the scroll, up to the target', 'fw' ),
					'manual' => __( 'Wait for another element or a script to set it', 'fw' ),
				),
			),
			'stages'  => array(
				'type'  => 'textarea',
				'label' => __( 'Stages', 'fw' ),
				'desc'  => __( 'For the loop, one stage a line: percent, seconds to hold, the state words. Put ! after the percent for an alarm stage (the alarm colour), e.g. "10!, 2, stepped back". The step chips are the stages\' percents.', 'fw' ),
				'value' => "1, 1.8, healthy\n10, 1.9, healthy\n50, 2.2, healthy\n100, 3.2, everyone · healthy\n0, 0.9, starting",
			),
			'target'  => $slider( __( 'Target', 'fw' ), __( 'For "into view", "scroll" and "wait": how much of the crowd lights up, in %.', 'fw' ), 100, 0, 100, 1 ),
			'ramp'    => $slider( __( 'Ramp time', 'fw' ), __( 'For "into view": seconds from none to the target.', 'fw' ), 2.2, 0.4, 8, 0.1 ),
			'follow'  => array(
				'type'    => 'select',
				'label'   => __( 'Scroll follows', 'fw' ),
				'value'   => 'self',
				'choices' => array(
					'self' => __( 'This crowd crossing the screen', 'fw' ),
					'band' => __( 'The tall, pinned band it sits in (its progress from top to bottom)', 'fw' ),
				),
			),
			'still'   => $slider( __( 'Still frame', 'fw' ), __( 'With less motion: the crowd shows this % at once and stays.', 'fw' ), 10, 0, 100, 1 ),
			'cluster' => $slider( __( 'Clustering', 'fw' ), __( '0 = random order. More gathers the first people into small groups (teams, regions).', 'fw' ), 40, 0, 100, 5 ),
			'seed'    => $slider( __( 'Pattern', 'fw' ), __( 'Change it for a different order of who lights up first.', 'fw' ), 7, 1, 99, 1 ),
			'alt'     => $text( __( 'Description for screen readers', 'fw' ), __( 'Read out instead of the dots, e.g. "A rollout reaching everyone in four steps." Empty = hidden from screen readers.', 'fw' ) ),
		),
	),
	'tab_look'  => array(
		'type'    => 'tab',
		'title'   => __( 'Look', 'fw' ),
		'options' => array(
			'height'       => $slider( __( 'Height', 'fw' ), __( 'In pixels, frame included.', 'fw' ), 320, 100, 900, 10 ),
			'height_phone' => $slider( __( 'Height on phones', 'fw' ), __( 'Up to 760 px wide.', 'fw' ), 260, 100, 900, 10 ),
			'gap'          => $slider( __( 'Dot spacing', 'fw' ), __( 'Pixels from one dot to the next. Smaller = a bigger crowd.', 'fw' ), 13, 6, 40, 1 ),
			'size'         => $slider( __( 'Dot size', 'fw' ), __( 'In % of the spacing.', 'fw' ), 40, 10, 90, 5 ),
			'glow'         => $slider( __( 'Glow', 'fw' ), __( 'The halo round a lit dot. 0 = none.', 'fw' ), 60, 0, 100, 5 ),
			'dim'          => $colour( __( 'Dots', 'fw' ), __( 'Empty = a faint tint of the text colour.', 'fw' ) ),
			'lit'          => $colour( __( 'Lit dots', 'fw' ), __( 'Empty = the theme\'s accent colour.', 'fw' ) ),
			'alarm'        => $colour( __( 'Alarm', 'fw' ), __( 'For alarm stages. Empty = red.', 'fw' ) ),
			'bg'           => $colour( __( 'Background', 'fw' ), __( 'Empty = see-through.', 'fw' ) ),
		),
	),
	'tab_frame' => array(
		'type'    => 'tab',
		'title'   => __( 'Frame', 'fw' ),
		'options' => array(
			'frame'        => $switch( __( 'Frame', 'fw' ), __( 'A panel round the crowd with a top bar.', 'fw' ), 'no' ),
			'label'        => $text( __( 'Label chip', 'fw' ), __( 'Top left, e.g. a feature\'s name "checkout-v2". Empty = none.', 'fw' ) ),
			'show_state'   => $switch( __( 'State chip', 'fw' ), __( 'Top right: the stage\'s words, red in an alarm stage.', 'fw' ), 'yes' ),
			'show_pct'     => $switch( __( 'Percentage', 'fw' ), __( 'The big number, counting up and down with the crowd.', 'fw' ), 'yes' ),
			'pct_words'    => $text( __( 'Words after the percentage', 'fw' ), __( 'E.g. "of users". Empty = none.', 'fw' ) ),
			'show_steps'   => $switch( __( 'Step chips', 'fw' ), __( 'Along the bottom, one chip per stage, lit once the crowd reaches it.', 'fw' ), 'yes' ),
			'frame_bg'     => $colour( __( 'Frame background', 'fw' ), __( 'Empty = a dark panel.', 'fw' ) ),
			'frame_text'   => $colour( __( 'Frame text', 'fw' ), __( 'Empty = light.', 'fw' ) ),
			'frame_line'   => $colour( __( 'Frame border', 'fw' ), __( 'Empty = a faint line.', 'fw' ) ),
			'radius'       => $slider( __( 'Corner rounding', 'fw' ), '', 14, 0, 40, 1 ),
		),
	),
);
