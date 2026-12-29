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
$app = function ( $name ) {
	return array( 'name' => $name, 'url' => '', 'new_tab' => 'no' );
};

$options = array(
	'tab_apps'   => array(
		'type'    => 'tab',
		'title'   => __( 'Apps', 'fw' ),
		'options' => array(
			'logo'     => array( 'type' => 'upload', 'label' => __( 'Your logo', 'fw' ), 'desc' => __( 'In the middle. A square or round mark works best; SVG or PNG with a see-through background.', 'fw' ), 'images_only' => true ),
			'logo_alt' => $text( __( 'Your name', 'fw' ), __( 'Read out for the middle logo, and shown as initials when there is no logo.', 'fw' ), __( 'Your app', 'fw' ) ),
			'apps'     => array(
				'type'            => 'addable-popup',
				'label'           => __( 'Connected apps', 'fw' ),
				'desc'            => __( 'Two to sixteen. Up to eight sit in one ring; more make two rings.', 'fw' ),
				'popup-title'     => __( 'Add / Edit App', 'fw' ),
				'size'            => 'small',
				'add-button-text' => __( 'Add app', 'fw' ),
				'template'        => '{{- name || "App" }}',
				'value'           => array( $app( 'Payments' ), $app( 'Email' ), $app( 'Calendar' ), $app( 'Chat' ), $app( 'Storage' ), $app( 'Analytics' ) ),
				'popup-options'   => array(
					'logo'    => array( 'type' => 'upload', 'label' => __( 'Logo', 'fw' ), 'desc' => __( 'Empty = the first letters of the name.', 'fw' ), 'images_only' => true ),
					'name'    => $text( __( 'Name', 'fw' ), __( 'Shown when the logo is hovered or focused, and read out.', 'fw' ), __( 'App', 'fw' ) ),
					'url'     => $text( __( 'Link', 'fw' ), __( 'Optional: the page about this integration.', 'fw' ) ),
					'new_tab' => $switch( __( 'Open in a new tab', 'fw' ), '', 'no' ),
				),
			),
		),
	),
	'tab_layout' => array(
		'type'    => 'tab',
		'title'   => __( 'Layout', 'fw' ),
		'options' => array(
			'layout' => $select(
				__( 'Layout', 'fw' ),
				__( 'Around: the apps in a ring round your logo. Two sides: half on the left and half on the right, joined to your logo in the middle (phones show the ring).', 'fw' ),
				'orbit',
				array( 'orbit' => __( 'Around', 'fw' ), 'sides' => __( 'Two sides', 'fw' ) )
			),
			'width'  => $slider( __( 'Width (px)', 'fw' ), __( 'The most it grows to; it shrinks to fit narrower columns and phones.', 'fw' ), 640, 280, 1200, 10 ),
			'lines'  => $select( __( 'Lines', 'fw' ), '', 'curved', array( 'curved' => __( 'Curved', 'fw' ), 'straight' => __( 'Straight', 'fw' ) ) ),
			'tile'   => $select(
				__( 'Logo tiles', 'fw' ),
				__( 'Card: a rounded square with a soft shadow. Circle: a round badge. Plain: only the logo.', 'fw' ),
				'card',
				array( 'card' => __( 'Card', 'fw' ), 'circle' => __( 'Circle', 'fw' ), 'plain' => __( 'Plain', 'fw' ) )
			),
			'names'  => $select( __( 'Names', 'fw' ), '', 'hover', array( 'hover' => __( 'On hover and focus', 'fw' ), 'always' => __( 'Always, under each logo', 'fw' ) ) ),
		),
	),
	'tab_motion' => array(
		'type'    => 'tab',
		'title'   => __( 'Motion & colours', 'fw' ),
		'options' => array(
			'pulses'    => $select(
				__( 'Pulses', 'fw' ),
				__( 'Small lights running along the lines from each app to your logo.', 'fw' ),
				'loop',
				array( 'loop' => __( 'Keep running', 'fw' ), 'once' => __( 'Once, when it comes into view', 'fw' ), 'off' => __( 'None', 'fw' ) )
			),
			'entrance'  => $switch( __( 'Entrance', 'fw' ), __( 'The logos pop in one by one and the lines draw out from the middle when it first comes into view.', 'fw' ), 'yes' ),
			'accent'    => $colour( __( 'Accent', 'fw' ), __( 'The pulses, the lit line and the ring round your logo.', 'fw' ), '#2563eb' ),
			'line'      => $colour( __( 'Lines', 'fw' ), '', '#cbd5e1' ),
			'tile_bg'   => $colour( __( 'Tile background', 'fw' ), '', '#ffffff' ),
			'centre_bg' => $colour( __( 'Middle tile background', 'fw' ), __( 'Empty = the tile background.', 'fw' ), '' ),
			'text'      => $colour( __( 'Names and initials', 'fw' ), __( 'Empty = the page\'s text colour.', 'fw' ), '' ),
		),
	),
);
