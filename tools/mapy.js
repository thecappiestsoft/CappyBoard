#!/usr/bin/env node
/* Kontury map z lokalnych plików GeoJSON Natural Earth → geografia/kontury.js. Skrypt niczego nie pobiera.
   Użycie: node tools/mapy.js <folder z plikami> [plik wynikowy]
   Pliki (domena publiczna, https://github.com/nvkelso/natural-earth-vector, folder geojson): ne_10m_admin_0_countries_pol, ne_50m_rivers_lake_centerlines, ne_50m_lakes, każdy z końcówką .geojson albo .json.
   Granice są takie jak w polskim ujęciu Natural Earth (np. Krym należy do Ukrainy), z poprawkami opisanymi niżej przy HOLES i SAHARA. Ląd powstaje z połączenia państw. © 2026 CappySoft.pl, licencja MIT */
'use strict';
const fs = require('fs'), path = require('path'); if (!globalThis.KB || !globalThis.KB.uid) require('../js/core.js'); if (!globalThis.KB.mapa) require('../js/mod/mapa.js'); const M = globalThis.KB.mapa;
const STATES = 'ne_10m_admin_0_countries_pol', FILES = [STATES, 'ne_50m_rivers_lake_centerlines', 'ne_50m_lakes'];
/* k: mnożnik zapisu; tol: upraszczanie w stopniach; min: najmniejszy zachowany pierścień (przekątna w stopniach); rank: najmniej ważna rzeka i jezioro (scalerank) */
const MAPS = [
  { id: 'swiat', view: 'world', pl: 'świat', en: 'the world', k: 100, tol: .08, min: .7, rank: 3 },
  { id: 'europa', view: 'europe', pl: 'Europa', en: 'Europe', k: 100, tol: .02, min: .15, rank: 6 },
  { id: 'polska', view: 'poland', pl: 'Polska', en: 'Poland', k: 1000, tol: .002, min: .01, rank: 99 }
];
const CREDIT = 'Kontury: Natural Earth (domena publiczna), granice w polskim ujęciu ze zmianami.|Outlines: Natural Earth (public domain), borders in the Polish view, adapted.';

/* Przycięcie pierścienia do prostokąta [x0, y0, x1, y1] (Sutherland–Hodgman). */
const clipRing = (R, [x0, y0, x1, y1]) => { let P = R; for (const [i, v, s] of [[0, x0, 1], [0, x1, -1], [1, y0, 1], [1, y1, -1]]) { const out = [], ins = p => s * (p[i] - v) >= 0; for (let j = 0; j < P.length; j++) { const a = P[(j + P.length - 1) % P.length], b = P[j]; if (ins(a) !== ins(b)) { const t = (v - a[i]) / (b[i] - a[i]); out.push(i ? [a[0] + (b[0] - a[0]) * t, v] : [v, a[1] + (b[1] - a[1]) * t]); } if (ins(b)) out.push(b); } P = out; if (!P.length) break; } return P; };
/* Przycięcie linii: może się rozpaść na kilka kawałków (Liang–Barsky dla każdego odcinka). */
const clipLine = (L, [x0, y0, x1, y1]) => { const out = []; let cur = []; for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], dx = L[i][0] - a, dy = L[i][1] - b; let t0 = 0, t1 = 1, ok = true; for (const [p, q] of [[-dx, a - x0], [dx, x1 - a], [-dy, b - y0], [dy, y1 - b]]) { if (p === 0) { if (q < 0) ok = false; } else { const r = q / p; if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r); } } if (!ok || t0 > t1) { if (cur.length) out.push(cur); cur = []; continue; } if (t0 > 0 && cur.length) { out.push(cur); cur = []; } if (!cur.length) cur.push([a + dx * t0, b + dy * t0]); cur.push([a + dx * t1, b + dy * t1]); if (t1 < 1) { out.push(cur); cur = []; } } if (cur.length) out.push(cur); return out.filter(p => p.length > 1); };
/* Douglas–Peucker w stopniach, z długością geograficzną ściśniętą według szerokości. */
const simplify = (P, tol) => { const n = P.length; if (n < 3) return P; const f = Math.max(.1, Math.cos(P.reduce((s, p) => s + p[1], 0) / n * Math.PI / 180)), keep = new Uint8Array(n), st = [[0, n - 1]]; keep[0] = keep[n - 1] = 1; while (st.length) { const [a, b] = st.pop(); let m = tol, k = -1; for (let i = a + 1; i < b; i++) { const d = KB.segDist(P[i][0] * f, P[i][1], P[a][0] * f, P[a][1], P[b][0] * f, P[b][1]); if (d > m) { m = d; k = i; } } if (k > 0) { keep[k] = 1; st.push([a, k], [k, b]); } } return P.filter((_, i) => keep[i]); };
const KB = globalThis.KB, open = R => R.length > 1 && R[0][0] === R[R.length - 1][0] && R[0][1] === R[R.length - 1][1] ? R.slice(0, -1) : R;
/* Zamknięty pierścień trzeba uprościć w dwóch połowach, bo jego początek i koniec to ten sam punkt. */
const simpleRing = (R, tol) => { if (R.length < 5) return R; let far = 1, bd = -1; R.forEach((p, i) => { const d = Math.hypot(p[0] - R[0][0], p[1] - R[0][1]); if (d > bd) { bd = d; far = i; } }); const a = simplify(R.slice(0, far + 1), tol), b = simplify([...R.slice(far), R[0]], tol); const o = [...a, ...b.slice(1, -1)]; return o.length > 2 ? o : R; };
const diag = R => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of R) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } return Math.hypot(c - a, d - b); };
const prop = (f, ...names) => { const p = f.properties || {}; for (const n of names) for (const k of [n, n.toUpperCase(), n.toLowerCase()]) if (typeof p[k] === 'string' && p[k].trim() && p[k] !== '-99') return p[k].trim(); return ''; }, rank = f => { const p = f.properties || {}, v = p.scalerank ?? p.SCALERANK; return typeof v === 'number' ? v : 0; };
const polys = g => !g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : g.type === 'GeometryCollection' ? g.geometries.flatMap(polys) : [], lines = g => !g ? [] : g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : g.type === 'GeometryCollection' ? g.geometries.flatMap(lines) : [], xy = L => L.map(p => [p[0], p[1]]);

