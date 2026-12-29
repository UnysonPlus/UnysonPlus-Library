<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Code Tabs — page-builder registration. A code window with a tab per language; the code types itself on view or
 * when a tab is picked.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Code Tabs', 'fw' ),
	'description' => __( 'A code window with a tab per language, where the code types itself.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'medium',

	'title_template' => '
		{{ var t = ( o && o["tabs"] && o["tabs"].length ) ? o["tabs"].map( function ( x ) { return x.label || x.lang || ""; } ).join( " · " ) : ""; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{- t }}</div>',
);
