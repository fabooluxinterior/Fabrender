/* Picks a different stage style and status-text style for every render (shuffle bags in localStorage). */
(function () {
  const RS = (window.RS = window.RS || {});
  const STAGES = ["dots", "sphere", "pill"];
  const STATUS = ["shimmer", "focus", "typed", "glass", "ring", "steps"];
  let memLast = null;                                  // fallback when storage is blocked

  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };

  function draw(key, all, fits) {
    let st = read(key) || { bag: [], last: null };
    for (let guard = 0; guard < all.length * 2; guard++) {
      if (!st.bag || !st.bag.length) {
        st.bag = shuffle(all);
        if (st.bag[0] === st.last && st.bag.length > 1) [st.bag[0], st.bag[1]] = [st.bag[1], st.bag[0]];
      }
      const pick = st.bag.shift();
      if (fits(pick)) { st.last = pick; if (!write(key, st)) return null; return pick; }
    }
    return all.find(fits);
  }

  // kind: "render" | "revision". Revisions (chat edits) always use the light, quick glass light-pill.
  RS.pickVariant = function (kind) {
    const wide = window.innerWidth >= 1024;
    const stage = kind === "revision" ? "pill" : draw("rs.stageBag", STAGES, () => true);
    const fitsStatus = (s) => (s !== "steps" || wide) && (s !== "glass" || true);   // every stage sits on night, so glass always fits
    let status = draw("rs.statusBag", STATUS, fitsStatus);
    let out = { stage: stage || STAGES[Math.floor(Math.random() * STAGES.length)], status };
    if (!status) {                                        // storage failed: random, never the same pair twice in a row
      do {
        out = { stage: kind === "revision" ? "pill" : STAGES[Math.floor(Math.random() * 3)], status: STATUS.filter(fitsStatus)[Math.floor(Math.random() * STATUS.filter(fitsStatus).length)] };
      } while (memLast && memLast.stage === out.stage && memLast.status === out.status);
    }
    memLast = out;
    return out;
  };
  RS.STAGES = STAGES; RS.STATUS = STATUS;
})();
