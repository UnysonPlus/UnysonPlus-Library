<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Living Scene — page-builder registration. A photo that comes alive: water that bends it, light moving across it,
 * creatures that swim and react to the pointer, and things floating on the surface. One engine, many designs.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Living Scene', 'fw' ),
	'description' => __( 'A photo that comes alive: a koi pond whose water bends the picture, light moving on the floor, fish that dart from the pointer and lily pads pushed by ripples.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'medium',

	'title_template' => '
		{{ var d = { koi_pond: "Koi pond" }[ ( o && o["design"] ) || "koi_pond" ] || ""; }}
		<div style="margin-top:.4rem;color:#5b6b7b;font-weight:600;">{{- d }}</div>',
);
