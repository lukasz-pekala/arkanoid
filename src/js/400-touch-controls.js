  // ---------- Touch controls (mobile) ----------
  const isTouchDevice = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  document.body.classList.toggle('touchPlayDevice', isTouchDevice);
  const touchControlsEl = document.getElementById('touchControls');
  const touchHintEl = document.getElementById('touchHint');
  const fireRedBtn = document.getElementById('fireRedBtn');
  const fireGreenBtn = document.getElementById('fireGreenBtn');
  const weaponSwapBtn = document.getElementById('weaponSwapBtn');
  const weaponSwapIconEl = document.getElementById('weaponSwapIcon');
  const paddleSliderEl = document.getElementById('paddleSlider');
  const paddleSliderTrackEl = document.getElementById('paddleSliderTrack');
  const paddleSliderThumbEl = document.getElementById('paddleSliderThumb');
  // Mobile#2: the one-handed layout choice only makes sense on a touchscreen (it repositions
  // the touch FIRE/SWAP buttons, which don't exist on desktop) — hide the row everywhere else.
  const oneHandedRowEl = document.getElementById('oneHandedRow');
  if (oneHandedRowEl) oneHandedRowEl.classList.toggle('hidden', !isTouchDevice);
  const dragSensitivityRowEl = document.getElementById('dragSensitivityRow');
  if (dragSensitivityRowEl) dragSensitivityRowEl.classList.toggle('hidden', !isTouchDevice);
  const touchZone = {}; // touch identifier -> 'red' | 'green'
  const touchLastPos = {}; // touch identifier -> last {x,y} seen, for Mobile#6 drag-sensitivity delta scaling
  // MOBILE: swipe-down-to-pause tracking (breakout stage only — see the touchstart/touchmove
  // handlers below). Tracks only the first touch of a gesture; a second finger landing mid-swipe
  // (e.g. reaching for the paddle slider) cancels it rather than misreading a multi-touch as a swipe.
  let swipeTouchId = null, swipeStartX = 0, swipeStartY = 0, swipeStartTime = 0;
  const SWIPE_PAUSE_MIN_DY = 70, SWIPE_PAUSE_MAX_DX = 60, SWIPE_PAUSE_MAX_MS = 600;
  let redTouchX = null, redTouchY = null;
  let resetSliderTouch = () => {};
  function clearTouchControls() {
    resetSliderTouch();
    redTouchX = redTouchY = null;
    swipeTouchId = null;
    for (const id of Object.keys(touchZone)) { delete touchZone[id]; delete touchLastPos[id]; }
  }
  window.addEventListener('blur', clearTouchControls);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearTouchControls(); });

  function canvasCoordsFromTouch(touch) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (touch.clientX - rect.left) * (W / rect.width),
      y: (touch.clientY - rect.top) * (H / rect.height)
    };
  }

  if (isTouchDevice) {
    // MOBILE: pinch-to-zoom guard — the viewport meta tag's user-scalable=no/maximum-scale=1
    // (see <head>) is the primary defense and is normally enough, but some mobile browsers
    // (notably older iOS Safari) have been known to allow a pinch gesture to zoom the page
    // anyway. Belt-and-suspenders: block any touchmove that involves more than one finger
    // (a pinch always does) and any native gesturestart event, document-wide rather than just
    // on the canvas, since an accidental zoom mid-run is disruptive wherever it starts.
    document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
    document.addEventListener('gesturestart', e => e.preventDefault());
    // touchHintEl itself starts hidden (see its markup) and is only shown once actual play
    // starts, in the update loop below — showing it unconditionally here used to make it
    // bleed through the menu/overlay screens for the entire time before a player's first
    // Start tap, since update() (and the code that hides it again) only runs once state
    // becomes 'playing'/'spaceship'.
    // The spaceship stage is genuinely a 2D flying minigame, so dragging anywhere over the
    // play field to fly still makes sense there. The breakout paddle only ever needs 1D
    // control though, and dragging on the canvas for it meant a finger sat right on top of
    // the ball/bricks — that's what the paddle slider strip below replaces, so canvas drag
    // is scoped to the spaceship stage only.
    canvas.addEventListener('touchstart', e => {
      e.preventDefault();
      // MOBILE: swipe-down-to-pause — armed on the breakout stage (where canvas touches are
      // otherwise unused; steering is the slider strip below) whenever this is the only touch
      // active. A second finger landing (e.touches.length > 1) means it's not a clean
      // one-finger swipe, so it's left unarmed rather than risking a false pause.
      if (state === 'playing' && swipeTouchId === null && e.touches.length === 1) {
        const t0 = e.changedTouches[0];
        const pos = canvasCoordsFromTouch(t0);
        swipeTouchId = t0.identifier;
        swipeStartX = pos.x; swipeStartY = pos.y; swipeStartTime = performance.now();
      }
      if (state !== 'spaceship') return;
      for (const t of Array.from(e.changedTouches)) {
        const pos = canvasCoordsFromTouch(t);
        const key = (gameMode === 'single') ? 'red' : (pos.x < W / 2 ? 'red' : 'green');
        touchZone[t.identifier] = key;
        if (key === 'red') { redTouchX = pos.x; redTouchY = pos.y; }
        else { mouseX = pos.x; mouseY = pos.y; }
        // Mobile#6: the initial touchdown still jumps straight to the tapped spot (unchanged),
        // but this anchors subsequent touchmove deltas so drag sensitivity only scales actual
        // finger travel, not the initial jump.
        touchLastPos[t.identifier] = pos;
      }
    }, { passive: false });
    canvas.addEventListener('touchmove', e => {
      e.preventDefault();
      if (state === 'playing' && swipeTouchId !== null) {
        const t0 = Array.from(e.changedTouches).find(t => t.identifier === swipeTouchId);
        if (t0) {
          const pos = canvasCoordsFromTouch(t0);
          const dx = Math.abs(pos.x - swipeStartX), dy = pos.y - swipeStartY;
          const elapsed = performance.now() - swipeStartTime;
          if (dy >= SWIPE_PAUSE_MIN_DY && dx <= SWIPE_PAUSE_MAX_DX && elapsed <= SWIPE_PAUSE_MAX_MS) {
            pauseGame();
            swipeTouchId = null;
          } else if (elapsed > SWIPE_PAUSE_MAX_MS || dx > SWIPE_PAUSE_MAX_DX) {
            swipeTouchId = null; // too slow or too diagonal — no longer a candidate swipe
          }
        }
      }
      if (state !== 'spaceship') return;
      for (const t of Array.from(e.changedTouches)) {
        const key = touchZone[t.identifier];
        if (!key) continue;
        const pos = canvasCoordsFromTouch(t);
        if (key === 'red') {
          // Mobile#6: scale incremental finger travel by dragSensitivity rather than jumping
          // straight to the raw touch position — at 100% this is exactly the old 1:1 behavior.
          const last = touchLastPos[t.identifier] || pos;
          redTouchX = clamp(redTouchX + (pos.x - last.x) * dragSensitivity, 0, W);
          redTouchY = clamp(redTouchY + (pos.y - last.y) * dragSensitivity, 0, H);
        } else { mouseX = pos.x; mouseY = pos.y; }
        touchLastPos[t.identifier] = pos;
      }
    }, { passive: false });
    const endTouch = e => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === swipeTouchId) swipeTouchId = null;
        const key = touchZone[t.identifier];
        delete touchZone[t.identifier];
        delete touchLastPos[t.identifier];
        if (key === 'red') { redTouchX = null; redTouchY = null; }
      }
    };
    canvas.addEventListener('touchend', endTouch);
    canvas.addEventListener('touchcancel', endTouch);

    function touchFire(key) {
      const k = (gameMode === 'single') ? 'red' : key;
      if (state === 'playing') { if (!ball.launched) launchBall(); else fireAction(k); }
      else if (state === 'spaceship') { shipFire(k); }
    }
    fireRedBtn.addEventListener('touchstart', e => { e.preventDefault(); touchFire('red'); }, { passive: false });
    fireGreenBtn.addEventListener('touchstart', e => { e.preventDefault(); touchFire('green'); }, { passive: false });
    fireRedBtn.addEventListener('click', () => touchFire('red'));
    fireGreenBtn.addEventListener('click', () => touchFire('green'));

    // Weapon-swap parity for touch: mobile is always Single mode, so this always targets 'red'
    // — the only equivalent of the keyboard's Q cycle key available without a keyboard.
    // MOBILE: haptic feedback on weapon swap — a short distinct buzz confirming the swap
    // actually landed, since a touch button has no tactile "click" of its own the way a
    // physical key does. Kept short (12ms) so it reads as a light confirmation tick rather
    // than the same 8ms "hit" thump used elsewhere (see paddle-hit vibrate(8) calls).
    function touchSwapWeapon() { if (state === 'playing' && cycleWeapon('red')) vibrate(12); }
    weaponSwapBtn.addEventListener('touchstart', e => { e.preventDefault(); touchSwapWeapon(); }, { passive: false });
    weaponSwapBtn.addEventListener('click', touchSwapWeapon);

    // Paddle slider strip — steers the breakout paddle (red, always solo on mobile) without
    // ever putting a finger over the play field itself.
    function xFromSliderTouch(touch) {
      const rect = paddleSliderTrackEl.getBoundingClientRect();
      const frac = Math.max(0, Math.min(1, (touch.clientX - rect.left) / rect.width));
      return frac * W;
    }
    // Mobile#6: touchdown still jumps straight to the tapped spot along the track (so tapping
    // near an edge gets you there immediately); sliderLastTouchX anchors subsequent touchmove
    // deltas so dragSensitivity scales only actual finger travel from there. At 100% (the
    // default) this reduces to the exact old 1:1 absolute-position-follows-finger behavior.
    let sliderLastTouchX = null, activeSliderTouchId = null;
    resetSliderTouch = function () {
      if (activeSliderTouchId !== null) redTouchX = null;
      activeSliderTouchId = null;
      sliderLastTouchX = null;
    };
    paddleSliderTrackEl.addEventListener('touchstart', e => {
      e.preventDefault();
      if (activeSliderTouchId !== null) return;
      const t = e.changedTouches[0];
      if (!t) return;
      activeSliderTouchId = t.identifier;
      redTouchX = xFromSliderTouch(t);
      sliderLastTouchX = redTouchX;
    }, { passive: false });
    paddleSliderTrackEl.addEventListener('touchmove', e => {
      e.preventDefault();
      const t = Array.from(e.changedTouches).find(t => t.identifier === activeSliderTouchId);
      if (t && sliderLastTouchX !== null) {
        const x = xFromSliderTouch(t);
        redTouchX = clamp(redTouchX + (x - sliderLastTouchX) * dragSensitivity, 0, W);
        sliderLastTouchX = x;
      }
    }, { passive: false });
    const endSlider = e => {
      e.preventDefault();
      if (Array.from(e.changedTouches).some(t => t.identifier === activeSliderTouchId)) resetSliderTouch();
    };
    paddleSliderTrackEl.addEventListener('touchend', endSlider, { passive: false });
    paddleSliderTrackEl.addEventListener('touchcancel', endSlider, { passive: false });

  }

  function launchBall() {
    if (state === 'playing' && !ball.launched && !collectingFinalBonuses()) {
      ball.launched = true;
      const launch = rallyLaunchVelocity(centerBallX(), W, ball.speed);
      ball.vx = launch.vx;
      ball.vy = launch.vy;
      ball.bankArmed = false;
      ball.bankSide = 0;
    }
  }

