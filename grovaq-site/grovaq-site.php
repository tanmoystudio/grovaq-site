<?php
/**
 * Plugin Name: GROVAQ Site
 * Description: Styles, animations, header, footer and contact form for the GROVAQ pages built in Elementor. On activation it adds the new pages as drafts.
 * Version: 1.0.0
 * Requires at least: 6.6
 * Requires PHP: 8.0
 * Author: GROVAQ
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

const GROVAQ_SITE_VERSION = '1.0.0';

/** Page key (home, about, services, contact, footer) of the page being viewed, or ''. */
function grovaq_site_key() {
	return is_singular() ? (string) get_post_meta( get_queried_object_id(), '_gq_page', true ) : '';
}
function grovaq_site_data( $file ) {
	return (string) file_get_contents( plugin_dir_path( __FILE__ ) . 'data/' . $file );
}
/** Fill in this site's own addresses. */
function grovaq_site_fill( $text ) {
	return strtr( $text, array(
		'{{home}}'     => home_url( '/' ),
		'{{about}}'    => home_url( '/about/' ),
		'{{services}}' => home_url( '/services/' ),
		'{{contact}}'  => home_url( '/contact/' ),
		'{{assets}}'   => plugins_url( 'assets/', __FILE__ ),
	) );
}
/** While a new page is still a draft, links to it open its preview for people who can edit it. */
function grovaq_site_links( $html ) {
	if ( ! current_user_can( 'edit_pages' ) ) { return $html; }
	foreach ( (array) get_option( 'grovaq_site_pages', array() ) as $key => $id ) {
		if ( 'footer' === $key || 'draft' !== get_post_status( $id ) ) { continue; }
		$url  = home_url( 'home' === $key ? '/' : "/$key/" );
		$html = preg_replace_callback(
			'~href="' . preg_quote( $url, '~' ) . '(\?[^"#]*)?(#[^"]*)?"~',
			function ( $m ) use ( $id ) {
				$q = empty( $m[1] ) ? '' : '&' . substr( $m[1], 1 );
				return 'href="' . esc_url( get_preview_post_link( $id ) . str_replace( '&amp;', '&', $q ) . ( $m[2] ?? '' ) ) . '"';
			},
			$html
		);
	}
	return $html;
}

/* ---------- Install: add the pages as drafts (once) ---------- */
register_activation_hook( __FILE__, function () {
	$pages = (array) get_option( 'grovaq_site_pages', array() );
	$list  = array( 'home' => 'Home (new)', 'about' => 'About (new)', 'services' => 'Services (new)', 'contact' => 'Contact (new)', 'footer' => 'GROVAQ Footer' );
	foreach ( $list as $key => $title ) {
		if ( ! empty( $pages[ $key ] ) && get_post( $pages[ $key ] ) ) { continue; }
		$json = grovaq_site_fill( grovaq_site_data( "$key.json" ) );
		if ( null === json_decode( $json ) ) { continue; }
		$footer = 'footer' === $key;
		$id = wp_insert_post( array(
			'post_type'   => $footer ? 'elementor_library' : 'page',
			'post_status' => $footer ? 'publish' : 'draft',
			'post_title'  => $title,
			'post_name'   => $footer ? 'grovaq-footer' : "$key-new",
			'comment_status' => 'closed',
		) );
		if ( ! $id || is_wp_error( $id ) ) { continue; }
		$type = $footer ? 'container' : 'wp-page';
		if ( $footer && taxonomy_exists( 'elementor_library_type' ) ) { wp_set_object_terms( $id, $type, 'elementor_library_type' ); }
		update_post_meta( $id, '_elementor_edit_mode', 'builder' );
		update_post_meta( $id, '_elementor_template_type', $type );
		update_post_meta( $id, '_elementor_version', defined( 'ELEMENTOR_VERSION' ) ? ELEMENTOR_VERSION : '4.0.0' );
		update_post_meta( $id, '_elementor_data', wp_slash( $json ) );
		update_post_meta( $id, '_wp_page_template', 'elementor_canvas' );
		update_post_meta( $id, '_gq_page', $key );
		$pages[ $key ] = $id;
	}
	update_option( 'grovaq_site_pages', $pages, false );
} );

