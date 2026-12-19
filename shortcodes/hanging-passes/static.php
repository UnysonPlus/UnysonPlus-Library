<?php if ( ! defined( 'FW' ) ) {
	die( 'Forbidden' );
}

// The passes move by the Hanging Badge script and styles.
$badge = fw_ext( 'shortcodes' )->get_shortcode( 'hanging_badge' );
if ( $badge ) {
	$badge->_enqueue_static();
}
