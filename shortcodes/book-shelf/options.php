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
	'tab_books'   => array(
		'type'    => 'tab',
		'title'   => __( 'Books', 'fw' ),
		'options' => array(
			'source'      => array(
				'type'    => 'select',
				'label'   => __( 'Shelves', 'fw' ),
				'desc'    => __( 'Each shelf is one Shop category (its name on the brass plate); its books are the products in it. The cover is the product picture, the author its short description, and the first line the first paragraph of its description.', 'fw' ),
				'value'   => 'category',
				'choices' => array(
					'category' => __( 'These categories, in this order', 'fw' ),
					'all'      => __( 'Every category with products', 'fw' ),
				),
			),
			'categories'  => array(
				'type'       => 'multi-select',
				'label'      => __( 'Categories', 'fw' ),
				'desc'       => __( 'One shelf each, top to bottom in this order.', 'fw' ),
				'population' => 'taxonomy',
				'source'     => 'fw_product_cat',
				'value'      => array(),
			),
			'shelves'     => $slider( __( 'At most this many shelves', 'fw' ), '', 4, 1, 12, 1 ),
			'per_shelf'   => $slider( __( 'Books per shelf', 'fw' ), __( 'At most. A shelf with more scrolls sideways.', 'fw' ), 12, 2, 30, 1 ),
			'orderby'     => array(
				'type'    => 'select',
				'label'   => __( 'Order on a shelf', 'fw' ),
				'value'   => 'menu',
				'choices' => array(
					'menu'       => __( 'Your own order (Shop > Products)', 'fw' ),
					'date'       => __( 'Newest first', 'fw' ),
					'title'      => __( 'Title', 'fw' ),
					'price'      => __( 'Price, lowest first', 'fw' ),
					'price-desc' => __( 'Price, highest first', 'fw' ),
				),
			),
		),
	),
	'tab_case'    => array(
		'type'    => 'tab',
		'title'   => __( 'Bookcase', 'fw' ),
		'options' => array(
			'look'      => array(
				'type'    => 'select',
				'label'   => __( 'Bookcase', 'fw' ),
				'value'   => 'painted',
				'choices' => array(
					'painted' => __( 'Painted off-white (cornice, panelled sides, plinth)', 'fw' ),
					'walnut'  => __( 'Walnut', 'fw' ),
					'black'   => __( 'Black', 'fw' ),
				),
			),
			'labels'    => $switch( __( 'Shelf labels', 'fw' ), __( 'A brass plate with the category name on each shelf.', 'fw' ), 'yes' ),
			'lights'    => $switch( __( 'Picture lights', 'fw' ), __( 'Three brass lamps along the top, with a warm glow.', 'fw' ), 'yes' ),
			'radius'    => $slider( __( 'Corner rounding', 'fw' ), __( 'Rounds the bookcase\'s corners, in pixels. 0 = square, for a case that runs to the screen edges.', 'fw' ), 14, 0, 40, 1 ),
			'across'    => $slider( __( 'Books across', 'fw' ), __( 'How many books fill the width; the books are sized to fit (on phones they keep a set size and the shelf scrolls sideways).', 'fw' ), 12, 5, 18, 1 ),
			'angle_min' => $slider( __( 'Turn, least', 'fw' ), __( 'Degrees each book is turned to show its spine. Every book gets its own turn between the two.', 'fw' ), 36, 10, 60, 1 ),
			'angle_max' => $slider( __( 'Turn, most', 'fw' ), '', 46, 10, 60, 1 ),
			'spine'     => $colour( __( 'Spine colour', 'fw' ), __( 'Each spine takes its colour from the cover\'s left edge. This colour is used when it cannot (empty = a dark green).', 'fw' ) ),
			'entrance'  => $switch( __( 'Books rise in', 'fw' ), __( 'Each shelf\'s books rise into place the first time it comes into view.', 'fw' ), 'yes' ),
		),
	),
	'tab_pile'    => array(
		'type'    => 'tab',
		'title'   => __( 'The pile', 'fw' ),
		'options' => array(
			'pile'        => $switch( __( 'The pile', 'fw' ), __( 'A small tray fixed at the bottom right (a bar along the bottom on phones) where the added books stack up, with the count, the total and a link to the cart. Off = the + still adds to the cart.', 'fw' ), 'yes' ),
			'pile_show'   => array(
				'type'    => 'select',
				'label'   => __( 'Show the pile', 'fw' ),
				'value'   => 'first',
				'choices' => array(
					'first'  => __( 'From the first book added (it slides in)', 'fw' ),
					'always' => __( 'Always, waiting with its "empty" words', 'fw' ),
				),
			),
			'pile_title'  => $text( __( 'Pile name', 'fw' ), __( 'Read out to screen readers. Empty = "Your pile".', 'fw' ) ),
			'pile_empty'  => $text( __( 'Empty pile', 'fw' ), __( 'When the pile shows always. Empty = "Your pile starts here".', 'fw' ) ),
			'pile_hint'   => $text( __( 'Hint under it', 'fw' ), __( 'Before the first book. Empty = "Tap + on any book".', 'fw' ) ),
			'pile_link'   => $text( __( 'Cart link', 'fw' ), __( 'Empty = "View pile".', 'fw' ) ),
			'pile_note'   => $text( __( 'Words after the total', 'fw' ), __( 'On wide screens, e.g. "kept at the counter or posted". Empty = none.', 'fw' ) ),
			'open'        => $switch( __( 'Open to the first line', 'fw' ), __( 'Before it goes on the pile, the book swings open for a second to its first line.', 'fw' ), 'yes' ),
			'first_label' => $text( __( 'First page heading', 'fw' ), __( 'Empty = "Chapter one".', 'fw' ) ),
			'bookplate'   => $text( __( 'Bookplate', 'fw' ), __( 'The label inside the cover. Empty = the site name.', 'fw' ) ),
			'bookplate_2' => $text( __( 'Bookplate, small line', 'fw' ), __( 'Under it, e.g. "Booksellers". Empty = none.', 'fw' ) ),
		),
	),
);
