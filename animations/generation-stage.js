/* Generation stage. RS.stage({stage, status}) -> { el, update(label, progress), finish(imageUrl) -> Promise, fail(), destroy() }
   Driven only by the render job's real status: update() is called on every poll, never by a timer. */
(function () {
  const RS = (window.RS = window.RS || {});
  const N = 28, ease = (x) => 1 - Math.pow(1 - x, 3), clamp = (x) => Math.max(0, Math.min(1, x));
  const wait = (ms) => new Promise((r) => setTimeout(r, RS.reduced() ? Math.min(ms, 300) : ms));
  let uidn = 0;

  /* ---------- Dot field: gather -> think -> become pixels ---------- */
  function dotField(canvas) {
    const ctx = canvas.getContext("2d"), t0 = performance.now(), dots = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = Math.random() * 6.283, r = 1.5 + Math.random() * 0.9;
      dots.push({ i, j, sx: Math.cos(a) * r, sy: Math.sin(a) * r, delay: Math.random() * 0.4 });
    }
    const f = { pixT: 0, colors: null, colT: 0 };
    f.stop = RS.loop((now) => {
      const { w, h, d } = RS.fit(canvas), t = (now - t0) / 1000;
      ctx.clearRect(0, 0, w, h);
      const S = Math.min(w, h) * 0.37, cx = w / 2, cy = h / 2, k = S / 190;
      const gather = clamp(t / 2.5);
      const pe = f.pixT ? ease(clamp((now - f.pixT) / 4500)) : 0;          // become pixels: 4.5 s
      const ce = f.colT ? ease(clamp((now - f.colT) / 900)) : 0;            // blend to the sampled image
      const tilt = 0.55 * (1 - pe), sway = 0.55 * Math.sin(t * 0.6) * (1 - pe), wave = 1 - pe;
      const cX = Math.cos(tilt), sX = Math.sin(tilt), cY = Math.cos(sway), sY = Math.sin(sway);
      const rip = (t % 2.2) / 2.2, cell = (S * 2 * 0.9) / N;
      for (const p of dots) {
        const u = (p.i / (N - 1)) * 2 - 1, v = (p.j / (N - 1)) * 2 - 1;
        const z = (0.42 * (1 - u * u) * (1 - v * v) + 0.12 * Math.sin(2.4 * u + 1.6 * t) * Math.cos(2 * v + 1.1 * t)) * wave;
        const x0 = u * 0.9, y0 = v * 0.9;
        const x1 = x0 * cY + z * sY, z1 = -x0 * sY + z * cY;
        const y1 = y0 * cX - z1 * sX, z2 = y0 * sX + z1 * cX;
        const per = 3.2 / (3.2 - z2);
        const g = ease(clamp(gather * 1.4 - p.delay));
        const X = p.sx + (x1 * per - p.sx) * g, Y = p.sy + (y1 * per - p.sy) * g;
        const depth = clamp((z2 + 0.45) / 0.9);
        const row = clamp(pe * 1.6 - ((v + 1) / 2) * 0.6);                  // top rows first
        let col = RS.brandAt((v + 1) / 2);
        const dr = Math.abs(Math.hypot(u, v) / 1.414 - rip);
        if (dr < 0.06 && !pe) col = RS.mix(col, [255, 255, 255], 1 - dr / 0.06);
        if (f.colors) col = RS.mix(col, f.colors[p.j * N + p.i], ce * row);
        const rad = ((0.8 + 1.7 * depth) * k * d) * (1 - row) + cell * 0.46 * row;
        const alpha = (0.25 + 0.75 * depth) * (1 - row) + row;
        ctx.fillStyle = `rgba(${col[0] | 0},${col[1] | 0},${col[2] | 0},${alpha * g})`;
        ctx.beginPath(); ctx.arc(cx + X * S, cy + Y * S, Math.max(0.5, rad), 0, 6.283); ctx.fill();
      }
    });
    f.toPixels = () => { if (!f.pixT) f.pixT = performance.now(); };
    f.setColors = (c) => { f.colors = c; f.colT = performance.now(); f.toPixels(); };
    return f;
  }

  // Sample the final image at 28x28 for the "become pixels" colours
  function sample(url) {
    return new Promise((res) => {
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement("canvas"); c.width = c.height = N;
          const x = c.getContext("2d"), s = Math.min(img.width, img.height);
          x.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, N, N);
          const dta = x.getImageData(0, 0, N, N).data, out = [];
          for (let i = 0; i < N * N; i++) out.push([dta[i * 4], dta[i * 4 + 1], dta[i * 4 + 2]]);
          res({ img, colors: out });
        } catch (_) { res({ img, colors: null }); }
      };
      img.onerror = () => res({ img: null, colors: null });
      img.src = url;
    });
  }

  RS.stage = function (variant) {
    variant = variant || { stage: "dots", status: "shimmer" };
    const id = "rsg" + ++uidn;
    const wrap = RS.el("div", "rs-gen");
    wrap.dataset.stage = variant.stage; wrap.dataset.status = variant.status;
    const st = RS.el("div", "rs-stage");
    let field = null, stopSphere = null;
    if (variant.stage === "dots") { const cv = RS.el("canvas", "rs-cv"); st.append(cv); field = dotField(cv); }
    else if (variant.stage === "sphere") { const cv = RS.el("canvas", "rs-sphere"); st.append(cv); stopSphere = RS.sphere(cv); }
    else st.append(RS.lightPill());
    st.insertAdjacentHTML("beforeend",
      `<svg class="rs-edge" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5E4D9C"/><stop offset="1" stop-color="#EF6A23"/></linearGradient></defs>` +
      `<rect x="0.75" y="0.75" width="98.5" height="98.5" rx="7" ry="7" pathLength="100" stroke="url(#${id})" stroke-dasharray="100" stroke-dashoffset="100"/></svg>` +
      `<span class="rs-glint"></span><span class="rs-tick" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg></span>`);
    const rect = st.querySelector("rect");
    const ro = window.ResizeObserver ? new ResizeObserver(() => { const s = st.clientWidth || 400; const r = (36 / s) * 100; rect.setAttribute("rx", r); rect.setAttribute("ry", r); }) : null;
    if (ro) ro.observe(st);
    const status = RS.statusText(variant.status);
    if (status.overlay) st.append(status.overlay);
    wrap.append(st, status.el);
    if (variant.status === "steps") wrap.classList.add("beside");

    let prog = 0, finished = false;
    const api = { el: wrap, variant };
    api.update = (label, progress) => {
      if (finished) return;
      if (label) status.set(label);
      if (progress != null && progress > prog) { prog = Math.min(98, progress); rect.setAttribute("stroke-dashoffset", String(100 - prog)); }
      if (field && /4K|sharpen|detail/i.test(label || "")) field.toPixels();          // the 4K pass has started
    };
    api.finish = async (url) => {
      if (finished) return; finished = true;
      rect.setAttribute("stroke-dashoffset", "0");
      const { img, colors } = await sample(url);
      if (field && colors) { field.setColors(colors); await wait(1400); }            // dots take the render's colours
      const fin = img || RS.el("img"); if (!img) fin.src = url;
      fin.className = "rs-final"; fin.alt = ""; st.append(fin);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      st.classList.add("resolve"); await wait(1600);                                   // resolve: blur 16px -> 0
      st.classList.add("ready"); status.done(); await wait(1100);                      // ready: glint + tick
      api.destroy();
    };
    api.fail = () => { finished = true; st.classList.add("fail"); api.destroy(); };
    api.destroy = () => { if (field) field.stop(); if (stopSphere) stopSphere(); if (ro) ro.disconnect(); status.destroy(); };
    return api;
  };
})();
