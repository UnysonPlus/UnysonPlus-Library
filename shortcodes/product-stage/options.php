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
$colour = function ( $label, $desc, $value ) {
	return array( 'type' => 'color-picker', 'label' => $label, 'desc' => $desc, 'value' => $value );
};
$pic = function ( $label, $desc ) {
	return array( 'type' => 'upload', 'label' => $label, 'desc' => $desc, 'images_only' => true );
};
$styles = function_exists( 'sc_get_button_style_choices' ) ? sc_get_button_style_choices() + sc_get_button_style_choices( true ) : array( '' => __( 'Default', 'fw' ) );
$sizes  = function_exists( 'sc_get_button_size_choices' ) ? sc_get_button_size_choices() : array( '' => __( 'Normal', 'fw' ) );

$options = array(
	'tab_products' => array(
		'type'    => 'tab',
		'title'   => __( 'Products', 'fw' ),
		'options' => array(
			'items'    => array(
				'type'            => 'addable-popup',
				'label'           => __( 'Products', 'fw' ),
				'desc'            => __( 'One pick each, in this order. Two to six read best. The first one is what the page opens with.', 'fw' ),
				'popup-title'     => __( 'Add / Edit Product', 'fw' ),
				'size'            => 'large',
				'add-button-text' => __( 'Add product', 'fw' ),
				'template'        => '{{- name || "Product" }} {{- name_2 }}',
				'value'           => array(),
				'popup-options'   => array(
					'image'      => $pic( __( 'Product picture', 'fw' ), __( 'The product alone, cut out on a transparent background (PNG or WebP): a bottle, a perfume, a sneaker, a candle, a tub of ice cream. All your products the same way up and about the same framing.', 'fw' ) ),
					'alt'        => array( 'type' => 'text', 'label' => __( 'Alt text', 'fw' ), 'desc' => __( 'Empty = its alt text from the Media Library.', 'fw' ) ),
					'shop'       => array( 'type' => 'text', 'label' => __( 'Shop product', 'fw' ), 'desc' => __( 'Optional. The SKU of the size or variant to sell (the button then adds it to the cart), or the product\'s id. A SKU still finds it after the page is imported into another site. Its price shows when the price below is empty.', 'fw' ) ),
					'overline'   => array( 'type' => 'text', 'label' => __( 'Overline', 'fw' ), 'desc' => __( 'The small line above the name. Empty = the one on the Layout tab.', 'fw' ) ),
					'name'       => array( 'type' => 'text', 'label' => __( 'Name', 'fw' ) ),
					'name_2'     => array( 'type' => 'text', 'label' => __( 'Second line of the name', 'fw' ), 'desc' => __( 'Optional. Shown in italic under the name, such as "& Carrot".', 'fw' ) ),
					'pick_label' => array( 'type' => 'text', 'label' => __( 'Pick words', 'fw' ), 'desc' => __( 'On its pick. Empty = the name and the second line.', 'fw' ) ),
					'pick_note'  => array( 'type' => 'text', 'label' => __( 'Pick note', 'fw' ), 'desc' => __( 'The small line on its pick, such as "250 ml". Empty = the price.', 'fw' ) ),
					'text'       => array( 'type' => 'textarea', 'label' => __( 'Text', 'fw' ) ),
					'price'      => array( 'type' => 'text', 'label' => __( 'Price', 'fw' ), 'desc' => __( 'As it should read, such as "£4.80". Empty = the Shop product\'s price, or no price.', 'fw' ) ),
					'btn_text'   => array( 'type' => 'text', 'label' => __( 'Button words', 'fw' ), 'desc' => __( 'Empty = "Add to cart" for a Shop product, else no button.', 'fw' ) ),
					'btn_link'   => array( 'type' => 'text', 'label' => __( 'Button link', 'fw' ), 'desc' => __( 'For a product not sold through the Shop: its page, or #id for a part of this page. With a Shop product, empty = add it to the cart.', 'fw' ) ),
					'colour'     => $colour( __( 'Colour', 'fw' ), __( 'The glow behind the product and its pick. Take it from the product (the juice, the bottle, the box).', 'fw' ), '#e2621b' ),
					'deep'       => $colour( __( 'Deep colour', 'fw' ), __( 'A dark shade of the colour, for the edge of the glow. Empty = made from the colour.', 'fw' ), '' ),
					'word'       => array( 'type' => 'text', 'label' => __( 'Word behind it', 'fw' ), 'desc' => __( 'The huge faint word that slides behind the product. Empty = the name.', 'fw' ) ),
					'garnish_1'  => $pic( __( 'Garnish 1', 'fw' ), __( 'Up to four small cut-outs that float round the product: what it is made of (fruit, flowers, leaves, beans), or anything that belongs with it. Each is used in two places.', 'fw' ) ),
					'garnish_2'  => $pic( __( 'Garnish 2', 'fw' ), '' ),
					'garnish_3'  => $pic( __( 'Garnish 3', 'fw' ), '' ),
					'garnish_4'  => $pic( __( 'Garnish 4', 'fw' ), '' ),
				),
			),
			'overline' => array( 'type' => 'text', 'label' => __( 'Overline', 'fw' ), 'desc' => __( 'Above every product\'s name, unless the product has its own. Empty = none.', 'fw' ) ),
			'name_tag' => array(
				'type'    => 'select',
				'label'   => __( 'The name is', 'fw' ),
				'desc'    => __( 'Choose H1 when this opens the page.', 'fw' ),
				'value'   => 'h1',
				'choices' => array( 'h1' => 'H1', 'h2' => 'H2', 'h3' => 'H3', 'p' => __( 'Plain text', 'fw' ) ),
			),
			'more_text' => array( 'type' => 'text', 'label' => __( 'Link under the words', 'fw' ), 'desc' => __( 'Optional, such as "See all juices". The same for every product.', 'fw' ) ),
			'more_link' => array( 'type' => 'text', 'label' => __( 'Its link', 'fw' ), 'desc' => __( 'An address, or #id for a part of this page.', 'fw' ) ),
			'picks_label' => array( 'type' => 'text', 'label' => __( 'What the picks are called', 'fw' ), 'desc' => __( 'For screen readers, such as "Choose a juice". Empty = "Choose a product".', 'fw' ) ),
		),
	),
	'tab_layout'   => array(
		'type'    => 'tab',
		'title'   => __( 'Layout', 'fw' ),
		'options' => array(
			'layout'      => array(
				'type'    => 'select',
				'label'   => __( 'Picks', 'fw' ),
				'desc'    => __( 'Where the picks sit on a wide screen. On phones: the product, then a row of picks, then the words.', 'fw' ),
				'value'   => 'right',
				'choices' => array(
					'right' => __( 'Words left, product in the middle, picks right', 'fw' ),
					'left'  => __( 'Picks left, product in the middle, words right', 'fw' ),
					'under' => __( 'Words left, product right, picks in a row under them', 'fw' ),
				),
			),
			'height'      => array(
				'type'    => 'select',
				'label'   => __( 'Height', 'fw' ),
				'value'   => 'screen',
				'choices' => array(
					'screen' => __( 'The height of the screen', 'fw' ),
					'auto'   => __( 'As tall as it needs', 'fw' ),
				),
			),
			'top'         => $slider( __( 'Room at the top', 'fw' ), __( 'For a header that floats over the page, in pixels.', 'fw' ), 100, 0, 200, 4 ),
			'size'        => $slider( __( 'Product size', 'fw' ), __( 'Its height, in % of the screen\'s height.', 'fw' ), 76, 40, 90, 1 ),
			'label_text'  => array( 'type' => 'text', 'label' => __( 'Words on the product', 'fw' ), 'desc' => __( 'Optional: a name printed over a blank label on every product picture, such as your brand. A small "No. 1, No. 2…" goes under it.', 'fw' ) ),
			'label_y'     => $slider( __( 'Where the label is', 'fw' ), __( 'Its middle, in % from the top of the picture.', 'fw' ), 55, 5, 95, 0.5 ),
			'counter'     => $switch( __( 'Counter', 'fw' ), __( '"01 / 04" in the bottom corner.', 'fw' ), 'yes' ),
			'button_style' => array(
				'type'         => 'button-style-picker',
				'label'        => __( 'Button style', 'fw' ),
				'desc'         => __( 'From Theme Settings → General → Buttons. Empty = a light pill that takes the product\'s colour on hover.', 'fw' ),
				'choices'      => array( '' => __( 'The stage\'s own', 'fw' ) ) + $styles,
				'value'        => '',
				'allow_none'   => true,
				'preview_text' => __( 'Button', 'fw' ),
			),
			'button_size'  => array(
				'type'         => 'button-style-picker',
				'label'        => __( 'Button size', 'fw' ),
				'choices'      => $sizes,
				'preview_text' => __( 'Button', 'fw' ),
				'preview_base' => 'btn btn-primary',
			),
		),
	),
	'tab_motion'   => array(
		'type'    => 'tab',
		'title'   => __( 'Motion', 'fw' ),
		'options' => array(
			'auto'     => $slider( __( 'Next product every', 'fw' ), __( 'Seconds. 0 = only when a pick is chosen. A bar fills on the chosen pick; it stops for good once the visitor picks one, and waits while the stage is off screen.', 'fw' ), 7, 0, 20, 1 ),
			'slots'    => array(
				'type'    => 'select',
				'label'   => __( 'Garnish', 'fw' ),
				'value'   => 'around',
				'choices' => array(
					'around' => __( 'Eight round the product', 'fw' ),
					'few'    => __( 'Four, a lighter touch', 'fw' ),
					'custom' => __( 'My own places (below)', 'fw' ),
					'none'   => __( 'None', 'fw' ),
				),
			),
			'slots_custom' => array(
				'type'  => 'textarea',
				'label' => __( 'My own places', 'fw' ),
				'desc'  => __( 'One per line, up to eight: <code>across, down, size, garnish, depth, front, blur</code>, measured in product heights from its middle. Such as <code>-0.44, -0.30, 0.21, 1, 0.9</code>. Across and down: -1 to 1; size 0.05 to 0.4; garnish 1 to 4; depth 0 to 1 (how much it follows the pointer); front 1 = in front of the product; blur 1 = soft, as if far away.', 'fw' ),
				'value' => '',
			),
			'garnish_size' => $slider( __( 'Garnish size', 'fw' ), __( 'In % of its size in the places above.', 'fw' ), 100, 50, 150, 5 ),
			'drift'    => $switch( __( 'Garnish follows the pointer', 'fw' ), __( 'Each piece by its depth, and the product leans a little.', 'fw' ), 'yes' ),
			'bob'      => $switch( __( 'Garnish floats', 'fw' ), __( 'A slow bob and turn.', 'fw' ), 'yes' ),
			'word_on'  => $switch( __( 'Word behind the product', 'fw' ), '', 'yes' ),
			'word_speed' => $slider( __( 'How fast the word slides', 'fw' ), __( 'Seconds for one pass. 0 = it stands still.', 'fw' ), 40, 0, 120, 5 ),
			'word_font' => array(
				'type'    => 'select',
				'label'   => __( 'The word\'s font', 'fw' ),
				'value'   => 'heading',
				'choices' => array(
					'heading' => __( 'The name\'s font, in italic', 'fw' ),
					'serif'   => __( 'A serif, in italic', 'fw' ),
					'same'    => __( 'The name\'s font, upright', 'fw' ),
				),
			),
			'accent'   => $switch( __( 'The page takes the product\'s colour', 'fw' ), __( 'Sets --stage-tint and --stage-tint-deep on the page, so headings, links and buttons elsewhere can follow the chosen product (use var(--stage-tint) in Custom CSS or a preset).', 'fw' ), 'no' ),
			'entrance' => $switch( __( 'Entrance', 'fw' ), __( 'The words, the product and the picks rise in as the page opens.', 'fw' ), 'yes' ),
		),
	),
	'tab_colours'  => array(
		'type'    => 'tab',
		'title'   => __( 'Colours', 'fw' ),
		'options' => array(
			'bg'        => $colour( __( 'Background', 'fw' ), __( 'Behind the glow. A dark one makes the product shine.', 'fw' ), '#14100d' ),
			'ink'       => $colour( __( 'Text', 'fw' ), '', '#f4ecdd' ),
			'glow'      => $slider( __( 'Glow strength', 'fw' ), __( 'In %.', 'fw' ), 55, 0, 100, 5 ),
			'word_alpha' => $slider( __( 'How faint the word is', 'fw' ), __( 'In %: 7 is a whisper, 20 is plain to see.', 'fw' ), 7.5, 2, 30, 0.5 ),
		),
	),
	'tab_advanced' => array(
		'type'    => 'tab',
		'title'   => __( 'Advanced', 'fw' ),
		'options' => array(
			'advanced_settings' => array(
				'type'    => 'group',
				'options' => function_exists( 'sc_get_advanced_tab' ) ? sc_get_advanced_tab() : array(),
			),
		),
	),
);
