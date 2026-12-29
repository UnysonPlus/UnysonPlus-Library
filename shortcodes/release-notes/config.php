<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Release Notes Feed — page-builder registration. A short list of recent releases (version, date and a tag such as
 * New, Improved or Fixed); the newest slides in at the top when it comes into view, so the product looks active.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Release Notes Feed', 'fw' ),
	'description' => __( 'Recent releases with version, date and a New / Improved / Fixed tag; the newest slides in at the top.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'medium',

	'title_template' => '
		{{ var e = ( o && o["entries"] ) || []; var v = e.length && e[0].version ? e[0].version : ""; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{- e.length }} release{{- e.length === 1 ? "" : "s" }}{{ if ( v ) { }} · newest {{- v }}{{ } }}</div>',
);
