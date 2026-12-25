# Jak dodać tablicę przedmiotową

Każda tablica to folder obok `js/` z trzema plikami: `index.html`, `modul.js` i `icon.svg`. Silnika z `js/` i `css/board.css` moduł nie kopiuje ani nie zmienia.

## `index.html`

Jak główny `index.html`, ale ze ścieżkami `../css/board.css`, `../js/*.js`, własnym `icon.svg`, `manifest.webmanifest`, tytułem i opisem. Stopka z CappySoft.pl zostaje bez zmian. Po skryptach silnika idzie `modul.js`, a na końcu:

```html
<script>KB.start({ id: 'chemia', name: 'CappyBoard Chemia|CappyBoard Chemistry', tagline: 'tablica do chemii|a chemistry board', accent: '#0b6f7a', accentDark: '#6fd3dd', icon: null, levels: true, sw: '../sw.js', drawer: KapiChemia.drawer });</script>
```

`name` jest tłumaczone przez `KB.L`. Akcent ciemny musi mieć kontrast co najmniej 4,5:1 na `#202428`.

## Własny typ elementu

```js
KB.types['chem.formula'] = {
  name: e => 'Wzór|Formula',               // na liście elementów, „polski|angielski”
  draw(c, e, env) {},                      // początek układu w ŚRODKU elementu, rozmiar e.w × e.h; env.dark, env.doc
  edit(e, app) {},                         // kliknięcie zaznaczonego elementu albo Enter
  tap(e, app, x, y) {},                    // kliknięcie „rączką”, także w prezentacji: np. odsłoń następny krok
  actions(e, app) { return [KB.btn(...)] } // przyciski na dolnym pasku
};
```

- Element: `{ id: KB.uid(), type, x, y, w, h, color: 'ink', … }`. Dane muszą dać się zapisać w JSON. Elementów się nie zmienia, tylko tworzy kopię.
- Kolory rysuj przez `KB.color(e.color, env.dark)`. Wtedy element jest czytelny na jasnym i ciemnym tle.
- `draw` musi działać bez danych i z błędnymi danymi, bo plik mógł ktoś zmienić.
- Napisy na tablicy co najmniej 18 px.

## `KB.app`

`doc`, `page`, `els`, `selected`, `level` (`basic`, `mid`, `adv`), `dark`, `color`, `size`, `tsize`, `settings` i `keep()` (ustawienia zapamiętane w przeglądarce), `add(elementy)`, `replace(element)` (jeden krok historii), `live(f)` + `commit()` (podgląd na żywo, potem jeden krok), `select(ids)`, `middle()` (środek widoku), `setBg(tło)`, `redraw()`, `refresh()` (rysuje szufladę od nowa), `openDoc(doc)`, `addAsset(dataURL)`, `addPage()`, `remove(ids)`, `tool` (aktywne narzędzie).

Typ elementu może mieć własne trafienie `hit(e, x, y, tol)`: 0 obok, 1 w środku, 2 na linii.

Pola `x`, `y`, `w`, `h`, `rot`, `id`, `type` należą do silnika. Nie używaj tych nazw dla własnych danych elementu.

## Szuflada

W `KB.start` ustaw `fold: true` i `short: 'Fizyka|Physics'`. Silnik doda wtedy przycisk zwijania, więc moduł nie robi własnego.

`drawer(app)` zwraca element HTML. Jest budowana od nowa przy zmianie poziomu i języka. Gotowe klocki: `KB.h`, `KB.btn`, `KB.seg`, `KB.slider`, `KB.dialog`, `KB.toast`, `KB.L('pl|en')`.

## Zasady

- Każdy napis po polsku i angielsku, przez `KB.L`.
- Bez bibliotek i bez pobierania czegokolwiek z sieci.
- Bez `eval` i `new Function`, także przy wzorach.
- Obliczenia w osobnym pliku działającym w Node, z testami w `tools/test-<folder>.js` (`module.exports = (ok, KB) => { … }`).
- Tylko działające przyciski. Rzeczy na później nie pojawiają się w interfejsie.

## Wspólna tablica

`js/pokoj.js` działa w każdej tablicy bez zmian w module. Element przedmiotowy idzie do uczniów jako obraz tego, co narysuje `draw`, więc:

- `draw` rysuje tylko to, co wolno teraz zobaczyć, a dane odpowiedzi zostają w elemencie,
- gdy wygląd zmienia się bez zmiany elementu (animacja, krok, zaznaczona odpowiedź), wywołaj `app.redraw()`,
- to, co jest elementem HTML nad tablicą, a nie rysunkiem, u uczniów się nie pojawi.
