#!/usr/bin/env python3
"""Build the static copy of grovaq.com for Vercel from the GROVAQ Site plugin.

Reads grovaq-site/data/*.json (the Elementor page content) and copies the plugin's
assets, writing plain HTML into static/. Run from the repository root:

    python3 tools/build_static.py

The real site stays on WordPress at grovaq.com; every page here points search
engines to it with a canonical link, and the contact form posts to grovaq.com.
"""
import html, json, os, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLUGIN = os.path.join(ROOT, 'grovaq-site')
DATA = os.path.join(PLUGIN, 'data')
OUT = os.path.join(ROOT, 'static')
LIVE = 'https://grovaq.com'
AJAX = LIVE + '/wp-admin/admin-ajax.php'
PAGES = {'home': '/', 'about': '/about/', 'services': '/services/', 'contact': '/contact/'}
LABELS = {'home': 'Home', 'about': 'About', 'services': 'Services', 'contact': 'Contact'}


def read(name):
    with open(os.path.join(DATA, name), encoding='utf-8') as f:
        return f.read()


def fill(text):
    for key, path in PAGES.items():
        text = text.replace('{{%s}}' % key, path)
    return text.replace('{{assets}}', '/assets/')


def esc(text):
    return html.escape(text, quote=True)


def render(el):
    """Elementor element -> the same markup Elementor prints on the live site."""
    s, i = el['settings'], el['id']
    if el['elType'] == 'container':
        tag = s.get('html_tag', 'div')
        idattr = ' id="%s"' % s['_element_id'] if '_element_id' in s else ''
        kind = 'e-child' if el.get('isInner') else 'e-parent'
        inner = ''.join(render(c) for c in el['elements'])
        return ('<%s%s class="elementor-element elementor-element-%s %s e-con-full e-flex e-con %s">%s</%s>'
                % (tag, idattr, i, s.get('css_classes', ''), kind, inner, tag))
    w, cls = el['widgetType'], s.get('_css_classes', '')
    if w == 'heading':
        h = s.get('header_size', 'h2')
        body = '<%s class="elementor-heading-title elementor-size-default">%s</%s>' % (h, s['title'], h)
    elif w == 'text-editor':
        body = s['editor']
    elif w == 'html':
        body = s['html']
    elif w == 'button':
        body = ('<a class="elementor-button elementor-button-link elementor-size-sm" href="%s">'
                '<span class="elementor-button-content-wrapper"><span class="elementor-button-text">%s</span></span></a>'
                % (esc(s['link']['url']), s['text']))
    elif w == 'accordion':
        items = []
        for n, t in enumerate(s['tabs'], 1):
            on = n == 1
            items.append(
                '<div class="elementor-accordion-item"><h3 id="acc-%s-%d" class="elementor-tab-title%s" role="button" '
                'tabindex="0" aria-controls="acc-%s-c%d" aria-expanded="%s"><a class="elementor-accordion-title">%s</a></h3>'
                '<div id="acc-%s-c%d" class="elementor-tab-content" role="region" aria-labelledby="acc-%s-%d"%s>%s</div></div>'
                % (i, n, ' elementor-active' if on else '', i, n, 'true' if on else 'false', t['tab_title'],
                   i, n, i, n, '' if on else ' hidden', t['tab_content']))
        body = '<div class="elementor-accordion">%s</div>' % ''.join(items)
        if s.get('faq_schema') == 'yes':
            faq = {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [
                {'@type': 'Question', 'name': html.unescape(t['tab_title']),
                 'acceptedAnswer': {'@type': 'Answer', 'text': t['tab_content']}} for t in s['tabs']]}
            body += '<script type="application/ld+json">%s</script>' % json.dumps(faq, ensure_ascii=False).replace('</', '<\\/')
    else:
        raise SystemExit('Unsupported widget: ' + w)
    return ('<div class="elementor-element elementor-element-%s %s elementor-widget elementor-widget-%s">%s</div>'
            % (i, cls, w, body))


BASE_CSS = ('body{margin:0}'
            '.elementor-heading-title{margin:0;padding:0;line-height:1}'
            '.elementor-tab-title{cursor:pointer}'
            '.elementor-tab-content[hidden]{display:none}')

