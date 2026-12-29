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
$select = function ( $label, $desc, $value, $choices ) {
	return array( 'type' => 'select', 'label' => $label, 'desc' => $desc, 'value' => $value, 'choices' => $choices );
};
$item = function ( $group, $label, $keys, $icon ) {
	return array( 'group' => $group, 'label' => $label, 'keys' => $keys, 'icon' => $icon, 'url' => '', 'new_tab' => 'no' );
};

$options = array(
	'tab_results' => array(
		'type'    => 'tab',
		'title'   => __( 'Results', 'fw' ),
		'options' => array(
			'placeholder' => $text( __( 'Search box text', 'fw' ), __( 'Shown in the empty search box.', 'fw' ), __( 'Search or jump to…', 'fw' ) ),
			'items'       => array(
				'type'            => 'addable-popup',
				'label'           => __( 'Results', 'fw' ),
				'desc'            => __( 'Up to 30. Results with the same group sit together under its heading, in the order of the first one.', 'fw' ),
				'popup-title'     => __( 'Add / Edit Result', 'fw' ),
				'size'            => 'small',
				'add-button-text' => __( 'Add result', 'fw' ),
				'template'        => '{{- label || "Result" }}{{ if ( group ) { }} <span style="color:#8a96a3">· {{- group }}</span>{{ } }}',
				'value'           => array(
					$item( 'Pages', 'Dashboard', 'G D', 'home' ),
					$item( 'Pages', 'Invoices', 'G I', 'file' ),
					$item( 'Pages', 'Customers', 'G C', 'user' ),
					$item( 'Pages', 'Reports', 'G R', 'chart' ),
					$item( 'Actions', 'New invoice', 'N', 'plus' ),
					$item( 'Actions', 'Invite a teammate', '⌘ I', 'mail' ),
					$item( 'Actions', 'Export to CSV', '⌘ E', 'download' ),
					$item( 'Settings', 'Billing settings', '', 'card' ),
					$item( 'Settings', 'Notification settings', '', 'bell' ),
					$item( 'Settings', 'Keyboard shortcuts', '?', 'key' ),
				),
				'popup-options'   => array(
					'label'   => $text( __( 'Name', 'fw' ), '', __( 'Result', 'fw' ) ),
					'group'   => $text( __( 'Group', 'fw' ), __( 'The heading it sits under, such as Pages, Actions or Settings. Empty = no heading.', 'fw' ) ),
					'keys'    => $text( __( 'Keys', 'fw' ), __( 'Its keyboard keys, separated by spaces: "⌘ K", "G then D" as "G D". Empty = none.', 'fw' ) ),
					'icon'    => $select(
						__( 'Icon', 'fw' ),
						'',
						'file',
						array(
							'none'     => __( 'None', 'fw' ),
							'home'     => __( 'Home', 'fw' ),
							'file'     => __( 'Page', 'fw' ),
							'user'     => __( 'Person', 'fw' ),
							'chart'    => __( 'Chart', 'fw' ),
							'plus'     => __( 'Add', 'fw' ),
							'mail'     => __( 'Mail', 'fw' ),
							'download' => __( 'Download', 'fw' ),
							'card'     => __( 'Card', 'fw' ),
							'bell'     => __( 'Bell', 'fw' ),
							'key'      => __( 'Key', 'fw' ),
							'gear'     => __( 'Gear', 'fw' ),
							'search'   => __( 'Search', 'fw' ),
							'bolt'     => __( 'Bolt', 'fw' ),
						)
					),
					'url'     => $text( __( 'Link', 'fw' ), __( 'Optional: where clicking it (or pressing Enter on it) goes.', 'fw' ) ),
					'new_tab' => $switch( __( 'Open in a new tab', 'fw' ), '', 'no' ),
				),
			),
			'queries'     => array(
				'type'  => 'textarea',
				'label' => __( 'Queries it types', 'fw' ),
				'desc'  => __( 'One per line, typed in turn. Each should match a few results by name (it matches the letters in order, so "inv" finds Invoices and New invoice).', 'fw' ),
				'value' => "inv\nsettings\nnew",
			),
			'empty'       => $text( __( 'No results text', 'fw' ), '', __( 'No results', 'fw' ) ),
		),
	),
	'tab_motion'  => array(
		'type'    => 'tab',
		'title'   => __( 'Motion', 'fw' ),
		'options' => array(
			'auto'     => $switch( __( 'Types by itself', 'fw' ), __( 'Types each query, steps down the results, then clears and types the next, while it is on screen. It stops for good as soon as the visitor clicks into it or types.', 'fw' ), 'yes' ),
			'speed'    => $slider( __( 'Typing speed', 'fw' ), __( 'Letters per second.', 'fw' ), 9, 3, 20, 1 ),
			'hold'     => $slider( __( 'Pause on results (s)', 'fw' ), '', 2.2, 0.8, 6, 0.2 ),
			'interact' => $switch( __( 'Visitors can type', 'fw' ), __( 'They can type to filter the list, move with the arrow keys and open a result with Enter. Off, it is a picture only.', 'fw' ), 'yes' ),
		),
	),
	'tab_look'    => array(
		'type'    => 'tab',
		'title'   => __( 'Look', 'fw' ),
		'options' => array(
			'look'   => $select( __( 'Window', 'fw' ), '', 'light', array( 'light' => __( 'Light', 'fw' ), 'dark' => __( 'Dark', 'fw' ) ) ),
			'width'  => $slider( __( 'Width (px)', 'fw' ), __( 'The most it grows to; it shrinks to fit the column.', 'fw' ), 620, 320, 900, 10 ),
			'rows'   => $slider( __( 'Rows shown', 'fw' ), __( 'The list scrolls past this many rows, so the window keeps one height.', 'fw' ), 7, 4, 12, 1 ),
			'footer' => $switch( __( 'Key hints at the bottom', 'fw' ), __( '"↑↓ to move, ↵ to open, esc to close".', 'fw' ), 'yes' ),
			'accent' => $colour( __( 'Accent', 'fw' ), __( 'The chosen row, the matched letters and the caret.', 'fw' ), '#6d5efc' ),
		),
	),
);
