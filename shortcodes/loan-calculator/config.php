<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

$cfg = array();

$cfg['page_builder'] = array(
	'title'          => __( 'Loan Calculator', 'fw' ),
	'description'    => __( 'Sliders for the amount and the term, with the repayment worked out as the visitor moves them, and a button that carries the figures into your application form.', 'fw' ),
	'tab'            => __( 'Content Elements', 'fw' ),
	'popup_size'     => 'large',
	'title_template' => '
		{{
			var t   = o && o.title ? ( "" + o.title ) : "";
			var how = { amortised: "Reducing balance", flat: "Flat rate", balloon: "With a final payment" };
			var f   = o && o.formula && how[ o.formula ] ? how[ o.formula ] : how.amortised;
		}}
		<span style="display:inline-flex;align-items:center;gap:8px">
			<strong>Loan Calculator</strong>
			<span style="opacity:.7">{{- t ? t + " · " : "" }}{{- f }}</span>
		</span>',
);