ACCORDION_JS = """
document.querySelectorAll('.elementor-accordion').forEach(function (acc) {
  acc.addEventListener('click', toggle); acc.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(e); } });
  function toggle(e) {
    var t = e.target.closest('.elementor-tab-title'); if (!t) return;
    var open = !t.classList.contains('elementor-active');
    acc.querySelectorAll('.elementor-tab-title').forEach(function (o) {
      o.classList.remove('elementor-active'); o.setAttribute('aria-expanded', 'false');
      o.nextElementSibling.hidden = true; });
    if (open) { t.classList.add('elementor-active'); t.setAttribute('aria-expanded', 'true'); t.nextElementSibling.hidden = false; }
  }
});"""

TOP_JS = """
(function () {
  var b = document.querySelector('.gq-top'); if (!b) return;
  var set = function () { b.classList.toggle('is-on', window.scrollY > 600); };
  window.addEventListener('scroll', set, { passive: true }); set();
  b.addEventListener('click', function () {
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: calm ? 'instant' : 'smooth' });
  });
})();"""

TOP_BTN = ('<button class="gq-top" type="button" aria-label="Back to top"><svg viewBox="0 0 20 20" aria-hidden="true">'
           '<path d="M10 16V4M4.5 9.5L10 4l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2" '
           'stroke-linecap="round" stroke-linejoin="round"/></svg></button>')


def page(key, meta, footer):
    content = ''.join(render(e) for e in json.loads(read(key + '.json')))
    menu = '<ul class="gq-nav__links" id="gq-menu">' + ''.join(
        '<li%s><a href="%s"%s>%s</a></li>' % (' class="current-menu-item"' if k == key else '', p,
                                              ' aria-current="page"' if k == key else '', LABELS[k])
        for k, p in PAGES.items()) + '</ul>'
    header = (read('chrome.html') + '<header class="gq-header"><nav class="gq-nav gq-glass" aria-label="Main">'
              + read('logo.html') + menu + read('cta.html')
              + '<button class="gq-burger" aria-label="Open menu" aria-expanded="false" aria-controls="gq-menu">'
                '<span></span><span></span></button></nav></header>')
    scripts = ['<script>window.GQ_SITE=%s;</script>' % json.dumps({'assets': '/assets/', 'ajax': AJAX})]
    if key == 'home':
        scripts += ['<script src="/assets/gq-lens.js"></script>', '<script src="/assets/home.js"></script>',
                    '<script src="/assets/gq-snap.js"></script>']
    scripts += ['<script src="/assets/gq.js"></script>', '<script>%s%s</script>' % (ACCORDION_JS, TOP_JS)]
    title, desc, url = meta['title'], meta['description'], LIVE + PAGES[key]
    doc = f"""<!DOCTYPE html>
<html lang="en-US">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta name="theme-color" content="#000000">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&amp;family=Syne:wght@600;700;800&amp;display=swap">
<style>{BASE_CSS}</style>
<link rel="stylesheet" href="/assets/gq.css">
</head>
<body class="elementor-page gq-page page-{key}">
{header}<main id="main"><div class="elementor" data-elementor-type="wp-page">{content}</div></main>
<div class="elementor" data-elementor-type="container">{footer}</div>
{TOP_BTN}
{''.join(scripts)}
</body>
</html>
"""
    return fill(doc)


def main():
    shutil.rmtree(OUT, ignore_errors=True)
    shutil.copytree(os.path.join(PLUGIN, 'assets'), os.path.join(OUT, 'assets'))
    brand = os.path.join(ROOT, 'brand')
    for src, dst in (('favicon.ico', 'favicon.ico'), ('grovaq-favicon.svg', 'favicon.svg'),
                     ('apple-touch-icon.png', 'apple-touch-icon.png')):
        shutil.copy(os.path.join(brand, src), os.path.join(OUT, dst))
    meta = json.loads(read('meta.json'))
    footer = ''.join(render(e) for e in json.loads(read('footer.json')))
    for key, path in PAGES.items():
        folder = os.path.join(OUT, path.strip('/'))
        os.makedirs(folder, exist_ok=True)
        with open(os.path.join(folder, 'index.html'), 'w', encoding='utf-8') as f:
            f.write(page(key, meta[key], footer))
    with open(os.path.join(OUT, '404.html'), 'w', encoding='utf-8') as f:
        f.write('<!DOCTYPE html><meta charset="utf-8"><title>Page not found | GROVAQ</title>'
                '<meta http-equiv="refresh" content="0; url=/"><a href="/">Go to the GROVAQ home page</a>')
    print('Built', len(PAGES), 'pages into', OUT)


if __name__ == '__main__':
    main()
