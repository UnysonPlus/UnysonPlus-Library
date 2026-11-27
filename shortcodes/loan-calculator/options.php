<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Loan Calculator options.
 *
 * The inputs are a FIXED SET (amount, term, deposit, rate, final payment), each of which can be
 * shown, ranged, labelled and defaulted — not a free repeater. A repayment formula has to know which
 * number is the amount and which is the term, so a row the formula cannot name would be a slider
 * that changes nothing. What differs between lenders is which of these appear and their limits, and
 * that is all configurable here; a lender with a genuinely different formula edits the installed copy.
 */

if ( ! function_exists( 'fw_sc_lc_number' ) ) {
	/** A short text field holding a number. Text, not a slider option, so any range can be typed. */
	function fw_sc_lc_number( $label, $value, $desc = '' ) {
		return array( 'type' => 'short-text', 'label' => $label, 'value' => (string) $value, 'desc' => $desc );
	}
}
if ( ! function_exists( 'fw_sc_lc_switch' ) ) {
	function fw_sc_lc_switch( $label, $value, $desc = '' ) {
		return array(
			'type'         => 'switch',
			'label'        => $label,
			'desc'         => $desc,
			'value'        => $value,
			'left-choice'  => array( 'value' => 'no', 'label' => __( 'No', 'fw' ) ),
			'right-choice' => array( 'value' => 'yes', 'label' => __( 'Yes', 'fw' ) ),
		);
	}
}

