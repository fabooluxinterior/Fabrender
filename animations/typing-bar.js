/* Typing bar. RS.typingBar(textarea) adds fresh-letter colour; RS.bar(state, label) switches
   waiting | sending | working | error on the surrounding .ring. */
(function () {
  const RS = (window.RS = window.RS || {});
  let ring = null, row = null, word = null;

  RS.typingBar = function (ta) {
    ring = ta.closest(".ring");
    if (ring && !ring.querySelector(".rs-streak")) {
      ring.append(RS.el("span", "rs-streak"));
      row = RS.el("div", "rs-workrow"); row.append(RS.inline("pill")); word = RS.el("span", "w"); row.append(word);
      const inp = ring.querySelector(".input"); if (inp) inp.prepend(row);
    }
    if (RS.reduced()) return;
    // Fresh letters: a mirror behind a transparent textarea shows the last 2 typed characters in orange for 140 ms
    const tw = RS.el("div", "rs-tw"), mir = RS.el("div", "rs-mirror");
    ta.parentNode.insertBefore(tw, ta); tw.append(mir, ta); ta.classList.add("rs-ghost");
    const cs = getComputedStyle(ta);
    ["fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "borderTopWidth", "borderLeftWidth", "textIndent"].forEach((k) => { mir.style[k] = cs[k]; });
    mir.style.borderStyle = "solid"; mir.style.borderColor = "transparent";
    let settleT = 0, last = ta.value;
    const paint = (fresh) => {
      const v = ta.value, n = fresh ? Math.min(2, Math.max(0, v.length - last.length)) : 0;
      const a = document.createTextNode(v.slice(0, v.length - n)), f = RS.el("span", "f");
      f.textContent = v.slice(v.length - n);
      mir.replaceChildren(a, f, document.createTextNode("​"));
      mir.scrollTop = ta.scrollTop;
      clearTimeout(settleT);
      if (n) settleT = setTimeout(() => f.classList.add("settle"), 10);
      last = v;
    };
    ta.addEventListener("input", (e) => paint(e.inputType && e.inputType.startsWith("insert")));
    ta.addEventListener("scroll", () => { mir.scrollTop = ta.scrollTop; });
    // value set from code (sending clears it): repaint
    const d = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value");
    Object.defineProperty(ta, "value", { get() { return d.get.call(this); }, set(v) { d.set.call(this, v); paint(false); }, configurable: true });
    paint(false);
  };

  RS.bar = function (state, label) {
    if (!ring) return;
    ring.classList.toggle("rs-sending", state === "sending");
    ring.classList.toggle("rs-working", state === "working");
    if (state === "working" && word && label) word.textContent = RS.cleanLabel ? RS.cleanLabel(label) : label;
    if (state === "error") { ring.classList.remove("rs-shake"); void ring.offsetWidth; ring.classList.add("rs-shake"); setTimeout(() => ring.classList.remove("rs-shake"), 400); }
  };
})();
