/* Loaders + shared animation helpers. Exposes window.RS. No dependencies. */
(function () {
  const RS = (window.RS = window.RS || {});
  const reduced = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  RS.reduced = reduced;

  // One rAF loop per animation; paused while the tab is hidden, stopped by the returned function.
  RS.loop = function (fn) {
    const o = { on: true, raf: 0 };
    const tick = (t) => {
      if (!o.on) return;
      if (document.visibilityState === "visible") fn(t);
      o.raf = requestAnimationFrame(tick);
    };
    if (reduced()) { requestAnimationFrame((t) => fn(t)); return () => {}; }   // one still frame only
    o.raf = requestAnimationFrame(tick);
    return () => { o.on = false; cancelAnimationFrame(o.raf); };
  };

  // devicePixelRatio-aware canvas sizing
  RS.fit = function (cv) {
    const r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    return { w, h, d };
  };

  RS.el = function (tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };

  // Brand gradient across depth/height: orange (top) -> mauve -> purple (bottom)
  const TOP = [255, 154, 92], MID = [194, 110, 138], BOT = [123, 104, 200];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  RS.brandAt = (t) => (t < 0.5 ? mix(TOP, MID, t * 2) : mix(MID, BOT, (t - 0.5) * 2));
  RS.mix = mix;

  /* ---------- Glass light-pill ---------- */
  RS.lightPill = () => RS.el("div", "rs-lightpill", '<span class="band"></span>');

  /* ---------- Particle sphere: 380 dots on a Fibonacci sphere ---------- */
  RS.sphere = function (canvas, opts) {
    opts = opts || {};
    const step = opts.mini ? 6 : 1, pts = [], n = 380, ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i += step) {
      const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), th = ga * i;
      pts.push([Math.cos(th) * r, y, Math.sin(th) * r]);
    }
    const ctx = canvas.getContext("2d"), t0 = performance.now();
    return RS.loop((now) => {
      const { w, h, d } = RS.fit(canvas), t = (now - t0) / 1000;
      ctx.clearRect(0, 0, w, h);
      const R = Math.min(w, h) * 0.36, cx = w / 2, cy = h / 2, a = t * 0.4, ca = Math.cos(a), sa = Math.sin(a);
      for (const [x0, y0, z0] of pts) {
        const wob = 1 + 0.14 * Math.sin(3 * y0 + t * 1.3) + 0.08 * Math.sin(4 * x0 - t * 1.7);
        const x = (x0 * ca + z0 * sa) * wob, z = (-x0 * sa + z0 * ca) * wob, y = y0 * wob;
        const p = 3 / (3 - z), depth = (z + 1.2) / 2.4;
        const c = RS.brandAt((y + 1) / 2);
        ctx.fillStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${0.25 + 0.75 * depth})`;
        ctx.beginPath();
        ctx.arc(cx + x * R * p, cy + y * R * p, (opts.mini ? 0.9 : 0.8 + 1.9 * depth) * d, 0, 6.283);
        ctx.fill();
      }
    });
  };

  /* ---------- Inline loaders ---------- */
  RS.inline = function (kind) {
    if (kind === "pill") return RS.el("span", "rs-mini-pill", '<span class="band"></span>');
    if (kind === "wave") return RS.el("span", "rs-dotwave", "<i></i><i></i><i></i><i></i><i></i>");
    if (kind === "ring") return RS.el("span", "rs-gring");
    if (kind === "orb") return RS.el("span", "rs-orb");
    if (kind === "sphere") { const c = RS.el("canvas", "rs-mini-sphere"); requestAnimationFrame(() => RS.sphere(c, { mini: true })); return c; }
    return RS.el("span", "rs-gring");
  };
})();
