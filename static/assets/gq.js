/* =====================================================================
   GROVAQ — global script (vanilla, ~5 KB, no libraries)
   Elementor: Custom Code (Site Settings > Custom Code, location
   "End of body", or an HTML widget in the footer template) wrapped in
   <script>…</script>. Every module checks that its elements exist.
   ===================================================================== */
{
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SMALL = matchMedia('(max-width: 767px)').matches;
  const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* Elementor: classes sit on the widget wrapper; move headline effects to the heading itself */
  $$('.elementor-widget-heading.gq-split').forEach(w => { const h = w.querySelector('.elementor-heading-title'); w.classList.remove('gq-split'); h && h.classList.add('gq-split'); });

  /* 1. Page-load intro: fade the loader, then let the hero play */
  const ready = () => document.documentElement.classList.add('gq-loaded');
  if (document.readyState === 'complete') setTimeout(ready, 250);
  else addEventListener('load', () => setTimeout(ready, 250));
  setTimeout(ready, 2200); // never hold content hostage

  /* 2. Split headlines into masked words (.gq-split). Keeps nested
        spans (e.g. .gq-grad) so the gradient word survives. */
  let wi = 0;
  const splitNode = (node, host) => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(t => {
          if (!t) return;
          if (/^\s+$/.test(t)) { frag.append(' '); return; }
          const w = document.createElement('span'); w.className = 'gq-w';
          const i = document.createElement('span'); i.textContent = t;
          i.style.setProperty('--i', wi++); w.append(i); frag.append(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') splitNode(n, host);
    });
  };
  $$('.gq-split').forEach(el => { wi = 0; el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim()); splitNode(el, el); $$('.gq-w', el).forEach(w => w.setAttribute('aria-hidden', 'true')); });

  /* 3. Scroll reveal: fires when ~18% of the element is in view, once */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-in');
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -18% 0px', threshold: 0 });
  $$('.gq-reveal, .gq-split').forEach(el => io.observe(el));

  /* 4. Count-up numbers: <span class="gq-count" data-to="120" data-dec="0" data-suffix="+"> */
  const fmt = (v, d) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const countIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target, to = +el.dataset.to, d = +(el.dataset.dec || 0), pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
    countIO.unobserve(el);
    if (RM) { el.textContent = pre + fmt(to, d) + suf; return; }
    const t0 = performance.now(), dur = 1600;
    const tick = t => { const p = clamp((t - t0) / dur, 0, 1), k = 1 - Math.pow(1 - p, 4);
      el.textContent = pre + fmt(to * k, d) + suf; if (p < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }), { rootMargin: '0px 0px -15% 0px' });
  $$('.gq-count').forEach(el => countIO.observe(el));

  /* 5. Scramble text on key words: <span class="gq-scramble">Growth</span> */
  const glyphs = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&';
  const scramble = el => {
    const final = el.dataset.text || el.textContent; el.dataset.text = final;
    if (RM) return; let f = 0; const total = 22;
    const run = () => { el.textContent = final.split('').map((c, i) => c === ' ' ? ' ' : (i < (f / total) * final.length ? c : glyphs[(Math.random() * glyphs.length) | 0])).join('');
      if (f++ < total) requestAnimationFrame(run); else el.textContent = final; };
    run();
  };
  const scrIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { scramble(e.target); scrIO.unobserve(e.target); } }), { rootMargin: '0px 0px -20% 0px' });
  $$('.gq-scramble').forEach(el => { el.setAttribute('aria-label', el.textContent); scrIO.observe(el); el.addEventListener('mouseenter', () => scramble(el)); });

  /* 6. One rAF scroll loop: nav hide/show, parallax, outline fill, timeline */
  const header = document.querySelector('.gq-header');
  const par = RM ? [] : $$('[data-speed]').filter(el => !(SMALL && el.dataset.mobile === 'off'));
  /* Outline-to-fill, line by line: split into word spans, then group the words into visual lines. */
  const fills = $$('.gq-fill').map(el => {
    const words = [];
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    const frag = document.createDocumentFragment();
    el.textContent.trim().split(/\s+/).forEach((w, i) => {
      if (i) frag.append(' ');
      const s = document.createElement('span'); s.className = 'gq-fw'; s.textContent = w; s.setAttribute('aria-hidden', 'true');
      frag.append(s); words.push(s);
    });
    el.replaceChildren(frag); el.classList.add('is-split');
    return { el, words, lines: [] };
  });
  const measureFills = () => fills.forEach(f => {          // which line is each word on, and where on that line
    const lines = []; let cur = null, top = null;
    f.words.forEach(w => {
      const t = w.offsetTop;
      if (top === null || Math.abs(t - top) > 4) { cur = { words: [], left: Infinity, right: -Infinity }; lines.push(cur); top = t; }
      const l = w.offsetLeft, r = l + w.offsetWidth;
      cur.words.push({ w, l, r }); cur.left = Math.min(cur.left, l); cur.right = Math.max(cur.right, r);
    });
    f.lines = lines; f.last = -1;
  });
  measureFills();
  document.fonts && document.fonts.ready.then(() => { measureFills(); onScroll(); });
  const rails = $$('.gq-process');
  let lastY = scrollY, ticking = false;
  const onScroll = () => {
    const y = scrollY, vh = innerHeight;
    if (header) {
      if (y > lastY + 4 && y > 160 && !header.classList.contains('is-open')) header.classList.add('is-hidden');
      else if (y < lastY - 4 || y < 160) header.classList.remove('is-hidden');
    }
    lastY = y;
    par.forEach(el => {               // data-speed 0.1–0.4; positive moves slower than scroll
      const r = (el.closest('.gq-bare')?.parentElement || el.parentElement).getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const c = r.top + r.height / 2 - vh / 2;
      el.style.transform = `translate3d(0, ${(-c * +el.dataset.speed).toFixed(1)}px, 0)`;
    });
    fills.forEach(f => {              // whole paragraph: 0 when its top reaches 85% vh → 1 when its bottom reaches 45% vh
      const r = f.el.getBoundingClientRect();
      const P = RM ? 1 : clamp((vh * .85 - r.top) / Math.max(1, vh * .4 + r.height), 0, 1);
      if (Math.abs(P - f.last) < 0.0005) return; f.last = P;
      const n = f.lines.length;
      f.lines.forEach((ln, i) => {                // line i fills during its own slice of P, left → right
        const lp = clamp(P * n - i, 0, 1), edge = ln.left + lp * (ln.right - ln.left);
        ln.words.forEach(o => o.w.style.setProperty('--p', (clamp((edge - o.l) / Math.max(1, o.r - o.l), 0, 1) * 100).toFixed(1)));
      });
    });
    rails.forEach(p => {
      const r = p.getBoundingClientRect(), mid = vh * .55;
      const pct = clamp((mid - r.top) / r.height, 0, 1) * 100;
      p.style.setProperty('--p', pct.toFixed(1));
      $$('.gq-step', p).forEach(s => s.classList.toggle('is-active', s.getBoundingClientRect().top < mid));
    });
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', () => { measureFills(); onScroll(); }); onScroll();

  /* 7. Mobile menu */
  const burger = document.querySelector('.gq-burger');
  burger?.addEventListener('click', () => {
    const open = header.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', open);
  });
  $$('.gq-nav__links a').forEach(a => a.addEventListener('click', () => { header?.classList.remove('is-open'); burger?.setAttribute('aria-expanded', 'false'); }));

  /* 8. Magnetic buttons (fine pointers only) */
  if (FINE && !RM) $$('.gq-magnetic').map(b => b.querySelector('.elementor-button') || b).forEach(b => {
    b.addEventListener('mousemove', e => { const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px, ${(e.clientY - r.top - r.height / 2) * .35}px)`; });
    b.addEventListener('mouseleave', () => { b.style.transform = ''; });
  });

  /* 9. Glass tilt (subtle, max 6deg) */
  if (FINE && !RM) $$('.gq-tilt').forEach(c => {
    c.addEventListener('mousemove', e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.transform = `perspective(900px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg)`; });
    c.addEventListener('mouseleave', () => { c.style.transform = ''; });
  });

  /* 10. Cursor-following preview on large service links */
  const list = document.querySelector('.gq-svc-list');
  const prev = document.querySelector('.gq-svc-cursor');
  if (list && prev && FINE && !RM) {
    let tx = 0, ty = 0, cx = 0, cy = 0, raf;
    const loop = () => { cx += (tx - cx) * .14; cy += (ty - cy) * .14; prev.style.transform = `translate(${cx}px, ${cy}px)`; raf = requestAnimationFrame(loop); };
    list.addEventListener('mousemove', e => { const r = list.getBoundingClientRect(); tx = e.clientX - r.left + 24; ty = e.clientY - r.top - 90; });
    list.addEventListener('mouseenter', () => { prev.classList.add('is-on'); raf = requestAnimationFrame(loop); });
    list.addEventListener('mouseleave', () => { prev.classList.remove('is-on'); cancelAnimationFrame(raf); });
    $$('.gq-svc', list).forEach(s => s.addEventListener('mouseenter', () => { prev.dataset.v = s.dataset.v; }));
  }
  /* Service list: hover-expand on desktop, tap-to-expand on touch */
  $$('.gq-svc').forEach(s => {
    const btn = s.querySelector('.gq-svc__row');
    btn?.addEventListener('click', () => { const open = !s.classList.contains('is-open');
      $$('.gq-svc').forEach(o => { o.classList.remove('is-open'); o.querySelector('.gq-svc__row')?.setAttribute('aria-expanded', 'false'); });
      if (open) { s.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); } });
  });

  /* 11. Contact form */
  const form = document.querySelector('#gq-form');
  if (form) {
    const q = new URLSearchParams(location.search).get('service');
    const pick = { web: 'Website Development', brand: 'Branding', uiux: 'UI/UX Design', graphic: 'Graphic Design' }[q];
    if (pick) form.elements.service.value = pick;
    const msg = { name: 'Please tell us your name.', email: 'Enter a valid email, like you@brand.com.', service: 'Pick the service closest to your project.', details: 'A sentence or two about the project helps us reply properly.' };
    const check = f => { const ok = f.checkValidity(); const w = f.closest('.gq-field'); w.classList.toggle('has-error', !ok);
      const e = w.querySelector('.gq-err'); if (e) e.textContent = ok ? '' : (msg[f.name] || 'Please check this field.'); return ok; };
    $$('[required]', form).forEach(f => f.addEventListener('blur', () => check(f)));
    form.addEventListener('submit', e => {
      e.preventDefault();
      const bad = $$('[required]', form).filter(f => !check(f));
      if (bad.length) { bad[0].focus(); return; }
      const btn = form.querySelector('[type=submit]'), fail = form.querySelector('.gq-form-fail');
      btn.disabled = true; if (fail) fail.textContent = '';
      const data = new FormData(form); data.append('action', 'grovaq_brief');
      fetch(GQ_SITE.ajax, { method: 'POST', body: data }).then(r => r.json()).then(r => {
        if (!r.success) throw new Error(r.data || '');
        form.hidden = true;
        const done = document.querySelector('#gq-form-done'); done.hidden = false; done.focus();
      }).catch(() => { if (fail) fail.textContent = 'Your message could not be sent. Please email hello@grovaq.com instead.'; })
        .finally(() => { btn.disabled = false; });
    });
    document.querySelector('#gq-form-reset')?.addEventListener('click', () => { form.reset(); form.hidden = false; document.querySelector('#gq-form-done').hidden = true; });
  }

  /* 12. Year in footer */
  $$('.gq-year').forEach(el => { el.textContent = new Date().getFullYear(); });
}
