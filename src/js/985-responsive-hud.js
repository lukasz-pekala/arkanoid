  // Keep the playfield clear of the fixed HUD as its text wraps or scales.
  const hudElement = document.getElementById('hud');
  function syncHudHeight() {
    document.documentElement.style.setProperty('--hud-height', hudElement.getBoundingClientRect().height + 'px');
  }
  syncHudHeight();
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(syncHudHeight).observe(hudElement);
  else window.addEventListener('resize', syncHudHeight);
