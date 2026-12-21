  // ---------- Fast restart / continue with Enter ----------
  // On the game-over and level-clear screens the primary action is already decided
  // (pendingContinue: fresh run / next sector), so Enter should just do it — mouse-free
  // retries were previously click-or-Tab-only. Guards: never steal Enter from the score
  // initials input, and never double-fire when a button already has focus (the browser
  // clicks focused buttons on Enter natively, which handles that case by itself).
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.repeat) return;
    if (state !== 'gameover' && state !== 'levelclear') return;
    const ae = document.activeElement;
    if (ae && /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(ae.tagName)) return;
    if (overlay.classList.contains('hidden')) return;
    // A pending name entry means a score is about to be lost: never skip past it. The input is
    // focused only after a short delay (and can lose focus), so the INPUT guard alone isn't enough.
    if (!scoreEntryEl.classList.contains('hidden')) return;
    if (typeof pendingContinue === 'function') {
      e.preventDefault();
      pendingContinue();
    }
  });
