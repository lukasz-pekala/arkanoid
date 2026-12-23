  // ---------- UX5: Capsule guide (legend) ----------
  // Same reference-screen idea as the Brick Guide above, reachable both from Help (menu) and
  // from the pause menu mid-run — capsules fly by fast during play, so "what was that hazard
  // that just hit me" is exactly the kind of question a player wants answered without quitting
  // to the main menu first.
  function openCapsuleLegend() {
    // PLAY: difficulty-aware capsule drop hinting — read live off the same CAPSULE_DROP_CHANCE
    // / IMPEDIMENT_DROP_CHANCE globals brick kills actually roll against (see spawnCapsule),
    // so this always matches the real odds, upgrade bonuses included, rather than a separate
    // hardcoded copy that could drift out of sync.
    const diffLabel = (DIFFICULTY_PRESETS[difficulty] || DIFFICULTY_PRESETS.medium).label;
    // Extra Life is rolled INSIDE the bonus branch (see pickBonusType) — it only ever comes up
    // once CAPSULE_DROP_CHANCE has already hit, not as an independent per-kill roll. This used
    // to display EXTRA_LIFE_CHANCE bare (e.g. "4%"), reading as "4% of all kills," when the
    // real per-kill odds are the two chances compounded — showing the compounded number instead.
    const extraLifePerKillPct = Math.round(CAPSULE_DROP_CHANCE * EXTRA_LIFE_CHANCE * 1000) / 10;
    const bonusPct = Math.round(CAPSULE_DROP_CHANCE * 100);
    const hazardPct = Math.round(IMPEDIMENT_DROP_CHANCE * 100);
    const lifePct = holidayActive ? Math.round(CAPSULE_DROP_CHANCE * 0.82 * EXTRA_LIFE_CHANCE * 1000) / 10 : extraLifePerKillPct;
    capsuleLegendDropHintEl.textContent = language === 'pl'
      ? `Trudność: ${tr(diffLabel)}. Bonus: ${bonusPct}%, kara: ${hazardPct}%. Szansa na dodatkowe życie z rozbitego klocka wynosi około ${lifePct}%. Ulepszenie skanera zwiększa szansę na bonus.`
      : `Difficulty: ${diffLabel}. Bonus: ${bonusPct}%, hazard: ${hazardPct}%. Extra Life has approximately a ${lifePct}% chance per broken brick. The scanner upgrade increases bonus odds.`;
    capsuleLegendListEl.innerHTML = '';
    // Each section is its own column (bonuses left, hazards right) rather than one flat flowing
    // list — see #capsuleLegendList's grid rule — so its title + rows all live together in a
    // dedicated wrapper instead of being appended straight into the shared grid container
    // (which would otherwise interleave bonus/hazard rows across the two grid columns).
    function addSection(title, kind, kindClass) {
      const col = document.createElement('div');
      col.className = 'capsuleLegendColumn';
      const h2 = document.createElement('h2');
      h2.className = 'capsuleLegendSectionTitle';
      h2.textContent = tr(title);
      col.appendChild(h2);
      for (const key in CAPSULE_INFO) {
        if (!holidayActive && ['christmasStar', 'naughtyCoal'].includes(key)) continue;
        const info = CAPSULE_INFO[key];
        if (info.kind !== kind) continue;
        const row = document.createElement('div');
        row.className = 'capsuleLegendRow';
        const sw = document.createElement('span');
        sw.className = 'capsuleSwatch ' + kindClass;
        const color = holidayActive && key === 'ammoRocket' ? '#9fe6ff' : info.color;
        sw.style.color = color;
        // Draw the same symbol as the falling pickup, so the guide is a true legend.
        const icon = document.createElement('canvas');
        icon.width = holidayActive ? 30 : 24; icon.height = holidayActive ? 26 : 24; icon.setAttribute('aria-hidden', 'true');
        const iconCtx = icon.getContext('2d');
        iconCtx.translate(holidayActive ? 15 : 12, 12); iconCtx.fillStyle = color; iconCtx.strokeStyle = color;
        if ((holidayActive && drawHolidayPickupArt(iconCtx, key)) || drawCapsuleIcon(iconCtx, key)) {
          if (holidayActive && info.kind === 'impediment') drawHolidayHazardMark(iconCtx);
          sw.appendChild(icon);
        }
        else sw.textContent = info.label;
        const txt = document.createElement('span');
        txt.textContent = (holidayActive && holidayPickupName(key)) || tr(info.name);
        row.appendChild(sw); row.appendChild(txt);
        col.appendChild(row);
      }
      capsuleLegendListEl.appendChild(col);
    }
    addSection('Bonuses — green glow', 'bonus', 'bonus');
    addSection('Hazards — red dashed glow', 'impediment', 'hazard');
    capsuleLegendOverlay.classList.remove('hidden');
  }
  capsuleLegendCloseBtn.addEventListener('click', () => capsuleLegendOverlay.classList.add('hidden'));

