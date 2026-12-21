  // ---------- Auto-pause when the tab/window loses focus ----------
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (state === 'playing' || state === 'spaceship')) pauseGame();
  });
  window.addEventListener('blur', () => {
    if (state === 'playing' || state === 'spaceship') pauseGame();
  });

