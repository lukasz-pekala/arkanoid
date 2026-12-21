  // ---------- Settings (volume, mute, reduce-motion, pickup toasts, mode/difficulty) — persisted across sessions ----------
  const SETTINGS_KEY = 'galaxyBreakersSettings';
  // Bumped only when the saved settings shape changes incompatibly. applySettings() below is
  // deliberately lenient (unknown/missing fields fall back to defaults), so old saves keep
  // loading across versions; the version exists so a future migration has something to key on
  // and so exported save files (125-save-transfer.js) can declare what they contain.
  const SETTINGS_SCHEMA_VERSION = 1;
  // Default to the OS-level "reduce motion" preference; a saved setting (applySettings) overrides it.
  let reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let pickupToasts = false;
  let reduceFlash = false; // distinct from reduceMotion — dampens bright one-shot flashes (level clear, low-life vignette, weapon impacts) without thinning particles
  let colorblindMode = false; // adds letter labels to the red/green paddles & ships so team identity doesn't rely on color alone
  let memorySettings = null;
  // Rebindable controls for the RED paddle (the keyboard-driven side in Co-op, and the
  // keyboard half of Single mode) — GREEN is mouse-driven and J/K/L, which stay fixed.
  // Desktop#1: GREEN (Player 2) used to be permanently locked to J/L/K — now rebindable the same
  // way RED is, via three more entries here plus their own Controls-tab rows below.
  const DEFAULT_KEYMAP = { left: 'arrowleft', right: 'arrowright', altLeft: 'a', altRight: 'd', fire: ' ', greenLeft: 'j', greenRight: 'l', greenFire: 'k' };
  let keymap = Object.assign({}, DEFAULT_KEYMAP);
  // Onboarding #? — has the first-run menu hint been dismissed before? This used to be
  // hardcoded `true` directly in saveSettings()'s payload rather than tracking a real
  // variable like every other "seen X" flag does — so ANY settings change at all (e.g. just
  // dragging the volume slider before ever pressing Start) permanently marked the intro
  // "seen," even though nothing had actually dismissed it yet.
  let seenIntro = false;
  let seenCoopSetup = false; // Onboarding #4 — has the "P1/P2 controls" prompt been shown before?
  let seenRotateHint = false; // Onboarding #5 — has the rotate-to-landscape tip been shown before?
  let uiTextScale = 'normal'; // A11y #3 — 'normal' | 'large' | 'larger', menu/panel text size
  // DESKTOP: aspect-ratio lock (default true — matches the game's original always-locked
  // look) and compact HUD density (default false — matches the original HUD sizing).
  let aspectLock = true;
  let hudCompact = false;
  let seenFullscreenEscHint = false; // DESKTOP #10 — has the "Esc exits fullscreen" toast fired once already?
  let oneHandedMode = 'off'; // Mobile#2 — 'off' | 'left' | 'right', repositions the touch FIRE/SWAP buttons for one-thumb reach
  let dragSensitivity = 1; // Mobile#6 — 0.5 to 1.5, scales incremental touch-drag movement on the paddle slider / spaceship steering
  function loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return memorySettings; }
  }
  let dailyChallengeSavedDifficulty = null; // the player's real difficulty, while a Daily Challenge run has it pinned
  function saveSettings() {
    const data = {
      schemaVersion: SETTINGS_SCHEMA_VERSION,
      gameMode, difficulty: dailyChallengeSavedDifficulty !== null ? dailyChallengeSavedDifficulty : difficulty, muted, volume, reduceMotion, pickupToasts, seenIntro,
      reduceFlash, colorblindMode, keymap, selectedSkin, selectedTrail,
      seenCoopSetup, uiTextScale, seenRotateHint, aspectLock, hudCompact, seenFullscreenEscHint,
      oneHandedMode, dragSensitivity, soundscapeEnabled, soundtrackChoice
    };
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(data)); } catch (e) { memorySettings = data; markStorageUnavailable(); }
  }
  function applySettings(s) {
    if (!s) {
      // First run: no saved settings, but still mirror the OS-derived reduceMotion default into the UI.
      reduceMotionToggleEl.checked = reduceMotion;
      document.body.classList.toggle('reduceMotion', reduceMotion);
      return;
    }
    if (s.gameMode === 'coop' || s.gameMode === 'single') {
      gameMode = s.gameMode;
      document.querySelectorAll('.modeBtn').forEach(b => b.classList.toggle('active', b.dataset.mode === gameMode));
    }
    if (s.difficulty && DIFFICULTY_PRESETS[s.difficulty]) {
      difficulty = s.difficulty;
      document.querySelectorAll('.diffBtn').forEach(b => b.classList.toggle('active', b.dataset.diff === difficulty));
    }
    applyDifficultyTheme();
    if (typeof s.muted === 'boolean') muted = s.muted;
    if (typeof s.volume === 'number' && isFinite(s.volume)) volume = clamp(s.volume, 0, 1);
    if (typeof s.soundscapeEnabled === 'boolean') soundscapeEnabled = s.soundscapeEnabled;
    document.getElementById('soundscapeToggle').checked = soundscapeEnabled;
    if (ORBITAL_TRACKS.some(t => t.id === s.soundtrackChoice)) soundtrackChoice = s.soundtrackChoice;
    soundtrackSelect.value = soundtrackChoice;
    if (typeof s.reduceMotion === 'boolean') reduceMotion = s.reduceMotion;
    if (typeof s.pickupToasts === 'boolean') pickupToasts = s.pickupToasts;
    if (typeof s.reduceFlash === 'boolean') reduceFlash = s.reduceFlash;
    if (typeof s.colorblindMode === 'boolean') colorblindMode = s.colorblindMode;
    if (s.keymap && typeof s.keymap === 'object') keymap = Object.assign({}, DEFAULT_KEYMAP, s.keymap);
    if (typeof s.selectedSkin === 'string') selectedSkin = s.selectedSkin;
    if (typeof s.selectedTrail === 'string') selectedTrail = s.selectedTrail;
    if (typeof s.seenCoopSetup === 'boolean') seenCoopSetup = s.seenCoopSetup;
    if (typeof s.seenRotateHint === 'boolean') seenRotateHint = s.seenRotateHint;
    if (s.uiTextScale && ['normal', 'large', 'larger'].includes(s.uiTextScale)) uiTextScale = s.uiTextScale;
    if (typeof s.aspectLock === 'boolean') aspectLock = s.aspectLock;
    if (typeof s.hudCompact === 'boolean') hudCompact = s.hudCompact;
    if (typeof s.seenFullscreenEscHint === 'boolean') seenFullscreenEscHint = s.seenFullscreenEscHint;
    if (s.oneHandedMode && ['off', 'left', 'right'].includes(s.oneHandedMode)) oneHandedMode = s.oneHandedMode;
    if (typeof s.dragSensitivity === 'number' && isFinite(s.dragSensitivity)) dragSensitivity = clamp(s.dragSensitivity, 0.5, 1.5);
    if (dragSensitivitySliderEl) dragSensitivitySliderEl.value = String(Math.round(dragSensitivity * 100));
    applyTextScale();
    applyOneHandedMode();
    applyMuteUI();
    volumeSliderEl.value = String(Math.round(volume * 100));
    reduceMotionToggleEl.checked = reduceMotion;
    // MOBILE/A11y: mirror reduceMotion onto a body class so plain-CSS looping animations
    // (weapon-nudge pulse, achievement badge shine, etc. — anything not driven frame-by-frame
    // from JS and thus not already gated by a `if (reduceMotion) ...` check) can dampen
    // themselves via CSS alone. See the .reduceMotion rules near each animation's own definition.
    document.body.classList.toggle('reduceMotion', reduceMotion);
    pickupToastToggleEl.checked = pickupToasts;
    if (reduceFlashToggleEl) reduceFlashToggleEl.checked = reduceFlash;
    if (colorblindToggleEl) colorblindToggleEl.checked = colorblindMode;
    if (aspectLockToggleEl) aspectLockToggleEl.checked = aspectLock;
    document.body.classList.toggle('stretchCanvas', !aspectLock);
    if (hudDensityToggleEl) hudDensityToggleEl.checked = hudCompact;
    document.body.classList.toggle('hudCompact', hudCompact);
    updateKeybindLabels();
    refreshCosmeticOptions();
    if (s.seenIntro) { seenIntro = true; firstRunHintEl.classList.add('hidden'); }
    else { seenIntro = false; firstRunHintEl.classList.remove('hidden'); }
  }
  volumeSliderEl.addEventListener('input', () => {
    volume = clamp(parseInt(volumeSliderEl.value, 10) / 100, 0, 1);
    applyMuteUI();
    saveSettings();
  });
  const soundtrackSelect = document.getElementById('soundtrackSelect');
  for (const track of ORBITAL_TRACKS) soundtrackSelect.add(new Option(track.title, track.id));
  soundtrackSelect.addEventListener('change', () => {
    soundtrackChoice = soundtrackSelect.value;
    saveSettings();
  });
  document.getElementById('soundscapeToggle').addEventListener('change', e => {
    soundscapeEnabled = e.target.checked;
    if (soundscapeEnabled && !muted) ensureAudio();
    saveSettings();
  });
  settingsMuteBtn.addEventListener('click', () => {
    muted = !muted;
    applyMuteUI();
    if (!muted) ensureAudio();
    saveSettings();
  });
  reduceMotionToggleEl.addEventListener('change', () => {
    reduceMotion = reduceMotionToggleEl.checked;
    document.body.classList.toggle('reduceMotion', reduceMotion);
    saveSettings();
  });
  pickupToastToggleEl.addEventListener('change', () => {
    pickupToasts = pickupToastToggleEl.checked;
    saveSettings();
  });
  if (reduceFlashToggleEl) reduceFlashToggleEl.addEventListener('change', () => {
    reduceFlash = reduceFlashToggleEl.checked;
    saveSettings();
  });
  if (colorblindToggleEl) colorblindToggleEl.addEventListener('change', () => {
    colorblindMode = colorblindToggleEl.checked;
    saveSettings();
  });
  if (aspectLockToggleEl) aspectLockToggleEl.addEventListener('change', () => {
    aspectLock = aspectLockToggleEl.checked;
    document.body.classList.toggle('stretchCanvas', !aspectLock);
    saveSettings();
  });
  if (hudDensityToggleEl) hudDensityToggleEl.addEventListener('change', () => {
    hudCompact = hudDensityToggleEl.checked;
    document.body.classList.toggle('hudCompact', hudCompact);
    saveSettings();
  });
  // Mobile#6: adjustable touch-drag sensitivity — a straight 50%-150% multiplier on how much
  // incremental finger movement translates into paddle/ship movement (see dragSensitivity's use
  // in the paddle-slider and spaceship-canvas touch handlers below).
  if (dragSensitivitySliderEl) dragSensitivitySliderEl.addEventListener('input', () => {
    dragSensitivity = clamp(parseInt(dragSensitivitySliderEl.value, 10) / 100, 0.5, 1.5);
    saveSettings();
  });