/* ---------- Page chrome ---------- */
add_action( 'after_setup_theme', function () { register_nav_menus( array( 'grovaq-main' => 'GROVAQ main menu' ) ); } );

add_filter( 'body_class', function ( $c ) { if ( grovaq_site_key() ) { $c[] = 'gq-page'; } return $c; } );

add_action( 'wp_enqueue_scripts', function () {
	$key = grovaq_site_key();
	if ( ! $key ) { return; }
	foreach ( array( 'hello-elementor', 'hello-elementor-theme-style', 'hello-elementor-header-footer' ) as $h ) { wp_dequeue_style( $h ); }
	$u = plugins_url( 'assets/', __FILE__ );
	wp_enqueue_style( 'grovaq-fonts', 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Syne:wght@600;700;800&display=swap', array(), null );
	wp_enqueue_style( 'grovaq-site', $u . 'gq.css', array(), GROVAQ_SITE_VERSION );
	if ( class_exists( '\Elementor\Plugin' ) && \Elementor\Plugin::$instance->preview->is_preview_mode() ) { return; }
	$deps = array();
	if ( 'home' === $key ) {
		wp_enqueue_script( 'grovaq-lens', $u . 'gq-lens.js', array(), GROVAQ_SITE_VERSION, true );
		wp_enqueue_script( 'grovaq-home', $u . 'home.js', array( 'grovaq-lens' ), GROVAQ_SITE_VERSION, true );
		$deps = array( 'grovaq-home' );
	}
	wp_enqueue_script( 'grovaq-site', $u . 'gq.js', $deps, GROVAQ_SITE_VERSION, true );
	wp_add_inline_script( 'home' === $key ? 'grovaq-lens' : 'grovaq-site', 'window.GQ_SITE=' . wp_json_encode( array( 'assets' => $u, 'ajax' => admin_url( 'admin-ajax.php' ) ) ) . ';', 'before' );
}, 100 );

add_filter( 'elementor/frontend/the_content', function ( $html ) { return grovaq_site_key() ? grovaq_site_links( $html ) : $html; } );

add_action( 'elementor/page_templates/canvas/before_content', function () {
	$key = grovaq_site_key();
	if ( ! $key ) { return; }
	if ( 'footer' === $key ) { return; }
	if ( has_nav_menu( 'grovaq-main' ) ) {
		$menu = wp_nav_menu( array( 'theme_location' => 'grovaq-main', 'container' => false, 'menu_id' => 'gq-menu', 'menu_class' => 'gq-nav__links', 'depth' => 1, 'echo' => false ) );
	} else {
		$menu = '<ul class="gq-nav__links" id="gq-menu">';
		foreach ( array( 'home' => 'Home', 'about' => 'About', 'services' => 'Services', 'contact' => 'Contact' ) as $k => $label ) {
			$menu .= '<li><a href="{{' . $k . '}}"' . ( $k === $key ? ' aria-current="page"' : '' ) . '>' . $label . '</a></li>';
		}
		$menu .= '</ul>';
	}
	$html = grovaq_site_data( 'chrome.html' ) . '<header class="gq-header"><nav class="gq-nav gq-glass" aria-label="Main">' . grovaq_site_data( 'logo.html' ) . $menu . grovaq_site_data( 'cta.html' )
		. '<button class="gq-burger" aria-label="Open menu" aria-expanded="false" aria-controls="gq-menu"><span></span><span></span></button></nav></header><main id="main">';
	echo grovaq_site_links( grovaq_site_fill( $html ) ); // phpcs:ignore -- bundled markup
} );
add_action( 'elementor/page_templates/canvas/after_content', function () {
	$key = grovaq_site_key();
	if ( ! $key || 'footer' === $key ) { return; }
	echo '</main>';
	$pages = (array) get_option( 'grovaq_site_pages', array() );
	if ( ! empty( $pages['footer'] ) && class_exists( '\Elementor\Plugin' ) ) {
		echo grovaq_site_links( \Elementor\Plugin::$instance->frontend->get_builder_content_for_display( (int) $pages['footer'] ) ); // phpcs:ignore -- Elementor output
	}
} );

/* ---------- Titles and descriptions ---------- */
function grovaq_site_meta() {
	$all = json_decode( grovaq_site_data( 'meta.json' ), true );
	return $all[ grovaq_site_key() ] ?? null;
}
add_filter( 'pre_get_document_title', function ( $t ) { $m = grovaq_site_meta(); return $m ? esc_html( $m['title'] ) : $t; }, 20 );
add_action( 'wp_head', function () {
	$m = grovaq_site_meta();
	if ( ! $m ) { return; }
	printf( '<meta name="description" content="%1$s"><meta property="og:title" content="%2$s"><meta property="og:description" content="%1$s"><meta name="theme-color" content="#000000">' . "\n", esc_attr( $m['description'] ), esc_attr( $m['title'] ) );
}, 2 );

/* ---------- Contact form: emails the brief and keeps a private copy ---------- */
add_action( 'init', function () {
	register_post_type( 'gq_brief', array(
		'labels'  => array( 'name' => 'Project briefs', 'singular_name' => 'Project brief' ),
		'public'  => false, 'show_ui' => true, 'menu_icon' => 'dashicons-email-alt',
		'supports' => array( 'title', 'editor' ), 'show_in_rest' => false,
		'capability_type' => 'page', 'capabilities' => array( 'create_posts' => 'do_not_allow' ), 'map_meta_cap' => true,
	) );
} );
function grovaq_site_brief() {
	$in = wp_unslash( $_POST ); // phpcs:ignore -- public form, sanitised below
	$get = function ( $k ) use ( $in ) { return isset( $in[ $k ] ) && is_string( $in[ $k ] ) ? mb_substr( $in[ $k ], 0, 5000 ) : ''; };
	if ( '' !== $get( 'website' ) ) { wp_send_json_success(); } // filled only by bots
	$key  = 'gq_brief_' . md5( $_SERVER['REMOTE_ADDR'] ?? '' );
	$seen = (int) get_transient( $key );
	if ( $seen >= 5 ) { wp_send_json_error( 'limit', 429 ); }
	$name = sanitize_text_field( $get( 'name' ) );
	$mail = sanitize_email( $get( 'email' ) );
	$svc  = sanitize_text_field( $get( 'service' ) );
	$msg  = sanitize_textarea_field( $get( 'details' ) );
	if ( '' === $name || ! is_email( $mail ) || '' === $svc || '' === $msg ) { wp_send_json_error( 'fields', 400 ); }
	set_transient( $key, $seen + 1, HOUR_IN_SECONDS );
	$body = "Name: $name\nEmail: $mail\nPhone: " . sanitize_text_field( $get( 'phone' ) ) . "\nService: $svc\n\n$msg";
	$id   = wp_insert_post( array( 'post_type' => 'gq_brief', 'post_status' => 'private', 'post_title' => wp_slash( "$name: $svc" ), 'post_content' => wp_slash( esc_html( $body ) ) ) );
	$sent = wp_mail( apply_filters( 'grovaq_site_brief_to', 'hello@grovaq.com' ), "New project brief: $name", $body, array( "Reply-To: $mail" ) );
	if ( $id || $sent ) { wp_send_json_success(); }
	wp_send_json_error( 'send', 500 );
}
add_action( 'wp_ajax_grovaq_brief', 'grovaq_site_brief' );
add_action( 'wp_ajax_nopriv_grovaq_brief', 'grovaq_site_brief' );
