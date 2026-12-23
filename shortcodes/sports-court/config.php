<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Sports Court — page-builder registration. A court drawn in CSS 3D, seen from above; the camera drops
 * into it and a ball is served, bounces and lands on the page (by default as the heading's full stop).
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Sports Court', 'fw' ),
	'description' => __( 'A padel, tennis, pickleball or five-a-side court seen from above. The camera drops into it, a ball is served, bounces and lands on the page as the heading\'s full stop.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'medium',

	'title_template' => '
		{{ var c = { padel: "Padel", tennis: "Tennis", pickleball: "Pickleball", five: "Five-a-side" }[ o && o["court"] ] || "Padel"; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{= c }} court</div>',
);
