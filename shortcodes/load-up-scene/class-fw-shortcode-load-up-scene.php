<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

/** Load-up Scene: in the page builder, {total} and its friends show as the words a visitor first reads. */
class FW_Shortcode_Load_Up_Scene extends FW_Shortcode {

	/** @internal */
	public function _init() {
		add_action( 'fw:ext:page-builder:item-type:simple:enqueue_static', array( $this, '_enqueue_builder' ) );
	}

	/** @internal The script only touches the previews: the option popup and the saved page keep the braces. */
	public function _enqueue_builder() {
		if ( ! function_exists( 'upw_anim_element_uri' ) ) {
			return;
		}
		$file = '/static/js/builder-words.min.js';
		wp_enqueue_script( 'fw-load-up-scene-builder', upw_anim_element_uri( __DIR__ ) . $file, array( 'fw-events' ), (string) filemtime( __DIR__ . $file ), true );
		wp_localize_script(
			'fw-load-up-scene-builder',
			'upwLoadUpWords',
			array(
				'text_none'  => __( 'Nothing picked yet. Start with the sofa.', 'fw' ),
				'text_last0' => __( 'Keep scrolling to load it', 'fw' ),
				'text_load0' => __( 'An empty trailer', 'fw' ),
			)
		);
	}
}
