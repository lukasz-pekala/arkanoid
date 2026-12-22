  let language = 'en';
  try { language = localStorage.getItem('galaxyBreakersLanguage') === 'pl' ? 'pl' : 'en'; } catch {}
  const PL = {
    'Language':'Język', 'Level:':'Poziom:', 'Score:':'Wynik:', 'Cores:':'Rdzenie:', 'Lives:':'Życia:',
    'Mode':'Tryb', 'Single':'Solo', 'Co-op':'Kooperacja', 'Difficulty':'Trudność', 'Easy':'Łatwy', 'Medium':'Średni', 'Hard':'Trudny', 'Very Hard':'Bardzo trudny',
    '▶ Start Mission':'▶ Start misji', '🎄 Holiday Mode':'🎄 Tryb świąteczny', 'High Scores':'Najlepsze wyniki', 'Daily Challenge':'Wyzwanie dnia', 'Help':'Pomoc',
    'Main Menu':'Menu główne', 'Level Select':'Wybór poziomu', 'New here? Tap':'Pierwsza gra? Wybierz', 'below for controls and tips.':'poniżej, aby poznać sterowanie i wskazówki.',
    'Break orbital hulls, recover cores, and pilot the salvage fleet.':'Rozbijaj orbitalne kadłuby, odzyskuj rdzenie i pilotuj flotę ratunkową.',
    'SETTINGS':'USTAWIENIA', 'Settings':'Ustawienia', 'Sound':'Dźwięk', 'Graphics':'Grafika', 'Controls':'Sterowanie', 'Audio volume':'Głośność', 'Mute':'Wycisz',
    'Music and ambience':'Muzyka i otoczenie', 'Soundtrack':'Ścieżka dźwiękowa', 'Automatic':'Automatycznie',
    'Reduce motion (less screen shake & particles)':'Ogranicz ruch (mniej wstrząsów i cząsteczek)',
    'Reduce flashing (dims bright one-shot flashes)':'Ogranicz błyski', 'Show pickup notifications (e.g. "Wide Paddle!")':'Pokaż powiadomienia o bonusach',
    'Colorblind aid (label paddles/ships R/G)':'Oznaczenia dla daltonistów', 'Lock aspect ratio (uncheck to fill more of the screen)':'Zachowaj proporcje obrazu',
    'Compact HUD (smaller text, tighter spacing)':'Kompaktowy HUD', 'Fullscreen target':'Ekran pełnoekranowy', 'Other monitor':'Inny monitor',
    'Menu & panel text size':'Rozmiar tekstu menu i paneli', 'Paddle skin':'Wygląd paletki', 'Ball trail':'Ślad piłki',
    'RED (Player 1)':'CZERWONY (Gracz 1)', 'GREEN (Player 2, Co-op only)':'ZIELONY (Gracz 2, kooperacja)',
    'Move Left':'Ruch w lewo', 'Move Right':'Ruch w prawo', 'Fire':'Strzał', 'Reset to Defaults':'Przywróć domyślne',
    'One-handed layout (touch)':'Układ jednoręczny', 'Off':'Wyłączony', 'Left':'Lewo', 'Right':'Prawo',
    'Touch drag sensitivity':'Czułość dotyku', 'Save data (progress, settings, scores)':'Dane zapisu', 'Export':'Eksportuj', 'Import':'Importuj',
    'HELP':'POMOC', 'How to Play':'Jak grać', 'HOW TO PLAY':'JAK GRAĆ', 'Brick Guide':'Przewodnik klocków', 'Capsule Guide':'Przewodnik kapsuł', 'Collection':'Kolekcja',
    '← Back':'← Wstecz', 'Objective':'Cel', 'Controls':'Sterowanie', 'Bank returns':'Odbicia od ścian', 'Salvage Burst':'Impuls ratunkowy',
    'Capsules':'Kapsuły', 'Bricks':'Klocki', 'Spaceship stage':'Etap lotu', 'Pause':'Pauza', 'On mobile':'Na telefonie',
    'HIGH SCORES':'NAJLEPSZE WYNIKI', 'LEVEL SELECT':'WYBÓR POZIOMU', 'Sector':'Sektor', 'Name':'Nazwa', 'High Score':'Najlepszy wynik', 'Best Time':'Najlepszy czas', 'Status':'Status',
    'Launch Sector':'Uruchom sektor', 'SUPPLY DEPOT':'MAGAZYN ZAOPATRZENIA', 'Cores available:':'Dostępne rdzenie:', 'Launch Next Sector':'Następny sektor',
    'PAUSED':'PAUZA', 'Resume':'Wznów', 'Restart Level':'Powtórz poziom', 'Quit to Menu':'Wyjdź do menu', 'Cancel':'Anuluj', 'Quit Anyway':'Wyjdź',
    'Time:':'Czas:', 'Brick Clears':'Rozbite klocki', 'Hits & Boss Bonuses':'Trafienia i premie bossów', 'Bank Returns':'Odbicia od ścian',
    'Hazard Dodge Bonus':'Premia za uniki', 'No Life Lost Bonus':'Premia za życie', 'Total Score Gained':'Łączny wynik', '★ NEW BEST! ★':'★ NOWY REKORD! ★',
    'Time Played':'Czas gry', 'Levels Cleared':'Ukończone poziomy', 'Peak Combo':'Najlepsze combo', 'Bricks Broken':'Rozbite klocki',
    'Achievements':'Osiągnięcia', 'Cosmetics':'Wygląd', 'COLLECTION':'KOLEKCJA', 'BRICK GUIDE':'PRZEWODNIK KLOCKÓW', 'CAPSULE GUIDE':'PRZEWODNIK KAPSUŁ',
    '▶ Start Mission':'▶ Start misji', 'Continue':'Dalej', 'New Game':'Nowa gra', 'SECTOR CLEARED':'SEKTOR OCZYSZCZONY', 'GALAXY BREAKERS':'GALAXY BREAKERS',
    'SALVAGE BURST READY':'IMPULS GOTOWY', 'Break bricks to charge · Combos boost charge':'Rozbijaj klocki, aby ładować · Combo przyspiesza',
    'Bank: paddle → side wall → brick · +50 pts / +4 charge':'Paletka → ściana → klocek · +50 pkt / +4 energii',
    'Press V or click to activate':'Naciśnij V lub kliknij', 'Tap to activate':'Dotknij, aby użyć',
    'Clears vulnerable bricks; walls, metal and bosses resist':'Niszczy podatne klocki. Metal, ściany i bossowie są odporni.',
    'Drag slider to steer · FIRE to launch':'Przesuwaj suwak · FIRE uruchamia piłkę',
    'Gift catch':'Łapanie prezentów', 'Catch gifts':'Łap prezenty', 'Christmas saved!':'Święta uratowane!',
    'Santa made it through. The elves have promoted you to Chief Present Catcher!':'Mikołaj dotarł na miejsce. Elfy mianowały Cię Naczelnym Łapaczem Prezentów!',
    'Present warehouse':'Magazyn prezentów', 'Elf bakery':'Piekarnia elfów', 'Frozen sleigh yard':'Zamarznięty plac sań',
    'Grinch headquarters':'Kwatera Grincha', 'North Pole gate':'Brama Bieguna Północnego',
    'Holiday rescue':'Świąteczny ratunek', 'Start holiday rescue':'Rozpocznij świąteczną misję',
    'Break five gates blocking Santa. Watch out for the Grinch, then catch falling presents in the sleigh!':'Rozbij pięć bram blokujących Mikołaja. Uważaj na Grincha, a potem łap prezenty saniami!',
    'Gift catch':'Łapanie prezentów',
    'RED':'CZERWONY', 'GREEN':'ZIELONY', 'FIRE':'STRZAŁ', 'SWAP':'ZMIANA',
    'Two Players, One Fleet':'Dwóch graczy, jedna flota', "Got it — Let's Go":'Jasne, gramy',
    'New high score! Enter your name:':'Nowy rekord! Wpisz imię:', 'Save Score':'Zapisz wynik',
    '📷 Save Scorecard Image':'📷 Zapisz kartę wyniku', '⧉ Copy Result Text':'⧉ Kopiuj wynik'
  };
  function tr(s) {
    if (language !== 'pl' || typeof s !== 'string') return s;
    if (PL[s]) return PL[s];
    if (s.includes(' · ') && /^(best combo |\d+ levels? cleared)/.test(s)) return s.split(' · ').map(tr).join(' · ');
    let stat = /^best combo (\d+)x$/.exec(s);
    if (stat) return 'Najlepsze combo ' + stat[1] + 'x';
    stat = /^(\d+) levels? cleared$/.exec(s);
    if (stat) return 'Ukończone poziomy: ' + stat[1];
    if (s.startsWith("Today's mutator: ")) {
      const names = { Hyperdrive: 'Przeciążenie', 'Narrow Deck': 'Wąska paletka',
        Featherweight: 'Lekka piłka', 'Glass Cannon': 'Jedno życie' };
      const descriptions = {
        'Ball 20% faster, paddle 20% wider': 'Piłka o 20% szybsza, paletka o 20% szersza',
        'Paddle 25% narrower, 4 lives': 'Paletka o 25% węższa, 4 życia',
        'Ball 20% slower, but only 2 lives': 'Piłka o 20% wolniejsza, tylko 2 życia',
        'One life, paddle 30% wider': '1 życie, paletka o 30% szersza'
      };
      const [name, desc] = s.slice(17).split(' — ');
      return 'Zasada dnia: ' + (names[name] || name) + ' — ' + (descriptions[desc] || desc);
    }
    if (s.endsWith('!') && PL[s.slice(0, -1)]) return PL[s.slice(0, -1)] + '!';
    if (s.startsWith('ASTEROID FIELD — ')) return s.replace('ASTEROID FIELD', 'POLE ASTEROID');
    if (s.startsWith('Paddle: ') && s.includes('\n')) {
      return s.replace('Paddle: ', 'Paletka: ').replaceAll('Space', 'Spacja')
        .replaceAll(' or mouse', ' lub mysz').replaceAll(' or click to fire/launch', ' lub kliknij, aby strzelać lub odbić piłkę')
        .replaceAll('Q swap weapon, 1-4 select', 'Q zmiana broni, 1–4 wybór');
    }
    if (s.startsWith('RED: ') && s.includes('\nGREEN: ')) {
      return s.replace('RED: ', 'CZERWONY: ').replace('GREEN: ', 'ZIELONY: ')
        .replaceAll('Space', 'Spacja').replaceAll('mouse or ', 'mysz lub ')
        .replaceAll(' fire, ', ' strzał, ').replaceAll('/click fire', '/klik strzał')
        .replaceAll('Q swap weapon, 1-4 select', 'Q zmiana broni, 1–4 wybór')
        .replaceAll('I swap weapon, 6-9 select', 'I zmiana broni, 6–9 wybór');
    }
    let life = /^Life lost — (\d+) remaining$/.exec(s);
    if (life) return 'Utrata życia — pozostało ' + life[1];
    let points = /^([\d.,\s]+) points!$/.exec(s);
    if (points) return points[1] + ' punktów!';
    let sector = /^(⚠ )?SECTOR (\d+)( — BOSS ⚠)?$/.exec(s);
    if (sector) return (sector[1] || '') + 'SEKTOR ' + sector[2] + (sector[3] ? ' — BOSS ⚠' : '');
    if (s.startsWith('Santa made it through. The elves have promoted you to Chief Present Catcher!'))
      return s.replace('Santa made it through. The elves have promoted you to Chief Present Catcher!',
        'Mikołaj dotarł na miejsce. Elfy mianowały Cię Naczelnym Łapaczem Prezentów!');
    let flight = /^(Gift catch|ASTEROID FIELD) — (\d+)s$/.exec(s);
    if (flight) return (flight[1] === 'Gift catch' ? 'Łapanie prezentów' : 'Pole asteroid') + ' — ' + flight[2] + 's';
    let m = /^SALVAGE BURST · (\d+)%$/.exec(s);
    if (m) return 'IMPULS RATUNKOWY · ' + m[1] + '%';
    m = /^(Easy|Medium|Hard|Very Hard) · (Single|Co-op)(.*)$/.exec(s);
    if (m) return PL[m[1]] + ' · ' + PL[m[2]] + m[3];
    return s;
  }
  const translatedNodes = new WeakMap();
  function translateTree(root) {
    if (!root || root.nodeType === 1 && /^(SCRIPT|STYLE|OPTION|TEXTAREA)$/.test(root.tagName)) return;
    if (root.nodeType === 3) {
      const current = root.nodeValue;
      let entry = translatedNodes.get(root);
      if (!entry || current !== entry.output) entry = { original: current, output: current };
      const trimmed = entry.original.trim();
      const translated = language === 'pl' ? tr(trimmed) : trimmed;
      const output = trimmed ? entry.original.replace(trimmed, translated) : entry.original;
      entry.output = output; translatedNodes.set(root, entry);
      if (current !== output) root.nodeValue = output;
      return;
    }
    for (const child of root.childNodes) translateTree(child);
  }
  function applyLanguage() {
    document.documentElement.lang = language;
    document.getElementById('languageCode').textContent = language.toUpperCase();
    document.getElementById('settingsLanguage').value = language;
    document.querySelectorAll('#languageSelect [data-language]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.language === language));
    });
    translateTree(document.body);
  }
  function setLanguage(next) {
    language = next === 'pl' ? 'pl' : 'en';
    try { localStorage.setItem('galaxyBreakersLanguage', language); } catch {}
    applyLanguage();
  }
