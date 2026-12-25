  // Shared by the collection and the end-of-campaign postcard.
  function winterTreeMarkup(earned = holidayProgress().ornaments, interactive = false) {
    const lights = [];
    // Three strands with a curved sag and alternating bulb colors.
    for (const [width, y] of [[48, 71], [77, 134], [101, 193]]) {
      const n = Math.round(width / 8);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        lights.push('<circle cx="' + (140 + width * (2*t-1)) + '" cy="' + (y + 60*t*(1-t)) +
          '" r="2.7" fill="' + ['#ffda78','#9ff8ee','#ff8a80'][i%3] + '"/>');
      }
    }
    const positions = [[31,73],[69,73],[39,46],[61,46],[50,10]];
    const pieces = ORNAMENTS.map(([icon,en,pl], i) => {
      const has = earned.includes(i+1);
      const tag = interactive ? 'button' : 'span';
      const label = (language === 'pl' ? pl : en) + (has ? ' ✓' : ' · ' + (language === 'pl' ? 'Brama ' : 'Gate ') + (i+1));
      return '<' + tag + ' class="holidayOrnament' + (has ? '' : ' locked') +
        '" style="left:' + positions[i][0] + '%;top:' + positions[i][1] + '%"' +
        (interactive ? ' type="button" aria-label="' + label + '" data-gate="' + (i+1) + '"' : '') +
        '><span aria-hidden="true">' + icon + '</span></' + tag + '>';
    });
    return `<div class="winterTree" ${interactive ? '' : 'aria-hidden="true"'}>
      <svg viewBox="0 0 280 280" aria-hidden="true">
        <ellipse cx="140" cy="254" rx="114" ry="12" fill="#6995a8" opacity=".22"/>
        <path d="M119 215h42l-6 39h-30Z" fill="#ae6537" stroke="#fdd08c" stroke-width="3"/>
        <path d="M140 47Q102 149 18 221l58-5-23 16q56-4 87 9 31-13 87-9l-23-16 58 5Q178 149 140 47" fill="#0b6059"/>
        <path d="M140 26 44 164l37-6-16 15 75-1 75 1-16-15 37 6Z" fill="#148372"/>
        <path d="M140 23 73 109l44-6-17 16 40-6 40 6-17-16 44 6Z" fill="#26a589"/>
        <path d="M140 26 104 73l25-13-3 10 14-8 15 9-4-10 23 10Z
          M80 100l29-4-5 5 28 1-59 7Zm120 0-29-4 5 5-28 1 59 7Z
          M44 164l15-14 40 4-9 5Zm192 0-15-14-40 4 9 5Z
          M18 221l15-15 40 3-10 7Zm244 0-15-15-40 3 10 7Z" fill="#c6f7f5"/>
        <path d="M92 71q48 30 96 0M63 134q77 30 154 0M39 193q101 30 202 0" fill="none" stroke="#edb354" stroke-width="1.8"/>
        <g class="winterLights">${lights.join('')}</g>
      </svg>${pieces.join('')}</div>`;
  }

  function renderWinterPause() {
    const pl = language === 'pl';
    const flight = pausedFromState === 'spaceship';
    const name = flight ? tr('Catch gifts') : holidayName(level);
    const stops = HOLIDAY_LEVELS.map((_, i) => {
      const done = flight || i+1 < level;
      return '<span class="' + (done ? 'done' : i+1 === level ? 'active' : '') + '">' + (done ? '✓' : i+1) + '</span>';
    });
    document.getElementById('winterPauseSummary').innerHTML = `
      <h2>${name}</h2><div class="winterStops" role="img" aria-label="${(pl ? 'Otwarte bramy ' : 'Gates opened ') + (flight ? 5 : level-1)}/5">${stops.join('')}</div>
      <dl>${[[pl?'Wynik':'Score', fmtNum(score)], [pl?'Pierniki':'Gingerbread',fmtNum(cores)], [pl?'Życia':'Lives','♥ ' + lives]]
        .map(([title,value])=>'<div><dt>'+title+'</dt><dd>'+value+'</dd></div>').join('')}</dl>`;
  }

  const collectionExtrasBtn = document.getElementById('collectionExtrasBtn');
  function showCollectionExtras(show) {
    const pl = language === 'pl';
    document.getElementById('collectionExtras').classList.toggle('hidden', !show);
    document.getElementById('holidayCollection').classList.toggle('hidden', show);
    collectionExtrasBtn.setAttribute('aria-expanded', String(show));
    collectionExtrasBtn.textContent = show ? (pl ? 'Choinka i sanie' : 'Tree & sleigh')
      : (pl ? 'Osiągnięcia i wygląd' : 'Achievements & cosmetics');
    document.getElementById('collectionPanel').scrollTop = 0;
  }
  collectionExtrasBtn.addEventListener('click', () => showCollectionExtras(collectionExtrasBtn.getAttribute('aria-expanded') !== 'true'));
  document.getElementById('shopCollectionBtn').addEventListener('click', openCollection);
