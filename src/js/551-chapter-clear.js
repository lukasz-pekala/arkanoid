  // Holiday results share the normal score ledger and continuation handler.
  const chapterCounts = new Map();
  const chapterSkip = document.getElementById('chapterSkip');
  const chapterCombo = document.getElementById('chapterCombo');
  const chapterMap = document.getElementById('chapterMap');
  const chapterRewards = document.getElementById('chapterRewards');
  let chapterFrame;

  function beginChapterClear(comboInfo, lifeBonus) {
    toastContainerEl.replaceChildren();
    overlay.classList.add('chapterClear');
    chapterCombo.setAttribute('aria-expanded', 'false');
    const comboPoints = Object.values(comboInfo.tiers).reduce((sum, tier) => sum + tier.points, 0);
    chapterCombo.classList.toggle('hidden', !comboPoints);
    chapterCounts.set(chapterCombo.querySelector('b'), comboPoints);
    lcLifeEl.parentElement.classList.toggle('chapterZero', !lifeBonus);
    paintGateRoute(level);
    localizeChapterClear();
  }

  function paintGateRoute(cleared) {
    chapterMap.replaceChildren();
    // Five gates, followed by the gift flight. The sleigh marks the next destination.
    for (let i = 0; i < HOLIDAY_STORY.length; i++) {
      const stop = document.createElement('span');
      if (i < cleared) {
        stop.className = 'complete';
        stop.textContent = '✓';
      } else if (i === cleared) {
        stop.className = 'next';
        stop.innerHTML = sleighPreview((SLEIGH_SKINS.find(s => s[0] === holidayProgress().skin) || SLEIGH_SKINS[0])[1]);
      } else stop.textContent = i === HOLIDAY_LEVELS.length ? '★' : i + 1;
      chapterMap.append(stop);
    }
    localizeGateRoute(cleared);
  }

  function localizeChapterClear() {
    const pl = language === 'pl';
    overlay.querySelector('h1').textContent = pl ? 'ROZDZIAŁ UKOŃCZONY' : 'CHAPTER COMPLETE';
    chapterSkip.textContent = pl ? 'Pomiń' : 'Skip';
    localizeGateRoute(level);
    localizeGateRewards(pl);
  }
  function localizeGateRoute(cleared) {
    const pl = language === 'pl';
    chapterMap.setAttribute('aria-label', (pl ? 'Otwarte bramy ' : 'Gates opened ') + cleared + ' / ' + HOLIDAY_LEVELS.length);
    Array.from(chapterMap.children).forEach((stop, i) => {
      stop.title = HOLIDAY_LEVELS[i]?.[pl ? 1 : 0] || tr('Catch gifts');
    });
  }
  function localizeGateRewards(pl) {
    chapterRewards.replaceChildren();
    function award(icon, title, value) {
      const prize = document.createElement('div');
      const art = document.createElement('span');
      art.setAttribute('aria-hidden', 'true');
      art.textContent = icon;
      const label = document.createElement('small');
      label.textContent = title;
      const amount = document.createElement('b');
      amount.textContent = value;
      prize.append(art, label, amount);
      chapterRewards.append(prize);
    }
    if (chapterPrize?.reward) award('🍪', pl ? 'Za otwarcie bramy' : 'Gate reward',
      '+' + chapterPrize.reward + (pl ? ' pierników' : ' gingerbread'));
    const ornament = chapterPrize?.ornament;
    if (ornament) award(ornament[0], pl ? 'Nowa ozdoba' : 'New ornament', ornament[pl ? 2 : 1]);
    if (level === HOLIDAY_LEVELS.length) award('🔔', pl ? 'Odzyskano' : 'Recovered', pl ? 'Dzwonki' : 'Christmas bells');
  }

  function showChapterPostcard() {
    paintChapterScene(document.getElementById('holidayBackdrop'), 1, true);
    paintChapterScene(document.getElementById('holidayIllustration'), level + 1, false);
    overlay.scrollTop = 0;
    if (reduceMotion) return finishChapterIntro();
    chapterSkip.classList.remove('hidden');
    overlay.classList.add('chapterIntro');
    const start = performance.now();
    function frame(now) {
      if (reduceMotion || now - start >= 1700) return finishChapterIntro();
      const elapsed = Math.max(0, now - start);
      if (elapsed < 1000) {
        const progress = 1 - (1 - Math.min(1, elapsed / 900)) ** 3;
        chapterCounts.forEach((value, el) => { el.textContent = fmtNum(value * progress); });
      }
      chapterFrame = requestAnimationFrame(frame);
    }
    frame(start);
  }
  function finishChapterIntro() {
    cancelAnimationFrame(chapterFrame);
    chapterCounts.forEach((value, el) => { el.textContent = fmtNum(value); });
    overlay.classList.remove('chapterIntro');
    if (document.activeElement === chapterSkip) startBtn.focus({preventScroll:true});
    chapterSkip.classList.add('hidden');
  }
  function closeChapterClear() {
    finishChapterIntro();
    chapterCounts.clear();
    chapterPrize = null;
    overlay.classList.remove('chapterClear');
  }
  overlay.addEventListener('click', event => {
    if (overlay.classList.contains('chapterIntro')) finishChapterIntro();
  });
  window.addEventListener('keydown', event => {
    if (event.key !== ' ' || !overlay.classList.contains('chapterIntro') ||
        !settingsOverlay.classList.contains('hidden') ||
        (event.target !== document.body && !overlay.contains(event.target))) return;
    event.preventDefault();
    finishChapterIntro();
  }, true);
  chapterCombo.addEventListener('click', () => {
    chapterCombo.setAttribute('aria-expanded', String(chapterCombo.getAttribute('aria-expanded') !== 'true'));
  });

  // Reuse the game's painted sets. The postcard is rasterized only once, with
  // a separate snow layer so idle animation never repaints the landscape.
  function paintChapterScene(canvas, chapter, wide) {
    const c = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const [night, dawn, light] = HOLIDAY_SKIES[chapter - 1];
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, wide ? '#030c21' : night);
    sky.addColorStop(.8, wide ? '#225876' : dawn);
    sky.addColorStop(1, light);
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    function disc(x, y, radius, color) {
      c.fillStyle = color;
      c.beginPath(); c.arc(x, y, radius, 0, Math.PI * 2); c.fill();
    }
    for (let x = 0; x < w; x += 3) {
      const t = x / w;
      const y = h * (.35 + .12 * Math.cos(t * 11) + .05 * Math.sin(t * 24));
      const curtain = c.createLinearGradient(x, y - h * .37, x, y);
      curtain.addColorStop(0, '#a08eff00');
      curtain.addColorStop(.82, light + '60');
      curtain.addColorStop(1, light + '00');
      c.globalAlpha = (.65 + .25 * Math.sin(315 * t)) * (wide ? Math.abs(t - .5) * 2 : 1);
      c.fillStyle = curtain;
      c.fillRect(x, 0, 3, y);
    }
    c.globalAlpha = 1;
    for (let i = 1; i < (wide ? 280 : 100); i++) {
      disc(w * Math.sin(i * 35) ** 2, h * (i * 157 % 409) / 409, i % 9 ? 1.25 : 2.4, '#ffffffae');
    }
    if (!wide) {
      c.shadowColor = '#ffdb91';
      c.shadowBlur = 55;
      disc(chapter === 5 ? 450 : 580, chapter === 5 ? 164 : 92, 48, '#ffefbc');
      c.shadowBlur = 0;
    }
    const layer = winterLandscape(chapter).layer;
    const crop = wide ? 80 : [0, 92, 115, 115, 76, 62, 170][chapter];
    c.drawImage(layer, 20 * DPR, crop * DPR, 900 * DPR, (wide ? 475 : 405) * DPR, 0, 0, w, h);
    if (chapter === 6) {
      // Presents in flight over the clouds.
      for (let i = 0; i < 7; i++) {
        const [box, ribbon] = GIFT_PALETTE[i];
        c.save();
        c.translate(100 + i * 117, 164 + Math.cos(i * 2.4) * 55);
        c.rotate(.35 * Math.sin(i * 5));
        c.fillStyle = box;
        c.fillRect(-28, -21, 56, 49);
        c.fillRect(-32, -25, 64, 15);
        c.fillStyle = ribbon;
        c.fillRect(-5, -25, 10, 53);
        c.fillRect(-28, -2, 56, 9);
        c.strokeStyle = ribbon;
        c.lineWidth = 6;
        c.stroke(new Path2D('M0 -23 C-31 -25 -21 -56 0 -23 C28 -57 29 -21 0 -23'));
        c.restore();
      }
    }
  }
