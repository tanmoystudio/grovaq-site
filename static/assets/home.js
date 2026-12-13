if (document.getElementById("gq-dial"))
{ /* Ring system: each item rides its ring (radius in 600-unit space) at its own speed and stays upright.
     The loop always runs and only skips work while the dial is off screen. */
  const box = document.getElementById("gq-dial")
  const items = [...box.querySelectorAll(".gq-ob")].map(el => ({ el, r: +el.dataset.r, a: +el.dataset.a * Math.PI / 180, s: +el.dataset.s }))
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches
  let S = box.clientWidth, onScreen = true, t = 0, last = 0
  new ResizeObserver(() => { S = box.clientWidth; place() }).observe(box)
  if ("IntersectionObserver" in window) new IntersectionObserver(es => { onScreen = es[0].isIntersecting }).observe(box)
  function place() {
    const k = S / 600
    for (const it of items) {
      const th = it.a + t * it.s, w = it.el.offsetWidth
      it.el.style.transform = "translate(" + ((300 + Math.cos(th) * it.r) * k - w / 2).toFixed(1) + "px," + ((300 + Math.sin(th) * it.r) * k - w / 2).toFixed(1) + "px)"
    }
  }
  function frame(now) {
    const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now
    if (onScreen && !RM && !document.hidden) { t += dt * 1.6; place() }
    requestAnimationFrame(frame)
  }
  place(); requestAnimationFrame(frame)
}

if (document.getElementById("gq-pv")){
window.GQPreview = (() => {
  const $ = (id) => document.getElementById(id)
  const pv = $("gq-pv"), img = $("gq-pv-img"), body = $("gq-pv-body")
  let list = [], idx = 0, lastFocus = null
  function show(i) {
    idx = (i + list.length) % list.length
    const s = list[idx]
    $("gq-pv-title").textContent = s.title
    $("gq-pv-host").textContent = s.url ? s.url.replace(/^https?:\/\//, "").replace(/\/$/, "") : ""
    $("gq-pv-visit").href = s.url || "#"
    $("gq-pv-visit").style.display = s.url ? "" : "none"
    $("gq-pv-cap").innerHTML = ""
    const c1 = document.createTextNode(s.kicker || ""); const c2 = document.createElement("span"); c2.textContent = (idx + 1) + " / " + list.length
    $("gq-pv-cap").append(c1, c2)
    $("gq-pv-load").style.display = ""
    img.onload = () => { $("gq-pv-load").style.display = "none" }
    img.alt = s.alt || (s.title + " website screenshot")
    img.src = s.full || s.image
    body.scrollTop = 0
  }
  function open(i) {
    lastFocus = document.activeElement
    pv.hidden = false
    requestAnimationFrame(() => pv.classList.add("is-open"))
    document.documentElement.style.overflow = "hidden"
    show(i)
    $("gq-pv-x").focus()
  }
  function close() {
    pv.classList.remove("is-open")
    document.documentElement.style.overflow = ""
    setTimeout(() => { pv.hidden = true }, 350)
    if (lastFocus && lastFocus.focus) lastFocus.focus()
  }
  function init(slides) {
    list = slides
    $("gq-pv-x").addEventListener("click", close)
    $("gq-pv-prev").addEventListener("click", () => show(idx - 1))
    $("gq-pv-next").addEventListener("click", () => show(idx + 1))
    pv.addEventListener("click", (e) => { if (e.target === pv) close() })
    document.addEventListener("keydown", (e) => {
      if (pv.hidden) return
      if (e.key === "Escape") close()
      else if (e.key === "ArrowRight") show(idx + 1)
      else if (e.key === "ArrowLeft") show(idx - 1)
      else if (e.key === "Tab") {                     // keep focus inside the dialog
        const f = [...pv.querySelectorAll("a[href],button,[tabindex='0']")].filter(el => el.offsetParent !== null)
        if (!f.length) return
        if (e.shiftKey && document.activeElement === f[0]) { f[f.length - 1].focus(); e.preventDefault() }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { f[0].focus(); e.preventDefault() }
      }
    })
  }
  return { init, open, close }
})()
}
if (document.getElementById("gq-lens")) {
  const slides = [
    { kicker: "Website · Shopify store", title: "Männlich", url: "https://mannlich.com/", full: GQ_SITE.assets + "work/mannlich-full.webp", caption: "Shopify store for a German-formulated men's skincare brand: lip, body and intimate care, with bestsellers, combos and quick add-to-cart.", image: GQ_SITE.assets + "work/mannlich-cover.webp", alt: "Männlich website home page: men's skincare Shopify store" },
    { kicker: "Website · Shopify store", title: "Znisa", url: "https://www.znisa.com/", full: GQ_SITE.assets + "work/znisa-full.webp", caption: "Shopify store for designer Pakistani suits and Indian ethnic wear: lawn, festive and wedding collections, with an influencer closet.", image: GQ_SITE.assets + "work/znisa-cover.webp", alt: "Znisa website home page: designer ethnic wear Shopify store" },
    { kicker: "Website · Shopify store", title: "Ayouthveda", url: "https://www.ayouthveda.com/", full: GQ_SITE.assets + "work/ayouth-full.webp", caption: "Shopify store for an Ayurvedic personal-care brand: face, hair, bath and body, with shoppable videos and bestseller tabs.", image: GQ_SITE.assets + "work/ayouth-cover.webp", alt: "Ayouthveda website home page: Ayurvedic personal care Shopify store" },
    { kicker: "Website · WordPress store", title: "Skin World", url: "https://skinworldpharma.com/", full: GQ_SITE.assets + "work/skinworld-full.webp", caption: "WordPress store for a Pune skin and hair care pharmacy, organised by concern: acne, pigmentation, anti-ageing and more.", image: GQ_SITE.assets + "work/skinworld-cover.webp", alt: "Skin World Pharma website home page: skin care pharmacy store" },
    { kicker: "Website · Booking + shop", title: "Jyotir Veda", url: "https://jyotirveda.co.in/", full: GQ_SITE.assets + "work/jyotir-full.webp", caption: "Astrology consultations with online booking, service pages and a shop for gemstones, crystals and ritual kits.", image: GQ_SITE.assets + "work/jyotir-cover.webp", alt: "Jyotir Veda website home page: astrology consultation booking site" },
  ]
  GQLens(document.getElementById("gq-lens"), { slides, background: "rgba(0,0,0,.55)", ink: "#F3F1F7", label: "Client Projects — 2026", hint: "Click a site to preview", scrollTrack: document.getElementById("gq-lens-track"), onSelect: (i) => GQPreview.open(i) })
  GQPreview.init(slides)
}
