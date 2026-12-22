  // ---------- Level Select: sector flavor (name/difficulty/briefing) ----------
  // Names are seeded independently of mode/difficulty (a sector's name shouldn't change just
  // because the player flips a settings toggle) but deterministically per level number, so the
  // same sector always has the same name across sessions.
  const SECTOR_NAME_A = ['Stardust', 'Nebula', 'Cosmic', 'Gravity', 'Solar', 'Hypergate', 'Vortex', 'Supernova', 'Quantum', 'Crimson', 'Frozen', 'Ion', 'Lunar', 'Astral', 'Void', 'Comet'];
  const SECTOR_NAME_B = ['Bastion', 'Hatchery', 'Slipstream', 'Outpost', 'Depot', 'Dynamo', 'Terminal', 'Maw', 'Shell', 'Array', 'Reach', 'Foundry', 'Citadel', 'Drift', 'Anchor', 'Rift'];
  const SECTOR_NAME_A_PL = ['gwiezdnego pyłu', 'mgławicy', 'kosmosu', 'grawitacji', 'słońca', 'hiperbramy', 'wiru', 'supernowej', 'kwantów', 'szkarłatu', 'lodu', 'jonów', 'księżyca', 'gwiazd', 'pustki', 'komety'];
  const SECTOR_NAME_B_PL = ['Bastion', 'Wylęgarnia', 'Prąd', 'Placówka', 'Magazyn', 'Generator', 'Terminal', 'Paszcza', 'Skorupa', 'Sieć', 'Kres', 'Odlewnia', 'Cytadela', 'Dryf', 'Kotwica', 'Szczelina'];
  function sectorName(n) {
    const rng = mulberry32(n * 104729 + 17);
    const a = Math.floor(rng() * SECTOR_NAME_A.length), b = Math.floor(rng() * SECTOR_NAME_B.length);
    return language === 'pl' ? `${SECTOR_NAME_B_PL[b]} ${SECTOR_NAME_A_PL[a]}` : `${SECTOR_NAME_A[a]} ${SECTOR_NAME_B[b]}`;
  }
  function sectorDifficultyStars(n) {
    const diffBonus = { easy: 0, medium: 0.5, hard: 1, veryhard: 1.5 }[difficulty] || 0;
    return Math.max(1, Math.min(5, Math.round(1 + Math.min(3.5, (n - 1) * 0.22) + diffBonus)));
  }
  function sectorBriefing(n) {
    if (language === 'pl') {
      if (n === 1) return 'Plansza treningowa — zwykłe klocki, niektóre mogą być oblodzone.';
      const notes = [];
      if (n >= 2) notes.push('złotych klocków z bonusami');
      if (n >= 3) notes.push('niezniszczalnych ścian, klocków TNT i przewodników');
      if (n >= 4) notes.push('wzmocnionych metalowych klocków');
      if (n >= 5) notes.push('ruchomych klocków');
      notes.push('oblodzonych klocków');
      return `Spodziewaj się ${notes.join(', ')}.`;
    }
    if (n === 1) return 'Training grounds — standard bricks, some may be frozen.';
    const notes = [];
    if (n >= 2) notes.push('a gold vein worth hunting down');
    if (n >= 3) notes.push('indestructible plating, rigged TNT bricks, and Conductor bricks that chain-zap their neighbors');
    if (n >= 4) notes.push('reinforced metal armor');
    if (n >= 5) notes.push('a couple of bricks that won’t sit still');
    // Every difficulty preset's impedimentChance is > 0 (Easy's floor is 0.03), and frozen
    // bricks aren't gated by sector number the way gold/wall/metal/mover are above — so this
    // used to be written as a conditional push but could in fact never be false. Written
    // unconditionally now to match what's actually true instead of implying a variation that
    // doesn't exist.
    notes.push('patches of ice');
    return `Expect ${notes.join(', ')}.`;
  }
  // Reproduces buildLevel(n)'s exact deterministic layout (row count, pattern, per-cell brick
  // type, frozen shields, movers) for the currently selected mode/difficulty, without touching
  // any live game state. brickGrid/pickBrickType/levelRng are all pure functions, and this uses
  // its own fresh rng instance from levelRng(n), so previewing here can never desync the real
  // level's own generation — it's the same deterministic recipe, just read instead of built.
  function previewLevelLayout(n) {
    const rng = levelRng(n);
    const extraRows = Math.min(2, Math.floor((n - 1) / 2));
    const rows = BRICK_ROWS + extraRows;
    const iceFraction = DIFFICULTY_PRESETS[difficulty].impedimentChance * 0.6;
    // Every 5th sector uses buildLevel's pictorial "boss" layout, not the usual procedural
    // pattern cycle — this used to always call brickGrid() here regardless, so Level Select's
    // preview thumbnail showed a random grid the player would never actually face. Mirror
    // buildLevel's own isBossLevel check so the preview matches the real layout.
    const isBossLevel = n % 5 === 0 && rows === 7;
    const grid = isBossLevel ? bossBrickGrid() : brickGrid(rows, BRICK_COLS, n);
    // grid2d holds the true pre-boss-override type/baseHp/frozen per cell so repairBrickLayout
    // (see buildLevel above, same function) can run identically to the real build — the 'boss'
    // pseudo-type substitution below only affects the returned display cells, same as buildLevel
    // only overrides the anchor brick's type after its own repair pass has already run.
    const grid2d = Array.from({ length: rows }, () => new Array(BRICK_COLS).fill(null));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < BRICK_COLS; c++) {
        if (!grid[r][c]) continue;
        const baseHp = 1 + Math.floor(r / 2) + (n > 3 ? Math.floor(rng() * 2) : 0);
        const type = pickBrickType(rng, n);
        const frozen = type === 'normal' && rng() < iceFraction;
        rng(); // buildLevel draws crackSeed here — consume it so the stream stays in lockstep
        grid2d[r][c] = { type, baseHp, frozen };
      }
    }
    repairBrickLayout(grid2d, rows, BRICK_COLS);
    const cells = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < BRICK_COLS; c++) {
        const cell = grid2d[r][c];
        if (!cell) { cells.push(null); continue; }
        const isBoss = isBossLevel && r === 3 && c === 4;
        cells.push({ type: isBoss ? 'boss' : cell.type, frozen: isBoss ? false : cell.frozen });
      }
    }
    // buildLevel also draws a nickname before choosing movers on boss levels.
    if (isBossLevel) rng();
    if (n >= 5) {
      const candidates = [];
      cells.forEach((cell, i) => { if (cell && cell.type === 'normal' && !cell.frozen) candidates.push(i); });
      const moverCount = Math.min(2, candidates.length);
      for (let i = 0; i < moverCount; i++) {
        const idx = Math.floor(rng() * candidates.length);
        const cellIdx = candidates.splice(idx, 1)[0];
        if (cellIdx != null) cells[cellIdx].type = 'mover';
        // buildLevel consumes two more draws for each mover's speed and phase.
        rng(); rng();
      }
    }
    return { rows, cols: BRICK_COLS, cells };
  }
  // conductor reuses its own bolt-icon accent (#7af6ff, see drawBrickVisual) rather than
  // falling through to the same purple as normal — it used to be a silent gap in this table,
  // making conductor clusters invisible/indistinguishable from ordinary bricks in the tiny
  // preview grid (they at least get a distinct bolt icon in the real in-game render). boss is
  // a preview-only pseudo-type (see previewLevelLayout) marking the anchor cell buildLevel
  // promotes to the boss brick, so a boss sector's preview actually shows where it'll be.
  const PREVIEW_TYPE_COLOR = { wall: '#3a3a42', metal: '#8891a3', explosive: '#b23324', gold: '#e8a416', mover: '#5cc9ff', normal: '#8a5bff', conductor: '#7af6ff', boss: '#ff3b6e' };
  function renderSectorPreview(n) {
    const layout = previewLevelLayout(n);
    lsdPreviewEl.style.gridTemplateColumns = `repeat(${layout.cols}, 9px)`;
    lsdPreviewEl.innerHTML = '';
    for (const cell of layout.cells) {
      const div = document.createElement('div');
      div.className = 'lsdCell';
      div.style.background = !cell ? 'transparent' : (cell.frozen ? '#bfe8ff' : (PREVIEW_TYPE_COLOR[cell.type] || '#8a5bff'));
      lsdPreviewEl.appendChild(div);
    }
  }

  function levelSelectRowStatus(n, prog) {
    if (prog.levels[n]) return 'cleared';
    if (n === prog.maxLevelCleared + 1) return 'active';
    return 'locked';
  }
  function renderLevelSelect() {
    const prog = getProgress();
    levelSelectListEl.innerHTML = '';
    const maxUnlocked = prog.maxLevelCleared + 1; // the next new sector is always unlocked
    const showThrough = maxUnlocked + 4; // a peek at a few upcoming (locked) sectors, like the reference layout
    for (let n = 1; n <= showThrough; n++) {
      const status = levelSelectRowStatus(n, prog);
      const stat = prog.levels[n];
      const row = document.createElement('div');
      row.className = 'lsRow' + (status === 'locked' ? ' locked' : '');
      const nameEl = document.createElement('span');
      nameEl.className = 'lsName';
      nameEl.textContent = status === 'locked' && n > maxUnlocked + 1 ? '???' : sectorName(n);
      const numEl = document.createElement('span');
      numEl.className = 'lsNum';
      numEl.textContent = String(n).padStart(2, '0');
      const scoreEl = document.createElement('span');
      scoreEl.className = 'lsScore';
      scoreEl.textContent = stat ? fmtNum(stat.bestScore) : '—';
      const timeEl = document.createElement('span');
      timeEl.className = 'lsTime';
      timeEl.textContent = stat ? formatTime(stat.bestTime) : '—';
      const statusEl = document.createElement('span');
      statusEl.className = 'lsStatus ' + status;
      statusEl.textContent = status === 'cleared' ? 'CLEARED' : status === 'active' ? 'ACTIVE' : 'LOCKED';
      row.append(numEl, nameEl, scoreEl, timeEl, statusEl);
      row.addEventListener('click', () => selectSector(n, status));
      levelSelectListEl.appendChild(row);
    }
    // Pre-select the next sector to launch so the detail pane isn't empty on open
    const preselect = Math.min(maxUnlocked, showThrough);
    selectSector(preselect, levelSelectRowStatus(preselect, prog));
  }
  function selectSector(n, status) {
    Array.from(levelSelectListEl.children).forEach((row, i) => row.classList.toggle('selected', i === n - 1));
    lsdEmptyEl.classList.add('hidden');
    lsdContentEl.classList.remove('hidden');
    // Locked sectors get the same "???" treatment here as the list row (nameEl above) —
    // the preview thumbnail and star rating used to render the real layout/difficulty
    // unconditionally, spoiling sectors the player hasn't reached yet.
    const locked = status === 'locked';
    lsdTitleEl.textContent = `${language === 'pl' ? 'Sektor' : 'Sector'} ${n}: ${locked ? '???' : sectorName(n)}`;
    if (locked) {
      lsdPreviewEl.innerHTML = '';
      lsdStarsEl.innerHTML = '';
      lsdBriefEl.textContent = 'Clear the previous sector to reveal this one.';
    } else {
      renderSectorPreview(n);
      const stars = sectorDifficultyStars(n);
      lsdStarsEl.innerHTML = Array.from({ length: 5 }, (_, i) => `<span class="${i < stars ? 'filled' : ''}">★</span>`).join('');
      lsdBriefEl.textContent = sectorBriefing(n);
    }
    const stat = getProgress().levels[n];
    if (stat) {
      lsdBestsEl.textContent = language === 'pl'
        ? `Rekord: ${fmtNum(stat.bestScore)} pkt · ${formatTime(stat.bestTime)}`
        : `Best: ${fmtNum(stat.bestScore)} pts · ${formatTime(stat.bestTime)}`;
      lsdBestsEl.classList.remove('hidden');
    } else {
      lsdBestsEl.classList.add('hidden');
    }
    lsdLaunchBtn.classList.toggle('hidden', locked);
    lsdLockedEl.classList.toggle('hidden', !locked);
    lsdLaunchBtn.textContent = status === 'cleared' ? 'Replay Sector' : 'Launch Sector';
    lsdLaunchBtn.onclick = () => {
      levelSelectOverlay.classList.add('hidden');
      startGame(n);
    };
  }
  function refreshLevelSelectLanguage() {
    const selected = Array.from(levelSelectListEl.children).findIndex(row => row.classList.contains('selected')) + 1;
    renderLevelSelect();
    if (selected > 0) selectSector(selected, levelSelectRowStatus(selected, getProgress()));
  }
  levelSelectBtn.addEventListener('click', () => {
    renderLevelSelect();
    levelSelectOverlay.classList.remove('hidden');
  });
  levelSelectCloseBtn.addEventListener('click', () => levelSelectOverlay.classList.add('hidden'));