/* Miejsca, których polski plik nie przypisuje nikomu (dziury w lądzie). Punkt wskazuje dziurę; to: kod państwa, do którego ją dołączyć, albo nowy obszar sporny. */
const HOLES = [
  { at: [35.75, 33.05], to: 'SYR' }, // Wzgórza Golan: według ONZ i Polski terytorium Syrii
  { at: [28.4, 9.6], c: 'XAB', pl: 'Abyei (obszar sporny)', en: 'Abyei (disputed)' },
  { at: [35.3, 4.9], c: 'XIL', pl: 'Trójkąt Ilemi (obszar sporny)', en: 'Ilemi Triangle (disputed)' },
  { at: [-73.3, -49.5], c: 'XPI', pl: 'Lądolód Patagoński (granica nieustalona)', en: 'Patagonian Ice Field (border not settled)' }
];
/* Polski plik włącza Saharę Zachodnią do Maroka. Według ONZ to terytorium o nieustalonym statusie, więc jest osobnym obszarem na południe od równoleżnika 27°40′N. */
const SAHARA = { from: 'MAR', lat: 27 + 2 / 3, c: 'SAH', pl: 'Sahara Zachodnia (obszar sporny)', en: 'Western Sahara (disputed)' };
/* Nazwy zwyczajowe zamiast urzędowych z danych. */
const NAMES = { CHN: ['Chiny', 'China'], TWN: ['Tajwan', 'Taiwan'], ZAF: ['Republika Południowej Afryki', 'South Africa'], USG: ['Guantanamo (baza USA)', 'Guantanamo Bay (US base)'], BRI: ['Isla Brasilera (obszar sporny)', 'Brasilera Island (disputed)'], BRT: ['Bir Tawil (ziemia niczyja)', 'Bir Tawil (unclaimed)'], WSB: ['Akrotiri (baza brytyjska)', 'Akrotiri (British base)'], ESB: ['Dhekelia (baza brytyjska)', 'Dhekelia (British base)'] };
const inside = (R, x, y) => { let s = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if (R[i][1] > y !== R[j][1] > y && x < (R[j][0] - R[i][0]) * (y - R[i][1]) / (R[j][1] - R[i][1]) + R[i][0]) s = !s; return s; };
/* Zewnętrzne brzegi zbioru obszarów: krawędzie należące tylko do jednego z nich, złączone w pierścienie. */
const outline = P => { const E = new Map(), at = new Map(), out = []; for (const p of P) for (const r of p) for (let i = 1; i < r.length; i++) { const a = r[i - 1].join(), b = r[i].join(), k = a < b ? a + ' ' + b : b + ' ' + a; if (a !== b) E.has(k) ? E.delete(k) : E.set(k, [a, b]); } for (const [k, [a, b]] of E) for (const q of [a, b]) at.has(q) ? at.get(q).push(k) : at.set(q, [k]); for (const [k0, [s, t]] of E) { E.delete(k0); const r = [s, t]; let c = t; while (c !== s) { const k = at.get(c).find(q => E.has(q)); if (!k) break; const [a, b] = E.get(k); E.delete(k); c = a === c ? b : a; r.push(c); } if (r.length > 3) out.push(r.map(q => q.split(',').map(Number))); } return out; };
/* Państwa po poprawkach i ląd złożony z ich obrysów. */
function prepare(list) {
  let S = list.map(f => { const c = prop(f, 'ADM0_A3', 'ISO_A3'), n = NAMES[c]; return { c, pl: n ? n[0] : prop(f, 'NAME_PL', 'NAME'), en: n ? n[1] : prop(f, 'NAME_EN', 'NAME'), polys: polys(f.geometry).map(p => p.map(xy)) }; });
  const rings = outline(S.flatMap(s => s.polys)), land = rings.filter(r => { const h = HOLES.find(q => inside(r, ...q.at) && diag(r) < 5 && !S.some(s => s.polys.some(p => p.reduce((v, x) => v !== inside(x, ...q.at), false)))); if (!h) return true; const t = S.find(s => s.c === h.to); if (h.to && !t) return true; if (t) t.polys = [...t.polys, [r]]; else S.push({ c: h.c, pl: h.pl, en: h.en, polys: [[r]] }); return false; });
  const m = S.find(s => s.c === SAHARA.from); if (m) { const cut = b => m.polys.map(p => p.map(r => clipRing(open(r), b)).filter(r => r.length > 2)).filter(p => p.length), south = cut([-180, -90, 180, SAHARA.lat]); if (south.length) { S.push({ c: SAHARA.c, pl: SAHARA.pl, en: SAHARA.en, polys: south }); m.polys = cut([-180, SAHARA.lat, 180, 90]); } }
  S = S.map(s => s.polys.length === 1 || !HOLES.some(h => h.to === s.c) ? s : { ...s, polys: outline(s.polys).map(r => [r]) }); return { S, land };
}

