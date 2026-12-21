  // ---------- Gamepad (Desktop#2) ----------
  // RED-only — mirrors keyboard's role as the always-attached-to-a-physical-device player.
  // Green already has mouse + rebindable J/L/K; a second gamepad would need its own
  // player-picking UI this doesn't attempt. Polled once per frame from update() rather than
  // event-driven, since the Gamepad API only reports connect/disconnect as events — button and
  // stick state has to be read fresh from navigator.getGamepads() every frame.
  let gamepadIndex = null;
  let gamepadFireWasPressed = false;
  const GAMEPAD_DEADZONE = 0.22;
  function updateGamepadIndicator() {
    if (gamepadIndicatorEl) gamepadIndicatorEl.classList.toggle('hidden', gamepadIndex === null || isTouchDevice);
  }
  window.addEventListener('gamepadconnected', e => {
    gamepadIndex = e.gamepad.index;
    updateGamepadIndicator();
    showToast(`${(e.gamepad.id || 'Gamepad').split('(')[0].trim()} connected — left stick/D-pad to steer, A to fire`, true);
  });
  window.addEventListener('gamepaddisconnected', e => {
    if (e.gamepad.index === gamepadIndex) { gamepadIndex = null; updateGamepadIndicator(); }
  });
  // -1 (full left) .. 1 (full right), or 0 if no gamepad / stick centered. Left stick takes
  // priority over the D-pad when both somehow register at once (analog gives finer control).
  function readGamepadAxis() {
    if (gamepadIndex === null || !navigator.getGamepads) return 0;
    const gp = navigator.getGamepads()[gamepadIndex];
    // Defensive against a partial/malformed Gamepad object — some browser/driver combos have
    // been known to report a gamepad with axes/buttons still empty or absent for a frame or two
    // right around connect, and a crash here would take the whole game loop down with it.
    if (!gp || !gp.axes || !gp.buttons) return 0;
    const stick = gp.axes[0] || 0;
    if (Math.abs(stick) > GAMEPAD_DEADZONE) return clamp(stick, -1, 1);
    if (gp.buttons[14] && gp.buttons[14].pressed) return -1; // D-pad left
    if (gp.buttons[15] && gp.buttons[15].pressed) return 1;  // D-pad right
    return 0;
  }
  // Same as readGamepadAxis but for the vertical axis — only meaningful during the spaceship
  // stage (the breakout paddle is 1D), where up/down flight needs the same stick+D-pad support.
  function readGamepadAxisY() {
    if (gamepadIndex === null || !navigator.getGamepads) return 0;
    const gp = navigator.getGamepads()[gamepadIndex];
    if (!gp || !gp.axes || !gp.buttons) return 0;
    const stick = gp.axes[1] || 0;
    if (Math.abs(stick) > GAMEPAD_DEADZONE) return clamp(stick, -1, 1);
    if (gp.buttons[12] && gp.buttons[12].pressed) return -1; // D-pad up
    if (gp.buttons[13] && gp.buttons[13].pressed) return 1;  // D-pad down
    return 0;
  }
  // Edge-detected (fires once per physical press, like a keydown) rather than level-triggered,
  // same reasoning as the keyboard fire handler — a held button shouldn't spam shots every frame.
  function pollGamepadFire() {
    if (gamepadIndex === null || !navigator.getGamepads) { gamepadFireWasPressed = false; return; }
    const gp = navigator.getGamepads()[gamepadIndex];
    if (!gp || !gp.buttons) { gamepadFireWasPressed = false; return; }
    const pressed = !!(gp.buttons[0] && gp.buttons[0].pressed); // A / Cross / bottom face button
    if (pressed && !gamepadFireWasPressed) {
      if (state === 'playing') { if (!ball.launched) launchBall(); else fireAction('red'); }
      else if (state === 'spaceship') { shipFire('red'); }
    }
    gamepadFireWasPressed = pressed;
  }

