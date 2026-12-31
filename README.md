# CappyBoard

🌐 **Opis, zrzuty ekranu i wskazówki dla nauczycieli:** [CappyBoard na CappySoft.pl](https://cappysoft.pl/2026/12/22/cappyboard/)

**Tablice do lekcji w przeglądarce.** Bez instalacji i konta, działają też bez internetu, po polsku i po angielsku, z trybem jasnym i ciemnym.

## CappyBoard: najprostsza tablica

- Pisak z obsługą nacisku rysika, zakreślacz, gumka całych kresek lub fragmentów, wskaźnik laserowy.
- Tekst, figury, linie, strzałki i obrazy. Wszystko można później przesunąć, obrócić, powiększyć i zablokować.
- 10 teł: biała, zeszyt w kratkę i w linie, kropki, papier milimetrowy, układ współrzędnych, zielona, czarna, grafit, kremowy papier. Pod „Więcej” jeszcze pięć.
- Tło własne: kolor albo obraz (wypełnij, dopasuj, rozciągnij, kafelki, wyśrodkuj), przypięty do tablicy lub ekranu.
- Pisaki zmieniają odcień razem z tłem, więc są czytelne na białej i na czarnej tablicy.
- Wiele stron, prezentacja na pełnym ekranie, zasłona, minutnik i stoper.
- Zapis w przeglądarce, plik `.cappyboard`, eksport PNG, druk i PDF.
- Tryb tablicy szkolnej z dużymi przyciskami.

Bez pokoju nic nie wychodzi z przeglądarki.

## Wspólna tablica (pokój)

W każdej tablicy przycisk „Udostępnij lub dołącz” otwiera pokój: uczniowie dołączają kodem, linkiem albo kodem QR, bez kont.

- Domyślnie uczniowie tylko oglądają. Prawo rysowania dostają wszyscy albo wybrane osoby.
- Materiały nauczyciela są zablokowane, a każdy zmienia i cofa tylko własne rysunki. Blokadę można wyłączyć.
- Uczeń dostaje tylko to, co jest odsłonięte: domyślnie bieżącą stronę, bez elementów pod zasłoną. Elementy przedmiotowe (np. ćwiczenia) idą jako obraz, więc poprawne odpowiedzi zostają u nauczyciela. Przykrycie innym elementem niczego nie ukrywa: użyj zasłony.
- Kto dołączy później, dostaje całą tablicę. Po zerwaniu połączenia pokój wraca sam, a tablica działa cały czas.
- Uczeń nie klika w elementy przedmiotowe, a animacje widzi mniej więcej raz na sekundę. Linijka, kątomierz, dźwięk i minutnik zostają tylko na ekranie nauczyciela.
- Pokój potrzebuje internetu. Treść jest szyfrowana i idzie bezpośrednio między urządzeniami albo przez publiczny przekaźnik, który jej nie odczyta.

## Tablice przedmiotowe

Każda ma wszystko, co CappyBoard, oraz szufladę z narzędziami przedmiotu. Trzy poziomy: podstawówka, klasy 7–8 i średnia, średnia i studia. Między tablicami przechodzi się z menu.

| Tablica | Najważniejsze narzędzia |
|---|---|
| [Matematyka](matematyka/) | przyrządy, geometria z przeciąganymi punktami, wzory, wykresy funkcji, kalkulator, statystyka |
| [Fizyka](fizyka/) | wektory, obwody prądu stałego, symulacje rzutu, równi i wahadła, jednostki i stałe |
| [Chemia](chemia/) | układ okresowy, wzory i równania, bilansowanie, masa molowa i stężenia |
| [Biologia](biologia/) | ilustracje z podpisami, kwadrat Punnetta, sieci pokarmowe |
| [Geografia](geografia/) | mapy konturowe świata, Europy i Polski ze znacznikami i pomiarem, diagram klimatyczny, piramida wieku |
| [Historia](historia/) | oś czasu, układanie chronologii, przyczyny i skutki, szablony WOS |
| [Informatyka](informatyka/) | schematy blokowe krok po kroku, animacje algorytmów, bloki kodu, kolory i piksele |
| [Języki](jezyki/) | części mowy i zdania, luki, pary, karty słówek z nagraniem, pisanie po śladzie |
| [Ekonomia](ekonomia/) | arkusz z formułami, popyt i podaż, odsetki, budżet, kanban i listy kontrolne |

Opisy tablic ze zrzutami ekranu i wskazówkami dla nauczycieli: [Matematyka](https://cappysoft.pl/2026/12/22/cappyboard-matematyka/) · [Fizyka](https://cappysoft.pl/2026/12/22/cappyboard-fizyka/) · [Chemia](https://cappysoft.pl/2026/12/22/cappyboard-chemia/) · [Biologia](https://cappysoft.pl/2026/12/22/cappyboard-biologia/) · [Geografia](https://cappysoft.pl/2026/12/22/cappyboard-geografia/) · [Historia](https://cappysoft.pl/2026/12/22/cappyboard-historia/) · [Informatyka](https://cappysoft.pl/2026/12/22/cappyboard-informatyka/) · [Języki](https://cappysoft.pl/2026/12/22/cappyboard-jezyki/) · [Ekonomia](https://cappysoft.pl/2026/12/22/cappyboard-ekonomia/).

## Dla programistów

- `js/core.js` – dokument, geometria, historia i pliki, `js/render.js` – rysowanie i tła, `js/store.js` – zapis, `js/ui.js` – klocki interfejsu, `js/app.js` – obsługa tablicy
- `js/pokoj.js` – wspólna tablica: co wychodzi do uczniów i co mogą zmienić, `js/kapi-room.js` – niezmieniona kopia modułu CappyRoom
- `js/mod/` – moduły używane przez kilka przedmiotów
- `node tools/test.js` – testy, `node tools/pokoj-browser.js` – wspólna tablica na kilku kartach (potrzebny Chrome lub Edge, bez internetu)
- `node tools/bundle.js` – wersje w jednym pliku w `dist/`
- [Jak dodać tablicę przedmiotową](docs/07-modul-przedmiotu.md)

## Mapy konturowe

Plik `geografia/kontury.js` powstał z danych Natural Earth (domena publiczna). Aby go odtworzyć, pobierz z [repozytorium Natural Earth](https://github.com/nvkelso/natural-earth-vector/tree/master/geojson) pliki `ne_10m_admin_0_countries_pol`, `ne_50m_rivers_lake_centerlines` i `ne_50m_lakes` (`.geojson`), a potem uruchom `node tools/mapy.js <folder z plikami>`.

Granice są w polskim ujęciu Natural Earth. Skrypt zmienia w nich kilka miejsc: Wzgórza Golan należą do Syrii, a Sahara Zachodnia, Abyei, Trójkąt Ilemi i Lądolód Patagoński są osobnymi obszarami spornymi lub o nieustalonej granicy.

Licencja MIT. © 2026 [CappySoft.pl](https://cappysoft.pl)

## Program na Windows, macOS i Linux

Gotowe wersje, które działają bez internetu i przeglądarki, są w [wydaniach](https://github.com/thecappiestsoft/CappyBoard/releases/latest). Nie mają płatnego podpisu, więc przy pierwszym uruchomieniu system pokaże ostrzeżenie.

Buduje je GitHub Actions z folderu [`desktop/`](desktop): podnieś wersję w `desktop/package.json`, scal zmianę i dodaj tag z tym samym numerem, np. `v1.0.1`. Paczki trafią do szkicu wydania.

## Dostępność

Stan dostępności (WCAG 2.2 AA) opisuje [DOSTEPNOSC.md](DOSTEPNOSC.md).
