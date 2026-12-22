  // ---------- Fullscreen ----------
  // Feature-detected (incl. the WebKit-prefixed fallback Safari still needs) rather than
  // assumed — an embedding iframe without allowfullscreen, or a browser/environment that
  // doesn't implement the API at all, hides the button entirely instead of leaving something
  // on screen that would just silently do nothing when clicked.
  const FULLSCREEN_SUPPORTED = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
  if (!FULLSCREEN_SUPPORTED) fullscreenBtn.classList.add('unsupported');
  function isFullscreen() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function updateFullscreenUI() {
    const on = isFullscreen();
    const polish = document.documentElement.lang === 'pl';
    const label = polish ? (on ? 'Wyłącz pełny ekran' : 'Włącz pełny ekran')
      : (on ? 'Exit fullscreen' : 'Enter fullscreen');
    fullscreenBtn.title = label;
    fullscreenBtn.setAttribute('aria-label', label);
    // DESKTOP: fullscreen Escape-key behavior hint — a one-time toast the first time fullscreen
    // is actually entered (via the fullscreenchange listener below, so it fires regardless of
    // whether fullscreen was triggered by this button or some other means), letting a player
    // know Esc gets them back out without having to discover it by accident. Desktop-only —
    // touch devices don't have an Escape key, so the hint would just be noise there.
    if (on && !isTouchDevice && !seenFullscreenEscHint) {
      seenFullscreenEscHint = true;
      showToast('Press Esc anytime to exit fullscreen');
      saveSettings();
    }
  }
  fullscreenBtn.addEventListener('click', () => {
    if (!FULLSCREEN_SUPPORTED) return;
    try {
      if (isFullscreen()) {
        const p = (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        if (p && p.catch) p.catch(() => { /* some embeds/sandboxes reject this — ignore */ });
      } else {
        const el = document.documentElement;
        const p = (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
        const tryLockLandscape = () => {
          // Best-effort only — the Screen Orientation lock API is Android-Chrome-family only
          // (no iOS Safari support at all, and only inside fullscreen even where it exists), so
          // this silently no-ops everywhere else and the player just rotates manually. Only
          // attempted on touch devices; on desktop, fullscreen alone is the whole feature.
          if (isTouchDevice && screen.orientation && screen.orientation.lock) {
            screen.orientation.lock('landscape').catch(() => { /* unsupported/denied — ignore */ });
          }
        };
        if (p && p.then) p.then(tryLockLandscape).catch(() => { /* not user-gesture-eligible, permissions-policy blocked, etc. — ignore */ });
        else tryLockLandscape();
      }
    } catch (e) { /* ignore — some embeds/sandboxes disallow fullscreen entirely */ }
  });
  // Keeps the icon's title/aria-label in sync even when fullscreen is exited some other way
  // (Esc, browser chrome, F11) rather than by clicking this button.
  document.addEventListener('fullscreenchange', updateFullscreenUI);
  document.addEventListener('webkitfullscreenchange', updateFullscreenUI);
  updateFullscreenUI();

  // DESKTOP: multi-monitor fullscreen target — genuinely experimental territory. The Window
  // Management API (navigator.getScreenDetails / screen.isExtended) is Chromium-only, requires
  // a one-time permission grant, and even where it exists, passing a specific `screen` to
  // requestFullscreen() is a narrower, newer part of that same spec that isn't guaranteed just
  // because getScreenDetails is. Rather than pretending this works everywhere: the control is
  // only shown at all when screen.isExtended reports a real multi-monitor setup (a boolean
  // check with no permission prompt of its own), and every deeper step is wrapped so an
  // unsupported browser gets an honest toast instead of a silently-dead button.
  const multiMonitorRowEl = document.getElementById('multiMonitorRow');
  const multiMonitorBtnEl = document.getElementById('multiMonitorBtn');
  if (FULLSCREEN_SUPPORTED && typeof screen !== 'undefined' && screen.isExtended === true) {
    multiMonitorRowEl.classList.remove('hidden');
    let targetScreenIdx = 0;
    multiMonitorBtnEl.addEventListener('click', async () => {
      try {
        if (!('getScreenDetails' in window)) throw new Error('unsupported');
        const details = await window.getScreenDetails(); // triggers the permission prompt on first use
        const screens = details.screens || [];
        if (screens.length < 2) { showToast('Only one monitor detected'); return; }
        targetScreenIdx = (targetScreenIdx + 1) % screens.length;
        const el = document.documentElement;
        const req = el.requestFullscreen || el.webkitRequestFullscreen;
        await req.call(el, { screen: screens[targetScreenIdx] });
      } catch (e) {
        // Covers: no getScreenDetails, permission denied, the `screen` option unsupported by
        // this browser's requestFullscreen, or fullscreen blocked entirely (sandboxed embed).
        showToast("This browser can't target a specific monitor for fullscreen");
      }
    });
  }

