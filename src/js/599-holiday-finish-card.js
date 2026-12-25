  // Borrow the existing controls so keyboard navigation and retries follow the same path.
  let holidayFinishCard = null, winterStartingAwards = new Set(), winterFlightFrame;
  const holidayFinishPlaceholders = [];
  function showHolidayFinishCard(kind = 'holidayFinish') {
    restoreHolidayFinishCard();
    toastContainerEl.replaceChildren();
    const intro = kind === 'winterPrologue', win = kind === 'holidayFinish';
    overlay.classList.add('winterStory', kind);
    const card = document.createElement('section');
    holidayFinishCard = card;
    card.className = 'winterPanel winterPostcard';
    card.innerHTML = `
      <div class="winterView" aria-hidden="true">
        <canvas width="900" height="370"></canvas>
        <canvas width="900" height="370"></canvas>
      </div>
      <button id="winterStorySkip" type="button" class="hidden"></button>
      <div class="winterBody"></div>`;
    overlay.append(card);
    const body = card.querySelector('.winterBody');
    function move(node, parent = body) {
      const marker = document.createComment('winter postcard');
      node.before(marker);
      holidayFinishPlaceholders.push([node, marker]);
      parent.append(node);
    }
    const [sky] = card.querySelectorAll('canvas');
    paintChapterScene(document.getElementById('holidayBackdrop'), 1, true);
    paintChapterScene(sky, 1, false);
    if (win) {
      const tree = document.createElement('div');
      tree.className = 'winterFinishTree';
      tree.innerHTML = winterTreeMarkup();
      sky.parentElement.append(tree);
    }
    move(menuHeroEl);
    body.insertAdjacentHTML('beforeend', '<div id="winterRouteLabel"></div>');
    move(chapterMap);
    paintGateRoute(intro ? 0 : win ? 5 : runStats.levelsCleared);
    if (intro) {
      move(document.getElementById('holidayStory'));
      body.insertAdjacentHTML('beforeend', '<div id="winterGoals"></div>');
    } else {
      body.insertAdjacentHTML('beforeend', '<div id="winterPoints"><span></span><b id="winterTotal"></b></div>');
      if (win) {
        move(document.getElementById('holidayRunSummary'));
        body.insertAdjacentHTML('beforeend', '<p id="winterAwards"></p>');
        body.insertAdjacentHTML('beforeend', '<div class="winterShare"></div>');
        move(shareScorecardBtn, body.lastChild);
        move(shareResultBtn, body.lastChild);
      } else move(runSummaryEl);
    }
    move(menuButtonsEl);
    startBtn.classList.add('winterAction');
    const next = pendingContinue;
    pendingContinue = () => { restoreHolidayFinishCard(); next(); };
    localizeWinterStory();
    overlay.scrollTop = 0;
    const skip = card.querySelector('#winterStorySkip');
    const motion = !reduceMotion && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!motion) { finishWinterFlight(); return; }
    skip.classList.remove('hidden');
    const start = performance.now(), duration = win ? 3400 : intro ? 2100 : 1100;
    function frame(now) {
      const t = Math.max(0, (now-start)/duration);
      if (t >= 1 || reduceMotion) return finishWinterFlight();
      drawWinterFlight(t, (now-start)/1000);
      winterFlightFrame = requestAnimationFrame(frame);
    }
    frame(start);
  }

  function localizeWinterStory() {
    const pl = language === 'pl', card = holidayFinishCard;
    const intro = overlay.classList.contains('winterPrologue'), win = overlay.classList.contains('holidayFinish');
    const cleared = intro ? 0 : win ? 5 : runStats.levelsCleared;
    localizeGateRoute(cleared);
    card.querySelector('#winterStorySkip').textContent = pl ? 'Pomiń »' : 'Skip »';
    card.querySelector('#winterRouteLabel').textContent = intro
      ? (pl ? 'Początek wyprawy' : 'First stop') + ' · ' + holidayName(1)
      : chapterMap.getAttribute('aria-label');
    if (intro) {
      const goals = pl
        ? ['Rozbij klocek, zdobądź piernik', 'Kup ulepszenia w warsztacie', 'Złap prezenty w locie']
        : ['Earn a cookie per brick', 'Buy workshop upgrades', 'Catch gifts in flight'];
      card.querySelector('#winterGoals').replaceChildren(...goals.map((goal,i) => {
        const item = document.createElement('span');
        item.textContent = ['🍪','🛠️','🎁'][i] + ' ' + goal;
        return item;
      }));
      return;
    }
    card.querySelector('#winterPoints span').textContent = pl ? 'Wynik końcowy' : 'Final score';
    card.querySelector('#winterTotal').textContent = fmtNum(score);
    if (win) {
      renderHolidayRunSummary();
      const names = pl ? COLLECTION_PL : ACHIEVEMENT_INFO;
      const earned = Object.keys(ACHIEVEMENT_INFO).filter(k => loadAchievements()[k] && !winterStartingAwards.has(k));
      if (holidayRunClean && !earned.includes('flawlessHoliday')) earned.push('flawlessHoliday');
      card.querySelector('#winterAwards').textContent = earned.map(k => '★ ' + names[k]).join('   ·   ');
    }
  }

  function drawWinterFlight(progress, seconds) {
    const paint = holidayFinishCard.querySelectorAll('canvas')[1].getContext('2d');
    paint.clearRect(0,0,900,370);
    const win = overlay.classList.contains('holidayFinish');
    const rest = win ? 327 : 405;
    const x = rest - (rest+240) * Math.pow(1-progress,3);
    const y = 172 - 58*Math.sin(Math.PI*progress);
    paint.save();
    paint.translate(x,y);
    paint.scale(3.2,3.2);
    drawSantaSleigh({x:0,y:0,holidayLean:-.19*(1-progress),holidayTime:seconds},paint);
    paint.restore();
    const value = holidayFinishCard.querySelector('#winterTotal');
    if (value) value.textContent = fmtNum(score*(1 - Math.pow(1-Math.min(1,progress*1.6),3)));
  }
  function finishWinterFlight() {
    cancelAnimationFrame(winterFlightFrame);
    drawWinterFlight(1,0);
    const skip = holidayFinishCard.querySelector('#winterStorySkip');
    if (document.activeElement === skip) startBtn.focus({preventScroll:true});
    skip.classList.add('hidden');
    overlay.querySelectorAll('.holidayFireworks').forEach(canvas => canvas.remove());
  }
  overlay.addEventListener('click', e => {
    if (holidayFinishCard && !holidayFinishCard.querySelector('#winterStorySkip').classList.contains('hidden') &&
        !e.target.closest('button:not(#winterStorySkip)')) finishWinterFlight();
  });
  window.addEventListener('keydown', e => {
    if (e.key !== ' ' || !holidayFinishCard || !settingsOverlay.classList.contains('hidden') ||
        holidayFinishCard.querySelector('#winterStorySkip').classList.contains('hidden')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    finishWinterFlight();
  }, true);
  function restoreHolidayFinishCard() {
    if (!holidayFinishCard) return;
    cancelAnimationFrame(winterFlightFrame);
    overlay.classList.remove('winterStory','winterLoss','winterPrologue','holidayFinish');
    startBtn.classList.remove('winterAction');
    for (const [node, marker] of holidayFinishPlaceholders) marker.replaceWith(node);
    holidayFinishPlaceholders.length = 0;
    holidayFinishCard.remove();
    holidayFinishCard = null;
  }

  function winterResultText() {
    const stats = overlay.classList.contains('holidayFinish') ? '#holidayRunSummary > div' : '#runSummary .rsRow';
    return ['Galaxy Breakers', menuHeroEl.querySelector('h1').textContent, chapterMap.getAttribute('aria-label'),
      document.querySelector('#winterPoints span').textContent + ' ' + fmtNum(score),
      ...Array.from(overlay.querySelectorAll(stats)).filter(n => n.getClientRects().length)
        .map(n => n.innerText.replace(/\n+/g,' '))].join(' · ');
  }
  function winterSouvenir() {
    finishWinterFlight();
    const picture = document.createElement('canvas');
    picture.width = 900; picture.height = 770;
    const c = picture.getContext('2d');
    c.fillStyle='#07182b'; c.fillRect(0,0,900,770);
    for (const layer of holidayFinishCard.querySelectorAll('.winterView > canvas')) c.drawImage(layer,0,0);
    c.strokeStyle='#ffda8b'; c.lineWidth=2; c.strokeRect(12,12,876,746);
    c.textAlign='center';
    function line(text,y,size,color='#ffda8b') {
      c.fillStyle=color; c.font='bold '+size+'px Segoe UI, sans-serif'; c.fillText(text,450,y,815);
    }
    line(menuHeroEl.querySelector('h1').textContent,443,46,'#fff');
    line(chapterMap.getAttribute('aria-label'),493,28,'#95f1d8');
    line(fmtNum(score),596,98);
    line(document.querySelector('#winterPoints span').textContent,638,26,'#fff');
    const gifts = document.getElementById('holidaySummaryGiftsLabel');
    line((language==='pl'?'Najlepsze combo':'Peak combo')+' '+runStats.peakCombo+'×' +
      (overlay.classList.contains('holidayFinish')?'   ·   '+gifts.textContent+' '+holidayGiftsCaught:''),688,27);
    line('✦  GALAXY BREAKERS  ✦',732,22,'#95f1d8');
    return picture;
  }
