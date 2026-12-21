  // ---------- Loop ----------
  function loop(now) {
    const dt = Math.min(0.033, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }
  applySettings(loadSettings());
  // Co-op needs two independent control schemes (keyboard + mouse) that a single touchscreen
  // can't provide, so mobile is locked to Single regardless of any saved desktop preference,
  // and the Co-op button is disabled with an explanatory hint rather than just hidden.
  if (isTouchDevice) {
    gameMode = 'single';
    document.querySelectorAll('.modeBtn').forEach(b => b.classList.toggle('active', b.dataset.mode === 'single'));
    const coopBtn = document.querySelector('.modeBtn[data-mode="coop"]');
    coopBtn.disabled = true;
    coopBtn.classList.add('disabled');
    document.getElementById('coopMobileHint').classList.remove('hidden');
  }
  buildLevel(1);
  draw();
  requestAnimationFrame(loop);
  refreshLevelSelectButton();
  refreshCosmeticOptions();
  updateKeybindLabels();
  renderMenuStats();
  updateMenuStartCta();
  if (!storageAvailable) storageWarningEl.classList.remove('hidden');
