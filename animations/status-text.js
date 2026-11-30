/* Status text in 6 styles. RS.statusText(style) -> { el, overlay, set(label), done(), destroy() }
   'glass' returns its element as `overlay` (it sits over the stage); the others return `el` for under/beside it. */
(function () {
  const RS = (window.RS = window.RS || {});
  const clean = (s) => String(s || "").replace(/\s*·\s*\d+%\s*$/, "").replace(/…$|\.\.\.$/, "").trim();
  RS.cleanLabel = clean;

  RS.statusText = function (style) {
    const live = RS.el("div", "rs-status");
    live.setAttribute("aria-live", "polite");
    live.setAttribute("role", "status");
    let cur = "", timer = 0, typeT = 0, seen = [];
    const api = { el: live, overlay: null, style };

    if (style === "glass") {
      const g = RS.el("div", "rs-glass");
      g.append(RS.inline("pill"));
      const txt = RS.el("span", "txt"), tm = RS.el("span", "tm", "0s");
      g.append(txt, tm);
      const t0 = Date.now();
      timer = setInterval(() => { tm.textContent = Math.round((Date.now() - t0) / 1000) + "s"; }, 1000);
      api.overlay = g;
      live.classList.add("rs-sr");                     // screen-reader copy only
      live.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)";
      api.set = (label) => { const l = clean(label); if (!l || l === cur) return; cur = l; txt.textContent = l; live.textContent = l; };
    } else if (style === "ring") {
      const chip = RS.el("div", "rs-ringchip"), inner = RS.el("span"), no = RS.el("span", "no", "1");
      inner.append(no); chip.append(inner); live.append(chip);
      let txt = null;
      api.set = (label) => {
        const l = clean(label); if (!l || l === cur) return; cur = l;
        if (!seen.includes(l)) seen.push(l);
        const n = RS.el("span", "txt"); n.textContent = l;       // a fresh node restarts the roll-up
        if (txt) txt.replaceWith(n); else inner.append(n);
        txt = n; no.textContent = `step ${seen.length}`;
      };
    } else if (style === "steps") {
      const box = RS.el("div", "rs-steps"); live.append(box);
      api.set = (label) => {
        const l = clean(label); if (!l || l === cur) return; cur = l;
        if (!seen.includes(l)) seen.push(l);
        const i = seen.indexOf(l), prev = seen[i - 1];
        const row = (cls, ic, text) => { const r = RS.el("div", "row " + cls); const c = RS.el("span", "ic", ic); const t = RS.el("span"); t.textContent = text; r.append(c, t); return r; };
        box.replaceChildren(...[prev ? row("done", "✓", prev) : null, row("now", String(i + 1), l), row("next", "", "Image ready")].filter(Boolean));
      };
    } else {
      live.classList.add("rs-st-big");
      api.set = (label) => {
        const l = clean(label); if (!l || l === cur) return; cur = l;
        if (style === "focus") { const s = RS.el("span", "rs-focus"); s.textContent = l; live.replaceChildren(s); }
        else if (style === "typed") {
          clearInterval(typeT);
          const s = RS.el("span"), caret = RS.el("span", "rs-caret"); live.replaceChildren(s, caret);
          if (RS.reduced()) { s.textContent = l; return; }
          let k = 0; typeT = setInterval(() => { k = Math.min(l.length, k + 2); s.textContent = l.slice(0, k); if (k >= l.length) clearInterval(typeT); }, 100);
        } else { const s = RS.el("span", "rs-shimmer"); s.textContent = l; live.replaceChildren(s); }   // shimmer
      };
    }
    api.done = () => {
      clearInterval(timer); clearInterval(typeT);
      if (api.overlay) api.overlay.remove();
      const d = RS.el("span"); d.textContent = "Image ready"; d.style.color = "var(--ink)";
      live.className = "rs-status rs-st-big"; live.removeAttribute("style"); live.replaceChildren(d);
    };
    api.destroy = () => { clearInterval(timer); clearInterval(typeT); };
    return api;
  };
})();
