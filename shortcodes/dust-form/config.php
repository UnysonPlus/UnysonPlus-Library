<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Dust to Form — page-builder registration. A pinned 3D scene: as the page scrolls, a cloud of pigment flies onto the
 * surfaces of a model and turns to stone, the solid lit model fades in, and the camera moves in, under up to three
 * captions that change on the way.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Dust to Form', 'fw' ),
	'description' => __( 'A pinned 3D scroll scene: pigment gathers into a model, which turns to lit stone as the camera moves in.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'medium',

	'title_template' => '
		{{ var m = ( o && o["model"] ) === "glb" ? "your model" : "Colonnade"; var c = ( o && o["caption_1"] ) ? String( o["caption_1"] ).replace( /<[^>]*>/g, "" ) : ""; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{- m }}{{- c ? " · " + c : "" }}</div>',
);
