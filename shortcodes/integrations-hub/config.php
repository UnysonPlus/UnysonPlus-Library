<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Integrations Hub — page-builder registration. Your logo in the middle and the apps it connects to around it, joined
 * by lines; pulses run along the lines when it comes into view, and hovering a logo names it and lights its line.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Integrations Hub', 'fw' ),
	'description' => __( 'Your logo in the middle and the apps it connects to around it, joined by lines with travelling pulses.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'medium',

	'title_template' => '
		{{ var n = ( o && o["apps"] && o["apps"].length ) || 0; var l = ( o && o["layout"] ) === "sides" ? "two sides" : "around"; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{- n }} app{{- n === 1 ? "" : "s" }} · {{- l }}</div>',
);
