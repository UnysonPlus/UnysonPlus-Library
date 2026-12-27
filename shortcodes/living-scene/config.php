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
	'description' => __( 'A photo that comes alive: a koi pond, autumn leaves on a pond, cherry blossom over a lake, a rainy neon street, a snowy cabin or a tree swaying on a hill. Water that bends the picture, a lake that mirrors it, rain, snow, petals and leaves, creatures that dart from the pointer.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'medium',

	'title_template' => '
		{{ var d = { koi_pond: "Koi pond", autumn_pond: "Autumn leaves on a pond", blossom_lake: "Cherry blossom over a lake", rainy_street: "Rainy neon street", snowy_cabin: "Snowy cabin", hill_tree: "Green hill with a tree" }[ ( o && o["design"] ) || "koi_pond" ] || ""; }}
		<div style="margin-top:.4rem;color:#5b6b7b;font-weight:600;">{{- d }}</div>',
);
