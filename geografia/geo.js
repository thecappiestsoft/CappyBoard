/* CappyBoard Geografia – obliczenia i sprawdzone dane: klimat, ludność, miasta. Działa też w Node (testy). © 2026 CappySoft.pl, licencja MIT */
(function (G) {
  'use strict';
  const KB = G.KB, E = G.KapiGeografia = {}, en = () => KB.lang === 'en', arr = v => Array.isArray(v) ? v : [], fin = v => typeof v === 'number' && isFinite(v);
  E.num = (v, d = 1) => { const s = v.toFixed(d).replace('-', Number(v.toFixed(d)) ? '−' : ''), [a, b] = s.split('.'), g = a.replace(/\B(?=(\d{3})+$)/g, '\u00a0'); return b ? g + (en() ? '.' : ',') + b : g; };
  /* Liczba z tabeli: „1 234,5”, „−3.2”; pusta → null, błędna → undefined. */
  E.parse = s => { s = String(s ?? '').replace(/[\s\u00a0\u202f]/g, '').replace(/[−–]/g, '-'); if (!s) return null; if (!/^[+-]?(\d+([.,]\d*)?|[.,]\d+)$/.test(s)) return undefined; return Number(s.replace(',', '.')); };
  E.grid = text => String(text).replace(/\r\n?/g, '\n').replace(/\n+$/, '').split('\n').map(r => r.split(r.includes('\t') ? '\t' : ';').map(c => c.trim()));

  /* ---------- klimat ---------- */
  E.MONTHS = 'styczeń|January,luty|February,marzec|March,kwiecień|April,maj|May,czerwiec|June,lipiec|July,sierpień|August,wrzesień|September,październik|October,listopad|November,grudzień|December'.split(',');
  E.climate = e => { const f = (a, lo, hi) => Array.from({ length: 12 }, (_, i) => { const v = arr(a)[i]; return fin(v) && v >= lo && v <= hi ? v : null; }), t = f(e.t, -100, 100), p = f(e.p, 0, 5000), T = t.filter(v => v !== null), P = p.filter(v => v !== null), full = a => a.length === 12, sum = a => a.reduce((s, v) => s + v, 0); return { t, p, mean: full(T) ? sum(T) / 12 : null, sum: full(P) ? sum(P) : null, amp: full(T) ? Math.max(...T) - Math.min(...T) : null, any: T.length + P.length > 0 }; };
  const STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000]; /* skala opadów: okrągła działka */
  /* Osie: tyle samo działek po obu stronach. fix = { lo, hi, p } ustawia tę samą skalę na kilku diagramach. */
  E.axes = (c, fix) => { const T = c.t.filter(v => v !== null), P = c.p.filter(v => v !== null); if (fix && fin(fix.lo) && fin(fix.hi) && fix.hi > fix.lo && fix.p > 0) { const r = fix.hi - fix.lo, st = r <= 40 ? 5 : r <= 80 ? 10 : 20, lo = Math.floor(fix.lo / st) * st, hi = Math.ceil(fix.hi / st) * st, n = (hi - lo) / st; return { lo, hi, st, n, ps: STEPS.find(s => s * n >= fix.p - 1e-9) || Math.ceil(fix.p / n) }; }
    const a = Math.min(0, ...T), b = Math.max(T.length ? -100 : 20, ...T), top = Math.max(b, 5), st = top - a <= 38 ? 5 : top - a <= 76 ? 10 : 20, lo = Math.floor(a / st) * st, hi = Math.max(lo + 4 * st, Math.ceil((top + .001) / st) * st), n = Math.round((hi - lo) / st), mp = Math.max(...P, T.length && !P.length ? 0 : 20, 10); return { lo, hi, st, n, ps: STEPS.find(s => s * n >= mp) || Math.ceil(mp / n) }; };
  /* Średnie wieloletnie, przepisane w grudniu 2026 ze stron podanych przy każdej stacji (średnia miesięczna temperatura w °C i suma opadów w mm). */
  const IMGW = 'IMGW-PIB, klimat.imgw.pl, normy 1991–2020|IMGW-PIB, klimat.imgw.pl, 1991–2020 normals';
  E.STATIONS = {
    /* https://klimat.imgw.pl/pl/climate-normals/TSR_AVE i https://klimat.imgw.pl/pl/climate-normals/OPAD_SUMA (stacje 12375, 12625, 12195); year: wartości roczne ze strony */
    warszawa: { n: 'Warszawa|Warsaw', src: IMGW, t: [-1.5, -.4, 3.2, 9.2, 14.3, 17.7, 19.7, 19.1, 14, 8.7, 3.8, -.1], p: [31, 29.8, 29, 35.1, 55.5, 63.9, 82.2, 60.6, 50.4, 40.2, 36, 36.1], year: [9, 549.7] },
    zakopane: { n: 'Zakopane|Zakopane', src: IMGW, t: [-3.3, -2.4, .6, 6, 10.7, 14.2, 15.8, 15.6, 10.9, 6.5, 2.1, -2.3], p: [46.6, 51.3, 61.4, 81.2, 141.5, 149.4, 191.6, 125.3, 111, 80.8, 59.7, 45.1], year: [6.2, 1145] },
    suwalki: { n: 'Suwałki|Suwałki', src: IMGW, t: [-3.3, -2.6, .9, 7.3, 12.6, 15.9, 18.1, 17.4, 12.5, 7, 2.3, -1.6], p: [38.1, 31.5, 36.8, 34.8, 53.8, 66.9, 85.6, 70.9, 52.3, 52.4, 42.8, 41], year: [7.2, 607.1] },
    /* https://www.weather.gov.sg/climate-climate-of-singapore/ (stacja Changi, średnia 24-godzinna) */
    singapur: { n: 'Singapur|Singapore', src: 'Meteorological Service Singapore, stacja Changi, 1991–2020|Meteorological Service Singapore, Changi station, 1991–2020', t: [26.8, 27.3, 27.8, 28.2, 28.6, 28.5, 28.2, 28.1, 28, 27.9, 27.2, 26.8], p: [221.6, 105.1, 151.7, 164.3, 164.3, 135.3, 146.6, 146.9, 124.9, 168.3, 252.3, 331.9], year: [null, 2113.3] },
    /* https://www.aemet.es/en/serviciosclimaticos/datosclimatologicos/valoresclimatologicos?l=5783&k=and */
    sewilla: { n: 'Sewilla|Seville', src: 'AEMET, stacja Sevilla Aeropuerto, 1981–2010|AEMET, Sevilla Aeropuerto station, 1981–2010', t: [10.9, 12.5, 15.6, 17.3, 20.7, 25.1, 28.2, 27.9, 25, 20.2, 15.1, 11.9], p: [66, 50, 36, 54, 30, 10, 2, 5, 27, 68, 91, 99], year: [19.2, 539] },
    /* https://worldweather.wmo.int/en/json/189_en.json */
    reykjavik: { n: 'Reykjavik|Reykjavik', src: 'WMO, World Weather Information Service, 1961–1990|WMO, World Weather Information Service, 1961–1990', t: [-.5, .4, .5, 2.9, 6.3, 9, 10.6, 10.3, 7.4, 4.4, 1.1, -.2], p: [75.6, 71.8, 81.8, 58.3, 43.8, 50, 51.8, 61.8, 66.5, 85.6, 72.5, 78.7], year: [null, null] }
  };

  /* ---------- ludność ---------- */
  E.AGES = [...Array.from({ length: 20 }, (_, i) => `${5 * i}–${5 * i + 4}`), '100+'];
  /* „0-4”, „65+”, „85 i więcej” → [od, do] */
  E.age = s => { let q = /^\s*(\d{1,3})\s*[-–−]\s*(\d{1,3})\s*$/.exec(s); if (q) return +q[1] <= +q[2] ? [+q[1], +q[2]] : null; q = /^\s*(\d{1,3})\s*(\+|i więcej|lat i więcej|and over)\s*$/i.exec(s); return q ? [+q[1], 1 / 0] : /^\s*\d{1,3}\s*$/.test(s) ? [+s, +s] : null; };
  E.pyramid = e => {
    const v = x => fin(x) && x >= 0 && x <= 1e10 ? x : null, rows = arr(e.rows).slice(0, 130).filter(Array.isArray).map(r => [String(r[0] ?? '').slice(0, 24), v(r[1]), v(r[2])]), m = rows.reduce((s, r) => s + (r[1] || 0), 0), f = rows.reduce((s, r) => s + (r[2] || 0), 0), tot = m + f, A = rows.map(r => E.age(r[0])), g = [0, 0, 0]; let ok = tot > 0 && rows.every(r => r[1] !== null && r[2] !== null);
    rows.forEach((r, i) => { const a = A[i]; if (!a) { ok = false; return; } const k = a[1] <= 14 ? 0 : a[0] >= 15 && a[1] <= 64 ? 1 : a[0] >= 65 ? 2 : -1; if (k < 0) ok = false; else g[k] += (r[1] || 0) + (r[2] || 0); });
    return { rows, m, f, tot, share: ok ? g.map(x => x / tot * 100) : null, dep: ok && g[1] ? (g[0] + g[2]) / g[1] * 100 : null, max: Math.max(0, ...rows.flatMap(r => [r[1] || 0, r[2] || 0])) };
  };
  E.people = v => v >= 1e6 ? E.num(v / 1e6, v >= 1e8 ? 0 : 1) + (en() ? ' million' : ' mln') : v >= 1e4 ? E.num(v / 1e3, 0) + (en() ? ' thousand' : ' tys.') : E.num(v, Number.isInteger(v) ? 0 : 1);
  E.nice = v => { if (!(v > 0)) return 1; const e = 10 ** Math.floor(Math.log10(v) + 1e-12); for (const m of [1, 2, 5, 10]) if (m * e >= v * (1 - 1e-9)) return m * e; return 10 * e; };
  /* ONZ, World Population Prospects 2024 (CC BY 3.0 IGO), rok 2024, wariant średni; odczyt w grudniu 2026 przez https://www.populationpyramid.net/api/pp/616/2024/?csv=true (Nigeria 566, Japonia 392).
     share: udział grup 0–14 i 65+ podany na stronach populationpyramid.net, użyty w teście. */
  const UN = 'ONZ, World Population Prospects 2024 (CC BY 3.0 IGO), za populationpyramid.net|UN, World Population Prospects 2024 (CC BY 3.0 IGO), via populationpyramid.net', P = (n, m, f, share) => ({ n, src: UN, rows: E.AGES.map((a, i) => [a, m[i], f[i]]), share });
  E.COUNTRIES = {
    polska: P('Polska 2024|Poland 2024', [865167, 1001312, 1063895, 1026005, 929367, 1107138, 1338207, 1561791, 1662335, 1512769, 1266823, 1080532, 1119932, 1139767, 929574, 555194, 266750, 169159, 62309, 12697, 1180], [816856, 948557, 1010241, 976033, 889011, 1060256, 1282339, 1509743, 1618255, 1490924, 1274744, 1124568, 1239289, 1383448, 1260091, 851194, 507118, 393513, 179307, 45443, 6359], [14.8, 20.1]),
    nigeria: P('Nigeria 2024|Nigeria 2024', [17124785, 16125159, 15152791, 13280320, 11130512, 9017930, 7538669, 6415363, 5608713, 4630435, 3531761, 2703817, 2046329, 1476034, 961962, 566305, 264848, 82397, 14369, 1218, 49], [16704305, 15675357, 14648403, 12786667, 10731427, 8715678, 7304101, 6256760, 5475974, 4548940, 3525540, 2751296, 2154828, 1601161, 1073053, 629688, 299181, 100226, 20622, 2352, 142], [41, 3]),
    japonia: P('Japonia 2024|Japan 2024', [2055581, 2467140, 2741601, 2905586, 3123806, 3112116, 3105947, 3403799, 3770818, 4461369, 4975377, 4226205, 3816980, 3611321, 3946723, 3756507, 2634814, 1491180, 613916, 133604, 17162], [1957753, 2339476, 2590970, 2747227, 2969008, 2991052, 2985897, 3288952, 3693873, 4392177, 4889269, 4118071, 3768372, 3698376, 4293059, 4473210, 3586305, 2519061, 1479586, 495871, 103910], [11.4, 29.8])
  };

  /* ---------- miasta: [nazwa, szerokość, długość, stolica] ---------- */
  /* Współrzędne z pl.wikipedia.org (API prop=coordinates, grudzień 2026). */
  E.PLACES = {
    poland: [['Warszawa|Warsaw', 52.2297, 21.0117, 1], ['Kraków|Kraków', 50.0617, 19.9375], ['Łódź|Łódź', 51.7594, 19.4586], ['Wrocław|Wrocław', 51.1078, 17.0386], ['Poznań|Poznań', 52.4108, 16.9383], ['Gdańsk|Gdańsk', 54.3519, 18.6464], ['Szczecin|Szczecin', 53.425, 14.5508], ['Bydgoszcz|Bydgoszcz', 53.1242, 18.0025], ['Lublin|Lublin', 51.2511, 22.575], ['Białystok|Białystok', 53.1322, 23.1686], ['Katowice|Katowice', 50.2644, 19.0236], ['Rzeszów|Rzeszów', 50.0411, 21.9992], ['Olsztyn|Olsztyn', 53.7764, 20.4878], ['Kielce|Kielce', 50.8717, 20.6314]],
    europe: [['Warszawa|Warsaw', 52.2297, 21.0117, 1], ['Berlin|Berlin', 52.5186, 13.3917, 1], ['Paryż|Paris', 48.8667, 2.35, 1], ['Londyn|London', 51.5, -.1167, 1], ['Madryt|Madrid', 40.4178, -3.6947, 1], ['Lizbona|Lisbon', 38.7, -9.1833, 1], ['Rzym|Rome', 41.8833, 12.4833, 1], ['Ateny|Athens', 38, 23.7167, 1], ['Oslo|Oslo', 59.913, 10.738, 1], ['Sztokholm|Stockholm', 59.3333, 18.05, 1], ['Kijów|Kyiv', 50.45, 30.5, 1], ['Bukareszt|Bucharest', 44.4167, 26.1, 1], ['Dublin|Dublin', 53.3333, -6.25, 1], ['Reykjavik|Reykjavik', 64.1333, -21.9333, 1]],
    world: [['Warszawa|Warsaw', 52.2297, 21.0117, 1], ['Kair|Cairo', 30.05, 31.2333, 1], ['Nairobi|Nairobi', -1.2667, 36.8, 1], ['Pekin|Beijing', 39.9167, 116.3833, 1], ['Tokio|Tokyo', 35.6894, 139.6917, 1], ['Singapur|Singapore', 1.3, 103.8, 1], ['Meksyk|Mexico City', 19.4194, -99.1456, 1], ['Nowy Jork|New York', 40.7167, -74], ['Rio de Janeiro|Rio de Janeiro', -22.9083, -43.1964], ['Kapsztad|Cape Town', -33.9253, 18.4239], ['Sydney|Sydney', -33.8667, 151.2]]
  };
})(typeof window !== 'undefined' ? window : globalThis);
