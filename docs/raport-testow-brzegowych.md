# Raport testów brzegowych

## P2 — Dodatkowe życie można zachować po restarcie

- **Opis** — W kampanii klasycznej restart cofa wynik i zasoby, lecz zachowuje życie zdobyte z kapsuły.
- **Kroki** — Rozpocznij zwykłą grę, zbierz bonus dodatkowego życia, wstrzymaj grę i potwierdź restart poziomu. Powtórz po kolejnym bonusie.
- **Oczekiwany rezultat** — Stan żyć odpowiada początkowi próby, jeśli nagrody z próby są cofane.
- **Rzeczywisty rezultat** — 3 → 4 → restart → 4 → bonus i restart → 5. W kampanii świątecznej restart przywrócił 3.
- **Kod** — [360-pause.js](../src/js/360-pause.js#L160) przywraca życia tylko dla kampanii świątecznej. [420-capsule-effects.js](../src/js/420-capsule-effects.js) przyznaje życie.
- **Dowód** — [Wyniki](edge-audit-results.json), pola beforePickup, afterPickup, afterRestart, secondRestart, holidayRestart.
- **Poprawka** — Przywracać życia ze snapshotu w obu trybach. Jeśli utrata życia ma być trwałą karą, osobno śledzić utracone życia i nagrody.

## P2 — Zakup pełnej paczki amunicji przy pełnym magazynie

- **Opis** — Zakup może pobrać walutę bez dostarczenia amunicji.
- **Kroki** — Doprowadź amunicję działka do 999, otwórz warsztat z co najmniej 20 jednostkami waluty i kup paczkę 20.
- **Oczekiwany rezultat** — Zakup jest zablokowany przy pełnym magazynie.
- **Rzeczywisty rezultat** — Amunicja pozostaje na 999, saldo spada z 500 do 480.
- **Kod** — [470-spaceship-stage.js](../src/js/470-spaceship-stage.js#L119), ograniczenie do 999 w linii 123.
- **Dowód** — [Wyniki](edge-audit-results.json), fullAmmoBefore i fullAmmoAfter.
- **Poprawka** — Blokować zakup przy braku miejsca na paczkę lub naliczać proporcjonalną cenę za przyjętą ilość. Sprawdzać limit także w obsłudze zakupu.

## P3 — Po zakupie klasyczny warsztat wraca do angielskiego

- **Opis** — Karty są tworzone ponownie bez tłumaczenia.
- **Kroki** — Otwórz warsztat klasyczny, przełącz język na polski, kup broń lub ulepszenie.
- **Oczekiwany rezultat** — Nowe karty pozostają po polsku.
- **Rzeczywisty rezultat** — Po zakupie pojawiają się „Single Cannon”, „Current” i „Buy”. W warsztacie świątecznym przełączenie języka zadziałało.
- **Kod** — [470-spaceship-stage.js](../src/js/470-spaceship-stage.js#L372), [105-language.js](../src/js/105-language.js#L249).
- **Dowód** — [Wyniki](edge-audit-results.json), classicLanguage, classicAfterBuy i language.
- **Poprawka** — Tłumaczyć karty po każdym renderShop niezależnie od kampanii i odświeżać dynamiczne wartości przy zmianie języka.

## P3 — Efekt bonusu paletki przeżywa restart

- **Opis** — Po restarcie nadal działa poszerzenie zdobyte w cofniętej próbie.
- **Kroki** — Zbierz szeroką paletkę, natychmiast zrestartuj poziom.
- **Oczekiwany rezultat** — Tymczasowe efekty z próby są usunięte, jeśli restart cofa jej nagrody.
- **Rzeczywisty rezultat** — Czas poszerzenia wynosił 11,25 s przed i bezpośrednio po restarcie.
- **Kod** — [360-pause.js](../src/js/360-pause.js#L158), [480-level-setup.js](../src/js/480-level-setup.js#L21) nie przywraca statusów paletek.
- **Dowód** — [Wyniki](edge-audit-results.json), wideBefore i wideAfter.
- **Poprawka** — Przy restarcie odtwarzać statusy z początku poziomu lub je zerować zgodnie z zasadami przejścia między poziomami.

## Pozostałe sprawdzenia

| Scenariusz | Wynik |
|---|---|
| Dwukrotne trafienie zniszczonego klocka | Jedna jednostka waluty. |
| Brak środków | Zakupy życia, broni i ulepszenia przy saldzie 0 nie zmieniły salda ani wyposażenia. Kontrola kodu potwierdza warunki przed odjęciem kosztu. |
| Restart po utracie życia | W trybie klasycznym 3 → 2 → restart → 2. To zachowuje karę za utratę życia. |
| Ostatni klocek i bonus | Bonus przesunął się z y=30 do 31,52, stan pozostał playing. Test jednostkowy sprawdza oczekiwanie na bonus. |
| Zakończenie podczas animacji | Sprawdzono warunek zakończenia i czas życia błysku w kodzie; brak pełnego testu wizualnego animacji. |
| Przerwanie i nowa kampania | Po powrocie do menu i nowym starcie świątecznym wynik i waluta wynosiły 0, życia 3, amunicja 20/0. |
| Współpraca | Czerwony i zielony mieli niezależny wybór broni. Strzał czerwonego zmniejszył wspólną amunicję działka z 20 do 19. |
| Zakup wyposażenia | Odblokowana wyrzutnia została wybrana przez zielonego. Pełnej interakcji pola siłowego z piłką nie sprawdzono. |
| Brak pamięci przeglądarki | Przy zablokowanym localStorage gra uruchomiła się, wyświetliła ostrzeżenie i przeszła do playing bez błędów strony. |

## Metoda

28 testów jednostkowych przeszło, podobnie kontrola i budowa. Dowody przeglądarkowe pochodzą z Chromium z instrumentacją stanu gry w kopii wynikowej HTML. Scenariusze wymuszają wybrane stany, więc nie zastępują pełnej rozgrywki. Powtórzenie po `npm run build` i `node scripts/audit-edge-cases.mjs` zapisuje wyniki JSON. Kod gry pozostawiono bez poprawek.