$options = array(
	'tab_content' => array(
		'title'   => __( 'Content', 'fw' ),
		'type'    => 'tab',
		'options' => array(
			'group_head' => array(
				'type'    => 'group',
				'options' => array(
					'title' => array(
						'type'  => 'text',
						'label' => __( 'Heading', 'fw' ),
						'value' => __( 'How much do you need?', 'fw' ),
						'desc'  => __( 'Shown above the sliders. Leave empty for none.', 'fw' ),
					),
					'title_tag' => array(
						'type'    => 'select',
						'label'   => __( 'Heading Tag', 'fw' ),
						'value'   => 'h3',
						'choices' => array( 'h2' => 'H2', 'h3' => 'H3', 'h4' => 'H4', 'div' => __( 'Plain text', 'fw' ) ),
						'desc'    => __( 'Pick the level that fits the page outline. In a hero beside the page title, H2 is usual.', 'fw' ),
					),
				),
			),
			'group_amount' => array(
				'type'    => 'group',
				'options' => array(
					'amount_label'   => array( 'type' => 'text', 'label' => __( 'Amount Label', 'fw' ), 'value' => __( 'Amount', 'fw' ) ),
					'amount_min'     => fw_sc_lc_number( __( 'Amount: Minimum', 'fw' ), 1000 ),
					'amount_max'     => fw_sc_lc_number( __( 'Amount: Maximum', 'fw' ), 50000 ),
					'amount_step'    => fw_sc_lc_number( __( 'Amount: Step', 'fw' ), 500 ),
					'amount_default' => fw_sc_lc_number( __( 'Amount: Starting Value', 'fw' ), 15000 ),
				),
			),
			'group_term' => array(
				'type'    => 'group',
				'options' => array(
					'term_label' => array( 'type' => 'text', 'label' => __( 'Term Label', 'fw' ), 'value' => __( 'Term', 'fw' ) ),
					'term_unit'  => array(
						'type'    => 'select',
						'label'   => __( 'Term Is Counted In', 'fw' ),
						'value'   => 'months',
						'choices' => array(
							'months' => __( 'Months (a payment every month)', 'fw' ),
							'years'  => __( 'Years (a payment every month)', 'fw' ),
							'weeks'  => __( 'Weeks (a payment every week)', 'fw' ),
						),
					),
					'term_min'     => fw_sc_lc_number( __( 'Term: Minimum', 'fw' ), 12 ),
					'term_max'     => fw_sc_lc_number( __( 'Term: Maximum', 'fw' ), 60 ),
					'term_step'    => fw_sc_lc_number( __( 'Term: Step', 'fw' ), 6 ),
					'term_default' => fw_sc_lc_number( __( 'Term: Starting Value', 'fw' ), 36 ),
				),
			),
			'group_deposit' => array(
				'type'    => 'group',
				'options' => array(
					'deposit_show'    => fw_sc_lc_switch( __( 'Deposit Slider', 'fw' ), 'no', __( 'Adds a deposit the visitor can set. It is taken off the amount before the repayment is worked out.', 'fw' ) ),
					'deposit_label'   => array( 'type' => 'text', 'label' => __( 'Deposit Label', 'fw' ), 'value' => __( 'Deposit', 'fw' ) ),
					'deposit_max'     => fw_sc_lc_number( __( 'Deposit: Maximum', 'fw' ), 10000 ),
					'deposit_step'    => fw_sc_lc_number( __( 'Deposit: Step', 'fw' ), 250 ),
					'deposit_default' => fw_sc_lc_number( __( 'Deposit: Starting Value', 'fw' ), 0 ),
				),
			),
			'group_rate' => array(
				'type'    => 'group',
				'options' => array(
					'rate_mode' => array(
						'type'    => 'select',
						'label'   => __( 'Interest Rate', 'fw' ),
						'value'   => 'example',
						'choices' => array(
							'fixed'   => __( 'One rate that I set', 'fw' ),
							'range'   => __( 'A range the visitor chooses within', 'fw' ),
							'visitor' => __( 'The visitor types their own rate', 'fw' ),
							'example' => __( 'A representative example (labelled as one)', 'fw' ),
						),
						'desc'    => __( 'Use your real rate where you have one. "Representative example" works the figures out at the rate below and labels the result as an example, for a lender or broker who quotes per applicant.', 'fw' ),
					),
					'rate_value' => fw_sc_lc_number( __( 'Rate (% a year)', 'fw' ), '9.9', __( 'The yearly rate used for "One rate" and "Representative example", and the starting value for the other two.', 'fw' ) ),
					'rate_min'   => fw_sc_lc_number( __( 'Rate Range: Lowest', 'fw' ), '5' ),
					'rate_max'   => fw_sc_lc_number( __( 'Rate Range: Highest', 'fw' ), '25' ),
					'rate_label' => array( 'type' => 'text', 'label' => __( 'Rate Label', 'fw' ), 'value' => __( 'Interest rate', 'fw' ) ),
					'example_note' => array(
						'type'  => 'text',
						'label' => __( 'Example Label', 'fw' ),
						'value' => __( 'Representative example', 'fw' ),
						'desc'  => __( 'Shown beside the rate in "Representative example" mode.', 'fw' ),
					),
				),
			),
			'group_formula' => array(
				'type'    => 'group',
				'options' => array(
					'formula' => array(
						'type'    => 'select',
						'label'   => __( 'How Repayments Are Worked Out', 'fw' ),
						'value'   => 'amortised',
						'choices' => array(
							'amortised' => __( 'Reducing balance (most loans and hire purchase)', 'fw' ),
							'flat'      => __( 'Flat rate (interest on the full amount for the whole term)', 'fw' ),
							'balloon'   => __( 'With a final payment (contract purchase)', 'fw' ),
						),
					),
					'balloon_percent' => fw_sc_lc_number( __( 'Final Payment (% of the amount)', 'fw' ), 35, __( 'Only for "With a final payment": the share of the amount left to pay at the end.', 'fw' ) ),
				),
			),
			'group_results' => array(
				'type'    => 'group',
				'options' => array(
					'payment_label'  => array( 'type' => 'text', 'label' => __( 'Payment Label', 'fw' ), 'value' => __( 'Monthly payment', 'fw' ), 'desc' => __( 'Say "Weekly payment" when the term is counted in weeks.', 'fw' ) ),
					'show_total'     => fw_sc_lc_switch( __( 'Show Total To Repay', 'fw' ), 'yes' ),
					'total_label'    => array( 'type' => 'text', 'label' => __( 'Total Label', 'fw' ), 'value' => __( 'Total to repay', 'fw' ) ),
					'show_interest'  => fw_sc_lc_switch( __( 'Show Cost Of Credit', 'fw' ), 'no' ),
					'interest_label' => array( 'type' => 'text', 'label' => __( 'Cost Label', 'fw' ), 'value' => __( 'Cost of credit', 'fw' ) ),
					'show_final'     => fw_sc_lc_switch( __( 'Show Final Payment', 'fw' ), 'yes', __( 'Only appears with the "With a final payment" formula.', 'fw' ) ),
					'final_label'    => array( 'type' => 'text', 'label' => __( 'Final Payment Label', 'fw' ), 'value' => __( 'Final payment', 'fw' ) ),
				),
			),
			'group_money' => array(
				'type'    => 'group',
				'options' => array(
					'currency'          => array( 'type' => 'short-text', 'label' => __( 'Currency Symbol', 'fw' ), 'value' => '$' ),
					'currency_position' => array(
						'type'    => 'select',
						'label'   => __( 'Symbol Position', 'fw' ),
						'value'   => 'before',
						'choices' => array( 'before' => __( 'Before the number', 'fw' ), 'after' => __( 'After the number', 'fw' ) ),
					),
				),
			),
			'group_button' => array(
				'type'    => 'group',
				'options' => array(
					'button_label' => array( 'type' => 'text', 'label' => __( 'Button Label', 'fw' ), 'value' => __( 'Apply now', 'fw' ), 'desc' => __( 'Leave empty for no button.', 'fw' ) ),
					'button_link'  => array( 'type' => 'text', 'label' => __( 'Button Link', 'fw' ), 'value' => '', 'desc' => __( 'Usually your application page.', 'fw' ) ),
					'button_pass'  => fw_sc_lc_switch( __( 'Carry The Figures Into The Link', 'fw' ), 'yes', __( 'Adds the chosen amount, term, deposit and rate to the link (?amount=…&term=…), so an application form can start already filled in.', 'fw' ) ),
					'button_style' => array( 'type' => 'text', 'label' => __( 'Button Preset Class', 'fw' ), 'value' => 'btn-primary', 'desc' => __( 'A button preset from Theme Settings, e.g. btn-primary or btn-secondary.', 'fw' ) ),
				),
			),
			'group_note' => array(
				'type'    => 'group',
				'options' => array(
					'disclaimer' => array(
						'type'  => 'textarea',
						'label' => __( 'Note Under The Calculator', 'fw' ),
						'value' => __( 'These figures are illustrative and for planning only. What you are offered depends on your circumstances.', 'fw' ),
						'desc'  => __( 'Keep a line like this: a calculator is a guide, not an offer.', 'fw' ),
					),
				),
			),
		),
	),

	'tab_styling' => array(
		'title'   => __( 'Styling', 'fw' ),
		'type'    => 'tab',
		'options' => array(
			'group_look' => array(
				'type'    => 'group',
				'options' => array(
					'border_preset' => array(
						'type'         => function_exists( 'sc_get_border_preset_choices' ) ? 'border-style-picker' : 'select',
						'label'        => __( 'Box Style', 'fw' ),
						'desc'         => __( 'A box preset from Theme Settings for the card. With none chosen the calculator uses its own plain white card.', 'fw' ),
						'value'        => '',
						'show_borders' => false,
						'choices'      => function_exists( 'sc_get_border_preset_choices' ) ? sc_get_border_preset_choices() : array( '' => __( 'None', 'fw' ) ),
					),
					'accent_color' => function_exists( 'sc_color_field_compact' )
						? sc_color_field_compact( array( 'label' => __( 'Accent Colour', 'fw' ), 'kind' => 'bg' ) )
						: array( 'type' => 'color-picker', 'label' => __( 'Accent Colour', 'fw' ), 'value' => '' ),
				),
			),
		),
	),

	'tab_animation' => array(
		'title'   => __( 'Animations', 'fw' ),
		'type'    => 'tab',
		'options' => function_exists( 'sc_get_animation_fields' ) ? sc_get_animation_fields() : array(),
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
