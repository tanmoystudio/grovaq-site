<?php
if (!defined('ABSPATH')) { exit; }
/* Serve the newest GROVAQ Site styles after each edit, instead of a cached copy. */
add_filter( 'style_loader_src', static function ( $src, $handle ) {
	$file = WP_PLUGIN_DIR . '/grovaq-site/assets/gq.css';
	return ( 'grovaq-site' === $handle && is_string( $src ) && file_exists( $file ) ) ? add_query_arg( 'ver', filemtime( $file ), $src ) : $src;
}, 10, 2 );
/* Load the Growth snapshot chart on the GROVAQ home page. */
add_action( 'wp_enqueue_scripts', static function () {
	$file = WP_PLUGIN_DIR . '/grovaq-site/assets/gq-snap.js';
	if ( wp_script_is( 'grovaq-home', 'enqueued' ) && file_exists( $file ) ) {
		wp_enqueue_script( 'grovaq-snap', plugins_url( 'grovaq-site/assets/gq-snap.js' ), array( 'grovaq-home' ), (string) filemtime( $file ), true );
	}
}, 110 );
