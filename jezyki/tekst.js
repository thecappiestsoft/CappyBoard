/* CappyBoard Języki – dzielenie zdań, nazwy części mowy i zdania, litery do pisania po śladzie, zestawy znaków. Działa też w Node. © 2026 CappySoft.pl, licencja MIT
   Lista części mowy i zdania: podstawa programowa języka polskiego dla klas IV–VI (https://zpe.gov.pl/podstawa-programowa/szkola-podstawowa/jezyk-polski);
   imiesłów z klas VII–VIII, rodzajnik dodany dla języków obcych. Przypisuje je uczeń lub nauczyciel, aplikacja niczego nie rozpoznaje. */
(function (G) {
  'use strict';
  const T = G.KapiTekst = {};
  /* Kolor i rodzaj podkreślenia tylko odróżniają oznaczenia. Znaczenie zawsze niesie podpis. */
  T.SETS = { parts: 'Części zdania|Parts of a sentence', speech: 'Części mowy|Parts of speech', own: 'Własne|Custom' };
  T.TAGS = {
    parts: { subj: ['podmiot|subject', 'blue', 'one'], pred: ['orzeczenie|predicate', 'red', 'two'], obj: ['dopełnienie|object', 'green', 'dash'], attr: ['przydawka|attribute', 'violet', 'wave'], adv: ['okolicznik|adverbial', 'orange', 'dot'] },
    speech: { noun: ['rzeczownik|noun', 'blue', 'one'], verb: ['czasownik|verb', 'red', 'two'], adj: ['przymiotnik|adjective', 'violet', 'wave'], advb: ['przysłówek|adverb', 'orange', 'dot'], num: ['liczebnik|numeral', 'teal', 'dash'], pron: ['zaimek|pronoun', 'green', 'one'], prep: ['przyimek|preposition', 'pink', 'dash'], conj: ['spójnik|conjunction', 'teal', 'wave'], ptcl: ['partykuła|particle', 'pink', 'dot'], intj: ['wykrzyknik|interjection', 'orange', 'two'], ptcp: ['imiesłów|participle', 'violet', 'dash'], art: ['rodzajnik|article', 'green', 'dot'] }
  };
  T.BASIC = { parts: ['subj', 'pred'], speech: ['noun', 'verb', 'adj', 'advb'] };
  const COL = ['blue', 'red', 'green', 'violet', 'orange', 'teal', 'pink', 'ink'], LN = ['one', 'two', 'dash', 'wave', 'dot'];
  /* own: lista nazw wpisanych przez nauczyciela; ich kluczem jest sama nazwa. */
  T.tag = (set, key, own) => { if (set === 'own') { const i = (own || []).indexOf(key); return typeof key === 'string' && key ? { name: key, own: true, color: COL[(i < 0 ? 0 : i) % 8], line: LN[(i < 0 ? 0 : i) % 5] } : null; } const t = Object.hasOwn(T.TAGS, set) && Object.hasOwn(T.TAGS[set], key) ? T.TAGS[set][key] : null; return t && { name: t[0], color: t[1], line: t[2] }; };
  /* „Ala ma kota.” → słowa i osobno znak na końcu. Myślnik zostaje przy poprzednim słowie. */
  T.split = line => { let s = String(line).replace(/\s+/g, ' ').trim(), end = ''; const m = /[.!?…]+$/.exec(s); if (m && m.index) { end = m[0].slice(0, 6); s = s.slice(0, m.index).trim(); } const w = []; for (const q of s.split(' ')) if (q) { if (w.length && !/[\p{L}\p{N}]/u.test(q)) w[w.length - 1] += ' ' + q; else w.push(q.slice(0, 60)); } return { words: w.slice(0, 60), end }; };
  T.lines = text => String(text).split('\n').map(s => s.trim()).filter(Boolean);
  T.move = (list, a, b) => { const l = list.slice(); l.splice(b, 0, l.splice(a, 1)[0]); return l; };

  /* ---------- litery jako kreski ---------- */
  /* Proste litery drukowane. Jednostka to 1/10 odstępu linii: y = 0 górna linia, 10 środek, 20 linia pisania, 30 dolna.
     Każde „M” to osobna kreska w kolejności pisania, a jej początek to miejsce, w którym zaczyna się pisać. */
  const O = 'M10 15A5 5 0 0 0 0 15A5 5 0 0 0 10 15', OW = 'M8.5 0A8.5 10 0 0 0 8.5 20A8.5 10 0 0 0 8.5 0';
  const A = {
    a: [10, O + 'M10 10V20'], b: [10, 'M0 0V20M0 15A5 5 0 0 1 10 15A5 5 0 0 1 0 15'], c: [9, 'M9 12A5 5 0 1 0 9 18'], d: [10, O + 'M10 0V20'], e: [10, 'M0 15H10A5 5 0 1 0 9 18'], f: [8, 'M8 1.5C6.5 -.5 3 0 3 4V20M0 10H7'], g: [10, O + 'M10 10V25A5 5 0 0 1 .42 27'], h: [10, 'M0 0V20M0 15A5 5 0 0 1 10 15V20'],
    i: [2, 'M1 10V20M1 6V6.01'], j: [6, 'M5 10V26.5A3.5 3.5 0 0 1 0 29.66M5 6V6.01'], k: [9, 'M0 0V20M8 10L0 15.5L8.5 20'], l: [2, 'M1 0V20'], ł: [6, 'M3 0V20M0 12L6 8'], m: [16, 'M0 10V20M0 14A4 4 0 0 1 8 14V20M8 14A4 4 0 0 1 16 14V20'], n: [10, 'M0 10V20M0 15A5 5 0 0 1 10 15V20'], o: [10, O], p: [10, 'M0 10V30M0 15A5 5 0 0 1 10 15A5 5 0 0 1 0 15'], q: [10, O + 'M10 10V30'],
    r: [7, 'M0 10V20M0 14.5C.5 11.5 3 9.6 7 10.5'], s: [9, 'M8 11.5C6 9 1 9.5 1 12.5C1 16 8.5 14 8.5 17.5C8.5 20.8 2.5 21 .5 18'], t: [8, 'M3 3V17C3 19.5 5 20.5 8 19.5M0 10H7.5'], u: [10, 'M0 10V15A5 5 0 0 0 10 15V10M10 10V20'], v: [9, 'M0 10L4.5 20L9 10'], w: [14, 'M0 10L3.5 20L7 10L10.5 20L14 10'], x: [9, 'M0 10L9 20M9 10L0 20'], y: [10, 'M0 10L5 20M10 10L1 28'], z: [9, 'M0 10H9L0 20H9'],
    ß: [10, 'M0 20V4.5A4 4 0 0 1 8 4.5C8 7.5 5 8 4 9.5C9 10 10 13 9.5 15.5C9 19 6 20.5 3.5 19.8'],
    A: [14, 'M7 0L0 20M7 0L14 20M2.5 13H11.5'], B: [12, 'M0 0V20M0 0H5A4.75 4.75 0 0 1 5 9.5H0M5 9.5H6A5.25 5.25 0 0 1 6 20H0'], C: [16, 'M15.3 4A8.5 10 0 1 0 15.3 16'], D: [14, 'M0 0V20M0 0H4A10 10 0 0 1 4 20H0'], E: [11, 'M0 0V20M0 0H11M0 10H9M0 20H11'], F: [11, 'M0 0V20M0 0H11M0 10H9'], G: [17, 'M15.3 4A8.5 10 0 1 0 17 10H10'], H: [13, 'M0 0V20M13 0V20M0 10H13'], I: [2, 'M1 0V20'], J: [8, 'M8 0V15A4 5 0 0 1 0 15'], K: [12.5, 'M0 0V20M12 0L0 11.5M4.5 7.2L12.5 20'], L: [10, 'M0 0V20H10'], Ł: [13, 'M3 0V20H13M0 13L8 8'], M: [16, 'M0 0V20M0 0L8 14L16 0V20'],
    N: [13, 'M0 0V20M0 0L13 20M13 0V20'], O: [17, OW], P: [11.5, 'M0 0V20M0 0H6A5.5 5.5 0 0 1 6 11H0'], Q: [17, OW + 'M11 14L17 21'], R: [12, 'M0 0V20M0 0H6A5.5 5.5 0 0 1 6 11H0M5 11L12 20'], S: [13, 'M12 3.5C9 -1.5 1 -.5 1 5C1 11 12.5 9 12.5 15C12.5 21 3 21.5 0 16'], T: [14, 'M7 0V20M0 0H14'], U: [13, 'M0 0V13.5A6.5 6.5 0 0 0 13 13.5V0'], V: [14, 'M0 0L7 20L14 0'], W: [20, 'M0 0L5 20L10 3L15 20L20 0'], X: [13, 'M0 0L13 20M13 0L0 20'], Y: [13, 'M0 0L6.5 10M13 0L6.5 10V20'], Z: [12, 'M0 0H12L0 20H12'],
    0: [12, 'M6 0A6 10 0 0 0 6 20A6 10 0 0 0 6 0'], 1: [6, 'M0 5L6 0V20'], 2: [12, 'M.5 5.5A5.5 5.5 0 0 1 11.5 5.5C11.5 10 3 15 0 20H12'], 3: [12, 'M1 2.5C4 -1.5 11 -.5 11 4.8C11 9 7.5 9.5 5 9.5C8.5 9.5 12 10.5 12 14.8C12 21 3 21.5 0 17'], 4: [12, 'M8 0L0 13H12M9 8V20'], 5: [12, 'M1.5 0L1 9C4 6.5 12 7 12 13.5C12 20.5 3.5 21.5 0 17.5M1.5 0H10.5'], 6: [12, 'M10 .5C4 2.5 0 8 0 14A6 6 0 0 0 12 14A6 6 0 0 0 0 14'], 7: [12, 'M0 0H12L4 20'], 8: [12, 'M6 9.5C1 8 .5 0 6 0C11.5 0 11 8 6 9.5C-2 11 -1.5 20 6 20C13.5 20 14 11 6 9.5'], 9: [12, 'M11.5 5.5A5.5 5.5 0 0 0 .5 5.5A5.5 5.5 0 0 0 11.5 5.5C11.5 12 9 17 4 20'],
    '.': [2, 'M1 19.5V19.51'], ',': [3, 'M2 19L.5 23'], '!': [2, 'M1 0V13M1 19.5V19.51'], '?': [10, 'M0 4.5C1 -1 10 -1.5 10 5C10 9 5 9.5 5 14M5 19.5V19.51'], '-': [6, 'M0 14H6'], "'": [2, 'M1 0V4'], ':': [2, 'M1 12V12.01M1 19.5V19.51'], ' ': [8, '']
  };
  T.LETTERS = Object.keys(A);
  /* Znaki nad i pod literą: x to środek litery, y przesunięcie dla wielkich liter. */
  const r1 = v => Math.round(v * 100) / 100, M = {
    '\u0300': (x, y) => `M${x - 1.8} ${y + 4.5}L${x + .8} ${y + 7.5}`, '\u0301': (x, y) => `M${x + 1.8} ${y + 4.5}L${x - .8} ${y + 7.5}`, '\u0302': (x, y) => `M${x - 2.5} ${y + 7.5}L${x} ${y + 4.5}L${x + 2.5} ${y + 7.5}`, '\u030c': (x, y) => `M${x - 2.5} ${y + 4.5}L${x} ${y + 7.5}L${x + 2.5} ${y + 4.5}`, '\u0303': (x, y) => `M${x - 3} ${y + 7}C${x - 1.5} ${y + 4} ${x + 1.5} ${y + 8.5} ${x + 3} ${y + 5.5}`,
    '\u0308': (x, y) => `M${x - 2.5} ${y + 6}V${y + 6.01}M${x + 2.5} ${y + 6}V${y + 6.01}`, '\u0307': (x, y) => `M${x} ${y + 6}V${y + 6.01}`, '\u030a': (x, y) => `M${x} ${y + 4}A1.8 1.8 0 0 0 ${x} ${y + 7.6}A1.8 1.8 0 0 0 ${x} ${y + 4}`, '\u0327': x => `M${x} 20V21.5C${x + 3} 21.5 ${x + 2.5} 25.5 ${x - 1.5} 24.5`, '\u0328': (x, y, g) => { const q = { a: 10, A: 14, e: 7, E: 10 }[g] ?? x, b = g === 'e' ? 19.6 : 20; return `M${q} ${b}C${q - 2.5} 22 ${q - 2} 25 ${q + 1.5} 24.5`; }
  };
  T.glyph = ch => { const own = Object.hasOwn(A, ch) ? A[ch] : null; if (own) return { w: own[0], strokes: own[1].split(/(?=M)/).filter(Boolean) }; const [b, ...m] = [...ch.normalize('NFD')]; if (!m.length || !Object.hasOwn(A, b) || !m.every(k => Object.hasOwn(M, k))) return null; const g = A[b], up = b !== b.toLowerCase(); let s = g[1].split(/(?=M)/); if ((b === 'i' || b === 'j') && m.some(k => k !== '\u0328' && k !== '\u0327')) s = s.slice(0, 1); const x = b === 'j' ? 5 : g[0] / 2; for (const k of m) s.push(...M[k](x, up ? -10 : 0, b).replace(/-?\d*\.\d{3,}/g, v => String(r1(+v))).split(/(?=M)/)); return { w: g[0], strokes: s }; };
  /* Tekst na wiersze o szerokości max (w jednostkach liter). other(ch) podaje szerokość znaku spoza zestawu. */
  T.GAP = 6;
  T.trace = (text, max, other = () => 12) => {
    const put = s => { let x = 0; const o = []; for (const ch of s.normalize('NFC')) { const g = T.glyph(ch) || { w: other(ch), strokes: null }; o.push({ ch, x, ...g }); x += g.w + T.GAP; } return { glyphs: o, w: Math.max(0, x - T.GAP) }; }, out = []; let cur = '';
    for (const w of String(text).replace(/\s+/g, ' ').trim().split(' ')) { const n = cur ? cur + ' ' + w : w; if (cur && put(n).w > max) { out.push(put(cur)); cur = w; } else cur = n; } if (cur) out.push(put(cur)); return out;
  };

  /* ---------- klawisze znaków ---------- */
  T.KEYS = {
    pl: ['Polski|Polish', 'ą ć ę ł ń ó ś ź ż „ ” – …'], de: ['Niemiecki|German', 'ä ö ü ß „ “ €'], fr: ['Francuski|French', 'à â æ ç é è ê ë î ï ô œ ù û ü ÿ « » ’'], es: ['Hiszpański|Spanish', 'á é í ñ ó ú ü ¿ ¡ « »'], it: ['Włoski|Italian', 'à è é ì í î ò ó ù ú « »'], en: ['Angielski|English', '’ ‘ “ ” £ – —'],
    cs: ['Czeski i słowacki|Czech and Slovak', 'á ä č ď é ě í ĺ ľ ň ó ô ŕ ř š ť ú ů ý ž'], uk: ['Ukraiński|Ukrainian', 'а б в г ґ д е є ж з и і ї й к л м н о п р с т у ф х ц ч ш щ ь ю я ’'], ipa: ['Zapis fonetyczny IPA|IPA transcription', '']
  };
  /* Symbole z przykładowym słowem. Klucze wymowy: angielski, polski, francuski, niemiecki, hiszpański i włoski
     według opisów na https://en.wikipedia.org/wiki/Help:IPA (strony poszczególnych języków). */
  T.IPA = [['ˈ', 'akcent główny|primary stress'], ['ˌ', 'akcent poboczny|secondary stress'], ['ː', 'długość|length'], ['ɪ', 'ang. sit|Eng. sit'], ['iː', 'ang. see|Eng. see'], ['ʊ', 'ang. put|Eng. put'], ['uː', 'ang. too|Eng. too'], ['ʌ', 'ang. cup|Eng. cup'], ['ɑː', 'ang. car|Eng. car'], ['ɒ', 'ang. bryt. hot|British Eng. hot'], ['ɔː', 'ang. law|Eng. law'], ['æ', 'ang. cat|Eng. cat'], ['ə', 'ang. about|Eng. about'], ['ɜː', 'ang. bird|Eng. bird'], ['θ', 'ang. thin|Eng. thin'], ['ð', 'ang. this|Eng. this'], ['ʃ', 'ang. she|Eng. she'], ['ʒ', 'ang. measure|Eng. measure'], ['tʃ', 'ang. chin|Eng. chin'], ['dʒ', 'ang. jam|Eng. jam'], ['ŋ', 'ang. sing|Eng. sing'],
    ['ɕ', 'pol. siwy|Pol. siwy'], ['ʑ', 'pol. ziarno|Pol. ziarno'], ['tɕ', 'pol. ciebie|Pol. ciebie'], ['dʑ', 'pol. dźwig|Pol. dźwig'], ['ʂ', 'pol. szum|Pol. szum'], ['ʐ', 'pol. żaba|Pol. żaba'], ['ɲ', 'pol. koń|Pol. koń'], ['ɨ', 'pol. syn|Pol. syn'], ['ɛ', 'pol. ten|Pol. ten'], ['ɔ', 'pol. kot|Pol. kot'], ['x', 'pol. chleb|Pol. chleb'], ['w', 'pol. łapa|Pol. łapa'],
    ['y', 'fr. tu|Fr. tu'], ['ø', 'fr. peu|Fr. peu'], ['œ', 'fr. sœur|Fr. sœur'], ['ɛ̃', 'fr. vin|Fr. vin'], ['ɑ̃', 'fr. sans|Fr. sans'], ['ɔ̃', 'fr. bon|Fr. bon'], ['ʁ', 'fr. rue|Fr. rue'], ['ɥ', 'fr. huit|Fr. huit'], ['ç', 'niem. ich|Ger. ich'], ['ʏ', 'niem. hübsch|Ger. hübsch'], ['ɾ', 'hiszp. pero|Sp. pero'], ['ʎ', 'wł. figlio|It. figlio'], ['ʔ', 'zwarcie krtaniowe|glottal stop']];
  T.keys = (lang, up) => lang === 'ipa' ? T.IPA.map(([k, t]) => [k, t]) : (Object.hasOwn(T.KEYS, lang) ? T.KEYS[lang] : T.KEYS.pl)[1].split(' ').map(k => { const U = k.toUpperCase(); return [up && [...U].length === 1 ? U : up && k === 'ß' ? 'ẞ' : k]; });
  if (typeof module !== 'undefined') module.exports = T;
})(typeof window !== 'undefined' ? window : globalThis);
