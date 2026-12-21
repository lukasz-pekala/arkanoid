  // ---------- Mode / difficulty selection ----------
  let gameMode = 'single'; // 'coop' | 'single' — Single is the first-run default (a saved choice overrides it)
  let difficulty = 'medium'; // 'easy' | 'medium' | 'hard' | 'veryhard'
  document.querySelectorAll('.modeBtn').forEach(btn => {
    btn.addEventListener('click', () => {
      gameMode = btn.dataset.mode;
      document.querySelectorAll('.modeBtn').forEach(b => b.classList.toggle('active', b === btn));
      refreshLevelSelectButton();
      updateMenuStartCta();
      saveSettings();
    });
  });
  document.querySelectorAll('.diffBtn').forEach(btn => {
    btn.addEventListener('click', () => {
      difficulty = btn.dataset.diff;
      document.querySelectorAll('.diffBtn').forEach(b => b.classList.toggle('active', b === btn));
      applyDifficultyTheme();
      refreshLevelSelectButton();
      updateMenuStartCta();
      saveSettings();
    });
  });
  // A11y #3: menu/panel text size.
  function applyTextScale() {
    document.body.classList.toggle('textLarge', uiTextScale === 'large');
    document.body.classList.toggle('textLarger', uiTextScale === 'larger');
    document.querySelectorAll('.textSizeBtn').forEach(b => b.classList.toggle('active', b.dataset.scale === uiTextScale));
    // Text size scales the whole Settings panel (see the zoom rules above), which changes how
    // tall each tab's content actually is — recompute the shared min-height or the panel would
    // stay locked to a stale (pre-zoom) size.
    syncSettingsPanelHeight();
  }
  document.querySelectorAll('.textSizeBtn').forEach(btn => {
    btn.addEventListener('click', () => {
      uiTextScale = btn.dataset.scale;
      applyTextScale();
      saveSettings();
    });
  });
  // Mobile#2: one-handed touch layout.
  function applyOneHandedMode() {
    document.body.classList.toggle('oneHandedLeft', oneHandedMode === 'left');
    document.body.classList.toggle('oneHandedRight', oneHandedMode === 'right');
    document.querySelectorAll('.oneHandedBtn').forEach(b => b.classList.toggle('active', b.dataset.hand === oneHandedMode));
  }
  document.querySelectorAll('.oneHandedBtn').forEach(btn => {
    btn.addEventListener('click', () => {
      oneHandedMode = btn.dataset.hand;
      applyOneHandedMode();
      saveSettings();
    });
  });

