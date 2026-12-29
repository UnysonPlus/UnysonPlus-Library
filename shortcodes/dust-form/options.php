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
$xyz = __( 'Three numbers: across, up, towards you.', 'fw' );

$options = array(
	'tab_scene'    => array(
		'type'    => 'tab',
		'title'   => __( 'Scene', 'fw' ),
		'options' => array(
			'model'      => $select(
				__( 'Model', 'fw' ),
				__( 'Colonnade is built in: two rows of stone columns, some broken, receding into the fog. Or use your own 3D model.', 'fw' ),
				'colonnade',
				array( 'colonnade' => __( 'Colonnade (built in)', 'fw' ), 'glb' => __( 'My own model (.glb)', 'fw' ) )
			),
			'glb'        => array(
				'type'        => 'upload',
				'label'       => __( 'Your model', 'fw' ),
				'desc'        => __( 'A .glb file. It is scaled to fit and stood on the floor. Keep it under about 5 MB and 200,000 triangles; Draco-compressed files work.', 'fw' ),
				'images_only' => false,
				'files_ext'   => array( 'glb' ),
			),
			'own_colours' => $switch( __( 'Keep the model\'s own colours', 'fw' ), __( 'Off: the model turns to stone in the stone colour (Colours tab). On: it fades in with its own materials.', 'fw' ), 'no' ),
			'length'     => $slider( __( 'Scroll length (% of the screen height)', 'fw' ), __( 'How far the visitor scrolls while the scene plays. 360 = three and a half screens.', 'fw' ), 360, 200, 600, 10 ),
			'top'        => $slider( __( 'Space for a fixed header (px)', 'fw' ), __( 'The scene stays this far below the top of the window, so a sticky header does not cover it.', 'fw' ), 0, 0, 200, 1 ),
			'ribbon'     => $switch( __( 'Ink ribbon on the floor', 'fw' ), __( 'The pigment that does not land settles as a thick ribbon of ink along the floor.', 'fw' ), 'yes' ),
			'particles'  => $slider( __( 'Pigment particles (thousands)', 'fw' ), __( 'On computers. More looks denser and costs more.', 'fw' ), 26, 6, 60, 1 ),
			'phone_particles' => $slider( __( 'On phones (thousands)', 'fw' ), '', 11, 3, 30, 1 ),
			'ink_particles'   => $slider( __( 'Ribbon particles (thousands)', 'fw' ), __( 'On computers; phones use less than half.', 'fw' ), 11, 2, 30, 1 ),
		),
	),
	'tab_camera'   => array(
		'type'    => 'tab',
		'title'   => __( 'Camera & light', 'fw' ),
		'options' => array(
			'camera'      => $select(
				__( 'Camera move', 'fw' ),
				__( 'Sweep swings in from the right and ends looking straight in. Push in comes straight towards it. Orbit circles round from the left. Custom uses the points below.', 'fw' ),
				'sweep',
				array( 'sweep' => __( 'Sweep', 'fw' ), 'push' => __( 'Push in', 'fw' ), 'orbit' => __( 'Orbit', 'fw' ), 'custom' => __( 'Custom', 'fw' ) )
			),
			'cam_start'   => $text( __( 'Custom: camera at the start', 'fw' ), $xyz . ' ' . __( 'The Colonnade is about 4 high and stands around the middle; your own model is scaled to a 12-wide ball.', 'fw' ), '9.5, 4.6, 14.5' ),
			'cam_middle'  => $text( __( 'Custom: camera in the middle', 'fw' ), $xyz, '6.6, 3.1, 10.2' ),
			'cam_end'     => $text( __( 'Custom: camera at the end', 'fw' ), $xyz, '0, 2.55, 7.6' ),
			'look_start'  => $text( __( 'Custom: looking at, start', 'fw' ), $xyz, '-3.4, 1.45, -5.5' ),
			'look_end'    => $text( __( 'Custom: looking at, end', 'fw' ), $xyz, '0, 2.3, -14' ),
			'light'       => $select(
				__( 'Sunlight from', 'fw' ),
				__( 'Where the sun is; the shadows fall the other way.', 'fw' ),
				'upper-left',
				array( 'upper-left' => __( 'Upper left', 'fw' ), 'upper-right' => __( 'Upper right', 'fw' ), 'above' => __( 'Straight above', 'fw' ), 'front-left' => __( 'Low, front left', 'fw' ) )
			),
		),
	),
	'tab_colours'  => array(
		'type'    => 'tab',
		'title'   => __( 'Colours', 'fw' ),
		'options' => array(
			'ink'        => $colour( __( 'Pigment', 'fw' ), __( 'The flying cloud and the ribbon on the floor.', 'fw' ), '#2330e6' ),
			'landed'     => $colour( __( 'Landed pigment', 'fw' ), __( 'What the pigment turns to as it settles on the surfaces.', 'fw' ), '#858cb8' ),
			'stone'      => $colour( __( 'Stone', 'fw' ), __( 'The solid model.', 'fw' ), '#eceff8' ),
			'fog'        => $colour( __( 'Background and fog', 'fw' ), __( 'The scene fades into this far away; use a light colour from your page.', 'fw' ), '#e6e9f3' ),
			'page'       => $colour( __( 'Page colour above', 'fw' ), __( 'Optional: the colour of the section above, so the scene blends in from it instead of starting with an edge.', 'fw' ), '' ),
			'shadow'     => $colour( __( 'Shadows', 'fw' ), '', '#2a3170' ),
			'bounce'     => $colour( __( 'Light from below', 'fw' ), __( 'The cool light bouncing up from the floor onto the stone.', 'fw' ), '#5560b4' ),
		),
	),
	'tab_captions' => array(
		'type'    => 'tab',
		'title'   => __( 'Captions', 'fw' ),
		'options' => array(
			'caption_1'   => $text( __( 'Caption 1', 'fw' ), __( 'Shown first. Put the words to colour in &lt;b&gt;…&lt;/b&gt;. Leave a caption empty to skip it.', 'fw' ), 'Every show begins <b>as pigment.</b>' ),
			'caption_2'   => $text( __( 'Caption 2', 'fw' ), '', 'Then it <b>finds a form.</b>' ),
			'caption_3'   => $text( __( 'Caption 3', 'fw' ), '', 'Then we give it <b>a room.</b>' ),
			'at_2'        => $slider( __( 'Caption 2 from (%)', 'fw' ), __( 'How far through the scroll the second caption takes over.', 'fw' ), 30, 5, 90, 1 ),
			'at_3'        => $slider( __( 'Caption 3 from (%)', 'fw' ), '', 64, 10, 95, 1 ),
			'caption_tag' => $select( __( 'Caption tag', 'fw' ), __( 'Paragraphs by default; headings if the captions are this section\'s headings.', 'fw' ), 'p', array( 'p' => 'p', 'h2' => 'h2', 'h3' => 'h3' ) ),
			'text_color'  => $colour( __( 'Caption colour', 'fw' ), __( 'Empty = the page\'s text colour.', 'fw' ), '' ),
			'accent'      => $colour( __( 'Coloured words', 'fw' ), __( 'The words in &lt;b&gt;. Empty = the pigment colour.', 'fw' ), '' ),
			'bar'         => $switch( __( 'Progress bar', 'fw' ), __( 'A thin line under the captions that fills as the scene plays.', 'fw' ), 'yes' ),
			'fade_bottom' => $switch( __( 'Fade out at the bottom', 'fw' ), __( 'The scene fades into the page at its lower edge.', 'fw' ), 'yes' ),
		),
	),
);
