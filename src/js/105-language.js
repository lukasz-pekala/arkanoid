  let language = /^pl(?:-|$)/i.test(navigator.language || '') ? 'pl' : 'en';
  try {
    const savedLanguage = readStoredValue('galaxyBreakersLanguage');
    if (savedLanguage === 'pl' || savedLanguage === 'en') language = savedLanguage;
  } catch {}
  const PL = {
    'Skip':'Pomiń', 'Combo':'Serie combo',
    'Targets highlighted. Press V or tap the burst panel for vulnerable bricks.':'Cele podświetlone. Naciśnij V lub dotknij impulsu, aby zniszczyć podatne klocki.',
    'Targets highlighted. Aim with your paddle or use a charged burst.':'Cele podświetlone. Celuj paletką lub użyj naładowanego impulsu.',
    'Targets highlighted. Move under the ball to preview its bounce.':'Cele podświetlone. Ustaw paletkę pod piłką, aby zobaczyć kierunek odbicia.',
    'Targets highlighted. Move under the ball to preview its bounce, or use your burst.':'Cele podświetlone. Ustaw paletkę pod piłką, aby zobaczyć kierunek odbicia, albo użyj impulsu.',
    'Press Esc anytime to exit fullscreen':'Naciśnij Esc, aby wyjść z pełnego ekranu',
    'Refills the shared snowball ammunition for the cannon and fan launcher. Each snowball costs one round.':'Uzupełnia wspólną amunicję działa i wyrzutni. Każda śnieżka kosztuje jedną sztukę amunicji.',
    'Launches a snowball fan using shared snowball ammo. Each snowball costs one round. Unlock and upgrades include enough ammo for one volley.':'Wystrzeliwuje wachlarz śnieżek ze wspólnej amunicji. Każda śnieżka kosztuje jedną sztukę amunicji. Odblokowanie i ulepszenia zapewniają amunicję na jedną salwę.',
    'Refills snowball cannon ammunition.':'Uzupełnia amunicję działa na śnieżki.',
    'Santa’s Workshop':'Warsztat Mikołaja',
    'Start next chapter':'Rozpocznij następny rozdział',
    'Fire up to three snowballs per shot. Each uses one round.':'Strzelaj nawet trzema śnieżkami naraz. Każda zużywa jeden nabój.',
    'Fire a fan of snowballs. Each purchase includes one volley.':'Wystrzel wachlarz śnieżek. Każdy zakup daje amunicję na jedną salwę.',
    'Hold the ball to aim. Upgrades extend the hold.':'Zatrzymaj piłkę, by wycelować. Ulepszenia wydłużają czas celowania.',
    'Single Snowball Cannon':'Pojedyncze działo śnieżne', 'Double Snowball Cannon':'Podwójne działo śnieżne', 'Triple Snowball Cannon':'Potrójne działo śnieżne',
    'Upgrade from one to two, then three snowballs per shot. Each snowball uses one round of Gun Ammo.':'Ulepsz działo z jednej do dwóch, a potem trzech śnieżek na strzał. Każda śnieżka zużywa jedną sztukę amunicji.',
    'Gingerbread:':'Pierniki:', 'Gingerbread available:':'Dostępne pierniki:',
    'Language':'Język', 'Level:':'Poziom:', 'Score:':'Wynik:', 'Cores:':'Rdzenie:', 'Lives:':'Życia:',
    'Mute sound':'Wycisz dźwięk', 'Unmute sound':'Włącz dźwięk', 'Unmute':'Włącz dźwięk',
    'Swap weapon':'Zmień broń', 'Gamepad connected — steering RED':'Pad podłączony — steruje CZERWONYM',
    'Your name':'Twoje imię', 'Default':'Domyślny',
    "Heads up — this browser isn't letting the game save progress, settings, or high scores (common in private/incognito windows). You can still play, it just won't be remembered next time.":'Ta przeglądarka nie pozwala zapisywać postępów, ustawień ani wyników. Możesz grać, ale dane nie zostaną zachowane na następną wizytę.',
    "Co-op needs two players' controls — single player only on mobile.":'Kooperacja wymaga sterowania dla dwóch graczy. Na urządzeniu dotykowym dostępna jest gra solo.',
    'Restart this level? Progress in this attempt (score, cores, bricks) will be rolled back.':'Powtórzyć poziom? Wynik, rdzenie i rozbite klocki z tej próby zostaną cofnięte.',
    'Quit to menu? Your current run (score, lives, and level progress) will be lost.':'Wyjść do menu? Wynik, życia i postęp w obecnej grze zostaną utracone.',
    'Quick game':'Szybka gra', 'More':'Pozostałe',
    'Campaign':'Kampania', 'Classic':'Klasyczna', 'Christmas':'Bożonarodzeniowa',
    'Play the classic campaign':'Zagraj w klasyczną kampanię', 'Explore the Christmas story':'Poznaj świąteczną historię',
    'Start Christmas campaign':'Rozpocznij kampanię bożonarodzeniową',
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
    'Replay Sector':'Powtórz sektor', 'CLEARED':'UKOŃCZONY', 'ACTIVE':'AKTYWNY', 'LOCKED':'ZABLOKOWANY',
    'Clear the previous sector to reveal this one.':'Ukończ poprzedni sektor, aby odkryć ten poziom.',
    'PAUSED':'PAUZA', 'Resume':'Wznów', 'Restart Level':'Powtórz poziom', 'Quit to Menu':'Wyjdź do menu', 'Cancel':'Anuluj', 'Quit Anyway':'Wyjdź',
    'Time:':'Czas:', 'Brick Clears':'Rozbite klocki', 'Hits & Boss Bonuses':'Trafienia i premie bossów', 'Bank Returns':'Odbicia od ścian',
    'Hazard Dodge Bonus':'Premia za uniki', 'No Life Lost Bonus':'Premia za brak utraty życia', 'Total Score Gained':'Łączny wynik', '★ NEW BEST! ★':'★ NOWY REKORD! ★',
    'Time Played':'Czas gry', 'Levels Cleared':'Ukończone poziomy', 'Peak Combo':'Najlepsze combo', 'Bricks Broken':'Rozbite klocki',
    'Achievements':'Osiągnięcia', 'Cosmetics':'Wygląd', 'COLLECTION':'KOLEKCJA', 'BRICK GUIDE':'PRZEWODNIK KLOCKÓW', 'CAPSULE GUIDE':'PRZEWODNIK KAPSUŁ',
    '▶ Start Mission':'▶ Start misji', 'Continue':'Dalej', 'New Game':'Nowa gra', 'SECTOR CLEARED':'SEKTOR OCZYSZCZONY', 'GALAXY BREAKERS':'GALAXY BREAKERS',
    'SALVAGE BURST READY':'IMPULS GOTOWY', 'Break bricks to charge · Combos boost charge':'Rozbijaj klocki, aby ładować · Combo przyspiesza',
    'Bank: paddle → side wall → brick · +50 pts / +4 charge':'Paletka → ściana → klocek · +50 pkt / +4 energii',
    'Press V or click to activate':'Naciśnij V lub kliknij', 'Tap to activate':'Dotknij, aby użyć',
    'Clears vulnerable bricks; walls, metal and bosses resist':'Niszczy podatne klocki. Metal, ściany i bossowie są odporni.',
    'Salvage Burst ready. Press V or activate the burst panel to clear vulnerable bricks.':'Impuls ratunkowy jest gotowy. Naciśnij V lub aktywuj panel impulsu, aby rozbić podatne klocki.',
    'Break bricks and build combos to charge. Bank shots add 4. A full burst clears vulnerable bricks; walls, metal and bosses resist.':'Rozbijaj klocki i twórz combo, aby ładować impuls. Odbicie od ściany dodaje 4 energii. Pełny impuls niszczy podatne klocki; ściany, metal i bossowie są odporni.',
    'Drag slider to steer · FIRE to launch':'Przesuwaj suwak · STRZAŁ uruchamia piłkę',
    'MISSION FAILED':'MISJA NIE POWIODŁA SIĘ', 'FLEET LOST':'FLOTA UTRACONA',
    'Gift catch':'Łapanie prezentów',
    'Break five gates blocking Santa. The comet is scenery. Watch out for the Grinch, then catch falling presents!':'Rozbij pięć bram blokujących Mikołaja. Kometa jest elementem tła. Uważaj na Grincha, a potem łap spadające prezenty!',
    'HOLIDAY RESCUE ENDED':'ŚWIĄTECZNA MISJA ZAKOŃCZONA',
    '✦ SANTA’S WORKSHOP':'✦ WARSZTAT MIKOŁAJA',
    'Snowball Launcher':'Wyrzutnia śnieżek', 'Snowball volleys':'Salwy śnieżek',
    'Launches a snowball fan. Each upgrade adds two snowballs; unlock and upgrades include one volley.':'Wystrzeliwuje wachlarz śnieżek. Każde ulepszenie dodaje dwie śnieżki. Odblokowanie i ulepszenie zapewniają jedną salwę.',
    'Refills the snowball launcher.':'Uzupełnia amunicję wyrzutni śnieżek.', 'Gifts':'Prezenty', 'Catch gifts':'Łap prezenty',
    'Catch falling gifts! Move left and right.':'Łap spadające prezenty! Poruszaj się w lewo i w prawo.',
    'Catch the remaining bonuses!':'Złap pozostałe bonusy!',
    'Catch the remaining gifts!':'Złap pozostałe prezenty!',
    'Drag left or right to catch falling gifts.':'Przeciągaj w lewo i w prawo, aby łapać prezenty.',
    'Move left or right to catch falling gifts.':'Poruszaj się w lewo i w prawo, aby łapać prezenty.', 'Christmas saved!':'Święta uratowane!', 'Gift run complete':'Koniec zbierania prezentów',
    'Santa made it through. The elves have promoted you to Chief Present Catcher!':'Mikołaj dotarł na miejsce. Elfy mianowały Cię Naczelnym Łapaczem Prezentów!',
    'Present warehouse':'Magazyn prezentów', 'Gingerbread chimney':'Piernikowy komin', 'Elf bakery':'Piekarnia elfów', 'Frozen sleigh yard':'Zamarznięty plac sań',
    'Grinch headquarters':'Kwatera Grincha', 'North Pole gate':'Brama Bieguna Północnego',
    'Visit workshop':'Odwiedź warsztat', 'Holiday rescue':'Świąteczny ratunek', 'Start holiday rescue':'Rozpocznij świąteczną misję',
    'Break five gates blocking Santa. Watch out for the Grinch, then catch falling presents in the sleigh!':'Rozbij pięć bram blokujących Mikołaja. Uważaj na Grincha, a potem łap prezenty saniami!',
    'Gift catch':'Łapanie prezentów',
    'Break five gates blocking Santa. The comet is scenery. Watch out for the Grinch, then catch falling presents!':'Rozbij pięć bram blokujących Mikołaja. Kometa jest elementem tła. Uważaj na Grincha, a potem łap spadające prezenty!',
    'HOLIDAY RESCUE ENDED':'ŚWIĄTECZNA MISJA ZAKOŃCZONA',
    '✦ SANTA’S WORKSHOP':'✦ WARSZTAT MIKOŁAJA',
    'RED':'CZERWONY', 'GREEN':'ZIELONY', 'FIRE':'STRZAŁ', 'SWAP':'ZMIANA',
    'Two Players, One Fleet':'Dwóch graczy, jedna flota', "Got it — Let's Go":'Jasne, gramy',
    'Player 1 — RED':'Gracz 1 — CZERWONY', 'Player 2 — GREEN':'Gracz 2 — ZIELONY',
    'One shared score, one shared set of lives — you sink or fly together.':'Jeden wspólny wynik i życia — wygrywacie albo przegrywacie razem.',
    'New high score! Enter your name:':'Nowy rekord! Wpisz imię:', 'Save Score':'Zapisz wynik',
    '📷 Save Scorecard Image':'📷 Zapisz kartę wyniku', '⧉ Copy Result Text':'⧉ Kopiuj wynik'
  };
  function tr(s) {
    if (language !== 'pl' || typeof s !== 'string') return s;
    if (s === 'Gamepad connected, steering RED') return 'Pad podłączony, steruje CZERWONYM';
    if (s === 'Holiday campaign') return 'Kampania świąteczna';
    const livesLabel = /^Lives: (\d+)$/.exec(s);
    if (livesLabel) return 'Życia: ' + livesLabel[1];
    const comboLabel = /^(\d+x\+?) Combo$/.exec(s);
    if (comboLabel) return 'Combo ' + comboLabel[1];
    if (Object.hasOwn(PL, s)) return PL[s];
    const normalized = s.replace(/\s+/g, ' ');
    if (normalized !== s && Object.hasOwn(PL, normalized)) return PL[normalized];
    const dodge = /^Hazard Dodge Bonus \((no hazards appeared|100% avoided|95%\+ avoided|90%\+ avoided|85%\+ avoided)\)$/.exec(s);
    if (dodge) {
      const labels = {'no hazards appeared':'brak zagrożeń', '100% avoided':'uniknięto wszystkich',
        '95%+ avoided':'uniknięto ponad 95%', '90%+ avoided':'uniknięto ponad 90%', '85%+ avoided':'uniknięto ponad 85%'};
      return 'Premia za uniki (' + labels[dodge[1]] + ')';
    }
    const owned = /^Owned: (\d+)$/.exec(s);
    if (owned) return 'Kupiono: ' + owned[1];
    const bought = /^Bought (\d+)× this run$/.exec(s);
    if (bought) return 'Kupiono w tej grze: ' + bought[1] + '×';
    const earned = /^(\d+\/\d+) earned$/.exec(s);
    if (earned) return 'Zdobyto: ' + earned[1];
    const cosmetic = /^(.*?) — (in use|unlocked|locked)$/.exec(s);
    if (cosmetic) return tr(cosmetic[1]) + ' — ' + ({'in use':'w użyciu', unlocked:'odblokowano', locked:'zablokowano'})[cosmetic[2]];
    const duplicateKey = /^"(.+)" is already in use — pick another key$/.exec(s);
    if (duplicateKey) return 'Klawisz „' + tr(duplicateKey[1]) + '” jest już zajęty — wybierz inny';
    const connectedPad = /^(.*) connected — left stick\/D-pad to steer, A to fire$/.exec(s);
    if (connectedPad) return connectedPad[1] + ' podłączono — steruj lewą gałką lub krzyżakiem, strzelaj przyciskiem A';
    if (/^\+\d+ — \d+(?: (?:piernik|pierniki|pierników|rdzeń|rdzenie|rdzeni|cores|gingerbread))? \(20% off\)$/.test(s)) return s.replace('(20% off)', '(20% taniej)');
    if (/^(Buy|Unlock) — /.test(s)) return s.replace(/^Buy/, 'Kup').replace(/^Unlock/, 'Odblokuj')
      .replace(' (+1 rocket)', ' (+1 rakieta)').replace(' (+1 volley)', ' (+1 salwa)')
      .replace(/\(\+(\d+) snowballs\)/, (_, n) => '(+' + n + (n === '3' ? ' śnieżki)' : ' śnieżek)'));
    if (/^Lv \d+\/\d+$/.test(s)) return s.replace('Lv ', 'Poz. ');
    if (s.startsWith('Current: ') || s.startsWith('Next tier: ') || s.startsWith('Unlocks at: ')) {
      return s.replace('Current: ', 'Teraz: ').replace('Next tier: ', 'Następny poziom: ')
        .replace('Unlocks at: ', 'Po odblokowaniu: ').replace(' hold per catch', ' przytrzymania na odbicie')
        .replace(' blast radius', ' promienia wybuchu').replace(' between shots', ' między strzałami')
        .replace(' drop chance', ' szansy na kapsułę').replace(' width', ' szerokości paletki')
        .replace(/(\d+) snowballs per shot/, (_, count) => count + (count === '1' ? ' śnieżka' : count === '2' || count === '3' ? ' śnieżki' : ' śnieżek') + ' na strzał')
        .replace(/(\d+) snowballs per volley/, (_, count) => count + (Number(count) % 10 >= 2 && Number(count) % 10 <= 4 && !(Number(count) % 100 >= 12 && Number(count) % 100 <= 14) ? ' śnieżki' : ' śnieżek') + ' w salwie')
        .replace(' damage', ' obrażeń').replace(' speed', ' prędkości').replace(' rounds', ' szt. amunicji')
        .replace(/ (rockets?|volleys?)$/, (_, unit) => unit.startsWith('rocket') ? ' szt. rakiet' : ' salw');
    }
    if (s.startsWith('Asteroid field cleared! Cores banked: ')) return s.replace('Asteroid field cleared! Cores banked: ', 'Pole asteroid oczyszczone! Zdobyte rdzenie: ');
    if (s.startsWith('SALVAGE BURST · ')) return s.replace('SALVAGE BURST', 'IMPULS RATUNKOWY');
    if (s.includes(' · ') && /^(best combo |\d+ levels? cleared)/.test(s)) return s.split(' · ').map(tr).join(' · ');
    let stat = /^best combo (\d+)x$/.exec(s);
    if (stat) return 'Najlepsze combo ' + stat[1] + 'x';
    stat = /^(\d+) levels? cleared$/.exec(s);
    if (stat) return 'Ukończone poziomy: ' + stat[1];
    const bestTime = /^best (\d+:\d\d)$/.exec(s);
    if (bestTime) return 'rekord ' + bestTime[1];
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
    const holidayLoss = /^Santa needs another try\. Final score: (\d+)$/.exec(s);
    if (holidayLoss) return 'Mikołaj potrzebuje kolejnej próby. Wynik końcowy: ' + holidayLoss[1];
    const fleetLoss = /^(The fleet was destroyed|The asteroid field claimed your ships)\. Final score: (\d+)$/.exec(s);
    if (fleetLoss) return (fleetLoss[1] === 'The fleet was destroyed' ? 'Flota została zniszczona' : 'Statki przepadły w polu asteroid') + '. Wynik końcowy: ' + fleetLoss[2];
    const giftResult = /^Gifts caught: (\d+)\. Final score: (.+)\.$/.exec(s);
    if (giftResult) return 'Zebrane prezenty: ' + giftResult[1] + '. Wynik końcowy: ' + giftResult[2] + '.';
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
    if (m) return PL[m[1]] + ' · ' + PL[m[2]] + (m[3] ? m[3].split(' · ').map(part => tr(part)).join(' · ') : '');
    return s;
  }
  const translatedNodes = new WeakMap();
  const translatedAttributes = new WeakMap();
  function translateAttributes() {
    for (const el of document.querySelectorAll('[title], [aria-label], [placeholder]')) {
      let entries = translatedAttributes.get(el);
      if (!entries) translatedAttributes.set(el, entries = new Map());
      for (const attr of ['title', 'aria-label', 'placeholder']) {
        const current = el.getAttribute(attr);
        if (current === null) continue;
        let entry = entries.get(attr);
        if (!entry || current !== entry.output) entry = { original: current };
        entry.output = tr(entry.original);
        entries.set(attr, entry);
        if (current !== entry.output) el.setAttribute(attr, entry.output);
      }
    }
  }
  function translateTree(root) {
    if (!root || root.nodeType === 1 && /^(SCRIPT|STYLE|TEXTAREA)$/.test(root.tagName)) return;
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
    updateFullscreenUI();
    document.getElementById('languageCode').textContent = language.toUpperCase();
    document.getElementById('settingsLanguage').value = language;
    document.querySelectorAll('#languageSelect [data-language]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.language === language));
    });
    for (const [el, label] of [
      [settingsBtn, 'Settings'], [onscreenPauseBtn, 'Pause'],
      [weaponSwapBtn, 'Swap weapon'], [gamepadIndicatorEl, 'Gamepad connected — steering RED']
    ]) {
      if (!el) continue;
      el.title = tr(label); el.setAttribute('aria-label', tr(label));
    }
    document.getElementById('languageFlag').setAttribute('aria-label', tr('Language'));
    document.getElementById('languageSelect').setAttribute('aria-label', tr('Language'));
    initialsInput.placeholder = tr('Your name');
    livesRowEl.setAttribute('aria-label', `${tr('Lives:')} ${Math.max(0, lives)}`);
    applyMuteUI();
    refreshCosmeticOptions();
    updateTextScaleButtons();
    translateTree(document.body);
    translateAttributes();
  }
  function setLanguage(next) {
    language = next === 'pl' ? 'pl' : 'en';
    try { writeStoredValue('galaxyBreakersLanguage', language); } catch {}
    applyLanguage();
    syncDifficultySlider();
    if (state === 'menu' && !menuConfigPanelEl.classList.contains('hidden')) updateMenuStartCta();
    const story = document.getElementById('holidayStory');
    if (!story.classList.contains('hidden') && story.dataset.chapter !== undefined) {
      showHolidayStory(Number(story.dataset.chapter));
      if (overlay.classList.contains('chapterClear')) localizeChapterClear();
      if (state === 'menu' && story.dataset.chapter === '0') updateHolidayIntroGoal();
    }
    if (holidayFinishCard) localizeWinterStory();
    updateSpecialMeterCopy(specialMeter >= SPECIAL_METER_MAX);
    if (!collectionOverlay.classList.contains('hidden')) openCollection();
    document.getElementById('currencyLabel').textContent = tr(holidayActive ? 'Gingerbread:' : 'Cores:');
    document.getElementById('shopCurrencyLabel').textContent = tr(holidayActive ? 'Gingerbread available:' : 'Cores available:');
    if (state === 'shop') {
      document.getElementById('shopTitle').textContent = tr(holidayActive ? 'Santa’s Workshop' : 'SUPPLY DEPOT');
      updateShopIntro();
      renderShop();
    }
    if (state === 'paused') updatePauseControls();
    if (!howToPlayOverlay.classList.contains('hidden')) updateHowToPlayControlsText();
    if (!coopSetupPromptEl.classList.contains('hidden')) updateCoopSetup();
    if (!levelSelectOverlay.classList.contains('hidden')) refreshLevelSelectLanguage();
  }
