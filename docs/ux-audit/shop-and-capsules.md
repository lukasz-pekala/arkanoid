# Warsztat Mikołaja i kapsułki

Kontrola kodu i uruchomienie w Chromium, język polski, 390 × 700. Skrypt `scripts/audit-holiday-shop.mjs` sprawdza karty przy 500 i 0 pierników, zakup pierwszej karty oraz zastosowanie wszystkich typów kapsułek. Wynik skryptu zawiera stan bezpośrednio po zastosowaniu efektu. Nie przeprowadzono badania z graczami ani pomiaru czasu klatka po klatce.

## Karty

| Karta | Ocena |
|---|---|
| Pojedyncze działo śnieżne | Nazwa i liczba śnieżek czytelne. Ikona ❄ jest taka sama jak wyrzutni. Następny poziom pokazuje liczbę śnieżek. Zakup zmienia nazwę, poziom i cenę. |
| Wyrzutnia śnieżek | Opis i podgląd pokazują salwę; ❄ słabo odróżnia kartę od działa. Po odblokowaniu pojawia się osobna amunicja. Warto dopisać sposób wyboru wyposażenia bezpośrednio na karcie. |
| Pole siłowe | Sześciokąt jest mało opisowy, tekst wyjaśnia przytrzymanie piłki. Podgląd podaje czas. |
| Amunicja do śnieżek | ▤ słabo przypomina śnieżki. Stan i dwa pakiety są widoczne. Zakup uzupełnia zapas, nie ma czasu działania. |
| Salwy śnieżek | Karta pojawia się po odblokowaniu wyrzutni. Ikona ❄+ i liczba salw pomagają. Warto ujednolicić nazwy amunicji i salw. |
| Szersza paletka | ↔ odpowiada efektowi. Podgląd pokazuje łączny bonus kolejnego poziomu. Ulepszenie trwa do końca kampanii. |
| Moc działa | ✹ sugeruje moc, opis podaje +1. Podgląd podaje wartość łączną. |
| Szansa na bonus | ⌖ słabo sugeruje losowanie. Opis powinien mówić o punktach procentowych, ponieważ wartość jest dodawana do prawdopodobieństwa. |
| Szybsze sanie | ➤ sugeruje ruch. Wartość +15% jest widoczna. Działa na prędkość w etapie lotu. |
| Dodatkowe życie | ♥ i +1 życie natychmiast są czytelne. Licznik „Kupiono” oznacza zakupy, nie liczbę pozostałych żyć. |

Ceny są na przyciskach, saldo w nagłówku. Przy braku środków przyciski są wyłączone, lecz nie podają brakującej kwoty. MAXED wskazuje limit. Po zakupie karta otrzymuje klasę animacji i odświeża stan. Opisy długości są dodawane również do kart już posiadanego działa i pola, choć odblokowanie oraz zakup kolejnego poziomu mają różne znaczenie. Rekomendacje obejmują paletkę na poziomach 1 i 4 oraz życie i wyrzutnię na poziomie 3. Są stałe i nie uwzględniają zapasu amunicji ani posiadanego wyposażenia. Ich przydatność dla następnej planszy wymaga testów z graczami.

## Kapsułki

| Rodzaj | Symbol i efekt |
|---|---|
| Prezenty | Osobne prezenty w finale, nie typ CAPSULE_INFO. |
| Serce | Serce, +1 życie. |
| Śnieżki | Śnieżka z plusem w ilustracji świątecznej, amunicja. |
| Węgielek | Kanciasty węgiel i znak ostrzegawczy, −10 pierników z ograniczeniem do zera. |
| Gwiazda | Gwiazda, +250 punktów. |
| Szersza paletka | Pasek i strzałki na zewnątrz, 11,25 s. |
| Wielopiłka | Trzy kółka, +2 piłki. |
| Wolna piłka | Klepsydra, 11,25 s. |
| Ognista piłka | Rozeta, +4 ładunki do limitu 9. |
| Przenikająca piłka | Przerywany okrąg, 11,25 s. |
| Siatka ochronna | Trzy poziome kreski, 11,25 s. |
| Szybsza paletka | Dwa groty w prawo, 11,25 s. |
| Duża piłka | Okrąg z rdzeniem, 11,25 s. |
| Amunicja działa i salwa | Dwa osobne typy, odpowiednio +20 i +1. |
| Zamrożona paletka | Płatek śniegu, 0,5 s. |
| Mała paletka | Groty do środka, 9 s. |
| Wolna paletka | Dwa groty w lewo, 9 s. |
| Szybka piłka | Błyskawica, 9 s. |
| Mała piłka | Mały punkt w okręgu, 9 s. |

Przewodnik używa tych samych funkcji rysujących symbole co gra. Świąteczne ilustracje są dostępne dla serca, śnieżki, węgla, gwiazdy i szerokiej paletki. W ruchu małe symbole (około 30 × 20 jednostek przed skalowaniem) mogą się zlewać, szczególnie groty i małe okręgi. Utrudnienia mają przerywaną obwódkę, więc rozróżnienie nie zależy wyłącznie od koloru. Warto zwiększyć kontrast i rozmiar kreski oraz sprawdzić w symulacji zaburzeń widzenia barw. Same symbole wymagają znajomości legendy.

Komunikaty podają czas lub liczbę ładunków. Kontrola wywołała każdy efekt i potwierdziła wartości liczników początkowych. Czas rzeczywisty zależy od aktualizacji gry i pauzy. Komunikaty można wyłączyć w ustawieniach. Zebrane przeciwstawne efekty wzajemnie się zerują. Weryfikacja czytelności podczas rzeczywistej gry i pełnego czasu na zegarze pozostaje otwarta.
