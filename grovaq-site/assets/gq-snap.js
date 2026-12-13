/* GROVAQ growth snapshot: an illustrative timeline that plays as you scroll.
   Scroll progress p (0..1) -> day t: first third plays days 0-30, second 30-90, last 90-365. */
if (document.getElementById("gq-snap-track") && document.getElementById("gq-snap-svg")) {
  const track = document.getElementById("gq-snap-track")
  const $ = (id) => document.getElementById(id)
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches
  const wob = (d) => 1.6 * Math.sin(d / 6.3) + 1.2 * Math.sin(d / 17.1 + 1) + 0.9 * Math.sin(d / 41 + 2)
  const leads = (d) => d < 0 ? 40 + 0.6 * wob(d) : 40 + 125 * (1 - Math.exp(-d / 120)) + wob(d) * Math.min(1, d / 25)
  const load = (d) => d < 0 ? 4.1 : 1.2 - 0.2 * (1 - Math.exp(-d / 150))
  const conv = (d) => d < 0 ? 1.4 : 1.4 + 3.2 * (1 - Math.exp(-d / 60))
  const bounce = (d) => d < 0 ? 62 : 62 - 38 * (1 - Math.exp(-d / 50))
  const dayAt = (p) => p <= 1 / 3 ? p * 3 * 30 : p <= 2 / 3 ? 30 + (p - 1 / 3) * 3 * 60 : 90 + (p - 2 / 3) * 3 * 275
  const W = 560, Y0 = 208, Y1 = 16, VMAX = 175
  const y = (v) => Y0 - (v / VMAX) * (Y0 - Y1)
  const segs = [...track.querySelectorAll(".gq-seg button")]
  const svgEl = $("gq-snap-svg")
  let shown = 0, goal = 0, raf = 0
  function render(p) {
    const t = Math.max(0.001, dayAt(p))
    const R = Math.max(30, t), pre = R * 0.16, X0 = 12, X1 = W - 14
    const x = (d) => X0 + ((d + pre) / (R + pre)) * (X1 - X0)
    const N = 140, pts = []
    for (let i = 0; i <= N; i++) { const d = -pre + (i / N) * (t + pre); pts.push([x(d), y(leads(d))]) }
    const line = "M" + pts.map(q => q[0].toFixed(1) + " " + q[1].toFixed(1)).join(" L")
    $("gq-snap-line").setAttribute("d", line)
    $("gq-snap-area").setAttribute("d", line + " L" + pts[N][0].toFixed(1) + " " + Y0 + " L" + pts[0][0].toFixed(1) + " " + Y0 + "Z")
    const [hx, hy] = pts[N]
    for (const id of ["gq-snap-dot", "gq-snap-halo"]) { $(id).setAttribute("cx", hx.toFixed(1)); $(id).setAttribute("cy", hy.toFixed(1)) }
    const lx = x(0).toFixed(1)
    $("gq-snap-launch").setAttribute("x1", lx); $("gq-snap-launch").setAttribute("x2", lx); $("gq-snap-launch-t").setAttribute("x", (+lx + 8).toFixed(1))
    const k = 560 / Math.max(240, svgEl.clientWidth || 560)
    const step = R <= 45 ? 7 : R <= 150 ? 30 : 90
    let ticks = ""
    for (let d = step; d <= R + 0.01; d += step) {
      const tx = x(d); if (tx > X1 - 16 * k) continue
      if (k > 1.4 && step === 7 && (d / 7) % 2) continue
      ticks += '<text x="' + tx.toFixed(1) + '" y="232" text-anchor="middle">' + (step === 7 ? "Day " + d : "Mo " + d / 30) + "</text>"
    }
    $("gq-snap-ticks").innerHTML = ticks
    $("gq-snap-ticks").setAttribute("font-size", (11 * k).toFixed(1))
    $("gq-snap-launch-t").setAttribute("font-size", (12 * k).toFixed(1))
    $("gq-snap-launch-t").setAttribute("y", (16 + 12 * k).toFixed(1))
    const v = leads(t)
    $("gq-snap-val").textContent = Math.round(v)
    $("gq-snap-chip").textContent = "▲ " + Math.round((v / 40 - 1) * 100) + "%"
    $("gq-snap-day").textContent = t >= 364.5 ? "1 year" : "Day " + Math.round(t)
    $("gq-k-load").textContent = load(t).toFixed(1) + "s"
    $("gq-k-conv").textContent = conv(t).toFixed(1) + "%"
    $("gq-k-bounce").textContent = Math.round(bounce(t)) + "%"
    $("gq-snap-prog").style.setProperty("--p", p.toFixed(4))
    const on = t <= 30.5 ? 0 : t <= 90.5 ? 1 : 2
    segs.forEach((b, i) => { b.classList.toggle("on", i === on); b.setAttribute("aria-pressed", i === on) })
  }
  const stick = track.querySelector(".gq-snap-stick"), dash = track.querySelector(".gq-dash")
  // Pin only when the whole section fits the screen; otherwise it plays as it scrolls past.
  const pinCheck = () => {
    const wrap = stick.querySelector(".gq-snap")
    track.classList.add("is-pinned")
    track.classList.toggle("is-pinned", wrap.offsetHeight + (innerWidth > 900 ? 88 : 76) <= innerHeight)
  }
  const pinned = () => track.classList.contains("is-pinned")
  const progress = () => {
    const r = track.getBoundingClientRect()
    if (pinned()) return Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight)))
    return Math.max(0, Math.min(1, (innerHeight * 0.9 - dash.getBoundingClientRect().top) / (innerHeight * 0.9)))
  }
  const tick = () => {
    raf = 0
    shown += (goal - shown) * (RM ? 1 : 0.18)
    if (Math.abs(goal - shown) < 0.0005) shown = goal
    render(shown)
    if (shown !== goal) raf = requestAnimationFrame(tick)
  }
  const play = () => { if (!raf) raf = requestAnimationFrame(tick) }
  const update = () => { goal = progress(); play() }
  addEventListener("scroll", update, { passive: true })
  addEventListener("resize", () => { pinCheck(); update() })
  document.fonts && document.fonts.ready.then(() => { pinCheck(); update() })
  // Sideways trackpad swipe or Shift+wheel over the chart scrubs the timeline.
  track.addEventListener("wheel", (e) => {
    const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0)
    if (!dx) return
    e.preventDefault()
    if (pinned()) scrollBy(0, dx * 2)
    else { goal = Math.max(0, Math.min(1, goal + dx / 1500)); play() }
  }, { passive: false })
  let tx0 = 0, ty0 = 0, lastTX = 0, horiz = null
  dash.addEventListener("touchstart", (e) => { const t = e.touches[0]; tx0 = lastTX = t.clientX; ty0 = t.clientY; horiz = null }, { passive: true })
  dash.addEventListener("touchmove", (e) => {
    const t = e.touches[0], dx = t.clientX - tx0, dy = t.clientY - ty0
    if (horiz === null && Math.abs(dx) + Math.abs(dy) > 8) horiz = Math.abs(dx) > Math.abs(dy)
    if (!horiz) return
    e.preventDefault()
    const step = t.clientX - lastTX; lastTX = t.clientX
    if (pinned()) scrollBy(0, -step * 3)
    else { goal = Math.max(0, Math.min(1, goal - step / 600)); play() }
  }, { passive: false })
  // Range buttons jump to the end of that range.
  segs.forEach(b => b.addEventListener("click", () => {
    const p = +b.dataset.p
    if (pinned()) {
      const r = track.getBoundingClientRect()
      scrollTo({ top: scrollY + r.top + p * (r.height - innerHeight) + 1, behavior: RM ? "auto" : "smooth" })
    } else { goal = p; play() }
  }))
  pinCheck(); render(0); update()
}
