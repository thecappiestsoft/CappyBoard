# Dostępność: CappyBoard

Cel: WCAG 2.2, poziom AA. Wzorzec: cappy-a11y v1.
Ostatni przegląd: 2026-12-27 (axe-core w Chrome, skrypt przechodzący ekran startowy klawiszem Tab, szerokość 320 px czyli powiększenie 400%).

Czytnik ekranu (NVDA) i test ręczny: jeszcze nie wykonane.

Błędy WCAG w axe przed i po poprawkach: 68 → 4. Liczone łącznie na 72 ekranach, po polsku i angielsku, przy 1280 i 320 px. Test automatyczny wykrywa tylko część problemów.

## Spełnione

- [x] Jest link „Przejdź do treści” (2.4.1), główny obszar strony, nagłówek główny (1.3.1)
- [x] Język strony zmienia się razem z PL/EN (3.1.1)
- [x] Klawisz Tab na ekranie startowym przechodzi przez 39 elementów i wraca na początek. Każdy ma nazwę (2.1.1, 2.1.2, 4.1.2)
- [x] Sprawdzone okno ma nazwę, przejmuje fokus, zamyka się klawiszem Esc, oddaje fokus przyciskowi (2.4.3, 4.1.2)
- [x] Wskaźnik z klawiatury: na obszarze rysowania Enter go włącza, strzałki prowadzą, spacja przytrzymuje, więc da się rysować i przeciągać bez myszy (2.1.1, 2.5.7). Działa we wszystkich 10 tablicach
- [x] Kafelki teł i kolory mają poprawny stan dla czytnika
- [x] Dziewięć tablic przedmiotowych ma te same poprawki
- [x] Klawiatura na dalszych ekranach: skrypt przeszedł klawiszem Tab 18 ekranów. Nigdzie się nie zaciął, a każdy element ma nazwę (2.1.1, 2.1.2, 4.1.2)
- [x] Okna: Esc zamyka wszystkie sprawdzone okna (3) (2.1.2)
- [x] „Tablica słowami” czyta stronę po kolei: co na niej jest i gdzie. Pismo odręczne zbiera w rysunki, a nauczyciel może dopisać opis (1.1.1). Opis trafia też do uczniów w pokoju, ale nie wtedy, gdy element jest pod zasłoną

## Do zrobienia

- [ ] Test z NVDA i ręczny test klawiaturą.

## Znane ograniczenia

- Kurtynę ustawia nauczyciel. Gdy zasłoni pasek narzędzi, przyciski pod nią są przykryte.
- Program nie odczytuje pisma odręcznego. Podaje, gdzie jest rysunek i ile ma kresek, a treść dopisuje nauczyciel.

## Zgłaszanie problemów

Problemy z dostępnością: zakładka Issues w tym repozytorium albo kontakt przez cappysoft.pl.
