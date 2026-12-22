  // ---------- Continuous audio beds ----------
  // These sustain across frames (unlike every other sfx entry, which is a one-shot beep or
  // jingle), so they're managed as their own persistent oscillator/gain pair rather than
  // fired-and-forgotten. Safe to call every frame — it no-ops once already in the state it's
  // being asked for.
  //
  // (The ball's fast/slow status used to have a continuous drone here too, pitched up/down
  // for Hyper Ball/Slow Ball. Per feedback that read as an annoying constant buzz for the
  // whole duration of the effect, it's been replaced with one-shot sfx.speedUp()/slowDown()
  // cues fired once, at the moment the status is applied — see applyCapsule().)

  function applyMuteUI() {
    // Dragging the volume slider to 0% is silent just like actually muting, so the icon
    // reflects either — but the "Mute"/"Unmute" label text still tracks the real `muted`
    // flag, since sliding volume back up should not require an extra click to "unmute".
    const showMuted = muted || volume === 0;
    muteBtn.textContent = showMuted ? '⊘' : '♪';
    // The icon glyph alone doesn't tell a screen-reader user the state changed — title/
    // aria-label used to stay pinned to "Mute sound" forever, even while already muted, unlike
    // updateFullscreenUI() below which correctly keeps both in sync on every state change.
    const muteLabel = tr(muted ? 'Unmute sound' : 'Mute sound');
    muteBtn.title = muteLabel;
    muteBtn.setAttribute('aria-label', muteLabel);
    settingsMuteBtn.textContent = tr(muted ? 'Unmute' : 'Mute');
  }
  muteBtn.addEventListener('click', () => {
    muted = !muted;
    applyMuteUI();
    if (!muted) ensureAudio();
    saveSettings();
  });

