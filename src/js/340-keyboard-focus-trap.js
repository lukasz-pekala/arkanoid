  // ---------- Desktop#10: keyboard accessibility — focus trap + focus return for overlays ----------
  // A generic, MutationObserver-driven approach rather than touching every individual
  // open/close call site — overlays get shown/hidden from a couple dozen scattered places
  // (menu buttons, pause, closeTopOverlay's Escape handling, quit-to-menu teardown), and
  // reacting to the 'hidden' class itself is correct no matter which of those paths triggered
  // it. Shop is deliberately excluded, same reasoning as closeTopOverlay above: it's a required
  // step between stages, not a dismissible menu, and already has its own rebuild-aware focus
  // handling (see openShop() / the shop-rebuild focus-restore near buyUpgrade()).
  const A11Y_OVERLAYS = [
    pauseOverlay, settingsOverlay, howToPlayOverlay, helpOverlay, brickLegendOverlay, capsuleLegendOverlay,
    collectionOverlay, levelSelectOverlay, leaderboardOverlay
  ].filter(Boolean);
  // offsetParent !== null is the usual quick "is this rendered" check, but it's spec'd to always
  // return null for position:fixed elements even when they're fully visible on screen — and the
  // HUD buttons that open these overlays (settingsBtn, muteBtn, onscreenPauseBtn, …) are all
  // position:fixed. getClientRects().length works the same as offsetParent for the display:none /
  // detached cases this is meant to catch, but also correctly reports fixed elements as visible.
  function isVisible(el) {
    return !!el && el.getClientRects().length > 0;
  }
  function getFocusableIn(container) {
    if (!container) return [];
    return Array.from(container.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )).filter(el => !el.disabled && isVisible(el));
  }
  // Which overlay is ACTUALLY visually on top when more than one is open at once (the
  // stacking-without-hiding pattern means e.g. Help + Brick Guide, or Pause + Settings, can
  // both be unhidden simultaneously) — ordered by real CSS stacking, not just an arbitrary
  // list: collection/capsuleLegend/brickLegend/settings/howToPlay/help all share z-index:7 and
  // stack by DOM order among themselves (collection is declared last, so it paints over the rest
  // of that group; howToPlay sits between settings and help); pause/leaderboard/levelSelect have
  // no z-index at all, so the z-index:7 group always wins over them. Getting this order right
  // matters here — unlike Escape's closeTopOverlay, which only ever dismisses one layer at a time
  // and self-corrects on the next press, an Tab-trap that locks focus into the WRONG
  // (visually-hidden-underneath) layer would strand a keyboard user cycling through controls they
  // can't see or reach.
  function topmostA11yOverlay() {
    const priority = [
      collectionOverlay, capsuleLegendOverlay, brickLegendOverlay, settingsOverlay, howToPlayOverlay, helpOverlay,
      pauseOverlay, leaderboardOverlay, levelSelectOverlay
    ];
    for (const el of priority) {
      if (el && !el.classList.contains('hidden')) return el;
    }
    return null;
  }
  function trapFocusTab(e) {
    const overlay = topmostA11yOverlay();
    if (!overlay) return; // no overlay open — let Tab behave natively
    const panel = overlay.firstElementChild;
    const focusable = getFocusableIn(panel);
    if (!focusable.length) return;
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    else if (!panel.contains(document.activeElement)) {
      // Focus drifted outside the overlay entirely (e.g. a click landed on something behind
      // it) — pull it back in rather than letting Tab continue from wherever it ended up.
      e.preventDefault(); first.focus();
    }
  }
  // overlay element -> whatever had focus right before it opened, so closing it can return
  // focus there instead of leaving a keyboard-only player stranded on <body>.
  const overlayFocusTriggers = new Map();
  A11Y_OVERLAYS.forEach(overlay => {
    let wasHidden = overlay.classList.contains('hidden');
    new MutationObserver(() => {
      const isHidden = overlay.classList.contains('hidden');
      if (isHidden === wasHidden) return;
      wasHidden = isHidden;
      if (!isHidden) {
        overlayFocusTriggers.set(overlay, document.activeElement);
        const panel = overlay.firstElementChild;
        const readingPanel = ['howToPlayOverlay', 'brickLegendOverlay', 'capsuleLegendOverlay', 'collectionOverlay'].includes(overlay.id);
        if (readingPanel && panel) {
          panel.scrollTop = 0;
          panel.tabIndex = -1;
          panel.focus({ preventScroll: true });
        } else {
          const focusable = getFocusableIn(panel);
          if (focusable.length) focusable[0].focus();
        }
      } else {
        const trigger = overlayFocusTriggers.get(overlay);
        // isVisible (not offsetParent !== null) — offsetParent is spec'd to always return null
        // for position:fixed elements regardless of whether they're actually visible, and every
        // button that opens one of these overlays (settingsBtn, muteBtn, onscreenPauseBtn, …) is
        // position:fixed, so the offsetParent check used to silently fail here 100% of the time
        // and strand focus on <body> instead of returning it to the trigger.
        if (trigger && document.body.contains(trigger) && isVisible(trigger)) trigger.focus();
        overlayFocusTriggers.delete(overlay);
      }
    }).observe(overlay, { attributes: true, attributeFilter: ['class'] });
  });
  window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

