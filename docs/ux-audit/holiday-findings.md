# Audyt UX kampanii świątecznej

Poniższe punkty opisują zmiany w grze i zakres wykonanej kontroli.

1. Plansza zachowuje rozmiar i położenie podczas pauzy oraz odliczania.
2. Przycisk wznowienia ma najwyższy priorytet wizualny, a instrukcja pokazuje przypisane klawisze.
3. Ekran wprowadzenia do kampanii ma osobne przyciski rozpoczęcia i powrotu do menu.
4. Warsztat pojawia się między poziomami i podaje opcjonalną wskazówkę przed kolejną planszą.
5. Karty warsztatu przewijają się oddzielnie od przycisku przejścia dalej.
6. Pasek wytrzymałości bossa jest widoczny nad planszą i oznaczony jego imieniem.
7. Prezent pozostający po ostatnim klocku daje czas na zebranie bonusów przed podsumowaniem.
8. W finale licznik pokazuje czas i liczbę prezentów. Instrukcja wyjaśnia ruch na boki.
9. Gdy długo pozostaje najwyżej kilka klocków, linia pokazuje przewidywane odbicie piłki oraz pierwszą przeszkodę; impuls jest proponowany tylko wtedy, gdy może pomóc.
10. Po przegranej ponowna gra zachowuje wybrany tryb, a świąteczny wynik nie trafia do zwykłego rankingu.

Automatyczne kontrole obejmują podstawowy przebieg, przyspieszone przejścia kampanii, układy plansz, pauzę oraz wybrane rozmiary ekranu. Playwright zapisuje zrzuty w katalogu dist/playwright-audit. Pełna ocena tłumaczeń, brzmienia, animacji i balansu wymaga dalszej kontroli.

W ośmiu powtarzalnych seriach po 20 prób prosty automatyczny gracz bez zakupów ukończył 156 plansz przed limitem pięciu minut. W pozostałych czterech zostały pojedyncze klocki. Alternatywny pilot celujący w środek celu nie radził sobie ze ścianą zasłaniającą cel. To diagnostyka geometrii, nie test umiejętności ludzi ani dowód, że każdą planszę można ukończyć w określonym czasie. Linia celowania pokazuje pierwszą przeszkodę, by pomóc graczowi dobrać inne odbicie.
