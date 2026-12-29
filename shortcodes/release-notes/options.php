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
$entry = function ( $version, $date, $tag, $title, $text ) {
	return array( 'version' => $version, 'date' => $date, 'tag' => $tag, 'title' => $title, 'text' => $text, 'url' => '', 'new_tab' => 'no' );
};

$options = array(
	'tab_releases' => array(
		'type'    => 'tab',
		'title'   => __( 'Releases', 'fw' ),
		'options' => array(
			'heading'   => $text( __( 'Heading', 'fw' ), __( 'Above the list. Empty = none.', 'fw' ), __( 'What’s new', 'fw' ) ),
			'entries'   => array(
				'type'            => 'addable-popup',
				'label'           => __( 'Releases', 'fw' ),
				'desc'            => __( 'Newest first. The first one is the one that slides in.', 'fw' ),
				'popup-title'     => __( 'Add / Edit Release', 'fw' ),
				'size'            => 'small',
				'add-button-text' => __( 'Add release', 'fw' ),
				'template'        => '{{- version || "" }} {{- title || "Release" }}',
				'value'           => array(
					$entry( '2.4', '30 Dec 2026', 'new', 'Shared dashboards', 'Send a live dashboard to anyone with a link; it updates as your numbers do.' ),
					$entry( '2.3.2', '18 Dec 2026', 'improved', 'Faster exports', 'Large CSV exports now finish in a few seconds instead of a minute.' ),
					$entry( '2.3.1', '9 Dec 2026', 'fixed', 'Time zones in reports', 'Weekly reports now start on your own Monday, wherever you are.' ),
					$entry( '2.3', '1 Dec 2026', 'new', 'Dark mode', 'A dark theme for the whole app, which follows your system setting.' ),
					$entry( '2.2.4', '20 Nov 2026', 'security', 'Two-step sign-in for teams', 'Admins can require two-step sign-in for everyone on the team.' ),
				),
				'popup-options'   => array(
					'version' => $text( __( 'Version', 'fw' ), __( 'Shown as written, such as 2.4 or v2.4.0.', 'fw' ) ),
					'date'    => $text( __( 'Date', 'fw' ), __( 'Shown as written, such as 30 Dec 2026 or 2 days ago.', 'fw' ) ),
					'tag'     => $select(
						__( 'Tag', 'fw' ),
						'',
						'new',
						array(
							'new'      => __( 'New', 'fw' ),
							'improved' => __( 'Improved', 'fw' ),
							'fixed'    => __( 'Fixed', 'fw' ),
							'security' => __( 'Security', 'fw' ),
							'none'     => __( 'None', 'fw' ),
						)
					),
					'title'   => $text( __( 'Title', 'fw' ), '', __( 'Release', 'fw' ) ),
					'text'    => array( 'type' => 'textarea', 'label' => __( 'Text', 'fw' ), 'desc' => __( 'One or two sentences. Empty = the title alone.', 'fw' ), 'value' => '' ),
					'url'     => $text( __( 'Link', 'fw' ), __( 'Optional: the changelog or blog post for this release.', 'fw' ) ),
					'new_tab' => $switch( __( 'Open in a new tab', 'fw' ), '', 'no' ),
				),
			),
			'count'     => $slider( __( 'Releases shown', 'fw' ), __( 'The newest this many; the rest are left out.', 'fw' ), 4, 2, 10, 1 ),
			'all_label' => $text( __( 'Link under the list', 'fw' ), __( 'Such as "All releases". Empty = no link.', 'fw' ), __( 'All releases', 'fw' ) ),
			'all_url'   => $text( __( 'Its address', 'fw' ), __( 'Your full changelog.', 'fw' ) ),
		),
	),
	'tab_look'     => array(
		'type'    => 'tab',
		'title'   => __( 'Look & motion', 'fw' ),
		'options' => array(
			'style'    => $select( __( 'Style', 'fw' ), __( 'Timeline: dots on a line. Cards: each release in its own card. Compact: one line each, with the text left out.', 'fw' ), 'timeline', array( 'timeline' => __( 'Timeline', 'fw' ), 'cards' => __( 'Cards', 'fw' ), 'compact' => __( 'Compact', 'fw' ) ) ),
			'width'    => $slider( __( 'Width (px)', 'fw' ), __( 'The most it grows to; it shrinks to fit the column.', 'fw' ), 560, 280, 900, 10 ),
			'slide'    => $switch( __( 'Newest slides in', 'fw' ), __( 'When the list comes into view, the newest release slides in at the top and pushes the others down.', 'fw' ), 'yes' ),
			'live'     => $switch( __( 'Pulsing dot on the newest', 'fw' ), '', 'yes' ),
			'accent'   => $colour( __( 'Accent', 'fw' ), __( 'The New tag, the line, the dot and the links.', 'fw' ), '#2563eb' ),
			'card_bg'  => $colour( __( 'Card background', 'fw' ), __( 'Cards style only.', 'fw' ), '#ffffff' ),
			'text'     => $colour( __( 'Text', 'fw' ), __( 'Empty = the page’s text colour.', 'fw' ) ),
		),
	),
);
