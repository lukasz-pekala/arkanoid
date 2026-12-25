  // ---------- Input ----------
  const keys = {};
  window.addEventListener('keydown', e => {
    if (listeningForKey) {
      // Tab is a reserved hotkey (see FIXED_HOTKEYS) so tryCaptureKeybind would just reject it
      // with an "already in use" toast — but it used to reach tryCaptureKeybind at all, which
      // meant Tab's own job (cycling focus inside the Settings dialog while a "press a key"
      // prompt is up) never ran. Let it fall through to the same focus-trap handling as any
      // other time, instead of being swallowed here.
      if (e.key === 'Tab') { trapFocusTab(e); return; }
      e.preventDefault(); tryCaptureKeybind(e.key.toLowerCase()); return;
    }
    // Desktop#10: keep Tab cycling inside whichever overlay is topmost, instead of escaping to
    // browser chrome or a control visually stacked underneath it.
    if (e.key === 'Tab') { trapFocusTab(e); }
    keys[e.key.toLowerCase()] = true;
    // Don't hijack typing (e.g. the name-entry field) or button activation with the fire keys.
    const typingTarget = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'BUTTON');
    if (e.key.toLowerCase() === keymap.fire && !typingTarget) {
      e.preventDefault();
      if (state === 'playing') { if (!ball.launched) launchBall(); else fireAction('red'); }
      else if (state === 'spaceship') { shipFire('red'); }
    }
    if (e.key.toLowerCase() === keymap.greenFire && gameMode !== 'single' && !typingTarget) {
      e.preventDefault();
      if (state === 'playing') { if (!ball.launched) launchBall(); else fireAction('green'); }
      else if (state === 'spaceship') { shipFire('green'); }
    }
    // Weapon switching (Aug 2026 redesign): Q cycles P1 through owned weapons, I cycles P2 —
    // both keys otherwise unused, both sit near each player's existing control cluster
    // (Q near WASD/arrows, I near J/K/L). 1-4 / 6-9 direct-select by WEAPON_ORDER slot for
    // players who'd rather jump straight to a weapon than cycle to it.
    if (e.key.toLowerCase() === 'q' && state === 'playing') { e.preventDefault(); cycleWeapon('red'); }
    if (e.key.toLowerCase() === 'i' && state === 'playing' && gameMode !== 'single') { e.preventDefault(); cycleWeapon('green'); }
    const redSelectIdx = { '1': 0, '2': 1, '3': 2, '4': 3 }[e.key];
    if (redSelectIdx !== undefined && state === 'playing') { e.preventDefault(); selectWeaponByIndex('red', redSelectIdx); }
    const greenSelectIdx = { '6': 0, '7': 1, '8': 2, '9': 3 }[e.key];
    if (greenSelectIdx !== undefined && state === 'playing' && gameMode !== 'single') { e.preventDefault(); selectWeaponByIndex('green', greenSelectIdx); }
    if (e.key.toLowerCase() === 'p' || e.key === 'Escape') {
      if (state === 'playing' || state === 'spaceship') { e.preventDefault(); pauseGame(); }
      else if (state === 'paused') {
        e.preventDefault();
        if (e.key === 'Escape' && holidayActive && resumeCountdownTimer === null) {
          if (topmostA11yOverlay() !== pauseOverlay) { closeTopOverlay(); return; }
          if (!pauseRestartConfirmEl.classList.contains('hidden')) { cancelRestartBtn.click(); return; }
          if (!pauseQuitConfirmEl.classList.contains('hidden')) { cancelQuitBtn.click(); return; }
        }
        if (resumeCountdownTimer !== null) pauseGame(); else resumeGame();
      }
      else if (e.key === 'Escape') { if (closeTopOverlay()) e.preventDefault(); }
    }
    if (e.key.toLowerCase() === 'v' && state === 'playing') { e.preventDefault(); triggerSpecialBurst(); }
  });
  // Full keyboard navigation: Escape closes whichever menu/settings/help/etc. overlay is
  // currently on top, in a sensible priority order, so a keyboard-only player is never stuck
  // needing a mouse to back out of a screen. Returns true if it actually closed something.
  //
  // This used to keep its own hardcoded priority list, separately from (and in a different,
  // WRONG order than) topmostA11yOverlay()'s verified-correct real-stacking order below. Since
  // none of Help's four sub-screens (Brick/Capsule Guide, Collection, How To Play) hide Help
  // when they open on top of it, both stay unhidden at once — so with the old list, pressing
  // Escape once could silently close the invisible bottom layer (Help) while the visually
  // topmost dialog stayed open, with no visible change on screen at all. Deferring to
  // topmostA11yOverlay() (defined below, but hoisted — function declarations are visible
  // throughout this whole scope regardless of source order) means there's only one true source
  // of "what's actually on top" for both Tab-trapping and Escape to agree on.
  function closeTopOverlay() {
    // shopOverlay is deliberately excluded from topmostA11yOverlay() itself — it's a required
    // step between the spaceship stage and the next sector, not a dismissible menu.
    const top = topmostA11yOverlay();
    if (!top) return false;
    top.classList.add('hidden');
    return true;
  }

