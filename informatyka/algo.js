/* CappyBoard Informatyka – stany animacji algorytmów, kolorowanie kodu, modele barw i kształty. Działa w przeglądarce i w Node (testy). © 2026 CappySoft.pl, licencja MIT */
(function (G) {
  'use strict';
  const A = {}, int = v => Math.round(v);
  A.MAX_N = 12; A.CAP = 8;

  /* ---------- sortowanie i wyszukiwanie ---------- */
  /* Złożoność liczona w porównaniach; bąbelkowe ma wcześniejsze zakończenie, stąd O(n) dla danych posortowanych. */
  A.ALGOS = {
    bubble: { name: 'Sortowanie bąbelkowe|Bubble sort', cost: 'Porównania: od n − 1 (dane posortowane) do n(n − 1)/2, czyli O(n²)|Comparisons: from n − 1 (sorted data) to n(n − 1)/2, so O(n²)', code: ['dla k = n − 1, n − 2, …, 1:|for k = n − 1, n − 2, …, 1:', '  zamiana = fałsz|  swapped = false', '  dla j = 0, 1, …, k − 1:|  for j = 0, 1, …, k − 1:', '    jeżeli t[j] > t[j+1]:|    if t[j] > t[j+1]:', '      zamień t[j] z t[j+1]|      swap t[j] and t[j+1]', '      zamiana = prawda|      swapped = true', '  jeżeli nie zamiana: koniec|  if not swapped: stop'] },
    select: { name: 'Sortowanie przez wybór|Selection sort', cost: 'Porównania: zawsze n(n − 1)/2, czyli O(n²)|Comparisons: always n(n − 1)/2, so O(n²)', code: ['dla i = 0, 1, …, n − 2:|for i = 0, 1, …, n − 2:', '  m = i|  m = i', '  dla j = i + 1, …, n − 1:|  for j = i + 1, …, n − 1:', '    jeżeli t[j] < t[m]:|    if t[j] < t[m]:', '      m = j|      m = j', '  jeżeli m ≠ i:|  if m ≠ i:', '    zamień t[i] z t[m]|    swap t[i] and t[m]'] },
    linear: { name: 'Wyszukiwanie liniowe|Linear search', find: true, cost: 'Porównania: najwyżej n, czyli O(n)|Comparisons: at most n, so O(n)', code: ['dla i = 0, 1, …, n − 1:|for i = 0, 1, …, n − 1:', '  jeżeli t[i] = x:|  if t[i] = x:', '    zwróć i|    return i', 'zwróć „nie ma”|return “not found”'] },
    binary: { name: 'Wyszukiwanie binarne|Binary search', find: true, sorted: true, cost: 'Porównania (jedno na sprawdzony element): najwyżej ⌊log₂ n⌋ + 1, czyli O(log n)|Comparisons (one per element checked): at most ⌊log₂ n⌋ + 1, so O(log n)', code: ['l = 0,  p = n − 1|lo = 0,  hi = n − 1', 'dopóki l ≤ p:|while lo ≤ hi:', '  s = (l + p) div 2|  mid = (lo + hi) div 2', '  jeżeli t[s] = x: zwróć s|  if t[mid] = x: return mid', '  jeżeli t[s] < x: l = s + 1|  if t[mid] < x: lo = mid + 1', '  inaczej: p = s − 1|  else: hi = mid − 1', 'zwróć „nie ma”|return “not found”'] }
  };
  A.cleanAlgo = d => { d = d && typeof d === 'object' ? d : {}; const algo = Object.hasOwn(A.ALGOS, d.algo) ? d.algo : 'bubble'; let a = (Array.isArray(d.a) ? d.a : []).filter(v => typeof v === 'number' && isFinite(v)).slice(0, A.MAX_N).map(v => Math.min(999, Math.max(0, int(v)))); if (!a.length) a = [5, 2, 8, 1]; if (A.ALGOS[algo].sorted) a.sort((x, y) => x - y); return { algo, a, x: typeof d.x === 'number' && isFinite(d.x) ? Math.min(999, Math.max(0, int(d.x))) : a[0] }; };
  /* Stan: { a, cmp, sw, done, lo, hi, mid, min, comps, swaps, line, note: [pl, en], found }. */
  A.trace = data => {
    const { algo, a: src, x } = A.cleanAlgo(data), a = src.slice(), n = a.length, S = []; let comps = 0, swaps = 0; const done = new Set(), put = (o, pl, en) => S.push({ a: a.slice(), cmp: [], done: [...done], comps, swaps, line: -1, ...o, note: [pl, en] });
    const swap = (i, j) => { [a[i], a[j]] = [a[j], a[i]]; swaps++; };
    if (algo === 'bubble') {
      put({}, `Mam ${n} ${pls(n)}. Porównuję sąsiadów i większą przesuwam w prawo.`, `There are ${n} numbers. Compare neighbours and move the larger one right.`); let k = n - 1;
      for (; k >= 1; k--) { let ch = false; for (let j = 0; j < k; j++) { comps++; const g = a[j] > a[j + 1]; put({ cmp: [j, j + 1], line: 3 }, `Porównuję ${a[j]} i ${a[j + 1]}: ${g ? 'lewa jest większa' : 'kolejność jest dobra'}.`, `Compare ${a[j]} and ${a[j + 1]}: ${g ? 'the left one is larger' : 'the order is right'}.`); if (g) { swap(j, j + 1); ch = true; put({ cmp: [j, j + 1], sw: [j, j + 1], line: 4 }, `Zamieniam: ${a[j]} przed ${a[j + 1]}.`, `Swap: ${a[j]} before ${a[j + 1]}.`); } } done.add(k); if (!ch) { for (let i = 0; i < k; i++) done.add(i); if (k > 1) put({ line: 6 }, 'W tym przejściu nie było zamiany, więc wszystko jest już posortowane.', 'No swaps in this pass, so everything is already sorted.'); break; } if (k > 1) put({ line: 0 }, `Koniec przejścia: ${a[k]} jest na swoim miejscu.`, `End of pass: ${a[k]} is in its place.`); }
      for (let i = 0; i < n; i++) done.add(i); put({ end: true }, `Posortowane. Porównania: ${comps}, zamiany: ${swaps}.`, `Sorted. Comparisons: ${comps}, swaps: ${swaps}.`);
    } else if (algo === 'select') {
      put({}, `Mam ${n} ${pls(n)}. Szukam najmniejszej i wstawiam ją na początek.`, `There are ${n} numbers. Find the smallest and put it first.`);
      for (let i = 0; i < n - 1; i++) { let m = i; put({ min: m, line: 1 }, `Na razie najmniejsza jest ${a[m]}.`, `The smallest so far is ${a[m]}.`); for (let j = i + 1; j < n; j++) { comps++; const g = a[j] < a[m], was = a[m]; put({ cmp: [j, m], min: m, line: 3 }, `Porównuję ${a[j]} i ${was}: ${g ? `${a[j]} jest mniejsza` : 'minimum bez zmian'}.`, `Compare ${a[j]} and ${was}: ${g ? `${a[j]} is smaller` : 'the minimum stays'}.`); if (g) { m = j; put({ min: m, line: 4 }, `Nowe minimum: ${a[m]}.`, `New minimum: ${a[m]}.`); } } if (m !== i) { swap(i, m); done.add(i); put({ sw: [i, m], line: 6 }, `Zamieniam: ${a[i]} trafia na miejsce ${i}.`, `Swap: ${a[i]} goes to position ${i}.`); } else { done.add(i); put({ line: 5 }, `${a[i]} już stoi na swoim miejscu.`, `${a[i]} is already in its place.`); } }
      for (let i = 0; i < n; i++) done.add(i); put({ end: true }, `Posortowane. Porównania: ${comps}, zamiany: ${swaps}.`, `Sorted. Comparisons: ${comps}, swaps: ${swaps}.`);
    } else if (algo === 'linear') {
      put({}, `Szukam liczby ${x}. Sprawdzam po kolei od lewej.`, `Looking for ${x}. Check one by one from the left.`); let f = -1;
      for (let i = 0; i < n && f < 0; i++) { comps++; put({ cmp: [i], line: 1 }, `t[${i}] = ${a[i]}. ${a[i] === x ? `To jest ${x}!` : `To nie jest ${x}.`}`, `t[${i}] = ${a[i]}. ${a[i] === x ? `This is ${x}!` : `This is not ${x}.`}`); if (a[i] === x) f = i; }
      f < 0 ? put({ line: 3, end: true, found: -1 }, `Liczby ${x} nie ma. Porównania: ${comps}.`, `${x} is not here. Comparisons: ${comps}.`) : (done.add(f), put({ line: 2, end: true, found: f }, `Znaleziono ${x} pod indeksem ${f}. Porównania: ${comps}.`, `Found ${x} at index ${f}. Comparisons: ${comps}.`));
    } else {
      let l = 0, p = n - 1, f = -1; put({ lo: l, hi: p, line: 0 }, `Szukam liczby ${x} w posortowanych danych. Sprawdzam środek.`, `Looking for ${x} in sorted data. Check the middle.`);
      while (l <= p) { const s = Math.floor((l + p) / 2); put({ lo: l, hi: p, mid: s, line: 2 }, `Środek między ${l} a ${p} to indeks ${s}.`, `The middle between ${l} and ${p} is index ${s}.`); comps++; if (a[s] === x) { put({ lo: l, hi: p, mid: s, cmp: [s], line: 3 }, `t[${s}] = ${a[s]}. To jest ${x}!`, `t[${s}] = ${a[s]}. This is ${x}!`); f = s; break; } const less = a[s] < x; put({ lo: l, hi: p, mid: s, cmp: [s], line: 3 }, `t[${s}] = ${a[s]}, a ${a[s]} ${less ? '<' : '>'} ${x}. Szukam po ${less ? 'prawej' : 'lewej'}.`, `t[${s}] = ${a[s]}, and ${a[s]} ${less ? '<' : '>'} ${x}. Search on the ${less ? 'right' : 'left'}.`); if (less) l = s + 1; else p = s - 1; put({ lo: l, hi: p, line: less ? 4 : 5 }, l <= p ? `Odrzucam połowę. Zostają indeksy od ${l} do ${p}.` : 'Nie zostało już nic do sprawdzenia.', l <= p ? `Drop one half. Indexes ${l} to ${p} remain.` : 'Nothing is left to check.'); }
      f < 0 ? put({ lo: l, hi: p, line: 6, end: true, found: -1 }, `Liczby ${x} nie ma. Porównania: ${comps}.`, `${x} is not here. Comparisons: ${comps}.`) : (done.add(f), put({ lo: f, hi: f, mid: f, line: 3, end: true, found: f }, `Znaleziono ${x} pod indeksem ${f}. Porównania: ${comps}.`, `Found ${x} at index ${f}. Comparisons: ${comps}.`));
    } return S;
  };
  const pls = n => n === 1 ? 'liczbę' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'liczby' : 'liczb';
  /* „5, 3 8;1” → [5, 3, 8, 1]; błąd to null */
  A.numbers = s => { const p = String(s).split(/[\s,;]+/).filter(Boolean); return p.length && p.length <= A.MAX_N && p.every(v => /^\d{1,3}$/.test(v)) ? p.map(Number) : null; };
  A.random = (n, rnd = Math.random) => { const s = new Set(); while (s.size < n) s.add(1 + Math.floor(rnd() * 99)); return [...s]; };

  /* ---------- stos i kolejka ---------- */
  /* Operacje: '+wartość' dodaje, '-' zabiera. */
  A.cleanStack = d => { d = d && typeof d === 'object' ? d : {}; return { kind: d.kind === 'queue' ? 'queue' : 'stack', ops: (Array.isArray(d.ops) ? d.ops : []).filter(o => typeof o === 'string' && /^(\+.+|-)$/s.test(o)).slice(0, 100).map(o => o.slice(0, 9)) }; };
  A.stackTrace = data => {
    const { kind, ops } = A.cleanStack(data), Q = kind === 'queue', S = [{ items: [], note: Q ? ['Kolejka jest pusta. Pierwszy wchodzi, pierwszy wychodzi (FIFO).', 'The queue is empty. First in, first out (FIFO).'] : ['Stos jest pusty. Ostatni wchodzi, pierwszy wychodzi (LIFO).', 'The stack is empty. Last in, first out (LIFO).'] }]; let it = [];
    for (const o of ops) {
      if (o === '-') { if (!it.length) { S.push({ items: it, err: true, note: Q ? ['Kolejka jest pusta, nie ma czego zabrać.', 'The queue is empty, nothing to remove.'] : ['Stos jest pusty, nie ma czego zdjąć.', 'The stack is empty, nothing to pop.'] }); continue; } const v = Q ? it[0] : it[it.length - 1]; it = Q ? it.slice(1) : it.slice(0, -1); S.push({ items: it, gone: v, note: Q ? [`Z początku kolejki wychodzi ${v}.`, `${v} leaves from the front.`] : [`Z wierzchu stosu schodzi ${v}.`, `${v} is popped from the top.`] }); }
      else { const v = o.slice(1); if (it.length >= A.CAP) { S.push({ items: it, err: true, note: Q ? [`Kolejka jest pełna (limit ${A.CAP}).`, `The queue is full (limit ${A.CAP}).`] : [`Stos jest pełny (limit ${A.CAP}): przepełnienie.`, `The stack is full (limit ${A.CAP}): overflow.`] }); continue; } it = [...it, v]; S.push({ items: it, fresh: it.length - 1, note: Q ? [`${v} staje na końcu kolejki.`, `${v} joins the back of the queue.`] : [`${v} trafia na wierzch stosu.`, `${v} is pushed on top.`] }); }
    } return S;
  };

  /* ---------- kolorowanie kodu ---------- */
  const W = s => new Set(s.split(' '));
  const KW = {
    py: W('and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case'), pyc: W('True False None self'), pyb: W('abs all any bool dict enumerate float input int len list max min open print range reversed round set sorted str sum tuple type zip map filter'),
    cpp: W('alignas alignof asm auto bool break case catch char class const constexpr const_cast continue decltype default delete do double dynamic_cast else enum explicit export extern float for friend goto if inline int long mutable namespace new noexcept operator private protected public register reinterpret_cast return short signed sizeof static static_assert static_cast struct switch template this throw try typedef typeid typename union unsigned using virtual void volatile while'), cppc: W('true false nullptr NULL'), cppb: W('std cout cin cerr endl string vector map set pair swap sort min max size_t queue stack getline printf scanf main'),
    js: W('async await break case catch class const continue debugger default delete do else export extends finally for from function get if import in instanceof let new of return set static super switch this throw try typeof var void while with yield'), jsc: W('true false null undefined NaN Infinity'), jsb: W('console Math Number String Array Object Map Set JSON Promise document window alert prompt parseInt parseFloat'),
    ps: W('jeżeli jeśli to inaczej wpp dopóki dla od do wykonuj powtarzaj aż zwróć funkcja procedura koniec początek wczytaj wypisz oraz lub nie mod div zamień if then else while for to do repeat until return function procedure end begin read print and or not swap'), psc: W('prawda fałsz true false'), psb: W('')
  };
  A.LANGS = { py: 'Python', cpp: 'C++', js: 'JavaScript', ps: 'Pseudokod|Pseudocode' };
  const NUM = '0[xX][\\da-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\\d[\\d_\']*\\.?\\d*|\\.\\d+)(?:[eE][+-]?\\d+)?[a-zA-Z]*', ID = '[\\p{L}_$][\\p{L}\\p{N}_$]*';
  const RX = {
    py: ['#[^\\n]*', '(?:[rRbBfFuU]{0,2})(?:"""[\\s\\S]*?(?:"""|$(?![\\s\\S]))|\'\'\'[\\s\\S]*?(?:\'\'\'|$(?![\\s\\S]))|"(?:\\\\[\\s\\S]|[^"\\\\\\n])*"?|\'(?:\\\\[\\s\\S]|[^\'\\\\\\n])*\'?)', '@[\\p{L}_][\\p{L}\\p{N}_.]*'],
    cpp: ['\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?(?:\\*\\/|$(?![\\s\\S]))', '(?:u8|[uUL])?(?:R"\\([\\s\\S]*?(?:\\)"|$(?![\\s\\S]))|"(?:\\\\[\\s\\S]|[^"\\\\\\n])*"?|\'(?:\\\\[\\s\\S]|[^\'\\\\\\n])*\'?)', '^[ \\t]*#[ \\t]*[a-z]+(?:[ \\t]*<[^>\\n]*>)?'],
    js: ['\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?(?:\\*\\/|$(?![\\s\\S]))', '"(?:\\\\[\\s\\S]|[^"\\\\\\n])*"?|\'(?:\\\\[\\s\\S]|[^\'\\\\\\n])*\'?|`(?:\\\\[\\s\\S]|[^`\\\\])*`?', '(?!)'],
    ps: ['(?:\\/\\/|#)[^\\n]*', '"[^"\\n]*"?|„[^”\\n]*”?', '(?!)']
  };
  const RE = Object.fromEntries(Object.entries(RX).map(([k, [c, s, p]]) => [k, new RegExp(`(${c})|(${s})|(${p})|(${NUM})|(${ID})|(\\s+)|([\\s\\S])`, 'gmu')])), REGEX = /\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+\/[a-z]*/y;
  /* Kod → wiersze, każdy to lista [rodzaj, tekst]. Rodzaje: com, str, pre, num, kw, lit, fn, id, op, ws. Nic nie jest uruchamiane. */
  A.highlight = (src, lang) => {
    src = String(src).replace(/\r\n?/g, '\n').replace(/\t/g, '    '); if (!Object.hasOwn(RE, lang)) lang = 'ps'; const re = RE[lang], out = [[]], add = (k, s) => s.split('\n').forEach((q, i) => { if (i) out.push([]); if (q) out[out.length - 1].push([k, q]); }); let m, prev = null; re.lastIndex = 0;
    while (re.lastIndex < src.length && (m = re.exec(src))) {
      let k = m[1] != null ? 'com' : m[2] != null ? 'str' : m[3] != null ? 'pre' : m[4] != null ? 'num' : m[5] != null ? 'id' : m[6] != null ? 'ws' : 'op', s = m[0];
      if (k === 'id') { const w = lang === 'ps' ? s.toLowerCase() : s; k = KW[lang].has(w) ? 'kw' : KW[lang + 'c'].has(w) ? 'lit' : KW[lang + 'b'].has(w) || /^\s*\(/.test(src.slice(re.lastIndex, re.lastIndex + 20)) ? 'fn' : 'id'; if (prev && prev[1] === '.' && k === 'kw') k = 'id'; }
      /* ukośnik po operatorze lub słowie kluczowym zaczyna w JavaScripcie wyrażenie regularne */
      if (lang === 'js' && s === '/' && (!prev || prev[0] === 'kw' || prev[0] === 'op' && !')]}'.includes(prev[1]))) { REGEX.lastIndex = m.index; const r = REGEX.exec(src); if (r) { k = 'str'; s = r[0]; re.lastIndex = m.index + s.length; } }
      add(k, s); if (k !== 'ws' && k !== 'com') prev = [k, s];
    } return out;
  };
  /* Trzy algorytmy w trzech językach. */
  A.SAMPLES = {
    even: { name: 'Parzysta czy nie?|Even or odd?', py: 'n = int(input("n = "))\nif n % 2 == 0:\n    print("parzysta")\nelse:\n    print("nieparzysta")', cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    if (n % 2 == 0)\n        cout << "parzysta" << endl;\n    else\n        cout << "nieparzysta" << endl;\n    return 0;\n}', js: 'const n = Number(prompt("n = "));\nif (n % 2 === 0) {\n  console.log("parzysta");\n} else {\n  console.log("nieparzysta");\n}' },
    bubble: { name: 'Sortowanie bąbelkowe|Bubble sort', py: 'def bubble_sort(t):\n    for k in range(len(t) - 1, 0, -1):\n        swapped = False\n        for j in range(k):\n            if t[j] > t[j + 1]:\n                t[j], t[j + 1] = t[j + 1], t[j]\n                swapped = True\n        if not swapped:\n            break\n    return t', cpp: '#include <vector>\nusing namespace std;\n\nvoid bubbleSort(vector<int>& t) {\n    for (int k = (int)t.size() - 1; k > 0; k--) {\n        bool swapped = false;\n        for (int j = 0; j < k; j++) {\n            if (t[j] > t[j + 1]) {\n                swap(t[j], t[j + 1]);\n                swapped = true;\n            }\n        }\n        if (!swapped) break;\n    }\n}', js: 'function bubbleSort(t) {\n  for (let k = t.length - 1; k > 0; k--) {\n    let swapped = false;\n    for (let j = 0; j < k; j++) {\n      if (t[j] > t[j + 1]) {\n        [t[j], t[j + 1]] = [t[j + 1], t[j]];\n        swapped = true;\n      }\n    }\n    if (!swapped) break;\n  }\n  return t;\n}' },
    binary: { name: 'Wyszukiwanie binarne|Binary search', py: 'def binary_search(t, x):\n    lo = 0\n    hi = len(t) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if t[mid] == x:\n            return mid\n        if t[mid] < x:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return -1', cpp: '#include <vector>\nusing namespace std;\n\nint binarySearch(const vector<int>& t, int x) {\n    int lo = 0, hi = (int)t.size() - 1;\n    while (lo <= hi) {\n        int mid = lo + (hi - lo) / 2;\n        if (t[mid] == x) return mid;\n        if (t[mid] < x) lo = mid + 1;\n        else hi = mid - 1;\n    }\n    return -1;\n}', js: 'function binarySearch(t, x) {\n  let lo = 0, hi = t.length - 1;\n  while (lo <= hi) {\n    const mid = Math.floor((lo + hi) / 2);\n    if (t[mid] === x) return mid;\n    if (t[mid] < x) lo = mid + 1;\n    else hi = mid - 1;\n  }\n  return -1;\n}' }
  };
  A.sample = (k, lang, ui) => { const s = A.SAMPLES[k][lang]; return ui === 'en' ? s.replace(/nieparzysta/g, 'odd').replace(/parzysta/g, 'even') : s; };

  /* ---------- barwy ---------- */
  A.hex = (r, g, b) => '#' + [r, g, b].map(v => int(v).toString(16).padStart(2, '0')).join('');
  A.rgb = hex => /^#[0-9a-f]{6}$/i.test(hex) ? [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) : null;
  A.hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; let h = 0; if (d) h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, d ? d / (1 - Math.abs(2 * l - 1)) * 100 : 0, l * 100]; };
  A.fromHsl = (h, s, l) => { s /= 100; l /= 100; const c = (1 - Math.abs(2 * l - 1)) * s, q = ((h % 360) + 360) % 360 / 60, x = c * (1 - Math.abs(q % 2 - 1)), m = l - c / 2, [r, g, b] = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(q)]; return [r, g, b].map(v => int((v + m) * 255)); };
  /* Prosty przelicznik bez profilu ICC: K = 1 − max(R, G, B). */
  A.cmyk = (r, g, b) => { const k = 1 - Math.max(r, g, b) / 255; return k === 1 ? [0, 0, 0, 100] : [...[r, g, b].map(v => (1 - v / 255 - k) / (1 - k) * 100), k * 100]; };
  A.fromCmyk = (c, m, y, k) => [c, m, y].map(v => int(255 * (1 - v / 100) * (1 - k / 100)));

  /* ---------- kształty do porównania rastra i wektora (x, y od −1 do 1) ---------- */
  A.SHAPES = { circle: 'Koło|Circle', star: 'Gwiazda|Star', letter: 'Litera A|Letter A' };
  const star = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? .42 : .97, t = -Math.PI / 2 + i * Math.PI / 5; return [r * Math.cos(t), r * Math.sin(t) + .06]; });
  A.outline = k => k === 'star' ? [star] : k === 'letter' ? [[[-.2, -.9], [.2, -.9], [.85, .9], [.45, .9], [.31, .5], [-.31, .5], [-.45, .9], [-.85, .9]], [[0, -.42], [.2, .18], [-.2, .18]]] : [Array.from({ length: 180 }, (_, i) => [.94 * Math.cos(i * Math.PI / 90), .94 * Math.sin(i * Math.PI / 90)])];
  A.insideShape = (k, x, y) => { let inn = false; for (const P of A.outline(k)) for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, ay] = P[i], [bx, by] = P[j]; if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inn = !inn; } return inn; };
  A.raster = (k, n) => Array.from({ length: n }, (_, j) => Array.from({ length: n }, (_, i) => A.insideShape(k, (i + .5) / n * 2 - 1, (j + .5) / n * 2 - 1)));
  G.CappyAlgo = A; if (typeof module !== 'undefined' && module.exports) module.exports = A;
})(typeof window !== 'undefined' ? window : globalThis);
