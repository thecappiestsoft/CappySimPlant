# Dostępność – CappySimPlant

Cel: WCAG 2.2, poziom AA. Wzorzec: cappy-a11y v1.
Ostatni przegląd: 2026-12-27 (axe-core w Chrome, klawiatura sprawdzona skryptem, szerokość 320 px czyli powiększenie 400%, zwiększone odstępy tekstu, ograniczony ruch, czytanie kodu).
Czytnik ekranu (NVDA) i test ręczny: jeszcze nie wykonane.

Błędy WCAG w axe przed i po poprawkach: 64 → 0. Liczone łącznie na wszystkich sprawdzonych ekranach, po polsku i angielsku, przy 1280 i 320 px. Test automatyczny wykrywa tylko część problemów.

## Spełnione

- [x] Język strony zmienia się razem z przełącznikiem PL/EN (3.1.1)
- [x] Link „Przejdź do treści”, `<main>`, nagłówek główny i tytuł strony z nazwą ekranu (1.3.1, 2.4.1, 2.4.2)
- [x] Po przerysowaniu ekranu fokus klawiatury zostaje na miejscu, a po zmianie ekranu przechodzi na treść (2.4.3)
- [x] Kontrast tekstu co najmniej 4,5 : 1 na sprawdzonych ekranach (1.4.3)
- [x] Szerokość 320 px (powiększenie 400%) i zwiększone odstępy tekstu bez przewijania strony w bok (1.4.10, 1.4.12)
- [x] Doświadczenie, suwaki, zdarzenia, zadania i ogród działają z klawiatury (2.1.1)
- [x] Każdy wykres ma opis liczbami: początek, koniec, najmniej i najwięcej (1.1.1)
- [x] Rośliny mają opis objawów, a wynik doświadczenia jest ogłaszany (1.1.1, 4.1.3)
- [x] Doniczki A i B różnią się literą i rodzajem linii, nie tylko kolorem (1.4.1)
- [x] Animację zatrzymuje „Pauza”, a ustawienie systemu „ogranicz ruch” uspokaja obraz (2.2.2)

## Do zrobienia

- [ ] Test z NVDA i ręczny test klawiaturą.

## Znane ograniczenia

- Zbliżenia (szparki, chloroplast i inne) są rysunkiem, a ich stan jest opisany w podpisie.
- Wykres można czytać punkt po punkcie tylko wskaźnikiem. Te same liczby są w pobieranym pliku CSV.

## Zgłaszanie problemów

Problemy z dostępnością: zakładka Issues w tym repozytorium albo kontakt przez cappysoft.pl.
