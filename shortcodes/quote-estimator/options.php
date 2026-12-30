<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Quote Estimator options.
 *
 * A price is   service base  +  service price per unit × size  +  each ticked extra (× size when it is per unit),
 * worked out twice, once with the "from" prices and once with the "to" prices, so the visitor sees a range. An empty
 * "to" means the same as "from", and when the two totals match a single price is shown.
 */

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
$short = function ( $label, $desc = '', $value = '' ) {
	return array( 'type' => 'short-text', 'label' => $label, 'desc' => $desc, 'value' => (string) $value );
};
$select = function ( $label, $desc, $value, $choices ) {
	return array( 'type' => 'select', 'label' => $label, 'desc' => $desc, 'value' => $value, 'choices' => $choices );
};

$service = function ( $name, $text, $from, $to, $one, $many, $min, $max, $start, $u_from, $u_to ) {
	return array(
		'name'       => $name,
		'text'       => $text,
		'base_from'  => (string) $from,
		'base_to'    => (string) $to,
		'unit_one'   => $one,
		'unit_many'  => $many,
		'size_min'   => (string) $min,
		'size_max'   => (string) $max,
		'size_step'  => '1',
		'size_start' => (string) $start,
		'unit_from'  => (string) $u_from,
		'unit_to'    => (string) $u_to,
	);
};
$extra = function ( $name, $from, $to, $per_unit, $only = '', $ticked = 'no' ) {
	return array( 'name' => $name, 'from' => (string) $from, 'to' => (string) $to, 'per_unit' => $per_unit, 'only' => $only, 'ticked' => $ticked );
};

