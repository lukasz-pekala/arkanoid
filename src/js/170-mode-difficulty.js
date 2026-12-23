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
  const difficultySteps = ['easy', 'medium', 'hard', 'veryhard'];
  const difficultyNames = ['Easy', 'Medium', 'Hard', 'Very Hard'];
  const difficultySlider = document.getElementById('difficultySlider');
  function syncDifficultySlider() {
    const index = Math.max(0, difficultySteps.indexOf(difficulty));
    difficultySlider.value = String(index);
    difficultySlider.style.setProperty('--progress', (index / 3 * 100) + '%');
    difficultySlider.setAttribute('aria-valuetext', tr(difficultyNames[index]));
  }
  difficultySlider.addEventListener('input', () => {
    document.querySelector('.diffBtn[data-diff="' + difficultySteps[Number(difficultySlider.value)] + '"]').click();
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
  function updateTextScaleButtons() {
    const labels = language === 'pl'
      ? {normal:'Standardowy tekst', large:'Duży tekst', larger:'Największy tekst'}
      : {normal:'Standard text', large:'Large text', larger:'Largest text'};
    document.querySelectorAll('.textSizeBtn').forEach(b => {
      const selected = b.dataset.scale === uiTextScale;
      b.classList.toggle('active', selected);
      b.setAttribute('aria-pressed', String(selected));
      b.setAttribute('aria-label', labels[b.dataset.scale]);
    });
  }
  function applyTextScale() {
    document.body.classList.toggle('textLarge', uiTextScale === 'large');
    document.body.classList.toggle('textLarger', uiTextScale === 'larger');
    updateTextScaleButtons();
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

