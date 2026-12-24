# Audyt UX

Skrypt `node scripts/audit-ux-rundown.cjs` sprawdza ustawienia, rozpoczęcie wyzwania dnia, przejście przez podgląd mechanik i pauzę w Chromium. Można wskazać przeglądarkę przez `SMOKE_BROWSER`.

Kontrola objęła 390 × 844 i 844 × 390 z emulacją dotyku oraz 1280 × 720 z klawiaturą. Wszystkie trzy przebiegi przeszły bez nieobsłużonych błędów JavaScript. Na desktopie sprawdzono również wznowienie po odliczaniu.

Podgląd nowych mechanik jest modalny. Escape zamyka podgląd, a kolejne naciśnięcie otwiera pauzę. Test smoke zamyka podgląd przed sprawdzeniem pauzy w wyzwaniu dnia.

Emulacja nie zastępuje testu na fizycznych urządzeniach ani badania z graczami. Skrypt nie ocenia subiektywnej czytelności efektów podczas szybkiej gry.