/* build({ ne_10m_admin_0_countries_pol: GeoJSON, … }) → tablica wpisów do kontury.js */
function build(src) {
  const feats = n => (src[n] && src[n].features || []).filter(f => f && f.geometry);
  const { S, land } = prepare(feats(STATES));
  return MAPS.map(c => {
    const e = M.extent(c.view), m = c.view === 'poland' ? .3 : 2, box = c.view === 'world' ? [-180, -90, 180, 90] : [Math.max(-180, e[0] - m), Math.max(-90, e[1] - m), Math.min(180, e[2] + m), Math.min(90, e[3] + m)];
    const pack = (rings, always) => rings.map(r => simpleRing(clipRing(open(r), box), c.tol)).filter(r => r.length > 2).sort((a, b) => diag(b) - diag(a)).filter((r, i) => diag(r) >= c.min || always && !i).map(r => M.encode(r, c.k));
    const areas = [{ l: 'land', p: pack(land) }, ...S.map(s => ({ l: 'state', pl: s.pl, en: s.en, c: s.c, p: pack(s.polys.flat(), true) })), ...feats('ne_50m_lakes').filter(f => rank(f) <= c.rank).map(f => ({ l: 'lake', pl: prop(f, 'NAME_PL', 'NAME'), en: prop(f, 'NAME_EN', 'NAME'), p: pack(polys(f.geometry).flat().map(xy)) }))].filter(a => a.p.length);
    const rivers = feats('ne_50m_rivers_lake_centerlines').filter(f => rank(f) <= c.rank).map(f => ({ l: 'river', pl: prop(f, 'name_pl', 'name'), en: prop(f, 'name_en', 'name'), p: lines(f.geometry).flatMap(q => clipLine(xy(q), box)).map(q => M.encode(simplify(q, c.tol), c.k)) })).filter(a => a.p.length);
    return { id: c.id, view: c.view, pl: c.pl, en: c.en, credit: CREDIT, k: c.k, areas, lines: rivers };
  }).filter(k => k.areas.length || k.lines.length);
}
const text = K => `/* CappyBoard Geografia – kontury map. Plik utworzony przez tools/mapy.js z danych Natural Earth (domena publiczna, naturalearthdata.com). Nie zmieniaj ręcznie.
   Opis zapisu: tools/mapy.js i KB.mapa.decode w js/mod/mapa.js. */
(typeof window !== 'undefined' ? window : globalThis).KapiKontury = [\n${K.map(k => { const { areas, lines, ...r } = k, l = a => a.map(o => JSON.stringify(o)).join(',\n'); return `${JSON.stringify(r).slice(0, -1)},"areas":[\n${l(areas)}],"lines":[\n${l(lines)}]}`; }).join(',\n')}\n];\n`.replace(/\u2028|\u2029/g, ' ');
module.exports = { build, text, clipRing, clipLine, simplify, outline, FILES };
if (require.main === module) {
  const dir = process.argv[2], out = process.argv[3] || path.join(__dirname, '../geografia/kontury.js'); if (!dir) { console.error('Użycie: node tools/mapy.js <folder z plikami GeoJSON> [plik wynikowy]'); process.exit(1); }
  const src = {}, miss = []; for (const n of FILES) { const f = ['.geojson', '.json'].map(x => path.join(dir, n + x)).find(fs.existsSync); if (!f) { miss.push(n + '.geojson'); continue; } try { src[n] = JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\ufeff/, '')); if (!Array.isArray(src[n].features)) throw Error('brak listy features'); } catch (e) { console.error(`${f}: to nie jest poprawny GeoJSON (${e.message})`); process.exit(1); } }
  if (miss.length) { console.error(`Brakuje plików w ${dir}: ${miss.join(', ')}. Pobierz je z github.com/nvkelso/natural-earth-vector (folder geojson).`); process.exit(1); }
  const K = build(src), t = text(K); fs.writeFileSync(out, t); for (const k of K) console.log(`${k.id}: obszary ${k.areas.length}, rzeki ${k.lines.length}`); console.log(`${out}: ${Math.round(t.length / 1024)} KB`);
}