$options = array(
	'tab_prices' => array(
		'type'    => 'tab',
		'title'   => __( 'Services & prices', 'fw' ),
		'options' => array(
			'heading'   => $text( __( 'Heading', 'fw' ), __( 'Above the estimator. Empty = none.', 'fw' ), __( 'Get an instant estimate', 'fw' ) ),
			'title_tag' => $select( __( 'Heading tag', 'fw' ), __( 'Pick the level that fits the page outline.', 'fw' ), 'h2', array( 'h2' => 'H2', 'h3' => 'H3', 'h4' => 'H4', 'div' => __( 'Plain text', 'fw' ) ) ),
			'intro'     => $text( __( 'Line under the heading', 'fw' ), __( 'Empty = none.', 'fw' ), __( 'Three quick questions, and you will see what it costs.', 'fw' ) ),

			'services' => array(
				'type'            => 'addable-popup',
				'label'           => __( 'Services', 'fw' ),
				'desc'            => __( 'Each one is a card the visitor picks. The first is picked to start.', 'fw' ),
				'popup-title'     => __( 'Add / Edit Service', 'fw' ),
				'size'            => 'medium',
				'add-button-text' => __( 'Add service', 'fw' ),
				'template'        => '{{- name || "Service" }}',
				'value'           => array(
					$service( __( 'Regular clean', 'fw' ), __( 'Weekly or fortnightly, the whole home.', 'fw' ), 40, 50, __( 'bedroom', 'fw' ), __( 'bedrooms', 'fw' ), 1, 6, 2, 12, 15 ),
					$service( __( 'Deep clean', 'fw' ), __( 'Top to bottom, inside the cupboards too.', 'fw' ), 90, 110, __( 'bedroom', 'fw' ), __( 'bedrooms', 'fw' ), 1, 6, 3, 35, 45 ),
					$service( __( 'End of tenancy', 'fw' ), __( 'Ready for the inventory check.', 'fw' ), 140, 160, __( 'bedroom', 'fw' ), __( 'bedrooms', 'fw' ), 1, 6, 2, 45, 55 ),
				),
				'popup-options'   => array(
					'name'       => $text( __( 'Name', 'fw' ), '', __( 'Service', 'fw' ) ),
					'text'       => $text( __( 'Short line', 'fw' ), __( 'Under the name on its card. Empty = none.', 'fw' ) ),
					'base_from'  => $short( __( 'Price from', 'fw' ), __( 'The fixed part of the price, before the size.', 'fw' ), 0 ),
					'base_to'    => $short( __( 'Price to', 'fw' ), __( 'The top of the range. Empty = the same as "from".', 'fw' ) ),
					'unit_one'   => $text( __( 'Size: one unit is called', 'fw' ), __( 'Such as bedroom, m², hour or window. Empty = no size question for this service.', 'fw' ) ),
					'unit_many'  => $text( __( 'Size: several units are called', 'fw' ), __( 'Such as bedrooms. Empty = the same word.', 'fw' ) ),
					'size_min'   => $short( __( 'Size: smallest', 'fw' ), '', 1 ),
					'size_max'   => $short( __( 'Size: largest', 'fw' ), '', 10 ),
					'size_step'  => $short( __( 'Size: step', 'fw' ), '', 1 ),
					'size_start' => $short( __( 'Size: starting value', 'fw' ), '', 1 ),
					'unit_from'  => $short( __( 'Price per unit from', 'fw' ), __( 'Added for every unit of size.', 'fw' ), 0 ),
					'unit_to'    => $short( __( 'Price per unit to', 'fw' ), __( 'Empty = the same as "from".', 'fw' ) ),
				),
			),

			'extras' => array(
				'type'            => 'addable-popup',
				'label'           => __( 'Extras', 'fw' ),
				'desc'            => __( 'Tick boxes the visitor can add. Empty = no extras question.', 'fw' ),
				'popup-title'     => __( 'Add / Edit Extra', 'fw' ),
				'size'            => 'small',
				'add-button-text' => __( 'Add extra', 'fw' ),
				'template'        => '{{- name || "Extra" }}',
				'value'           => array(
					$extra( __( 'Oven clean', 'fw' ), 45, 60, 'no' ),
					$extra( __( 'Inside the fridge', 'fw' ), 20, 25, 'no' ),
					$extra( __( 'Inside windows', 'fw' ), 6, 8, 'yes' ),
					$extra( __( 'Carpet steam clean', 'fw' ), 25, 35, 'yes', __( 'Deep clean, End of tenancy', 'fw' ) ),
				),
				'popup-options'   => array(
					'name'     => $text( __( 'Name', 'fw' ), '', __( 'Extra', 'fw' ) ),
					'from'     => $short( __( 'Price from', 'fw' ), '', 0 ),
					'to'       => $short( __( 'Price to', 'fw' ), __( 'Empty = the same as "from".', 'fw' ) ),
					'per_unit' => $switch( __( 'Priced per unit of size', 'fw' ), __( 'Multiplies the price by the size (per bedroom, per m²).', 'fw' ), 'no' ),
					'only'     => $text( __( 'Only for these services', 'fw' ), __( 'Service names, separated by commas. Empty = every service.', 'fw' ) ),
					'ticked'   => $switch( __( 'Ticked to start', 'fw' ), '', 'no' ),
				),
			),

			'step1'     => $text( __( 'Question 1', 'fw' ), '', __( 'What do you need?', 'fw' ) ),
			'step2'     => $text( __( 'Question 2', 'fw' ), __( 'Shown when the service has a size.', 'fw' ), __( 'How big is it?', 'fw' ) ),
			'step3'     => $text( __( 'Question 3', 'fw' ), __( 'Shown when there are extras for the service.', 'fw' ), __( 'Anything else?', 'fw' ) ),

			'currency'  => $short( __( 'Currency symbol', 'fw' ), '', '$' ),
			'cur_after' => $switch( __( 'Symbol after the number', 'fw' ), __( 'Such as 120 €.', 'fw' ), 'no' ),
			'round'     => $select( __( 'Round to the nearest', 'fw' ), __( 'Both ends of the estimate round to the nearest step. The lines in the breakdown keep their exact prices.', 'fw' ), '5', array( '1' => '1', '5' => '5', '10' => '10', '25' => '25', '50' => '50', '100' => '100' ) ),
			'minimum'   => $short( __( 'Minimum charge', 'fw' ), __( 'No estimate goes below this. Empty or 0 = none.', 'fw' ) ),
		),
	),

	'tab_result' => array(
		'type'    => 'tab',
		'title'   => __( 'Estimate & button', 'fw' ),
		'options' => array(
			'est_label'   => $text( __( 'Estimate label', 'fw' ), '', __( 'Your estimate', 'fw' ) ),
			'breakdown'   => $switch( __( 'Show the breakdown', 'fw' ), __( 'A line for the service, its size and each extra, with their prices.', 'fw' ), 'yes' ),
			'note'        => array( 'type' => 'textarea', 'label' => __( 'Note under the estimate', 'fw' ), 'desc' => __( 'Keep a line like this: an estimate is a guide, not a fixed price.', 'fw' ), 'value' => __( 'A guide price. We confirm the exact price after a quick look at the job.', 'fw' ) ),
			'btn_label'   => $text( __( 'Button label', 'fw' ), __( 'Empty = no button.', 'fw' ), __( 'Get my exact quote', 'fw' ) ),
			'btn_link'    => $text( __( 'Button link', 'fw' ), __( 'Your quote or contact page, or #form-id for a form further down this page.', 'fw' ) ),
			'btn_field'   => $short( __( 'Form field to fill', 'fw' ), __( 'The name of a field in that form (such as message or textarea_1). The button adds ?name=… to the link with the choices and the estimate, and Unyson+ Forms starts that field filled in. Empty = the link stays as it is.', 'fw' ), 'message' ),
			'btn_class'   => $text( __( 'Button preset class', 'fw' ), __( 'A button preset from Theme Settings, such as btn-primary.', 'fw' ), 'btn-primary' ),
		),
	),

	'tab_look' => array(
		'type'    => 'tab',
		'title'   => __( 'Look & motion', 'fw' ),
		'options' => array(
			'layout'  => $select( __( 'Layout', 'fw' ), __( 'Side by side puts the estimate beside the questions on wide screens (it stays in view as they scroll); on a phone it always comes underneath.', 'fw' ), 'side', array( 'side' => __( 'Side by side', 'fw' ), 'stacked' => __( 'Estimate underneath', 'fw' ) ) ),
			'width'   => $slider( __( 'Width (px)', 'fw' ), __( 'The most it grows to; it shrinks to fit the column.', 'fw' ), 1040, 360, 1400, 10 ),
			'count'   => $switch( __( 'Estimate counts up', 'fw' ), __( 'The figures count up to each new price, and from zero when the estimator first comes into view.', 'fw' ), 'yes' ),
			'arrive'  => $switch( __( 'Cards rise in', 'fw' ), __( 'The service cards rise in one after another when the estimator comes into view.', 'fw' ), 'yes' ),
			'accent'  => $colour( __( 'Accent', 'fw' ), __( 'The picked card, the slider, the ticks and the estimate. Empty = the theme’s primary colour.', 'fw' ) ),
			'card_bg' => $colour( __( 'Background', 'fw' ), __( 'The estimator’s card.', 'fw' ), '#ffffff' ),
			'panel'   => $colour( __( 'Estimate panel', 'fw' ), __( 'Empty = a light tint of the accent.', 'fw' ) ),
			'text'    => $colour( __( 'Text', 'fw' ), __( 'Empty = a dark grey that reads on a light card.', 'fw' ) ),
		),
	),
);
