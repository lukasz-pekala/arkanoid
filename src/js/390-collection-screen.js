  // ---------- UX3: Collection screen ----------
  // Read-only review of every achievement and cosmetic — earned ones lit up with their real
  // badge/color, unearned ones dimmed with a lock glyph/empty swatch, so a returning player can
  // see at a glance what they've already found and what's still out there.
  const COLLECTION_PL = {
    flawlessHoliday: 'Idealny ratunek', combo10: 'Kombo ×10', combo20: 'Kombo ×20',
    firstWall: 'Pierwszy klocek ścienny', firstGold: 'Pierwszy złoty klocek',
    firstMetal: 'Pierwszy metalowy klocek', firstConductor: 'Pierwsze wyładowanie przewodnika',
    firstExplosive: 'Pierwszy wybuch TNT', chainThroughIce: 'Łańcuch rozbił lód',
    clusterBombs: 'Bomby kasetowe (ognista piłka + wielopiłka)', bossDefeated: 'Boss pokonany'
  };
  const COSMETIC_PL = {
    aurum: 'Aurum (rozbij złoty klocek)', volt: 'Volt (rozładuj przewodnik)',
    ember: 'Ember (uzyskaj kombo ×20)'
  };
  function openCollection() {
    const earned = loadAchievements();
    const keys = Object.keys(ACHIEVEMENT_BADGES);
    let earnedCount = 0;
    collectionAchievementsEl.innerHTML = '';
    for (const key of keys) {
      const got = !!earned[key];
      if (got) earnedCount += 1;
      const li = document.createElement('li');
      li.className = 'collectionRow ' + (got ? 'earned' : 'locked');
      const badge = document.createElement('span');
      badge.className = 'collectionBadge';
      badge.textContent = got ? ACHIEVEMENT_BADGES[key] : '🔒';
      const txt = document.createElement('span');
      txt.textContent = (language === 'pl' ? COLLECTION_PL[key] : ACHIEVEMENT_INFO[key]) || key;
      li.appendChild(badge); li.appendChild(txt);
      collectionAchievementsEl.appendChild(li);
    }
    collectionAchievementCountEl.textContent = language === "pl" ? `Zdobyto: ${earnedCount}/${keys.length}` : `${earnedCount}/${keys.length} earned`;

    const unlockedCosmeticIds = computeUnlockedCosmeticIds();
    collectionCosmeticsEl.innerHTML = '';
    for (const id in COSMETIC_DEFS) {
      if (id === 'default') continue; // always available — nothing to "collect" here
      const def = COSMETIC_DEFS[id];
      const got = unlockedCosmeticIds.includes(id);
      const li = document.createElement('li');
      li.className = 'collectionRow ' + (got ? 'earned' : 'locked');
      const swatch = document.createElement('span');
      swatch.className = 'collectionSwatch';
      swatch.style.background = got ? def.color : 'transparent';
      const inUse = got && (selectedSkin === id || selectedTrail === id);
      const txt = document.createElement('span');
      const pl = language === 'pl';
      const label = pl ? (COSMETIC_PL[id] || def.label) : def.label;
      txt.textContent = label + ' — ' + (got
        ? (inUse ? (pl ? 'w użyciu' : 'in use') : (pl ? 'odblokowano' : 'unlocked'))
        : (pl ? 'zablokowano' : 'locked'));
      li.appendChild(swatch); li.appendChild(txt);
      collectionCosmeticsEl.appendChild(li);
    }
    if (collectionOverlay.classList.contains('hidden')) showCollectionExtras(false);
    renderHolidayCollection();
    collectionOverlay.classList.remove('hidden');
  }
  collectionCloseBtn.addEventListener('click', () => collectionOverlay.classList.add('hidden'));

  let mouseX = W * 0.68;
  let mouseY = H * 0.75;
  canvas.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    mouseX = (e.clientX - rect.left) * (W / rect.width);
    mouseY = (e.clientY - rect.top) * (H / rect.height);
  });
  // DESKTOP: right-click context-menu suppression — the canvas has no legitimate use for the
  // browser's native context menu (no text/images to act on), and a right-click during play
  // popping it up mid-round is a pure interruption (pauses/loses focus, blocks the view).
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('mousedown', () => {
    const fireKey = ACTIVE_KEYS.length === 1 ? 'red' : 'green';
    if (state === 'playing') { if (!ball.launched) launchBall(); else fireAction(fireKey); }
    else if (state === 'spaceship') { shipFire(fireKey); }
  });
  // DESKTOP: mouse-wheel weapon cycling for Green — Green is the mouse-driven paddle in Co-op
  // (mouse or J/L to steer, K/click to fire) and its only other weapon-swap control is the I
  // key, which requires reaching for the keyboard. A player steering with the mouse can now
  // scroll over the canvas instead. Debounced against rapid wheel-tick sequences (trackpads in
  // particular can fire many deltaY events per physical notch) via a short cooldown.
  let lastWheelCycleTime = 0;
  canvas.addEventListener('wheel', e => {
    if (state !== 'playing' || gameMode !== 'coop') return;
    e.preventDefault();
    const now = performance.now();
    if (now - lastWheelCycleTime < 180) return;
    lastWheelCycleTime = now;
    cycleWeapon('green');
  }, { passive: false });
