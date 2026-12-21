  // ---------- Rebindable controls ----------
  // Click a keybind button, then press any key to bind it — mirrors common "press a key to
  // rebind" UX rather than a dropdown of key names, which doesn't scale to arbitrary keys.
  let listeningForKey = null; // 'left' | 'right' | 'fire' | 'greenLeft' | 'greenRight' | 'greenFire' | null
  const KEYBIND_BTNS = {
    left: rebindLeftBtn, right: rebindRightBtn, fire: rebindFireBtn,
    greenLeft: rebindGreenLeftBtn, greenRight: rebindGreenRightBtn, greenFire: rebindGreenFireBtn
  };
  function keyDisplayName(k) {
    if (k === ' ') return 'Space';
    if (k === 'arrowleft') return '←';
    if (k === 'arrowright') return '→';
    return k.length === 1 ? k.toUpperCase() : k;
  }
  function updateKeybindLabels() {
    if (!rebindLeftBtn) return;
    rebindLeftBtn.textContent = listeningForKey === 'left' ? 'Press a key…' : `${keyDisplayName(keymap.left)}/${keyDisplayName(keymap.altLeft)}`;
    rebindRightBtn.textContent = listeningForKey === 'right' ? 'Press a key…' : `${keyDisplayName(keymap.right)}/${keyDisplayName(keymap.altRight)}`;
    rebindFireBtn.textContent = listeningForKey === 'fire' ? 'Press a key…' : keyDisplayName(keymap.fire);
    if (rebindGreenLeftBtn) rebindGreenLeftBtn.textContent = listeningForKey === 'greenLeft' ? 'Press a key…' : keyDisplayName(keymap.greenLeft);
    if (rebindGreenRightBtn) rebindGreenRightBtn.textContent = listeningForKey === 'greenRight' ? 'Press a key…' : keyDisplayName(keymap.greenRight);
    if (rebindGreenFireBtn) rebindGreenFireBtn.textContent = listeningForKey === 'greenFire' ? 'Press a key…' : keyDisplayName(keymap.greenFire);
    for (const action in KEYBIND_BTNS) KEYBIND_BTNS[action].classList.toggle('listening', listeningForKey === action);
  }
  if (rebindLeftBtn) {
    for (const action of ['left', 'right', 'fire', 'greenLeft', 'greenRight', 'greenFire']) {
      KEYBIND_BTNS[action].addEventListener('click', () => {
        listeningForKey = listeningForKey === action ? null : action;
        updateKeybindLabels();
      });
    }
    resetKeybindsBtn.addEventListener('click', () => {
      keymap = Object.assign({}, DEFAULT_KEYMAP);
      listeningForKey = null;
      updateKeybindLabels();
      saveSettings();
    });
  }
  // UX6: keybind conflict detection. Returns every key currently doing something else across
  // BOTH players' control schemes, excluding the action about to be rebound — including the
  // fixed A/D alt keys, which stay live even while their primary is being rebound. Silently
  // letting two actions share one key would just make one of them permanently unreachable, so
  // this is checked before a new binding is accepted rather than after. Covers Green's keys too
  // (Desktop#1) since Green is just as rebindable as Red now — a Red rebind that collides with
  // Green's current fire key (or vice versa) is exactly as broken as colliding with itself.
  // Every key the game reads on its own regardless of keymap — Pause, weapon-cycle, Special
  // Burst, and the direct weapon-select digits are all independent `if` blocks (not `else if`)
  // in the keydown handler below, so rebinding an action onto one of these used to make a
  // single keypress silently trigger BOTH the rebound action and the fixed one. Tab is reserved
  // too — it drives the overlay focus trap, so capturing it as a keybind broke dialog
  // navigation. 'escape' isn't listed since tryCaptureKeybind() already special-cases it as
  // "cancel listening" before this list is ever consulted.
  const FIXED_HOTKEYS = ['p', 'q', 'i', 'v', '1', '2', '3', '4', '6', '7', '8', '9', 'tab'];
  function otherActiveKeys(excludeAction) {
    const list = [...FIXED_HOTKEYS];
    if (excludeAction !== 'left') list.push(keymap.left, keymap.altLeft);
    if (excludeAction !== 'right') list.push(keymap.right, keymap.altRight);
    if (excludeAction !== 'fire') list.push(keymap.fire);
    if (excludeAction === 'left') list.push(keymap.altLeft);
    if (excludeAction === 'right') list.push(keymap.altRight);
    if (excludeAction !== 'greenLeft') list.push(keymap.greenLeft);
    if (excludeAction !== 'greenRight') list.push(keymap.greenRight);
    if (excludeAction !== 'greenFire') list.push(keymap.greenFire);
    return list;
  }
  // Captured at the top of the window keydown handler (defined further below) via this hook,
  // so the "press a key" UX works without a second competing listener.
  function tryCaptureKeybind(key) {
    if (!listeningForKey) return false;
    if (key === 'escape') { listeningForKey = null; updateKeybindLabels(); return true; }
    if (otherActiveKeys(listeningForKey).includes(key)) {
      showToast(`"${keyDisplayName(key)}" is already in use — pick another key`, false);
      return true; // consume the keypress; stay in listening mode so the player can retry
    }
    if (listeningForKey === 'left') keymap.left = key;
    else if (listeningForKey === 'right') keymap.right = key;
    else if (listeningForKey === 'fire') keymap.fire = key;
    else if (listeningForKey === 'greenLeft') keymap.greenLeft = key;
    else if (listeningForKey === 'greenRight') keymap.greenRight = key;
    else if (listeningForKey === 'greenFire') keymap.greenFire = key;
    listeningForKey = null;
    updateKeybindLabels();
    saveSettings();
    return true;
  }

  // Playability: the Settings dialog used to resize itself to whatever the currently-selected
  // tab needed (Sound is short, Graphics is long, Controls is in between), so switching tabs
  // visibly snapped the whole panel — and the page behind it — taller or shorter. Lock the
  // panel to whichever tab has the tallest content instead, so tab-switching only changes what's
  // inside a fixed-height frame. Measured with JS rather than hardcoded because the Graphics
  // tab's cosmetic swatch rows grow as more skins/trails get unlocked.
  function syncSettingsPanelHeight() {
    if (settingsOverlay.classList.contains('hidden')) return;
    // Measure the whole panel's rendered height per tab (not just the inner tab-content div in
    // isolation) — margin collapsing between a tab panel's last row and the dialog's own bottom
    // edge doesn't behave identically whether that panel is at its natural height or padded out
    // by an earlier min-height, so measuring the outer #settingsPanel end-to-end for each tab is
    // what actually matches what gets rendered, rather than assuming inner heights add up.
    const activeTab = document.querySelector('.settingsTabBtn.active');
    const activeTabName = activeTab ? activeTab.dataset.tab : null;
    settingsPanel.style.minHeight = '';
    let maxH = 0;
    settingsTabPanels.forEach(p => {
      settingsTabPanels.forEach(q => q.classList.toggle('hidden', q !== p));
      maxH = Math.max(maxH, settingsPanel.scrollHeight);
    });
    settingsTabPanels.forEach(p => p.classList.toggle('hidden', p.dataset.tabPanel !== activeTabName));
    settingsPanel.style.minHeight = maxH + 'px';
  }
  function openSettings() {
    if (state === 'playing' || state === 'spaceship') pauseGame();
    refreshCosmeticOptions();
    updateKeybindLabels();
    settingsOverlay.classList.remove('hidden');
    syncSettingsPanelHeight();
  }
  settingsBtn.addEventListener('click', openSettings);
  settingsCloseBtn.addEventListener('click', () => { listeningForKey = null; settingsOverlay.classList.add('hidden'); });

  // Settings panel tabs (Sound / Graphics / Controls)
  const settingsTabBtns = document.querySelectorAll('.settingsTabBtn');
  const settingsTabPanels = document.querySelectorAll('.settingsTabPanel');
  settingsTabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      settingsTabBtns.forEach(b => {
        const active = b.dataset.tab === tab;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      settingsTabPanels.forEach(p => p.classList.toggle('hidden', p.dataset.tabPanel !== tab));
      if (tab !== 'controls') listeningForKey = null;
    });
  });

