  // First appearances are tracked per run, including levels reached through the shop.
  const mechanicGuide = {
    frozen: ['Ice', 'Lód', 'Hits crack the ice and reduce HP. Fire melts it instantly.', 'Trafienia kruszą lód i odbierają HP. Ogień topi go natychmiast.', '❄', '#3482a6'],
    gold: ['Gold', 'Złoto', 'Break it to guarantee a bonus capsule.', 'Rozbij, aby zdobyć kapsułę bonusową.', '★', '#a96a12'],
    wall: ['Wall', 'Ściana', 'Indestructible. Bounce around it.', 'Niezniszczalna. Odbij piłkę dookoła.', '▰', '#555568'],
    explosive: ['Explosive', 'Wybuchowy', 'Its explosion damages nearby bricks.', 'Wybuch uszkadza sąsiednie klocki.', '✹', '#a93231'],
    conductor: ['Conductor', 'Przewodnik', 'Discharges through touching bricks of the same color tier.', 'Przewodzi impuls przez stykające się klocki tego samego koloru.', 'ϟ', '#6350aa'],
    metal: ['Metal', 'Metal', 'Needs direct hits and resists splash damage.', 'Wymaga bezpośrednich trafień i odpiera obrażenia obszarowe.', '◆', '#596778'],
    mover: ['Moving brick', 'Ruchomy klocek', 'Drifts sideways across its row.', 'Przesuwa się wzdłuż rzędu.', '↔', '#427c78'],
    boss: ['Boss', 'Boss', 'A tougher brick that attacks during the fight.', 'Wytrzymały klocek, który atakuje podczas walki.', '♛', '#a65036'],
    gifts: ['Gift catch', 'Łapanie prezentów', 'Move the sleigh left and right to catch falling gifts.', 'Przesuwaj sanie w lewo i w prawo, aby łapać prezenty.', '🎁', '#318264']
  };
  let seenMechanics = new Set();
  let previewOpenedAt = null, previewReturnState = null;
  let previewSpawnSnapshot = [];
  const previewDialog = document.getElementById('mechanicPreview');
  function drawMechanicSwatch(badge, kind) {
    const guideIndex = { frozen: 1, metal: 2, wall: 3, explosive: 4, gold: 5, mover: 6, conductor: 7 };
    if (!(kind in guideIndex)) return;
    const swatch = document.createElement('canvas');
    swatch.width = 92; swatch.height = 40;
    swatch.setAttribute('aria-hidden', 'true');
    const context = swatch.getContext('2d');
    if (!context) return;
    const brick = { ...BRICK_GUIDE_ROWS[guideIndex[kind]].brick, x: 4, y: 4, w: 84, h: 32 };
    drawBrickVisual(context, brick, 1);
    badge.replaceChildren(swatch);
    badge.classList.add('brickSwatch');
  }
  function closeMechanicPreview() {
    cancelAnimationFrame(winterGuideFrame);
    if (previewOpenedAt !== null) {
      const elapsed = performance.now() - previewOpenedAt;
      runStats.startTime += elapsed;
      if (previewReturnState === 'playing') levelStats.startTime += elapsed;
      previewOpenedAt = null;
    }
    for (const [brick, progress] of previewSpawnSnapshot) brick.spawnProgress = progress;
    previewSpawnSnapshot = [];
    if (previewDialog.open) previewDialog.close();
    if (previewReturnState && state === 'mechanicPreview') state = previewReturnState;
    previewReturnState = null;
    updateHud();
  }
  document.getElementById('mechanicPreviewContinue').addEventListener('click', closeMechanicPreview);
  previewDialog.addEventListener('cancel', event => { event.preventDefault(); closeMechanicPreview(); });
  function resetMechanicPreviews() {
    if (previewDialog.open) closeMechanicPreview();
    seenMechanics = new Set();
  }
  function queueMechanicPreview(extra = null) {
    const levelBricks = bricks, expectedLevel = level;
    const kinds = new Set(extra ? [extra] : []);
    if (!extra) for (const b of bricks) {
      if (b.frozen) kinds.add('frozen');
      if (b.isBoss) kinds.add('boss');
      else if (b.type !== 'normal') kinds.add(b.type);
    }
    queueMicrotask(() => {
      const expectedState = extra === 'gifts' ? 'spaceship' : 'playing';
      if (state !== expectedState || bricks !== levelBricks || level !== expectedLevel || previewDialog.open) return;
      const fresh = [...kinds].filter(k => mechanicGuide[k] && !seenMechanics.has(k));
      if (!fresh.length) return;
      const pl = language === 'pl';
      document.getElementById('mechanicPreviewLevel').textContent = (pl ? 'POZIOM ' : 'LEVEL ') + level;
      document.getElementById('mechanicPreviewTitle').textContent = pl ? 'Nowe mechaniki' : 'New mechanics';
      document.getElementById('mechanicPreviewContinue').textContent = pl ? 'Zaczynamy' : 'Continue';
      const items = document.getElementById('mechanicPreviewItems');
      items.replaceChildren();
      for (const k of fresh) {
        const [en, namePl, desc, descPl, icon, color] = mechanicGuide[k];
        const row = document.createElement('div'); row.className = 'mechanicItem';
        const badge = document.createElement('span'); badge.className = 'mechanicIcon';
        badge.dataset.kind = k;
        badge.style.setProperty('--mechanic-color', color); badge.textContent = icon;
        badge.setAttribute('aria-hidden', 'true');
        if (!holidayActive) drawMechanicSwatch(badge, k);
        const copy = document.createElement('div'), title = document.createElement('strong'), detail = document.createElement('p');
        title.textContent = pl ? namePl : en;
        detail.textContent = k === 'gold' && holidayActive
          ? (pl ? 'Rozbij prezent, aby uwolnić fontannę bonusów.' : 'Break the gift to release a fountain of bonuses.')
          : (pl ? descPl : desc);
        copy.append(title, detail); row.append(badge, copy); items.append(row);
      }
      previewReturnState = state; state = 'mechanicPreview';
      previewOpenedAt = performance.now();
      if (expectedState === 'playing') {
        previewSpawnSnapshot = levelBricks.map(b => [b, b.spawnProgress]);
        for (const b of levelBricks) b.spawnProgress = 1;
      }
      previewDialog.showModal();
      if (holidayActive) startWinterGuide(items);
      fresh.forEach(k => seenMechanics.add(k));
      updateHud();
    });
  }
  function updateCampaignProgress() {
    const root = document.getElementById('campaignProgress');
    const visible = holidayActive && !['menu', 'gameover'].includes(state);
    root.classList.toggle('hidden', !visible);
    if (!visible) return;
    const cleared = Math.min(5, runStats.levelsCleared);
    const pl = language === 'pl';
    root.setAttribute('aria-label', pl ? 'Kampania świąteczna' : 'Holiday campaign');
    root.setAttribute('aria-valuenow', String(cleared));
    document.getElementById('campaignProgressLabel').textContent =
      (pl ? 'Postęp kampanii' : 'Campaign progress') + ' · ' + cleared + '/5';
    const track = document.getElementById('campaignProgressTrack');
    if (!track.children.length) for (let i = 0; i < 5; i++) track.appendChild(document.createElement('i'));
    [...track.children].forEach((el, i) => {
      el.className = i < cleared ? 'done' : i === level - 1 ? 'current' : '';
    });
  }
  function renderHolidayRunSummary() {
    const pl = language === 'pl';
    document.getElementById('holidaySummaryComboLabel').textContent = pl ? 'Najlepsze combo' : 'Peak combo';
    document.getElementById('holidaySummaryGiftsLabel').textContent = pl ? 'Złapane prezenty' : 'Gifts caught';
    document.getElementById('holidaySummaryCombo').textContent = runStats.peakCombo + 'x';
    document.getElementById('holidaySummaryGifts').textContent = String(holidayGiftsCaught);
    document.getElementById('holidayRunSummary').classList.remove('hidden');
  }
