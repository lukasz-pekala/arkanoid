  // ---------- Haptic feedback (touch devices only; no-op everywhere else) ----------
  function vibrate(ms) {
    if (!isTouchDevice) return;
    try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { /* ignore */ }
  }
  // Mobile#1: hit-type-scaled haptics — a single flat buzz for every brick kill (weak jab or
  // boss-defeating blast alike) reads as the same event on the fingertips even though they're
  // wildly different in-game. Scales the buzz length/pattern to how big the hit actually was —
  // an ordinary brick stays a light tap, anything notable (special types, bosses, multi-brick
  // blasts/chains) escalates in both duration and, past a threshold, a short pulsed pattern
  // instead of one longer solid buzz, so a huge chain/blast is felt as distinctly "bigger",
  // not just "longer". `count` is the number of bricks the hit actually destroyed (1 for a
  // plain single-brick kill).
  function hapticForKill(count, opts) {
    opts = opts || {};
    if (opts.boss) { vibrate([20, 40, 20, 40, 30]); return; }
    if (count >= 8) { vibrate([18, 25, 18, 25, 22]); return; }
    if (count >= 4) { vibrate(28); return; }
    if (opts.special) { vibrate(16); return; } // explosive/gold/metal/conductor — notable but single-brick
    vibrate(8);
  }

