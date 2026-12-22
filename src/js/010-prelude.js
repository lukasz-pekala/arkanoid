(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  // W/H are the fixed *logical* drawing-space dimensions — every draw call in this file works
  // in this 900x620 coordinate space, unaffected by the DPR scaling immediately below.
  const W = 900, H = 620;
  // High-DPI canvas setup (Perf #10 audit finding): canvas.width/height used to just be the
  // 900/620 from the HTML attributes, with no regard for window.devicePixelRatio. The CSS box
  // (`width: min(900px, 96vw); height: auto;`) already scales the canvas's *display* size
  // independently of its backing-store resolution, so on a high-DPR phone where the CSS box is
  // smaller than 900 CSS px, the browser was upscaling a lower-res backing store to fill more
  // physical pixels than it had — net result: soft/blurry rendering on exactly the devices
  // (small high-DPR phone screens) where crispness matters most. Scaling the backing store by
  // devicePixelRatio and compensating with ctx.scale() fixes that while leaving every existing
  // draw call (which only knows about the logical 900x620 space) completely unchanged. Capped
  // at 2x rather than going all the way to a phone's real DPR (often 3) — beyond 2x the visual
  // gain is marginal but the fill-rate cost (extra pixels every single draw call has to touch,
  // every frame) roughly doubles again, and this is a performance audit item as much as a
  // visual one.
  // Desktop#3: DPR used to be computed exactly once here and never revisited — correct at load,
  // but stale the moment it stopped matching reality: dragging the window to a different-DPR
  // monitor, the OS/browser zoom level changing, or a laptop's external-display mode switching.
  // A stale (too-low) DPR after one of those just means blur that would clear up with an
  // otherwise-pointless reload; a stale (too-high) one wastes fill-rate for no visual gain. `let`
  // + a debounced resize listener below keeps it matched to current reality instead. setTransform
  // (not scale) on every re-apply so repeated resizes set an absolute 1x/1.5x/2x scale rather
  // than compounding on top of whatever scale was already there.
  let DPR = Math.min(window.devicePixelRatio || 1, 2);
  function applyCanvasScale() {
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  applyCanvasScale();
  let dprResizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(dprResizeTimer);
    // Debounced — a window drag/resize fires this dozens of times a second; only the settled
    // end state is worth reacting to; re-scaling on every intermediate frame would be wasted
    // work and (worse) would wipe the backing store mid-drag for no visual benefit.
    dprResizeTimer = setTimeout(() => {
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      if (nextDpr !== DPR) { DPR = nextDpr; applyCanvasScale(); }
    }, 250);
  });

  const overlay = document.getElementById('overlay');
  const startBtn = document.getElementById('startBtn');
  const lvlEl = document.getElementById('lvl');
  const scoreEl = document.getElementById('score');
  const heartsRowEl = document.getElementById('heartsRow');
  const livesRowEl = document.getElementById('livesRow');
  const bombIndicatorEl = document.getElementById('bombIndicator');
  const bombCountEl = document.getElementById('bombCount');
  const weaponStripEl = document.getElementById('weaponStrip');
  const coresEl = document.getElementById('cores');
  const menuConfigPanelEl = document.getElementById('menuConfigPanel');
  const menuHeroEl = document.getElementById('menuHero');
  const menuButtonsEl = document.getElementById('menuButtons');
  // How to Play used to expand/collapse inline inside the Help panel — now it's its own
  // dedicated screen, reached and dismissed exactly like Brick Guide/Capsule Guide/Collection,
  // so all four Help destinations behave the same way instead of one of them being a special case.
  const howToPlayOverlay = document.getElementById('howToPlayOverlay');
  const howToPlayBtn = document.getElementById('howToPlayBtn');
  const howToPlayCloseBtn = document.getElementById('howToPlayCloseBtn');
  const howToPlayControlsTextEl = document.getElementById('howToPlayControlsText');
  function updateHowToPlayControlsText() {
    // Built live off the current keymap (same source the Pause screen's controls
    // summary reads from) so a rebind is immediately reflected here too, instead
    // of hardcoding the default keys.
    if (isTouchDevice) {
      howToPlayControlsTextEl.textContent = language === 'pl'
        ? 'Przesuwaj suwak, aby sterować. Dotknij STRZAŁ, aby strzelać lub odbić piłkę, a ZMIANA, aby zmienić broń.'
        : 'Drag the slider below the play field to steer, tap FIRE to shoot or launch, tap SWAP to cycle owned weapons.';
      return;
    }
    // Build key labels as text nodes so all rebound keys are displayed literally.
    const pl = language === 'pl';
    const text = value => howToPlayControlsTextEl.appendChild(document.createTextNode(value));
    const key = value => {
      const el = document.createElement('kbd');
      el.textContent = tr(keyDisplayName(value));
      howToPlayControlsTextEl.appendChild(el);
    };
    howToPlayControlsTextEl.replaceChildren();
    text(pl ? 'Gracz 1 · ruch ' : 'Player 1 · move ');
    key(keymap.left); text(' / '); key(keymap.right);
    text(pl ? ' lub ' : ' or ');
    key(keymap.altLeft); text(' / '); key(keymap.altRight);
    text(pl ? ' · start i strzał ' : ' · launch and fire ');
    key(keymap.fire);
    text(pl ? '. W trybie solo działa też mysz.\nGracz 2 · ruch ' : '. In single player the mouse also works.\nPlayer 2 · move ');
    key(keymap.greenLeft); text(' / '); key(keymap.greenRight);
    text(pl ? ' lub mysz · strzał ' : ' or mouse · fire ');
    key(keymap.greenFire);
    text('.');

  }
  howToPlayBtn.addEventListener('click', () => { updateHowToPlayControlsText(); howToPlayOverlay.classList.remove('hidden'); });
  howToPlayCloseBtn.addEventListener('click', () => howToPlayOverlay.classList.add('hidden'));
  const brickGuideMenuBtn = document.getElementById('brickGuideMenuBtn');
  brickGuideMenuBtn.addEventListener('click', () => openBrickLegend());
  const capsuleLegendMenuBtn = document.getElementById('capsuleLegendMenuBtn');
  capsuleLegendMenuBtn.addEventListener('click', () => openCapsuleLegend());
  const collectionMenuBtn = document.getElementById('collectionMenuBtn');
  collectionMenuBtn.addEventListener('click', () => openCollection());
  const helpOverlay = document.getElementById('helpOverlay');
  const helpBtn = document.getElementById('helpBtn');
  const helpBackBtn = document.getElementById('helpBackBtn');
  helpBtn.addEventListener('click', () => helpOverlay.classList.remove('hidden'));
  helpBackBtn.addEventListener('click', () => helpOverlay.classList.add('hidden'));
  const introBlockEl = document.getElementById('introBlock');
  const overlayMessageEl = document.getElementById('overlayMessage');
  const levelClearPanelEl = document.getElementById('levelClearPanel');
  const lcTimeValEl = document.getElementById('lcTimeVal');
  const lcTimeBestEl = document.getElementById('lcTimeBest');
  const lcBaseEl = document.getElementById('lcBase');
  const lcDodgeEl = document.getElementById('lcDodge');
  const lcDodgeLabelEl = document.getElementById('lcDodgeLabel');
  const lcBarBaseEl = document.getElementById('lcBarBase');
  const lcBarDodgeEl = document.getElementById('lcBarDodge');
  const lcLifeEl = document.getElementById('lcLife');
  const lcBarLifeEl = document.getElementById('lcBarLife');
  const lcTotalEl = document.getElementById('lcTotal');
  const lcBestBadgeEl = document.getElementById('lcBestBadge');
  const scoreEntryTextEl = document.getElementById('scoreEntryText');
  const stageTimerEl = document.getElementById('stageTimer');
  const shopOverlay = document.getElementById('shopOverlay');
  const shopIntroEl = document.getElementById('shopIntro');
  const shopCoresValEl = document.getElementById('shopCoresVal');
  const shopItemsEl = document.getElementById('shopItems');
  const shopContinueBtn = document.getElementById('shopContinueBtn');
  const pauseOverlay = document.getElementById('pauseOverlay');
  const pauseControlsEl = document.getElementById('pauseControls');
  const pauseHintEl = document.getElementById('pauseHint');
  const pauseMainViewEl = document.getElementById('pauseMainView');
  const pauseQuitConfirmEl = document.getElementById('pauseQuitConfirm');
  const pauseRestartConfirmEl = document.getElementById('pauseRestartConfirm');
  const confirmRestartBtn = document.getElementById('confirmRestartBtn');
  const cancelRestartBtn = document.getElementById('cancelRestartBtn');
  const resumeCountdownEl = document.getElementById('resumeCountdown');
  const resumeBtn = document.getElementById('resumeBtn');
  const restartLevelBtn = document.getElementById('restartLevelBtn');
  const pauseSettingsBtn = document.getElementById('pauseSettingsBtn');
  const pauseHelpBtn = document.getElementById('pauseHelpBtn');
  const quitToMenuBtn = document.getElementById('quitToMenuBtn');
  const confirmQuitBtn = document.getElementById('confirmQuitBtn');
  const cancelQuitBtn = document.getElementById('cancelQuitBtn');
  const muteBtn = document.getElementById('muteBtn');
  const settingsBtn = document.getElementById('settingsBtn');
  const fullscreenBtn = document.getElementById('fullscreenBtn');
  const gamepadIndicatorEl = document.getElementById('gamepadIndicator');
  const settingsOverlay = document.getElementById('settingsOverlay');
  const settingsPanel = document.getElementById('settingsPanel');
  const volumeSliderEl = document.getElementById('volumeSlider');
  const settingsMuteBtn = document.getElementById('settingsMuteBtn');
  const reduceMotionToggleEl = document.getElementById('reduceMotionToggle');
  const settingsCloseBtn = document.getElementById('settingsCloseBtn');
  const brickLegendOverlay = document.getElementById('brickLegendOverlay');
  const brickLegendListEl = document.getElementById('brickLegendList');
  const brickLegendCloseBtn = document.getElementById('brickLegendCloseBtn');
  const capsuleLegendOverlay = document.getElementById('capsuleLegendOverlay');
  const capsuleLegendListEl = document.getElementById('capsuleLegendList');
  const capsuleLegendDropHintEl = document.getElementById('capsuleLegendDropHint');
  const capsuleLegendCloseBtn = document.getElementById('capsuleLegendCloseBtn');
  const collectionOverlay = document.getElementById('collectionOverlay');
  const collectionAchievementsEl = document.getElementById('collectionAchievements');
  const collectionAchievementCountEl = document.getElementById('collectionAchievementCount');
  const collectionCosmeticsEl = document.getElementById('collectionCosmetics');
  const collectionCloseBtn = document.getElementById('collectionCloseBtn');
  const modeDiffBadgeEl = document.getElementById('modeDiffBadge');
  const firstRunHintEl = document.getElementById('firstRunHint');
  const storageWarningEl = document.getElementById('storageWarning');
  const menuStatsEl = document.getElementById('menuStats');
  const menuStatsTextEl = document.getElementById('menuStatsText');
  const runSummaryEl = document.getElementById('runSummary');
  const rsTimeEl = document.getElementById('rsTime');
  const rsLevelsEl = document.getElementById('rsLevels');
  const rsComboEl = document.getElementById('rsCombo');
  const rsBricksEl = document.getElementById('rsBricks');
  const shareScorecardBtn = document.getElementById('shareScorecardBtn');
  const toastContainerEl = document.getElementById('toastContainer');
  const pickupToastToggleEl = document.getElementById('pickupToastToggle');
  const reduceFlashToggleEl = document.getElementById('reduceFlashToggle');
  const colorblindToggleEl = document.getElementById('colorblindToggle');
  const aspectLockToggleEl = document.getElementById('aspectLockToggle');
  const hudDensityToggleEl = document.getElementById('hudDensityToggle');
  const dragSensitivitySliderEl = document.getElementById('dragSensitivitySlider');
  const skinSwatchesEl = document.getElementById('skinSwatches');
  const trailSwatchesEl = document.getElementById('trailSwatches');
  const rebindLeftBtn = document.getElementById('rebindLeftBtn');
  const rebindRightBtn = document.getElementById('rebindRightBtn');
  const rebindFireBtn = document.getElementById('rebindFireBtn');
  const rebindGreenLeftBtn = document.getElementById('rebindGreenLeftBtn');
  const rebindGreenRightBtn = document.getElementById('rebindGreenRightBtn');
  const rebindGreenFireBtn = document.getElementById('rebindGreenFireBtn');
  const resetKeybindsBtn = document.getElementById('resetKeybindsBtn');
  const onscreenPauseBtn = document.getElementById('onscreenPauseBtn');
  const comboPopupEl = document.getElementById('comboPopup');
  const comboTimerBarWrapEl = document.getElementById('comboTimerBarWrap');
  const comboTimerBarEl = document.getElementById('comboTimerBar');
  const specialMeterWrapEl = document.getElementById('specialMeterWrap');
  const specialMeterBarEl = document.getElementById('specialMeterBar');
  const specialMeterLabelEl = document.getElementById('specialMeterLabel');
  const coopSetupPromptEl = document.getElementById('coopSetupPrompt');
  const coopSetupContinueBtn = document.getElementById('coopSetupContinueBtn');
  const coopSetupRedSteerEl = document.getElementById('coopSetupRedSteer');
  const coopSetupRedFireEl = document.getElementById('coopSetupRedFire');
  const coopSetupGreenSteerEl = document.getElementById('coopSetupGreenSteer');
  const coopSetupGreenFireEl = document.getElementById('coopSetupGreenFire');
  const scoreEntryEl = document.getElementById('scoreEntry');
  const initialsInput = document.getElementById('initialsInput');
  const saveScoreBtn = document.getElementById('saveScoreBtn');
  const highScoresBtn = document.getElementById('highScoresBtn');
  const mainMenuBtn = document.getElementById('mainMenuBtn');
  const leaderboardOverlay = document.getElementById('leaderboardOverlay');
  const leaderboardListEl = document.getElementById('leaderboardList');
  const leaderboardTitleEl = document.getElementById('leaderboardTitle');
  const dailyChallengeBtn = document.getElementById('dailyChallengeBtn');
  const leaderboardCloseBtn = document.getElementById('leaderboardCloseBtn');
  const levelSelectBtn = document.getElementById('levelSelectBtn');
  const levelSelectOverlay = document.getElementById('levelSelectOverlay');
  const levelSelectListEl = document.getElementById('levelSelectList');
  const levelSelectCloseBtn = document.getElementById('levelSelectCloseBtn');
  const lsdEmptyEl = document.getElementById('lsdEmpty');
  const lsdContentEl = document.getElementById('lsdContent');
  const lsdPreviewEl = document.getElementById('lsdPreview');
  const lsdTitleEl = document.getElementById('lsdTitle');
  const lsdStarsEl = document.getElementById('lsdStars');
  const lsdBriefEl = document.getElementById('lsdBrief');
  const lsdBestsEl = document.getElementById('lsdBests');
  const lsdLaunchBtn = document.getElementById('lsdLaunchBtn');
  const lsdLockedEl = document.getElementById('lsdLocked');
