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
$select = function ( $label, $desc, $value, $choices ) {
	return array( 'type' => 'select', 'label' => $label, 'desc' => $desc, 'value' => $value, 'choices' => $choices );
};

$options = array(
	'tab_ink'     => array(
		'type'    => 'tab',
		'title'   => __( 'Ink', 'fw' ),
		'options' => array(
			'layer'   => $select(
				__( 'Layer', 'fw' ),
				__( 'Behind the content sits under the text and buttons, over the section background. Over the content drifts across the text too (clicks still go through).', 'fw' ),
				'behind',
				array( 'behind' => __( 'Behind the content', 'fw' ), 'over' => __( 'Over the content', 'fw' ) )
			),
			'fill'    => $select(
				__( 'Fills', 'fw' ),
				__( 'Drop the element anywhere in the section; the ink fills the whole section, or only the column it is in.', 'fw' ),
				'section',
				array( 'section' => __( 'The section', 'fw' ), 'column' => __( 'The column', 'fw' ) )
			),
			'dense'   => $colour( __( 'Dense ink', 'fw' ), __( 'The colour where the ink is thickest.', 'fw' ), '#141ab8' ),
			'thin'    => $colour( __( 'Thin ink', 'fw' ), __( 'The colour at the thin, feathered edges.', 'fw' ), '#3847ff' ),
			'opacity' => $slider( __( 'Most opaque (%)', 'fw' ), __( 'The ink never covers more than this, so text under it stays readable.', 'fw' ), 90, 20, 100, 1 ),
			'grain'   => $slider( __( 'Printed grain (%)', 'fw' ), __( 'A fine speckle in the ink, like a print. 0 = smooth.', 'fw' ), 38, 0, 80, 1 ),
			'fade'    => $select(
				__( 'Fades', 'fw' ),
				__( 'How long the ink lingers before it thins away.', 'fw' ),
				'normal',
				array( 'slow' => __( 'Slowly', 'fw' ), 'normal' => __( 'Normally', 'fw' ), 'quick' => __( 'Quickly', 'fw' ) )
			),
		),
	),
	'tab_opening' => array(
		'type'    => 'tab',
		'title'   => __( 'Opening', 'fw' ),
		'options' => array(
			'bloom'          => $switch( __( 'Opening bloom', 'fw' ), __( 'A burst of ink when the section first comes into view.', 'fw' ), 'yes' ),
			'bloom_x'        => $slider( __( 'Across (%)', 'fw' ), __( 'Where it blooms, from the left edge.', 'fw' ), 52, 0, 100, 1 ),
			'bloom_y'        => $slider( __( 'Down (%)', 'fw' ), __( 'Where it blooms, from the top edge.', 'fw' ), 44, 0, 100, 1 ),
			'strength'       => $slider( __( 'Strength (%)', 'fw' ), __( 'How big and how strong the bloom is. 100 fills a full-screen hero; 40 to 50 is a small accent in a corner.', 'fw' ), 100, 10, 150, 5 ),
			'phone_x'        => $slider( __( 'On phones: across (%)', 'fw' ), __( 'Phones are narrow, so a bloom in the middle covers the text. Empty-looking corners work best.', 'fw' ), 52, 0, 100, 1 ),
			'phone_y'        => $slider( __( 'On phones: down (%)', 'fw' ), '', 44, 0, 100, 1 ),
			'phone_strength' => $slider( __( 'On phones: strength (%)', 'fw' ), '', 100, 10, 150, 5 ),
		),
	),
	'tab_motion'  => array(
		'type'    => 'tab',
		'title'   => __( 'Motion', 'fw' ),
		'options' => array(
			'pointer' => $switch( __( 'Stirred by the pointer', 'fw' ), __( 'Moving the mouse (or a finger) across the section swirls the ink.', 'fw' ), 'yes' ),
			'drift'   => $switch( __( 'Drifts by itself', 'fw' ), __( 'A soft new swirl every three to six seconds, so the section never goes still.', 'fw' ), 'yes' ),
		),
	),
);
