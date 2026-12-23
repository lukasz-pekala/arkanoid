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
    try { saved = JSON.parse(localStorage.getItem(HOLIDAY_SAVE_KEY) || '{}') || {}; } catch (_) {}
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
    try { localStorage.setItem(HOLIDAY_SAVE_KEY, JSON.stringify(holidayProgress())); }
    catch (_) { markStorageUnavailable(); }
  }
  const HOLIDAY_GATE_GINGERBREAD = [20, 5, 10, 10, 0];
  function collectHolidayOrnament(n) {
    // Gate rewards are paid on each run, even if the ornament was collected earlier.
    const reward = HOLIDAY_GATE_GINGERBREAD[n - 1] || 0;
    if (reward) {
      cores += reward;
      showToast(language === 'pl' ? `+${reward} pierników za otwarcie bramy` : `+${reward} gingerbread for opening the gate`, true);
    }
    const p = holidayProgress();
    if (n < 1 || n > 5 || p.ornaments.includes(n)) return;
    p.ornaments.push(n);
    saveHolidayProgress();
    const o = ORNAMENTS[n-1];
    showToast(o[0] + ' ' + o[language === 'pl' ? 2 : 1], true);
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
    const title = document.createElement('h2');
    title.className = 'collectionSectionTitle';
    title.textContent = (pl ? 'Ozdoby świąteczne' : 'Holiday ornaments') + ' · ' + p.ornaments.length + '/5';
    root.appendChild(title);
    const row = document.createElement('div'); row.className = 'holidayOrnaments';
    ORNAMENTS.forEach((o,i) => {
      const item = document.createElement('div');
      const earned = p.ornaments.includes(i+1);
      item.className = 'holidayOrnament' + (earned ? '' : ' locked');
      const icon = document.createElement('span'); icon.className = 'ornamentIcon';
      icon.textContent = earned ? o[0] : '🔒'; icon.setAttribute('aria-hidden','true');
      const label = document.createElement('small'); label.textContent = o[pl ? 2 : 1];
      item.title = earned ? label.textContent : (pl ? 'Ukończ poziom ' : 'Clear level ') + (i+1);
      item.append(icon,label); row.appendChild(item);
    });
    root.appendChild(row);
    const skinTitle = document.createElement('h2'); skinTitle.className = 'collectionSectionTitle';
    skinTitle.textContent = pl ? 'Wygląd sań' : 'Sleigh skins'; root.appendChild(skinTitle);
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
    root.appendChild(skins);
    const achievement = document.createElement('p'); achievement.className = 'holidayAward';
    achievement.textContent = (p.clean ? '🏆 ' : '🔒 ') + (pl ? 'Idealny ratunek · ukończ misję świąteczną bez utraty życia' : 'Flawless rescue · finish the holiday run without losing a life');
    root.appendChild(achievement);
  }
