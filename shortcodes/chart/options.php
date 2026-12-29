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
	'tab_data' => array(
		'type'    => 'tab',
		'title'   => __( 'Data', 'fw' ),
		'options' => array(
			'type'   => array(
				'type'    => 'select',
				'label'   => __( 'Chart', 'fw' ),
				'value'   => 'line',
				'choices' => array(
					'line'    => __( 'Line', 'fw' ),
					'area'    => __( 'Area (a line with the space under it filled)', 'fw' ),
					'bars'    => __( 'Bars, side by side', 'fw' ),
					'stacked' => __( 'Bars, stacked', 'fw' ),
					'donut'   => __( 'Donut (the first series, one slice a row)', 'fw' ),
				),
			),
			'series' => $text( __( 'Series names', 'fw' ), __( 'Separated by commas, up to three, e.g. "Visitors, Sign-ups". They name the columns of the table below and the key.', 'fw' ), __( 'Last year, This year', 'fw' ) ),
			'data'   => $area(
				__( 'Table', 'fw' ),
				__( 'One row a line: a label, then | and a number for each series, e.g. "Mar | 31 | 52". Up to 24 rows. Numbers below 0 count as 0. A donut uses the first number of each row.', 'fw' ),
				"Jan | 18 | 24\nFeb | 22 | 31\nMar | 31 | 42\nApr | 28 | 47\nMay | 36 | 58\nJun | 41 | 73"
			),
			'before' => $text( __( 'Before each number', 'fw' ), __( 'e.g. $', 'fw' ) ),
			'after'  => $text( __( 'After each number', 'fw' ), __( 'e.g. %, k or " users"', 'fw' ) ),
			'alt'    => $text( __( 'Summary for screen readers', 'fw' ), __( 'Read before the table of values, e.g. "Sign-ups grew from 24 to 73 between January and June." Empty = the title.', 'fw' ) ),
		),
	),
	'tab_words' => array(
		'type'    => 'tab',
		'title'   => __( 'Words', 'fw' ),
		'options' => array(
			'title'        => $text( __( 'Title', 'fw' ), __( 'Above the chart. Empty = none.', 'fw' ), __( 'Sign-ups by month', 'fw' ) ),
			'title_tag'    => array(
				'type'    => 'select',
				'label'   => __( 'Title tag', 'fw' ),
				'value'   => 'h3',
				'choices' => array( 'h2' => 'H2', 'h3' => 'H3', 'h4' => 'H4', 'p' => __( 'Paragraph', 'fw' ) ),
			),
			'note'         => $text( __( 'Note under the chart', 'fw' ), __( 'A source or a remark. Empty = none.', 'fw' ) ),
			'center_value' => $text( __( 'Donut: the number in the middle', 'fw' ), __( 'Empty = the total of the slices. Type a dash (-) for nothing.', 'fw' ) ),
			'center_words' => $text( __( 'Donut: the words under it', 'fw' ), '', __( 'in total', 'fw' ) ),
		),
	),
	'tab_look' => array(
		'type'    => 'tab',
		'title'   => __( 'Look', 'fw' ),
		'options' => array(
			'height'    => $slider( __( 'Height', 'fw' ), __( 'Of the drawing, in pixels. A donut is as wide as it is high.', 'fw' ), 300, 160, 600, 10 ),
			'color_1'   => $colour( __( 'First series', 'fw' ), __( 'Empty = the site\'s accent colour.', 'fw' ) ),
			'color_2'   => $colour( __( 'Second series', 'fw' ), __( 'Empty = a soft grey-blue.', 'fw' ) ),
			'color_3'   => $colour( __( 'Third series', 'fw' ), __( 'Empty = a warm amber.', 'fw' ) ),
			'color_4'   => $colour( __( 'Fourth colour', 'fw' ), __( 'Donut only: the fourth slice. Empty = a soft violet.', 'fw' ) ),
			'color_5'   => $colour( __( 'Fifth colour', 'fw' ), __( 'Donut only: the fifth slice. Empty = a muted rose. Past five, the colours repeat a little lighter.', 'fw' ) ),
			'text'      => $colour( __( 'Text colour', 'fw' ), __( 'Labels, numbers and the key. Empty = the text colour around it.', 'fw' ) ),
			'smooth'    => $switch( __( 'Smooth lines', 'fw' ), __( 'Line and area: curves through the points instead of straight lines.', 'fw' ), 'yes' ),
			'dots'      => $switch( __( 'Dots on the line', 'fw' ), '', 'yes' ),
			'grid'      => $switch( __( 'Grid lines and scale', 'fw' ), __( 'Line and bars: the faint lines and the numbers on the left.', 'fw' ), 'yes' ),
			'legend'    => $switch( __( 'Key', 'fw' ), __( 'The series names with their colours (the slices, for a donut). Shown when there is more than one.', 'fw' ), 'yes' ),
			'values'    => $switch( __( 'Numbers on the bars', 'fw' ), __( 'Bars side by side: the value above each bar.', 'fw' ), 'no' ),
			'radius'    => $slider( __( 'Bar rounding', 'fw' ), __( 'In pixels.', 'fw' ), 4, 0, 16, 1 ),
			'hole'      => $slider( __( 'Donut hole', 'fw' ), __( 'In % of the width: 0 = a pie, 85 = a thin ring.', 'fw' ), 62, 0, 85, 1 ),
			'replay'    => $switch( __( 'Draw again each time it comes into view', 'fw' ), __( 'Off: it draws once.', 'fw' ), 'no' ),
		),
	),
);
