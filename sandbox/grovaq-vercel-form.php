<?php
if (!defined('ABSPATH')) { exit; }
/*
 * Let the static copy of the site on Vercel send contact-form briefs through grovaq.com.
 * Only the brief action, only the listed addresses, and never with sign-in cookies.
 */
$grovaq_form_origin = static function () {
	$allowed = array( 'https://grovaq-site.vercel.app' );
	$origin  = isset( $_SERVER['HTTP_ORIGIN'] ) ? (string) $_SERVER['HTTP_ORIGIN'] : '';
	if ( in_array( $origin, $allowed, true ) ) {
		header( 'Access-Control-Allow-Origin: ' . $origin );
		header( 'Vary: Origin' );
	}
};
add_action( 'wp_ajax_nopriv_grovaq_brief', $grovaq_form_origin, 1 );
add_action( 'wp_ajax_grovaq_brief', $grovaq_form_origin, 1 );
