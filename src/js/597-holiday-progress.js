  // Holiday collection persists independently of the current run.
  const HOLIDAY_SAVE_KEY = 'galaxyBreakersHolidayCollection';
  const ORNAMENTS = [
    ['🎁','Present','Prezent'], ['🍪','Gingerbread','Piernik'],
    ['❄️','Snowflake','Śnieżynka'], ['👑','Grinch crown','Korona Grincha'],
    ['⭐','North Star','Gwiazda Północy']
  ];
  const SLEIGH_SKINS = [
    ['classic','#bc2337','Classic','Klasyczne',0],
    ['pine','#23885d','Pine','Sosnowe',2],
    ['aurora','#6553bf','Aurora','Zorza',4]
  ];
  let holidayProgressCache;
  let holidayRunClean = true;
  function holidayProgress() {
    if (holidayProgressCache) return holidayProgressCache;
    let saved = {};
    try { saved = JSON.parse(readStoredValue(HOLIDAY_SAVE_KEY) || '{}') || {}; } catch (_) {}
    holidayProgressCache = {
      ornaments: Array.isArray(saved.ornaments) ? [...new Set(saved.ornaments.filter(n => Number.isInteger(n) && n >= 1 && n <= 5))] : [],
      skin: SLEIGH_SKINS.some(s => s[0] === saved.skin) ? saved.skin : 'classic',
      clean: saved.clean === true
    };
    if (!SLEIGH_SKINS.some(s => s[0] === holidayProgressCache.skin && s[4] <= holidayProgressCache.ornaments.length))
      holidayProgressCache.skin = 'classic';
    return holidayProgressCache;
  }
  function saveHolidayProgress() {
    try { writeStoredValue(HOLIDAY_SAVE_KEY, JSON.stringify(holidayProgress())); }
    catch (_) { markStorageUnavailable(); }
  }
  let chapterPrize;
  function collectHolidayOrnament(n) {
    // Gate rewards are paid on each run, even if the ornament was collected earlier.
    const reward = currentCampaignRules(n).reward;
    cores += reward;
    chapterPrize = { reward, ornament: null };
    const p = holidayProgress();
    if (n < 1 || n > 5 || p.ornaments.includes(n)) return;
    p.ornaments.push(n);
    saveHolidayProgress();
    chapterPrize.ornament = ORNAMENTS[n-1];
  }
  function sleighPreview(color) {
    // The same hull and runner colors used in flight.
    return `<svg viewBox="0 0 100 48" aria-hidden="true">
      <path d="M8 16 Q15 39 64 29 L79 14 Q53 24 8 16Z" fill="${color}" stroke="#e8c788" stroke-width="1.5"/>
      <path d="M7 39 H64 Q80 39 84 29 M22 31 V39 M57 30 V39" fill="none" stroke="#ffd681" stroke-width="3" stroke-linecap="round"/>
      <path d="M13 18 Q43 28 72 17" fill="none" stroke="#fff0bd" stroke-width="2"/>
      <path d="M28 15 V7 H42 V18 M26 10 H44 M35 7 V18" fill="#d74e55" stroke="#ffdc87" stroke-width="2"/>
    </svg>`;
  }
  function renderHolidayCollection() {
    const root = document.getElementById('holidayCollection');
    if (!root) return;
    const p = holidayProgress(), pl = language === 'pl';
    root.replaceChildren();
    root.setAttribute('aria-label', pl ? 'Kolekcja świąteczna' : 'Holiday collection');
    showCollectionExtras(collectionExtrasBtn.getAttribute('aria-expanded') === 'true');
    const tree = document.createElement('section');
    tree.className = 'winterTreeSection';
    tree.innerHTML = '<h2>' + (pl ? 'Świąteczna choinka' : 'Christmas tree') + ' · ' + p.ornaments.length + '/5</h2>' +
      winterTreeMarkup(p.ornaments, true) + '<p id="ornamentDetail" aria-live="polite"></p>';
    const detail = tree.querySelector('#ornamentDetail');
    detail.textContent = pl ? 'Wybierz ozdobę, aby sprawdzić, gdzie ją zdobyć.' : 'Select an ornament to see where to earn it.';
    const ornaments = tree.querySelectorAll('button');
    ornaments.forEach(button => button.addEventListener('click', () => {
      const gate = Number(button.dataset.gate);
      ornaments.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
      const earned = p.ornaments.includes(gate);
      detail.textContent = ORNAMENTS[gate-1][pl ? 2 : 1] + ' · ' +
        (earned ? (pl ? 'Zdobyto w rozdziale' : 'Earned') : (pl ? 'Ukończ rozdział' : 'Clear chapter')) +
        ' ' + gate + ' · ' + holidayName(gate);
    }));
    const models = document.createElement('section');
    models.className = 'winterModels';
    models.innerHTML = '<h2>' + (pl ? 'Wygląd sań' : 'Sleigh skins') + '</h2>';
    const preview = document.createElement('canvas');
    preview.width = 640; preview.height = 292;
    preview.setAttribute('aria-hidden', 'true');
    const paint = preview.getContext('2d');
    paint.translate(246,157); paint.scale(4.5,4.5);
    drawSantaSleigh({x:0, y:0}, paint);
    models.appendChild(preview);
    root.append(tree, models);
    const skins = document.createElement('div'); skins.className = 'holidaySkinChoices';
    SLEIGH_SKINS.forEach(s => {
      const b = document.createElement('button');
      const unlocked = p.ornaments.length >= s[4];
      b.innerHTML = sleighPreview(s[1]);
      const name = document.createElement('span'); name.textContent = s[pl ? 3 : 2]; b.appendChild(name);
      const status = document.createElement('small');
      status.textContent = !unlocked ? (pl ? '🔒 Ozdoby ' : '🔒 Ornaments ') + p.ornaments.length + '/' + s[4]
        : p.skin === s[0] ? (pl ? '✓ Wybrano' : '✓ Selected') : (pl ? 'Wybierz' : 'Select');
      b.appendChild(status); b.disabled = !unlocked;
      b.setAttribute('aria-pressed', String(p.skin === s[0]));
      b.addEventListener('click', () => {
        p.skin = s[0]; saveHolidayProgress(); renderHolidayCollection();
        root.querySelectorAll('.holidaySkinChoices button')[SLEIGH_SKINS.indexOf(s)]?.focus();
      });
      skins.appendChild(b);
    });
    models.appendChild(skins);
    const achievement = document.createElement('p'); achievement.className = 'holidayAward';
    achievement.textContent = (p.clean ? '🏆 ' : '🔒 ') + (pl ? 'Idealny ratunek · ukończ misję świąteczną bez utraty życia' : 'Flawless rescue · finish the holiday run without losing a life');
    models.appendChild(achievement);
  }
