<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Command Palette — page-builder registration. A quick-search window like an app's: it types a few queries by itself
 * and shows the matching results one by one with their keyboard keys; visitors can type into it to filter the list.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Command Palette', 'fw' ),
	'description' => __( 'A quick-search window that types queries by itself and shows matching results with their keyboard keys.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'medium',

	'title_template' => '
		{{ var n = ( o && o["items"] && o["items"].length ) || 0; var t = ( o && o["look"] ) === "dark" ? "dark" : "light"; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{- n }} result{{- n === 1 ? "" : "s" }} · {{- t }}</div>',
);
