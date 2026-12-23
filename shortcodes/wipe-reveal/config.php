<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/**
 * Wipe to Reveal — page-builder registration. Dirt over a picture that visitors wipe away with the pointer or a
 * finger; past a set amount the rest clears by itself.
 */

$cfg = array();

$cfg['page_builder'] = array(
	'title'       => __( 'Wipe to Reveal', 'fw' ),
	'description' => __( 'Dirt over a picture that visitors wipe away with the pointer or a finger.', 'fw' ),
	'tab'         => __( 'Animation Engine', 'fw' ),
	'popup_size'  => 'medium',

	'title_template' => '
		{{ var d = { dust: "Dust", grease: "Grease", steam: "Steam", film: "Light dust", own: "Own dirt picture" }[ ( o && o["dirt"] ) || "dust" ] || "Dust"; }}
		<div style="margin-top:.4rem;color:#5b6b7b;">{{= d }}</div>',
);
