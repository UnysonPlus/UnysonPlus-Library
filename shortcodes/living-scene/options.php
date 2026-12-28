<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Living Scene — options. One engine, many designs: the Design picks which layers are on and their starting values;
 * every layer can then be changed here. "As the design sets" takes the design's own choice for that layer.
 */

$design_choice = array( 'design' => __( 'As the design sets', 'fw' ) );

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

$options = array(
	'tab_scene'    => array(
		'type'    => 'tab',
		'title'   => __( 'Scene', 'fw' ),
		'options' => array(
			'design'    => array(
				'type'    => 'select',
				'label'   => __( 'Design', 'fw' ),
				'desc'    => __( 'A ready-made scene. Every part of it can be changed in the other tabs.', 'fw' ),
				'value'   => 'koi_pond',
				'choices' => array(
					'koi_pond'     => __( 'Koi pond', 'fw' ),
					'autumn_pond'  => __( 'Autumn leaves on a pond', 'fw' ),
					'blossom_lake' => __( 'Cherry blossom over a lake', 'fw' ),
					'rainy_street' => __( 'Rainy neon street', 'fw' ),
					'snowy_cabin'  => __( 'Snowy cabin', 'fw' ),
					'hill_tree'    => __( 'Green hill with a tree', 'fw' ),
					'sea_shoal'    => __( 'Under water: a shoal of fish', 'fw' ),
					'sea_turtle'   => __( 'Under water: a turtle in the shallows', 'fw' ),
					'sea_jelly'    => __( 'Under water: jellyfish', 'fw' ),
					'sea_manta'    => __( 'Under water: manta rays', 'fw' ),
					'night_shore'  => __( 'Night shore with glowing waves', 'fw' ),
					'sunset_birds' => __( 'Birds over a lake at sunset', 'fw' ),
					'meadow'       => __( 'Meadow with butterflies', 'fw' ),
					'lily_dusk'    => __( 'Lily pond at dusk, from above, with fireflies', 'fw' ),
					'gull_beach'   => __( 'Gulls over a beach, from above (your own creature)', 'fw' ),
					'gold_face'    => __( 'A face of gold: golden dots that gather into a face', 'fw' ),
				),
			),
			'image'     => array(
				'type'        => 'upload',
				'label'       => __( 'Picture', 'fw' ),
				'desc'        => __( 'The photo the scene is drawn on: for the koi pond, the floor of the pond seen from above. Empty = the design\'s own picture. It shows at once as an ordinary image, and the scene starts over it. With your own picture, set the Surface line (Surface tab) to where its water or ground begins.', 'fw' ),
				'images_only' => true,
			),
			'focus_x'   => $slider( __( 'Focal point across (%)', 'fw' ), __( 'The part of the picture that stays in view when the screen crops it.', 'fw' ), 50, 0, 100, 1 ),
			'focus_y'   => $slider( __( 'Focal point down (%)', 'fw' ), '', 50, 0, 100, 1 ),
			'placement' => array(
				'type'         => 'multi-picker',
				'label'        => false,
				'desc'         => false,
				'show_borders' => false,
				'value'        => array( 'mode' => 'inline' ),
				'picker'       => array(
					'mode' => array(
						'type'    => 'select',
						'label'   => __( 'Placement', 'fw' ),
						'desc'    => __( 'Section background = the scene fills its section, behind the heading and buttons you put in the same section (size it with the section\'s Min Height).', 'fw' ),
						'choices' => array(
							'inline'     => __( 'Inline element', 'fw' ),
							'background' => __( 'Section background', 'fw' ),
						),
					),
				),
				'choices'      => array(
					'inline' => array(
						'height' => array(
							'type'  => 'text',
							'label' => __( 'Height (px)', 'fw' ),
							'value' => '560',
						),
					),
				),
			),
		),
	),
	'tab_water'    => array(
		'type'    => 'tab',
		'title'   => __( 'Surface & light', 'fw' ),
		'options' => array(
			'surface'       => array(
				'type'    => 'select',
				'label'   => __( 'Surface', 'fw' ),
				'desc'    => __( 'Water = slow waves bend the picture, as if seen through the surface (below the line, if there is one). Reflection = below the line, the picture above it mirrored as a rippling lake. Heat shimmer = the air wavers, most near the bottom. Wind sway = what grows above the line (a tree, grass) bends in the wind, more the higher it is. Under water = the whole picture sways slowly, as seen through the sea. Field = what grows below the line (grass, flowers) waves in the wind, more the nearer it is.', 'fw' ),
				'value'   => 'design',
				'choices' => $design_choice + array(
					'water'      => __( 'Water', 'fw' ),
					'reflection' => __( 'Reflection (a lake)', 'fw' ),
					'shimmer'    => __( 'Heat shimmer', 'fw' ),
					'sway'       => __( 'Wind sway', 'fw' ),
					'underwater' => __( 'Under water', 'fw' ),
					'field'      => __( 'Field in the wind', 'fw' ),
					'none'       => __( 'None', 'fw' ),
				),
			),
			'surface_line'  => array(
				'type'  => 'text',
				'label' => __( 'Surface line (% down the picture)', 'fw' ),
				'desc'  => __( 'Where the water, the lake or the ground begins, as a share of the picture\'s height from the top (it follows the picture when the screen crops it). 0 = the whole picture. Empty = the design\'s line.', 'fw' ),
				'value' => '',
			),
			'waves'         => $slider( __( 'Number of waves', 'fw' ), __( 'More waves = a busier, smaller ripple.', 'fw' ), 18, 4, 30, 1 ),
			'wave_speed'    => $slider( __( 'Wave speed', 'fw' ), '', 1, 0.1, 3, 0.1 ),
			'wave_strength' => $slider( __( 'Wave height', 'fw' ), '', 1, 0, 2, 0.05 ),
			'refraction'    => $slider( __( 'How much the picture bends', 'fw' ), '', 1, 0, 2, 0.05 ),
			'caustics'      => array(
				'type'    => 'select',
				'label'   => __( 'Light on the floor', 'fw' ),
				'desc'    => __( 'Moving lines of light, like sun through shallow water.', 'fw' ),
				'value'   => 'design',
				'choices' => $design_choice + array(
					'yes' => __( 'On', 'fw' ),
					'no'  => __( 'Off', 'fw' ),
				),
			),
			'caustic_power' => $slider( __( 'Light strength', 'fw' ), '', 1, 0, 2, 0.05 ),
			'caustic_scale' => $slider( __( 'Light pattern size', 'fw' ), '', 1, 0.4, 3, 0.05 ),
			'rays'          => array(
				'type'    => 'select',
				'label'   => __( 'Rays of light from above', 'fw' ),
				'desc'    => __( 'Slow bands of sunlight that fan down through the water from above the top of the scene.', 'fw' ),
				'value'   => 'design',
				'choices' => $design_choice + array(
					'yes' => __( 'On', 'fw' ),
					'no'  => __( 'Off', 'fw' ),
				),
			),
			'ray_power'     => $slider( __( 'Ray strength', 'fw' ), '', 1, 0, 2, 0.05 ),
			'glow'          => array(
				'type'    => 'select',
				'label'   => __( 'Glowing water', 'fw' ),
				'desc'    => __( 'For a night sea: crests of light roll in to the shore, and the pointer leaves glowing rings. Needs the Water surface with a Surface line (where the sea begins).', 'fw' ),
				'value'   => 'design',
				'choices' => $design_choice + array(
					'yes' => __( 'On', 'fw' ),
					'no'  => __( 'Off', 'fw' ),
				),
			),
			'glow_shore'    => array(
				'type'  => 'text',
				'label' => __( 'Shore line (% down the picture)', 'fw' ),
				'desc'  => __( 'Where the waves reach the sand, as a share of the picture\'s height from the top: the glow fades out below it. Empty = the design\'s shore (the bottom of the picture for your own).', 'fw' ),
				'value' => '',
			),
			'glow_power'    => $slider( __( 'Glow strength', 'fw' ), '', 1, 0, 2, 0.05 ),
			'glow_colour'   => array(
				'type'  => 'color-picker',
				'label' => __( 'Glow colour', 'fw' ),
				'value' => '#38e8ff',
			),
			'tint'          => array(
				'type'  => 'color-picker',
				'label' => __( 'Water tint', 'fw' ),
				'desc'  => __( 'Mixed lightly over the floor. Empty = the design\'s tint.', 'fw' ),
				'value' => '',
			),
		),
	),
	'tab_creatures' => array(
		'type'    => 'tab',
		'title'   => __( 'Creatures', 'fw' ),
		'options' => array(
			'creatures'   => array(
				'type'    => 'select',
				'label'   => __( 'Creatures', 'fw' ),
				'value'   => 'design',
				'choices' => $design_choice + array(
					'koi'       => __( 'Koi', 'fw' ),
					'shoal'     => __( 'A shoal of small fish', 'fw' ),
					'turtle'    => __( 'Sea turtles (seen from above)', 'fw' ),
					'jellyfish' => __( 'Jellyfish', 'fw' ),
					'manta'     => __( 'Manta rays', 'fw' ),
					'own'       => __( 'Your own creature (your picture, below)', 'fw' ),
					'none'      => __( 'None', 'fw' ),
				),
			),
			'count'       => $slider( __( 'How many', 'fw' ), __( 'Koi: the number of fish. The others: 5 = their usual number (about 70 fish in a shoal, 2 turtles, 7 jellyfish, 2 manta rays), 10 = twice as many. Phones show about half.', 'fw' ), 5, 1, 12, 1 ),
			'size'        => $slider( __( 'Size', 'fw' ), '', 1, 0.4, 2.5, 0.05 ),
			'speed'       => $slider( __( 'Speed', 'fw' ), '', 1, 0.2, 3, 0.05 ),
			'koi_colours' => array(
				'type'    => 'select',
				'label'   => __( 'Koi colours', 'fw' ),
				'value'   => 'mixed',
				'choices' => array(
					'mixed' => __( 'Mixed (orange, white, black, gold)', 'fw' ),
					'red'   => __( 'Red and white', 'fw' ),
					'gold'  => __( 'Gold', 'fw' ),
					'white' => __( 'White and black', 'fw' ),
				),
			),
			'koi_picture' => array(
				'type'        => 'upload',
				'label'       => __( 'Your own creature picture', 'fw' ),
				'desc'        => __( 'One creature seen from straight above (a fish, a turtle, a newt, a toy boat), cut out on a transparent background (PNG or WebP). It swims like the koi and bends along its body. Used by "Your own creature", and by Koi too (every fish then wears it). Empty = the koi pictures for the colours above.', 'fw' ),
				'images_only' => true,
			),
			'creature_head' => array(
				'type'    => 'select',
				'label'   => __( 'Its head points', 'fw' ),
				'desc'    => __( 'Which way the head points in your picture. Find it for me takes the long side of the creature as its body and the fuller end as its head (right for most fish); set it by hand if it swims backwards.', 'fw' ),
				'value'   => 'auto',
				'choices' => array(
					'auto'  => __( 'Find it for me', 'fw' ),
					'right' => __( 'Right', 'fw' ),
					'left'  => __( 'Left', 'fw' ),
					'up'    => __( 'Up', 'fw' ),
					'down'  => __( 'Down', 'fw' ),
				),
			),
			'creature_colour' => array(
				'type'  => 'color-picker',
				'label' => __( 'Colour', 'fw' ),
				'desc'  => __( 'For the shoal (the colour of their backs), the turtles (their shells), the jellyfish and the manta rays. Empty = their own colours.', 'fw' ),
				'value' => '',
			),
			'depth'       => $slider( __( 'Depth', 'fw' ), __( 'How deep they swim: deeper = paler, softer and further from their shadow.', 'fw' ), 0.4, 0, 1, 0.05 ),
			'shadow'      => $slider( __( 'Shadow strength', 'fw' ), '', 0.6, 0, 1, 0.05 ),
		),
	),
	'tab_floating' => array(
		'type'    => 'tab',
		'title'   => __( 'Floating', 'fw' ),
		'options' => array(
			'floaters'       => array(
				'type'    => 'select',
				'label'   => __( 'On the surface', 'fw' ),
				'value'   => 'design',
				'choices' => $design_choice + array(
					'lily_pads' => __( 'Lily pads', 'fw' ),
					'none'      => __( 'Nothing', 'fw' ),
				),
			),
			'floater_count'  => $slider( __( 'How many', 'fw' ), '', 7, 1, 16, 1 ),
			'floater_size'   => $slider( __( 'Size', 'fw' ), '', 1, 0.4, 2.5, 0.05 ),
			'flowers'        => $switch( __( 'Flowers', 'fw' ), __( 'A water lily on some of the pads.', 'fw' ), 'yes' ),
			'flower_colour'  => array(
				'type'  => 'color-picker',
				'label' => __( 'Flower colour', 'fw' ),
				'value' => '#f6b8cf',
			),
		),
	),
	'tab_falling'  => array(
		'type'    => 'tab',
		'title'   => __( 'Falling', 'fw' ),
		'options' => array(
			'falling'     => array(
				'type'    => 'select',
				'label'   => __( 'Falling', 'fw' ),
				'desc'    => __( 'Drawn in front of the scene. The pointer pushes snow, petals and leaves aside. Golden dots drift as dust, then gather into the picture set below, hold it and let go.', 'fw' ),
				'value'   => 'design',
				'choices' => $design_choice + array(
					'rain'   => __( 'Rain', 'fw' ),
					'snow'   => __( 'Snow', 'fw' ),
					'petals' => __( 'Petals', 'fw' ),
					'leaves'  => __( 'Autumn leaves', 'fw' ),
					'bubbles' => __( 'Bubbles (rising)', 'fw' ),
					'gold'    => __( 'Golden dots that gather into a picture', 'fw' ),
					'none'    => __( 'Nothing', 'fw' ),
				),
			),
			'fall_amount' => $slider( __( 'How much', 'fw' ), __( '1 = the design\'s amount. Phones show a little over half.', 'fw' ), 1, 0.2, 3, 0.05 ),
			'fall_size'   => $slider( __( 'Size', 'fw' ), '', 1, 0.4, 2.5, 0.05 ),
			'fall_speed'  => $slider( __( 'Speed', 'fw' ), '', 1, 0.2, 3, 0.05 ),
			'wind'        => $slider( __( 'Wind', 'fw' ), __( 'Leans the fall and the sway: below 0 to the left, above 0 to the right.', 'fw' ), 0.3, -1, 1, 0.05 ),
			'fall_colour' => array(
				'type'  => 'color-picker',
				'label' => __( 'Colour', 'fw' ),
				'desc'  => __( 'Of the rain, the petals or the leaves. Empty = their own colours (leaves in mixed autumn colours).', 'fw' ),
				'value' => '',
			),
			'fall_land'   => $switch( __( 'Land on the water', 'fw' ), __( 'On a scene with water, petals and leaves land on it with a small ring, float a while and fade.', 'fw' ), 'yes' ),
			'gold_picture' => array(
				'type'        => 'upload',
				'label'       => __( 'Golden dots: the picture they gather into', 'fw' ),
				'desc'        => __( 'A face, a logo or a shape, best on a see-through or black background. A light picture is drawn by its light (more dots where it is bright, so a face keeps its shading); a dark logo on a see-through background is drawn by its shape. Empty = the design\'s face.', 'fw' ),
				'images_only' => true,
			),
			'gold_cycle'   => array(
				'type'    => 'select',
				'label'   => __( 'Golden dots: how they gather', 'fw' ),
				'value'   => 'loop',
				'choices' => array(
					'loop' => __( 'Again and again (drift, gather, hold, let go)', 'fw' ),
					'once' => __( 'Once, then keep the picture', 'fw' ),
				),
			),
			'gold_read'    => array(
				'type'    => 'select',
				'label'   => __( 'Golden dots: read the picture by', 'fw' ),
				'value'   => 'auto',
				'choices' => array(
					'auto'  => __( 'Its look (decided for you)', 'fw' ),
					'light' => __( 'Its light (photos, faces)', 'fw' ),
					'shape' => __( 'Its shape (logos, any colour)', 'fw' ),
				),
			),
			'gold_x'       => $slider( __( 'Golden dots: picture across (%)', 'fw' ), __( 'Where the middle of the picture sits. On a narrow scene (a phone) it is centred.', 'fw' ), 62, 0, 100, 1 ),
			'gold_y'       => $slider( __( 'Golden dots: picture down (%)', 'fw' ), '', 50, 0, 100, 1 ),
			'gold_height'  => $slider( __( 'Golden dots: picture height (% of the scene)', 'fw' ), '', 86, 20, 100, 1 ),
		),
	),
	'tab_flying'   => array(
		'type'    => 'tab',
		'title'   => __( 'Flying', 'fw' ),
		'options' => array(
			'flying'     => array(
				'type'    => 'select',
				'label'   => __( 'Flying', 'fw' ),
				'desc'    => __( 'Drawn in front of the scene, with whatever swims or floats. Birds keep above the surface line; butterflies settle on the field below it now and then.', 'fw' ),
				'value'   => 'design',
				'choices' => $design_choice + array(
					'birds'       => __( 'A flock of birds', 'fw' ),
					'butterflies' => __( 'Butterflies', 'fw' ),
					'fireflies'   => __( 'Fireflies', 'fw' ),
					'glider'      => __( 'Your own creature (your picture, below)', 'fw' ),
					'none'        => __( 'Nothing', 'fw' ),
				),
			),
			'evening'    => array(
				'type'    => 'select',
				'label'   => __( 'Evening light', 'fw' ),
				'desc'    => __( 'Darkens what swims and floats, for a scene at dusk or at night, while what flies keeps its light (fireflies glow). Use it with a dark picture.', 'fw' ),
				'value'   => 'design',
				'choices' => $design_choice + array(
					'day'   => __( 'Day (as drawn)', 'fw' ),
					'dusk'  => __( 'Dusk', 'fw' ),
					'night' => __( 'Night', 'fw' ),
				),
			),
			'fly_count'  => $slider( __( 'How many', 'fw' ), __( '5 = the usual number (about 46 birds, 7 butterflies, 34 fireflies). Phones show about 60% as many birds and fireflies. Your own creature: 5 = three of them, 12 = seven.', 'fw' ), 5, 1, 12, 1 ),
			'fly_size'   => $slider( __( 'Size', 'fw' ), '', 1, 0.4, 2.5, 0.05 ),
			'fly_speed'  => $slider( __( 'Speed', 'fw' ), '', 1, 0.2, 3, 0.05 ),
			'fly_colour' => array(
				'type'  => 'color-picker',
				'label' => __( 'Colour', 'fw' ),
				'desc'  => __( 'Of the birds, the butterflies\' wings or the fireflies\' light. Empty = their own (dark birds, butterflies in mixed colours, yellow-green lights).', 'fw' ),
				'value' => '',
			),
			'fly_picture' => array(
				'type'        => 'upload',
				'label'       => __( 'Your own flying creature picture', 'fw' ),
				'desc'        => __( 'For "Your own creature": one creature seen from straight above or below with its wings spread (a gull, an eagle, a dragon, a kite), cut out on a transparent background. It flies over the scene, beats its wings, glides, banks into its turns and casts a shadow. Empty = a gull.', 'fw' ),
				'images_only' => true,
			),
			'fly_head'    => array(
				'type'    => 'select',
				'label'   => __( 'Its head points', 'fw' ),
				'desc'    => __( 'Which way the head points in your flying creature picture (most birds are photographed head up).', 'fw' ),
				'value'   => 'up',
				'choices' => array(
					'auto'  => __( 'Find it for me', 'fw' ),
					'right' => __( 'Right', 'fw' ),
					'left'  => __( 'Left', 'fw' ),
					'up'    => __( 'Up', 'fw' ),
					'down'  => __( 'Down', 'fw' ),
				),
			),
		),
	),
	'tab_pointer'  => array(
		'type'    => 'tab',
		'title'   => __( 'Pointer', 'fw' ),
		'options' => array(
			'ripples'  => $switch( __( 'Ripples', 'fw' ), __( 'The pointer (or a finger) leaves rings on the water, and they push the floating pads.', 'fw' ), 'yes' ),
			'reaction' => array(
				'type'    => 'select',
				'label'   => __( 'The creatures', 'fw' ),
				'value'   => 'flee',
				'choices' => array(
					'flee'   => __( 'Dart away from the pointer', 'fw' ),
					'follow' => __( 'Come to the pointer', 'fw' ),
					'ignore' => __( 'Ignore it', 'fw' ),
				),
			),
			'pebble'   => $switch( __( 'Drop a pebble on click', 'fw' ), __( 'A click or a tap drops a bigger ring that scatters the creatures.', 'fw' ), 'yes' ),
			'parallax' => $slider( __( 'Depth with the pointer', 'fw' ), __( 'The surface shifts a little against the floor as the pointer moves. 0 = off.', 'fw' ), 0.3, 0, 1, 0.05 ),
		),
	),
	'tab_perf'     => array(
		'type'    => 'tab',
		'title'   => __( 'Quality', 'fw' ),
		'options' => array(
			'quality' => array(
				'type'    => 'select',
				'label'   => __( 'Quality', 'fw' ),
				'desc'    => __( 'Auto = sharp on a strong computer, lighter on a phone or a weak device. The scene always stops when it is off screen.', 'fw' ),
				'value'   => 'auto',
				'choices' => array(
					'auto'   => __( 'Auto', 'fw' ),
					'high'   => __( 'High', 'fw' ),
					'medium' => __( 'Medium', 'fw' ),
					'low'    => __( 'Low', 'fw' ),
				),
			),
			'priority' => $switch( __( 'Load the picture first', 'fw' ), __( 'Yes when the scene is the first thing on the page (a hero): the picture then loads before anything else.', 'fw' ), 'yes' ),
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
