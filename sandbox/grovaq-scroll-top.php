<?php
if (!defined('ABSPATH')) { exit; }
/* Scroll-to-top button on the GROVAQ pages. Its styles are in the GROVAQ Site plugin's gq.css. */
add_action( 'elementor/page_templates/canvas/after_content', static function () {
	if ( ! is_singular() || ! get_post_meta( get_queried_object_id(), '_gq_page', true ) ) { return; }
	?>
<button class="gq-top" type="button" aria-label="Back to top"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 16V4M4.5 9.5L10 4l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
<script>
(function () {
  var b = document.querySelector('.gq-top'); if (!b) return;
  var set = function () { b.classList.toggle('is-on', window.scrollY > 600); };
  window.addEventListener('scroll', set, { passive: true }); set();
  b.addEventListener('click', function () {
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: calm ? 'instant' : 'smooth' });
  });
})();
</script>
	<?php
}, 20 );
