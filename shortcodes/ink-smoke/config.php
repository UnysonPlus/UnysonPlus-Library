<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Ink Smoke — page-builder registration. A small fluid simulation that fills the section it is placed in with drifting
 * ink, behind or over the content: an opening bloom, a slow drift, and the visitor's pointer stirring it.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Ink Smoke', 'fw' ),
	'description' => __( 'Drifting ink that fills the section it is in, behind or over the content, and follows the pointer.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'medium',

	'title_template' => '
		{{ var l = ( o && o["layer"] ) || "behind"; var f = ( o && o["fill"] ) || "section"; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{- l === "over" ? "over the content" : "behind the content" }} · fills the {{- f }}</div>',
);
