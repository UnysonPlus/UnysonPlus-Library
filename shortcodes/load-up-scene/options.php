<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

$slider = function ( $label, $desc, $value, $min, $max, $step ) {
	return array( 'type' => 'slider', 'label' => $label, 'desc' => $desc, 'value' => $value, 'properties' => array( 'min' => $min, 'max' => $max, 'step' => $step ) );
};
$text = function ( $label, $desc, $value, $type = 'text' ) {
	return array( 'type' => $type, 'label' => $label, 'desc' => $desc, 'value' => $value );
};
$color = function ( $label, $desc ) {
	return sc_color_field_compact( array( 'label' => $label, 'desc' => $desc, 'kind' => 'bg' ) );
};
$thing = function ( $name, $price, $model ) {
	return array( 'name' => $name, 'price' => $price, 'model' => $model, 'file' => array(), 'height' => '', 'place' => '', 'place_phone' => '' );
};

$options = array(
	'tab_things' => array(
		'type'    => 'tab',
		'title'   => __( 'Things', 'fw' ),
		'options' => array(
			'group_things' => array(
				'type'    => 'group',
				'options' => array(
					'things' => array(
						'type'          => 'addable-popup',
						'label'         => __( 'Things on the driveway', 'fw' ),
						'desc'          => __( 'The order is the order in which the trailer fills while visitors scroll. Between 5 and 15 works best.', 'fw' ),
						'template'      => '{{- name }}: {{- price }}',
						'size'          => 'small',
						'value'         => array(
							$thing( __( 'Sofa', 'fw' ), '75', 'sofa' ),
							$thing( __( 'Old TV', 'fw' ), '30', 'tv' ),
							$thing( __( 'Mattress', 'fw' ), '50', 'mattress' ),
							$thing( __( 'Cabinet', 'fw' ), '45', 'cabinet' ),
							$thing( __( 'Boxes', 'fw' ), '25', 'boxes' ),
							$thing( __( 'Fridge', 'fw' ), '70', 'fridge' ),
							$thing( __( 'Stove', 'fw' ), '50', 'stove' ),
							$thing( __( 'Washing machine', 'fw' ), '50', 'washer' ),
							$thing( __( 'Bookshelf', 'fw' ), '40', 'bookshelf' ),
							$thing( __( 'Armchair', 'fw' ), '35', 'armchair' ),
							$thing( __( 'Trash bags', 'fw' ), '25', 'bags' ),
							$thing( __( 'Three tires', 'fw' ), '30', 'tyres' ),
							$thing( __( 'Plastic chair', 'fw' ), '10', 'chair' ),
						),
						'popup-options' => array(
							'name'        => $text( __( 'Name', 'fw' ), '', '' ),
							'price'       => $text( __( 'Price', 'fw' ), __( 'A number, without the currency.', 'fw' ), '' ),
							'model'       => array(
								'type'    => 'select',
								'label'   => __( 'Model', 'fw' ),
								'value'   => 'boxes',
								'choices' => array(
									'sofa'      => __( 'Sofa', 'fw' ),
									'armchair'  => __( 'Armchair', 'fw' ),
									'chair'     => __( 'Plastic chair', 'fw' ),
									'mattress'  => __( 'Mattress', 'fw' ),
									'cabinet'   => __( 'Cabinet', 'fw' ),
									'bookshelf' => __( 'Bookshelf', 'fw' ),
									'fridge'    => __( 'Fridge', 'fw' ),
									'stove'     => __( 'Stove', 'fw' ),
									'washer'    => __( 'Washing machine', 'fw' ),
									'tv'        => __( 'TV', 'fw' ),
									'boxes'     => __( 'Boxes', 'fw' ),
									'bags'      => __( 'Trash bags', 'fw' ),
									'tyres'     => __( 'Tires', 'fw' ),
									'own'       => __( 'My own model (below)', 'fw' ),
								),
							),
							'file'        => array(
								'type'        => 'upload',
								'images_only' => false,
								'files_ext'   => array( 'glb' ),
								'label'       => __( 'My own model', 'fw' ),
								'desc'        => __( 'A .glb file, best under 500 KB. It is made smaller when it would not fit in the trailer (3.4 × 1.4 m).', 'fw' ),
							),
							'height'      => $text( __( 'Its height in metres', 'fw' ), __( 'For your own model. Empty = as it was made.', 'fw' ), '' ),
							'place'       => $text( __( 'Place on the driveway', 'fw' ), __( 'Three numbers: metres to the right (about -6 to 2), metres forward (about -4.5 to 0.5) and the turn in degrees, for example -3.1, -2.3, 5. Empty = placed for you.', 'fw' ), '' ),
							'place_phone' => $text( __( 'Place on phones', 'fw' ), __( 'The same three numbers (about -2.7 to 2.8, and -4.5 to 1). Empty = placed for you.', 'fw' ), '' ),
						),
					),
				),
			),
			'group_price'  => array(
				'type'    => 'group',
				'options' => array(
					'base'         => $text( __( 'Starting price', 'fw' ), __( 'Added once, as soon as one thing is picked.', 'fw' ), '60' ),
					'currency'     => $text( __( 'Currency sign', 'fw' ), '', '$' ),
					'currency_pos' => array(
						'type'    => 'select',
						'label'   => __( 'The sign goes', 'fw' ),
						'value'   => 'before',
						'choices' => array( 'before' => __( 'In front: $60', 'fw' ), 'after' => __( 'Behind: 60 €', 'fw' ) ),
					),
				),
			),
		),
	),
	'tab_sections' => array(
		'type'    => 'tab',
		'title'   => __( 'Sections', 'fw' ),
		'options' => array(
			'group_sections' => array(
				'type'    => 'group',
				'options' => array(
					'grab_section'  => $text( __( 'The driveway', 'fw' ), __( 'The CSS ID of the section where visitors pick things up and throw them. Make it one screen high, at the top of the page. Every section in this tab may stay empty (that part is left out) and must have no background of its own; put its content in one Flexbox.', 'fw' ), '' ),
					'climb_section' => $text( __( 'The price climbs', 'fw' ), __( 'The CSS ID of the section in which scrolling loads everything that is left, right after the driveway.', 'fw' ), '' ),
					'climb_length'  => $slider( __( 'Its length (screens)', 'fw' ), '', 4.3, 2, 10, 0.1 ),
					'drive_section' => $text( __( 'The drive', 'fw' ), __( 'The CSS ID of the section in which the truck drives past your towns, right after the climb.', 'fw' ), '' ),
					'drive_length'  => $slider( __( 'Its length (screens)', 'fw' ), '', 6.2, 2, 15, 0.1 ),
					'end_section'   => $text( __( 'The empty driveway', 'fw' ), __( 'The CSS ID of the last section, seen from above, with the painted words. Put ordinary sections with a background between the drive and this one: the picture changes place behind them.', 'fw' ), '' ),
					'end_length'    => $slider( __( 'Its length (screens)', 'fw' ), '', 2.8, 1.5, 8, 0.1 ),
				),
			),
		),
	),
	'tab_words' => array(
		'type'    => 'tab',
		'title'   => __( 'Words', 'fw' ),
		'options' => array(
			'group_words_list' => array(
				'type'    => 'group',
				'options' => array(
					'help'       => array( 'type' => 'html-full', 'label' => false, 'html' => '<p style="max-width:46em">' . esc_html__( 'Type these anywhere on the page and they follow the visitor: {total} the price, {things} what was picked, {last thing} the last one loaded, {load} how full the trailer is. Links to #load-all and #load-none take everything or put it all back. The CSS classes upw-when-picked and upw-when-empty show something only once a thing is picked, or only before.', 'fw' ) . '</p>' ),
					'text_none'  => $text( __( '{things}: nothing picked', 'fw' ), '', __( 'Nothing picked yet. Start with the sofa.', 'fw' ) ),
					'text_some'  => $text( __( '{things}: some', 'fw' ), __( '{list} is the list of names.', 'fw' ), __( '{list}, hauled today.', 'fw' ) ),
					'text_every' => $text( __( '{things}: everything', 'fw' ), '', __( 'The whole lot, in one trip.', 'fw' ) ),
				),
			),
			'group_words_load' => array(
				'type'    => 'group',
				'options' => array(
					'text_load0' => $text( __( '{load}: empty', 'fw' ), '', __( 'An empty trailer', 'fw' ) ),
					'text_load1' => $text( __( '{load}: a little', 'fw' ), '', __( 'A few things', 'fw' ) ),
					'text_load2' => $text( __( '{load}: about half', 'fw' ), '', __( 'About half a trailer', 'fw' ) ),
					'text_load3' => $text( __( '{load}: full', 'fw' ), '', __( 'Right to the top', 'fw' ) ),
				),
			),
			'group_words_last' => array(
				'type'    => 'group',
				'options' => array(
					'text_last0'  => $text( __( '{last thing}: before loading', 'fw' ), '', __( 'Keep scrolling to load it', 'fw' ) ),
					'text_picked' => $text( __( '{last thing}: some already picked', 'fw' ), '', __( 'What you picked. Keep scrolling to load the rest', 'fw' ) ),
					'text_all'    => $text( __( '{last thing}: everything already picked', 'fw' ), '', __( 'Everything you picked, in one trip', 'fw' ) ),
				),
			),
		),
	),
	'tab_look' => array(
		'type'    => 'tab',
		'title'   => __( 'Look', 'fw' ),
		'options' => array(
			'group_signs' => array(
				'type'    => 'group',
				'options' => array(
					'towns'      => $text( __( 'Towns on the way', 'fw' ), __( 'One per line. Each becomes a sign of large solid letters in the font of your headings, and the street grows with the list. Also read by search engines.', 'fw' ), '', 'textarea' ),
					'paint'      => $text( __( 'Words painted on the last driveway', 'fw' ), __( 'For example your phone number. One or two lines; a single line is split in two on phones.', 'fw' ), '', 'textarea' ),
					'door_text'  => $text( __( 'Name on the truck\'s door', 'fw' ), __( 'One or two lines.', 'fw' ), '', 'textarea' ),
					'door_image' => array( 'type' => 'upload', 'label' => __( 'Or a logo on the door', 'fw' ), 'desc' => __( 'A see-through PNG, WebP or SVG. The door is white.', 'fw' ) ),
				),
			),
			'group_colors' => array(
				'type'    => 'group',
				'options' => array(
					'color_wall'    => $color( __( 'House wall', 'fw' ), __( 'Also behind the page while the scene loads, so keep the words on it readable.', 'fw' ) ),
					'color_door'    => $color( __( 'Garage door', 'fw' ), '' ),
					'color_trailer' => $color( __( 'Trailer', 'fw' ), '' ),
					'color_stripe'  => $color( __( 'Stripe on the truck', 'fw' ), '' ),
					'color_sky'     => $color( __( 'Sky', 'fw' ), '' ),
				),
			),
			'group_open'   => array(
				'type'    => 'group',
				'options' => array(
					'start'   => array(
						'type'    => 'select',
						'label'   => __( 'The 3D starts', 'fw' ),
						'desc'    => __( 'Waiting gives the page a much better speed score: visitors first see the still picture below, and the scene takes its place when they move, tap or scroll. The opening is not played then. If you changed the colours or the things, add still pictures that match.', 'fw' ),
						'value'   => 'load',
						'choices' => array( 'load' => __( 'Right away', 'fw' ), 'action' => __( 'When the visitor first moves, taps or scrolls', 'fw' ) ),
					),
					'opening' => array(
						'type'         => 'switch',
						'label'        => __( 'Opening', 'fw' ),
						'desc'         => __( 'When the page opens, the garage door rolls up, everything tumbles out and the trailer backs in.', 'fw' ),
						'value'        => 'yes',
						'left-choice'  => array( 'value' => 'no', 'label' => __( 'No', 'fw' ) ),
						'right-choice' => array( 'value' => 'yes', 'label' => __( 'Yes', 'fw' ) ),
					),
				),
			),
			'group_still'  => array(
				'type'    => 'group',
				'options' => array(
					'poster'       => array( 'type' => 'upload', 'label' => __( 'Still picture', 'fw' ), 'desc' => __( 'Shown where 3D cannot run, while you edit, and before the scene when it waits for the visitor. Best 1920 × 2133. Empty = a supplied one, with no name on it.', 'fw' ) ),
					'poster_phone' => array( 'type' => 'upload', 'label' => __( 'Still picture for phones', 'fw' ), 'desc' => __( 'Best 900 × 2250. Empty = the picture above, or the supplied one.', 'fw' ) ),
				),
			),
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
