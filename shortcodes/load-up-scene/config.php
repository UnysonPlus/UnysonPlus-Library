<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Load-up Scene — page-builder registration. A 3D driveway behind the page: visitors pick things up, throw them in
 * the trailer and watch the price; scrolling loads the rest and drives it away.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'          => __( 'Load-up Scene', 'fw' ),
	'description'    => __( 'A 3D driveway behind the page. Visitors pick things up, throw them in the trailer and watch the price add up; scrolling loads the rest, drives past your towns and ends on an empty driveway. For removals, moving, storage and hire.', 'fw' ),
	'tab'            => __( 'Animation Engine', 'fw' ),
	'popup_size'     => 'large',
	'title_template' => '
		{{ var n = ( o && o.things ) ? o.things.length : 0; }}
		<div style="margin-top:.4rem;color:#555;">
			<span>Load-up Scene</span> <em style="opacity:.65;">{{- n }} {{- n === 1 ? "thing" : "things" }}</em>
		</div>
	',
);
