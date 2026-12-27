<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Living Grass — page-builder registration. A field of 3D grass that sways in the wind and parts under the pointer.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Living Grass', 'fw' ),
	'description' => __( 'A field of 3D grass that sways in the wind and bends away from the pointer, then springs back: behind a headline or round a product.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'medium',

	'title_template' => '
		{{ var g = { flat: "Flat", hills: "Rolling hills", mound: "A mound" }[ ( o && o["ground"] ) || "hills" ] || ""; }}
		<div style="margin-top:.4rem;color:#5b6b7b;font-weight:600;">{{- g }}</div>',
);
