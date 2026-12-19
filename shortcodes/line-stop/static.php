<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

// A stop is drawn by the Scroll Line's script and styles.
$line = fw_ext( 'shortcodes' )->get_shortcode( 'scroll_line' );
if ( $line ) {
	$line->_enqueue_static();
}
