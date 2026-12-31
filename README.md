# CappySimPlant

🌐 **Opis, zrzuty ekranu i wskazówki dla nauczycieli:** [CappySimPlant na CappySoft.pl](https://cappysoft.pl/2026/12/25/cappysimplant/)

**Roślina w doniczce jako układ reguł.** Wygina się do światła, rośnie, więdnie i kwitnie, a tydzień mija w pół minuty. Dwie doniczki obok siebie pozwalają zmienić jedną rzecz i zobaczyć, co z tego wyniknie. Działa w przeglądarce, bez instalacji, konta i internetu, po polsku i po angielsku. Dla klas 4–8 i szkoły średniej.

**Uruchom:** otwórz `index.html` albo jednoplikową wersję `dist/CappySimPlant.html`.

## Co jest w środku

- **Parapet:** dwie doniczki, 6 gatunków, 12 suwaków i zdarzenia. Aplikacja podpowiada, czy doniczki różni jedna rzecz, czy za dużo naraz.
- **Trzy poziomy:** klasy 4–6 z trzema suwakami, klasy 5–8 z hormonami, liceum z fazą jasną i ciemną.
- **Zbliżenia:** aparat szparkowy, chloroplast, łodyga z auksyną i zegar nocy.
- **23 doświadczenia:** najpierw hipoteza, potem wynik i wyjaśnienie.
- **34 zadania:** ustawianie warunków, czynnik ograniczający, kolejność zdarzeń i rozpoznawanie roślin po wykresach.
- **Zepsuta reguła:** 19 przypadków, losowe i własne, wysyłane linkiem.
- **Ogród kapibary:** trzy grządki, trzydzieści dni i jedna beczka z wodą.
- **Dziennik doświadczenia** do druku i eksport CSV.
- **Dla nauczyciela:** linki, scenariusze lekcji, źródła i lista rzeczy do sprawdzenia przez nauczyciela biologii.

## Pokój klasowy

Nauczyciel zakłada pokój (panel „Nauczyciel” albo ekran diagnozy), klasa wchodzi kodem, linkiem lub QR. Wszyscy badają na telefonach ten sam przypadek i wysyłają diagnozę: regułę i rodzaj usterki. Rozkład odpowiedzi pokazuje się dopiero po odsłonięciu.

- Usterkę zna tylko komputer nauczyciela. Telefony dostają warunki i policzony przebieg. Kto ma dostęp do kodu, może jednak odtworzyć model u siebie i porównywać usterki po kolei.
- Na telefonie widać jedną część naraz. Dolny pasek przełącza: Zadanie, Rośliny, Warunki, Badanie.
- Pokój wymaga internetu i otwartej karty nauczyciela. Szkolny filtr może blokować publiczne serwery pośredniczące. Widzą one adresy IP, ale nie treść.
- Bez kont i nazwisk: pseudonimy są losowane. Cała reszta aplikacji działa bez pokoju i bez internetu.

## Dla programistów

- `js/model.js` – wielkości, hormony, reguły, zdarzenia i gatunki; `js/content.js` i `js/tasks.js` – doświadczenia, zadania, przypadki, ogród, źródła
- `js/draw.js` – rysunki, `js/app.js` – parapet, `js/pages.js` – pozostałe ekrany
- `js/klasa.js` – tryb klasowy, `js/kapi-room.js` – niezmieniona kopia modułu CappyRoom
- `js/core/` – kopia wspólnego silnika CappySimCore, tego samego co w CappySimBody
- `node tools/test.js` – testy modelu, usterek i treści
- `node tools/bundle.js` – buduje `dist/CappySimPlant.html`

To model uproszczony. Liczby i tempo zmian są umowne i nie zastępują prawdziwych pomiarów. Licencja MIT. © 2026 [CappySoft.pl](https://cappysoft.pl)

## Program na Windows, macOS i Linux

Gotowe wersje, które działają bez internetu i przeglądarki, są w [wydaniach](https://github.com/thecappiestsoft/CappySimPlant/releases/latest). Nie mają płatnego podpisu, więc przy pierwszym uruchomieniu system pokaże ostrzeżenie.

Buduje je GitHub Actions z folderu [`desktop/`](desktop): podnieś wersję w `desktop/package.json`, scal zmianę i dodaj tag z tym samym numerem, np. `v1.0.1`. Paczki trafią do szkicu wydania.
