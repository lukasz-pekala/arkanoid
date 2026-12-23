  // ---------- Auto-pause when the tab/window loses focus ----------
  function pauseOnFocusLoss() {
    if (state === 'mechanicPreview') closeMechanicPreview();
    if (state === 'playing' || state === 'spaceship') pauseGame();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseOnFocusLoss();
  });
  window.addEventListener('blur', pauseOnFocusLoss);

