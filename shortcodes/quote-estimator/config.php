<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Quote Estimator — page-builder registration. Visitors pick a service, a size and any extras, and a price range
 * counts up as they go; a button carries the choices and the estimate into the site's own quote form.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Quote Estimator', 'fw' ),
	'description' => __( 'Pick a service, a size and extras; the price range counts up as they go, and a button carries it into your quote form.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'large',

	'title_template' => '
		{{ var s = ( o && o["services"] ) || []; var x = ( o && o["extras"] ) || []; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{- s.length }} service{{- s.length === 1 ? "" : "s" }} · {{- x.length }} extra{{- x.length === 1 ? "" : "s" }}</div>',
);
