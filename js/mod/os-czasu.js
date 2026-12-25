/* CappyBoard – oś czasu i ćwiczenie z chronologią. Daty i układ działają też w Node (testy). © 2026 CappySoft.pl, licencja MIT */
(function (G) {
  'use strict';
  const KB = G.KB, T = KB.time = {}, clamp = KB.clamp;
  const lang = () => KB.lang === 'en' ? 'en' : 'pl', L = s => s.split('|')[lang() === 'en' ? 1 : 0];

  /* ---------- daty ---------- */
  /* Data to { y, m?, d? }. Rok p.n.e. jest ujemny, roku 0 nie ma: po 1 p.n.e. (−1) następuje 1 n.e. */
  const MAX = 5e9, PL_G = 'stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia'.split(' '), PL_N = 'styczeń luty marzec kwiecień maj czerwiec lipiec sierpień wrzesień październik listopad grudzień'.split(' '), EN_N = 'January February March April May June July August September October November December'.split(' '), PL_S = 'sty lut mar kwi maj cze lip sie wrz paź lis gru'.split(' ');
  const astro = T.astro = y => y > 0 ? y : y + 1, hist = T.hist = a => a > 0 ? a : a - 1;
  /* Do 1582 r. kalendarz juliański, później gregoriański. */
  const leap = T.leap = y => { const a = astro(y), m = n => ((a % n) + n) % n === 0; return y <= 1582 ? m(4) : m(4) && !m(100) || m(400); };
  const mlen = (y, m) => m === 2 ? leap(y) ? 29 : 28 : [4, 6, 9, 11].includes(m) ? 30 : 31, ylen = y => leap(y) ? 366 : 365;
  T.valid = d => !!d && typeof d === 'object' && Number.isInteger(d.y) && d.y !== 0 && Math.abs(d.y) <= MAX && (d.m == null ? d.d == null : Number.isInteger(d.m) && d.m >= 1 && d.m <= 12 && (d.d == null || Number.isInteger(d.d) && d.d >= 1 && d.d <= mlen(d.y, d.m)));
  /* Początek i koniec daty na osi (w latach); koniec uwzględnia dokładność: rok, miesiąc albo dzień. */
  const doy = (y, m, d) => { let n = d - 1; for (let i = 1; i < m; i++) n += mlen(y, i); return n; };
  T.start = d => astro(d.y) + (d.m ? doy(d.y, d.m, d.d || 1) / ylen(d.y) : 0);
  T.end = d => !d.m ? astro(d.y) + 1 : astro(d.y) + (d.d ? doy(d.y, d.m, d.d) + 1 : doy(d.y, d.m, 1) + mlen(d.y, d.m)) / ylen(d.y);
  T.fromT = t => { const a = Math.floor(t + 1e-9), y = hist(a); let n = Math.floor((t - a) * ylen(y) + 1e-4), m = 1; n = Math.max(0, n); while (m < 12 && n >= mlen(y, m)) n -= mlen(y, m++); return { y, m, d: Math.min(n + 1, mlen(y, m)) }; };
  /* Czyta: 966 · 753 p.n.e. · -753 · 15.07.1410 · 07.1410 · 1410-07-15 · 15 lipca 1410 · July 1410. Zwraca datę albo null. */
  T.parse = s => {
    s = String(s ?? '').toLowerCase().replace(/[\u00a0\u202f]/g, ' ').replace(/[−–]/g, '-').trim(); let bc = false;
    s = s.replace(/\s*(p\.?\s?n\.?\s?e\.?|przed nasz[ąa] er[ąa]|b\.?\s?c\.?(\s?e\.?)?)$/, () => { bc = true; return ''; }).replace(/\s*(n\.?\s?e\.?|a\.?d\.?|c\.?e\.?)$/, '').replace(/(\d)\s*(r\.?|roku?)$/, '$1').trim();
    if (/^-\s*\d/.test(s)) { bc = true; s = s.slice(1).trim(); }
    let q, o = null; const mon = w => { for (const A of [PL_G, PL_N, EN_N]) { const i = A.findIndex(n => n.toLowerCase() === w); if (i >= 0) return i + 1; } const i = PL_S.indexOf(w), j = EN_N.findIndex(n => n.slice(0, 3).toLowerCase() === w); return i >= 0 ? i + 1 : j + 1; };
    if (q = /^(\d{3,})-(\d{1,2})(?:-(\d{1,2}))?$/.exec(s)) o = { y: +q[1], m: +q[2], ...(q[3] && { d: +q[3] }) };
    else if (q = /^(\d{1,2})[./]\s*(\d{1,2})[./]\s*(\d+)$/.exec(s)) o = { y: +q[3], m: +q[2], d: +q[1] };
    else if (q = /^(\d{1,2})[./]\s*(\d+)$/.exec(s)) o = { y: +q[2], m: +q[1] };
    else if (q = /^(?:(\d{1,2})\s+)?(\p{L}+)\.?\s+(\d+)$/u.exec(s)) o = { y: +q[3], m: mon(q[2]), ...(q[1] && { d: +q[1] }) };
    else if (q = /^(\p{L}+)\s+(\d{1,2}),\s*(\d+)$/u.exec(s)) o = { y: +q[3], m: mon(q[1]), d: +q[2] };
    else if (/^\d+$/.test(s) || /^\d{1,3}( \d{3})+$/.test(s)) o = { y: +s.replace(/ /g, '') };
    if (!o) return null; if (bc) o.y = -o.y; return T.valid(o) ? o : null;
  };
  const yr = y => { const s = String(Math.abs(y)); return s.length > 4 ? s.replace(/\B(?=(\d{3})+$)/g, '\u00a0') : s; };
  const ERA = { pl: ['p.n.e.', 'n.e.'], en: ['BC', 'AD'] }, era = (y, ce, l) => y < 0 ? '\u00a0' + ERA[l][0] : ce ? '\u00a0' + ERA[l][1] : '';
  const noEra = (d, l) => !d.m ? yr(d.y) : d.d ? `${d.d} ${(l === 'en' ? EN_N : PL_G)[d.m - 1]} ${yr(d.y)}` : `${(l === 'en' ? EN_N : PL_N)[d.m - 1]} ${yr(d.y)}`;
  /* ce: dopisuj „n.e.”, gdy na osi są też lata p.n.e. */
  T.format = (d, l = lang(), ce) => noEra(d, l) + era(d.y, ce, l);
  T.formatRange = (a, b, l = lang(), ce) => !b ? T.format(a, l, ce) : a.y < 0 === b.y < 0 ? !a.m && !b.m ? `${yr(a.y)}–${yr(b.y)}${era(b.y, ce, l)}` : `${noEra(a, l)} – ${T.format(b, l, ce)}` : `${T.format(a, l, true)} – ${T.format(b, l, true)}`;
  /* Zapis do pola formularza, który T.parse odczyta z powrotem. */
  T.input = (d, l = lang()) => { if (!d) return ''; const p = n => String(n).padStart(2, '0'); return (d.d ? p(d.d) + '.' : '') + (d.m ? p(d.m) + '.' : '') + Math.abs(d.y) + (d.y < 0 ? ' ' + ERA[l][0] : ''); };
  T.century = y => { const n = Math.ceil(Math.abs(y) / 100), r = Math.abs(y) - (n - 1) * 100; return { n: y < 0 ? -n : n, half: y < 0 ? r > 50 ? 1 : 2 : r <= 50 ? 1 : 2 }; };
  T.roman = n => { let s = ''; for (const [v, r] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { s += r; n -= v; } return s; };
  const ord = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  T.centuryName = (n, l = lang(), short) => (l === 'en' ? ord(Math.abs(n)) + (short ? ' c.' : ' century') : T.roman(Math.abs(n)) + (short ? ' w.' : ' wiek')) + (n < 0 ? '\u00a0' + ERA[l][0] : '');

  /* ---------- podziałka ---------- */
  /* Zwraca [{ t, s }]: położenie i podpis. width(s) mierzy napis, px to szerokość zakresu na ekranie. */
  T.ticks = (t0, t1, px, width, l = lang(), ce) => {
    const per = px / (t1 - t0), out = [], put = d => { const t = T.start(d); if (t >= t0 - 1e-9 && t <= t1 + 1e-9) out.push({ t, d }); };
    const sample = d => width(T.format(d, l, ce)) + 18, far = Math.abs(t0) > Math.abs(t1) ? t0 : t1, Y = hist(Math.floor(far)) || 1, wY = sample({ y: Math.min(Y, hist(Math.floor(t0))) < 0 ? -Math.abs(Y) : Y }), short = d => `${d.d ? d.d + ' ' : ''}${l === 'en' ? EN_N[d.m - 1].slice(0, 3) : PL_S[d.m - 1]} ${yr(d.y)}${era(d.y, ce, l)}`;
    if (per / 2 < wY) {
      let st = 1; for (let k = 0; st * per < wY && k < 40; k++) st = [1, 2, 5][k % 3] * 10 ** Math.floor(k / 3);
      const lo = Math.floor(hist(Math.floor(t0)) / st) * st; for (let y = lo, n = 0; n < 400 && y <= hist(Math.floor(t1)) + st; y += st, n++) { if (y === 0) { if (st > 1) put({ y: 1 }); continue; } if (y === 1 && st > 1) continue; put({ y }); }
      return out.map(o => ({ t: o.t, s: T.format(o.d, l, ce) }));
    }
    const wM = width(short({ y: Y, m: 9 })) + 18, wD = width(short({ y: Y, m: 9, d: 28 })) + 18, y0 = Math.floor(t0), y1 = Math.floor(t1), ms = [1, 2, 3, 6].find(n => n * per / 12 >= wM) || 6, ds = [1, 2, 5, 10, 15].find(n => n * per / 366 >= wD);
    for (let a = y0; a <= y1; a++) for (let m = 1; m <= 12; m += ds ? 1 : ms) { const y = hist(a); if (!ds) { put({ y, m }); continue; } for (let d = 1; d <= mlen(y, m); d += ds) if (d === 1 || mlen(y, m) - d >= ds - 1) put({ y, m, d }); }
    return out.map(o => ({ t: o.t, s: !ds && o.d.m === 1 ? T.format({ y: o.d.y }, l, ce) : short(o.d) }));
  };

  /* ---------- dane elementu ---------- */
  const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '', arr = v => Array.isArray(v) ? v : [], obj = v => v && typeof v === 'object' ? v : {};
  const pickD = d => T.valid(d) ? { y: d.y, ...(d.m && { m: d.m }), ...(d.d && { d: d.d }) } : null;
  /* Wydarzenie: { id, t: tytuł, a: data, b?: koniec, c?: kategoria, desc?, img? }. Złe wpisy są pomijane. */
  T.clean = e => {
    const cats = arr(e.cats).slice(0, 8).map(c => ({ id: str(obj(c).id, 40), name: str(obj(c).name, 80), color: KB.INKS[obj(c).color] ? c.color : 'ink' })).filter(c => c.id), ev = [];
    for (const q of arr(e.ev).slice(0, 200)) { const v = obj(q), a = pickD(v.a); if (!a) continue; const b = pickD(v.b), o = { id: str(v.id, 40), t: str(v.t, 300), a, desc: str(v.desc, 600), img: str(v.img, 80), c: str(v.c, 40) }; if (b && T.end(b) > T.start(a)) o.b = b; ev.push(o); }
    const view = arr(e.view), okv = view.length === 2 && view.every(n => typeof n === 'number' && isFinite(n) && Math.abs(n) <= MAX + 10) && view[1] - view[0] >= .005;
    return { title: str(e.title, 200), ev, cats, view: okv ? view : null, len: clamp(typeof e.len === 'number' && isFinite(e.len) ? e.len : 1160, 500, 6000), cent: e.cent === true, hide: e.hide === true };
  };
  T.range = ev => { if (!ev.length) return [1901, 2001]; let a = 1 / 0, b = -1 / 0; for (const v of ev) { a = Math.min(a, T.start(v.a)); b = Math.max(b, v.b ? T.end(v.b) : T.start(v.a)); } const p = b - a || (ev[0].a.d ? .1 : ev[0].a.m ? 1 : 10); return b - a ? [a - p * .02, b + p * .02] : [a - p / 2, b + p / 2]; };

  /* ---------- układ osi ---------- */
  const BW = 236, PL = 14, F1 = 20, F2 = 18, BAR = 14, IMG = 96, lh = s => s * 1.25;
  const txt = (s, size, bold, w) => s ? KB.layout({ text: s, size, bold }, w) : [], wid = (s, size, bold) => KB.measure(s, { size, bold });
  /* Podpisy punktów to chorągiewki stawiane od prawej: pionowa kreska wcześniejszego wydarzenia nigdy nie przecina późniejszych podpisów. */
  T.layout = (e, l = lang()) => {
    const o = T.clean(e), W = o.len, end = W - BW - 20, [t0, t1] = o.view || T.range(o.ev), X = t => PL + (t - t0) / (t1 - t0) * (end - PL), ce = t0 < 1 || o.ev.some(v => v.a.y < 0);
    const seen = o.ev.filter(v => v.b ? T.end(v.b) > t0 && T.start(v.a) < t1 : T.start(v.a) >= t0 && T.start(v.a) <= t1), used = o.cats.filter(c => o.ev.some(v => v.c === c.id)), cat = v => { const i = o.cats.findIndex(c => c.id === v.c); return i < 0 ? { color: 'ink', mark: 0 } : { color: o.cats[i].color, mark: i }; };
    const body = (v, w) => { const date = o.hide ? '?' : T.formatRange(v.a, v.b, l, ce), D = txt(date, F2, false, w), H = txt(v.t, F1, true, w), S = txt(v.desc, F2, false, w); return { D, H, S, w: Math.max(v.img ? 150 : 0, ...D.map(s => wid(s, F2)), ...H.map(s => wid(s, F1, true)), ...S.map(s => wid(s, F2))), h: (v.img ? IMG + 6 : 0) + (D.length + S.length) * lh(F2) + H.length * lh(F1) }; };
    /* najmniejsze odsunięcie od osi, przy którym ramka nie nachodzi na już ustawione */
    const free = (set, x, w, h, from) => { for (const off of [from, ...set.map(q => q.off + q.h + 12)].filter(q => q >= from).sort((a, b) => a - b)) if (!set.some(q => x < q.x + q.w + 14 && q.x < x + w + 14 && off < q.off + q.h + 12 && q.off < off + h + 12)) return off; return from; };
    const pts = [], bars = [];
    for (const v of seen.filter(v => !v.b).map((v, i) => ({ v, i, x: X(T.start(v.a)) })).sort((a, b) => b.x - a.x || b.i - a.i)) { const b = body(v.v, BW - 10), w = b.w + 10; pts.push({ ...b, w, x: v.x, v: v.v, ...cat(v.v), off: Math.max(20, ...pts.filter(q => q.x < v.x + w + 14).map(q => q.off + q.h + 12)) }); }
    for (const v of seen.filter(v => v.b).sort((a, b) => T.start(a.a) - T.start(b.a) || T.end(b.b) - T.end(a.b))) { const x = Math.max(PL, X(T.start(v.a))), x2 = Math.min(end, X(T.end(v.b))), bw = Math.max(6, x2 - x), b = body(v, Math.max(BW - 10, Math.min(bw, 420))), w = Math.max(b.w, bw), h = b.h + BAR + 4; bars.push({ ...b, w, h, x, bw, v, ...cat(v), cutL: T.start(v.a) < t0 - 1e-9, cutR: T.end(v.b) > t1 + 1e-9, off: free(bars, x, w, h, o.cent ? 76 : 46) }); }
    const before = o.ev.filter(v => T.start(v.a) < t0 && (v.b ? T.end(v.b) <= t0 : true)).length, after = o.ev.length - seen.length - before, tw = txt(o.title, 26, true, W - (before || after ? 340 : 20)), head = tw.length || before || after ? Math.max(1, tw.length) * lh(26) + 10 : 0, up = Math.max(30, ...pts.map(p => p.off + p.h)) + 6, axis = head + up, down = Math.max(o.cent ? 66 : 40, ...bars.map(b => b.off + b.h));
    let lx = PL, ly = axis + down + 14; const legend = used.map(c => { const n = c.name || '–', w = wid(n, F2) + 46; if (lx > PL && lx + w > W) { lx = PL; ly += 28; } const q = { x: lx, y: ly + 12, name: n, color: c.color, mark: o.cats.indexOf(c) }; lx += w; return q; });
    let ticks = [], cent = null, era0 = null;
    /* Wieki: pełny podpis, a gdy ciasno, sama liczba (co któryś wiek) i osobny znak granicy er. */
    if (o.cent && t1 - t0 <= 40000) { const c0 = Math.floor((t0 - 1) / 100), c1 = Math.floor((t1 - 1.0001) / 100), num = c => c >= 0 ? c + 1 : c, cw = X(101) - X(1), all = Array.from({ length: c1 - c0 + 1 }, (_, i) => c0 + i), big = Math.max(...all.map(c => wid(T.centuryName(num(c), l, true), F2, true))) + 8 <= cw || all.length < 3, st = big ? 1 : Math.ceil((Math.max(...all.map(c => wid(T.roman(Math.abs(num(c))), F2, true))) + 8) / cw); cent = all.map(c => { const a = Math.max(PL, X(1 + c * 100)), b = Math.min(end, X(101 + c * 100)), n = big ? T.centuryName(num(c), l, true) : T.roman(Math.abs(num(c))); return { x: a, w: b - a, s: (Math.abs(num(c)) % st === 0) && wid(n, F2, true) <= (b - a) * st - 4 && (st > 1 || b - a > 0) ? n : '', odd: Math.abs(c) % 2 }; }); if (!big) era0 = c0 < 0 && c1 >= 0 ? { x: X(1), a: '← ' + ERA[l][0], b: ERA[l][1] + ' →' } : { x: PL + 4, a: '', b: `${l === 'en' ? 'centuries' : 'wieki'} ${ERA[l][c0 < 0 ? 0 : 1]}` }; }
    if (!cent) { let last = -1 / 0; ticks = T.ticks(t0, t1, end - PL, s => wid(s, F2), l, ce).map(q => ({ x: X(q.t), s: q.s, w: wid(q.s, F2) })).map(q => { const x = Math.max(q.w / 2, q.x); if (x - q.w / 2 < last + 8) return { ...q, s: '' }; last = x + q.w / 2; return { ...q, lx: x }; }); }
    return { w: W, h: Math.ceil(legend.length ? ly + 28 : axis + down + 6), axis, end, title: tw, before, after, points: pts.map(p => ({ ...p, y: axis - p.off - p.h })), bars: bars.map(b => ({ ...b, y: axis + b.off })), ticks, cent, era0, legend, t0, t1 };
  };
  T.make = (o = {}) => T.refit({ id: KB.uid(), type: 'time.line', color: 'ink', x: 0, y: 0, title: '', ev: [], cats: [], len: 1160, ...o });
  /* Po zmianie danych dopasowuje ramkę. Skala i położenie samej osi zostają. */
  T.refit = (e, old) => { const A = T.layout(e); if (!old) return { ...e, w: A.w, h: A.h }; const B = T.layout(old), k = clamp(old.w / B.w || 1, .05, 20), o = { ...e, w: A.w * k, h: A.h * k }; if (old.rot) return { ...o, x: old.x + (old.w - o.w) / 2, y: old.y + (old.h - o.h) / 2 }; return { ...o, x: old.x, y: old.y + (B.axis - A.axis) * k }; };
  T.zoom = (e, k, shift = 0) => { const A = T.layout(e), full = T.range(T.clean(e).ev), c = (A.t0 + A.t1) / 2 + shift * (A.t1 - A.t0), h = Math.max(.02, (A.t1 - A.t0) * k) / 2; if (h * 2 >= (full[1] - full[0]) * .999 && k > 1) return T.refit({ ...e, view: null }, e); let m = clamp(c, full[0], full[1]); const ev = T.clean(e).ev; /* zbliżenie nie trafia w pustą część osi */ if (k < 1 && ev.length && !ev.some(v => T.start(v.a) <= m + h && (v.b ? T.end(v.b) : T.start(v.a)) >= m - h)) m = T.start(ev.reduce((a, b) => Math.abs(T.start(b.a) - m) < Math.abs(T.start(a.a) - m) ? b : a).a); return T.refit({ ...e, view: [m - h, m + h] }, e); };

  /* ---------- chronologia ---------- */
  /* Które karty stoją dobrze: najdłuższy zgodny ciąg. Rok i dzień w tym samym roku mogą stać w dowolnej kolejności. */
  T.check = dates => {
    let best = new Map([[-1, []]]); dates.forEach((d, i) => { const n = new Map(best); for (const [m, ch] of best) { if (m >= 0 && T.end(d) <= T.start(dates[m]) + 1e-9) continue; const k = m < 0 || T.start(d) > T.start(dates[m]) ? i : m, c = [...ch, i]; if (!n.has(k) || n.get(k).length < c.length) n.set(k, c); } best = n; });
    const w = [...best.values()].reduce((a, b) => b.length > a.length ? b : a, []), s = new Set(w); return dates.map((_, i) => s.has(i));
  };
  T.shuffle = (list, bad, rnd = Math.random) => { const a = list.slice(); for (let n = 0; n < 20; n++) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } if (!bad || !bad(a)) break; } return a; };
  const CW = 220, GAP = 20;
  T.slot = (s, i) => { const c = clamp(Math.round(s.cols) || 1, 1, 10), ch = clamp(+s.ch || 120, 60, 400), n = clamp(Math.round(s.n) || 1, 1, 20), k = s.w / (c * (CW + GAP) - GAP) || 1; return { x: s.x + i % c * (CW + GAP) * k, y: s.y + 34 * k + Math.floor(i / c) * (ch + GAP) * k, w: CW * k, h: ch * k, n }; };
  /* Tworzy elementy ćwiczenia: ponumerowane pola i wymieszane karty. */
  T.exercise = (ev, o = {}) => {
    const list = T.shuffle(ev.filter(v => T.valid(v.a))).slice(0, o.max || 8), set = KB.uid(), n = list.length, cols = n > 5 ? Math.ceil(n / 2) : n, rows = Math.ceil(n / cols), ch = list.some(v => v.img) ? 170 : 120, w = cols * (CW + GAP) - GAP, F = KB.FRAME, x = F.x + (F.w - w) / 2, sh = 34 + rows * (ch + GAP), y = F.y + Math.max(20, (F.h - 2 * sh + 10) / 2);
    const slots = { id: KB.uid(), type: 'time.slots', color: 'ink', set, n, cols, ch, x, y, w, h: sh, locked: true };
    const cards = T.shuffle(list, a => n > 1 && T.check(a.map(v => v.a)).every(Boolean)).map((v, i) => ({ id: KB.uid(), type: 'time.card', color: 'ink', set, t: v.t, a: v.a, ...(v.b && { b: v.b }), ...(v.img && { img: v.img }), x: x + i % cols * (CW + GAP), y: y + sh + 24 + Math.floor(i / cols) * (ch + GAP), w: CW, h: ch })); return [slots, ...cards];
  };
  /* Kolejność kart: według pól; karty poza polami są zwracane osobno. */
  T.order = (slots, cards) => { const inn = [], out = []; for (const c of cards) { const x = c.x + c.w / 2, y = c.y + c.h / 2; let k = -1; for (let i = 0; i < clamp(Math.round(slots.n) || 1, 1, 20); i++) { const r = T.slot(slots, i); if (x >= r.x - 10 && x <= r.x + r.w + 10 && y >= r.y - 10 && y <= r.y + r.h + 10) { k = i; break; } } k < 0 ? out.push(c) : inn.push({ c, k, x }); } inn.sort((a, b) => a.k - b.k || a.x - b.x); return { inn, out }; };

  if (!KB.types || !KB.h) return;
  /* ================= przeglądarka ================= */
  const h = KB.h, btn = KB.btn, cache = new WeakMap();
  const lay = e => { let c = cache.get(e); if (!c || c.l !== KB.lang) cache.set(e, c = { l: KB.lang, A: T.layout(e) }); return c.A; };
  /* Kategorie różnią się też kształtem znacznika, nie tylko kolorem. */
  const mark = (c, i, x, y, r) => { c.beginPath(); const P = [null, [[-1, -1], [1, -1], [1, 1], [-1, 1]], [[0, -1.3], [1.3, 0], [0, 1.3], [-1.3, 0]], [[0, -1.2], [1.2, 1], [-1.2, 1]], [[0, 1.2], [1.2, -1], [-1.2, -1]], [[-.5, -1.2], [.5, -1.2], [.5, -.5], [1.2, -.5], [1.2, .5], [.5, .5], [.5, 1.2], [-.5, 1.2], [-.5, .5], [-1.2, .5], [-1.2, -.5], [-.5, -.5]], [[-1.4, -.6], [1.4, -.6], [1.4, .6], [-1.4, .6]], [[-.6, -1.4], [.6, -1.4], [.6, 1.4], [-.6, 1.4]]][i % 8]; if (!P) c.arc(x, y, r, 0, 7); else { P.forEach(([a, b], k) => k ? c.lineTo(x + a * r, y + b * r) : c.moveTo(x + a * r, y + b * r)); c.closePath(); } c.fill(); };
  const pic = (c, doc, id, x, y, w, H, mid) => { const im = KB.image(doc, id); if (!im || !im.complete || !im.naturalWidth) return; const q = KB.fitRect('contain', im.naturalWidth, im.naturalHeight, { x, y, w, h: H }); c.drawImage(im, mid ? q.x : x, q.y, q.w, q.h); };
  KB.types['time.line'] = {
    name: e => { const t = str(e.title, 60).replace(/\|/g, ' '); return `Oś czasu ${t}|Timeline ${t}`; },
    draw(c, e, env) {
      const A = lay(e), k = Math.min(Math.abs(e.w) / A.w, Math.abs(e.h) / A.h); c.scale(k, k); c.translate(-A.w / 2, -A.h / 2); const ink = KB.color(e.color, env.dark), col = n => KB.color(n === 'ink' ? e.color : n, env.dark), base = c.globalAlpha; c.textBaseline = 'middle'; c.textAlign = 'left'; c.lineCap = 'round'; c.lineJoin = 'round';
      const put = (LS, x, y, size, bold, color) => { c.font = KB.font({ size, bold }); c.fillStyle = color; for (const s of LS) { c.fillText(s, x, y + lh(size) / 2); y += lh(size); } return y; };
      put(A.title, PL, 0, 26, true, ink);
      if (A.before || A.after) { c.fillStyle = ink; c.font = KB.font({ size: F2 }); c.textAlign = 'right'; c.fillText([A.before && `← ${L('wcześniej|earlier')}: ${A.before}`, A.after && `${L('później|later')}: ${A.after} →`].filter(Boolean).join('   '), A.w - 4, 17); c.textAlign = 'left'; }
      if (A.cent) A.cent.forEach(q => { c.fillStyle = ink; c.globalAlpha = base * (q.odd ? .2 : .08); c.fillRect(q.x, A.axis + 2, q.w, 34); c.globalAlpha = base; if (q.s) { c.font = KB.font({ size: F2, bold: true }); c.textAlign = 'center'; c.fillText(q.s, q.x + q.w / 2, A.axis + 20); c.textAlign = 'left'; } });
      if (A.era0) { c.fillStyle = c.strokeStyle = ink; c.font = KB.font({ size: F2 }); c.fillText(A.era0.b, A.era0.x + 8, A.axis + 52); if (A.era0.a) { c.textAlign = 'right'; c.fillText(A.era0.a, A.era0.x - 8, A.axis + 52); c.textAlign = 'left'; c.lineWidth = 3; c.beginPath(); c.moveTo(A.era0.x, A.axis); c.lineTo(A.era0.x, A.axis + 62); c.stroke(); } }
      c.strokeStyle = c.fillStyle = ink; c.lineWidth = 4; c.beginPath(); c.moveTo(4, A.axis); c.lineTo(A.end + 22, A.axis); c.stroke(); c.beginPath(); c.moveTo(A.end + 34, A.axis); c.lineTo(A.end + 16, A.axis - 9); c.lineTo(A.end + 16, A.axis + 9); c.closePath(); c.fill();
      c.lineWidth = 2; c.font = KB.font({ size: F2 }); c.textAlign = 'center'; c.beginPath(); for (const q of A.ticks) { c.moveTo(q.x, A.axis); c.lineTo(q.x, A.axis + (q.s ? 11 : 7)); if (q.s) c.fillText(q.s, q.lx, A.axis + 25); } c.stroke(); c.textAlign = 'left';
      for (const p of A.points) { const C = col(p.color); c.strokeStyle = C; c.lineWidth = 3; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x, A.axis); c.stroke(); let y = p.y; if (p.v.img) { pic(c, env.doc, p.v.img, p.x + 10, y, p.w - 10, IMG); y += IMG + 6; } y = put(p.D, p.x + 10, y, F2, false, C); y = put(p.H, p.x + 10, y, F1, true, ink); put(p.S, p.x + 10, y, F2, false, ink); c.fillStyle = C; mark(c, p.mark, p.x, A.axis, 8); }
      for (const b of A.bars) { const C = col(b.color); c.fillStyle = C; c.globalAlpha = base * .55; c.fillRect(b.x, b.y, b.bw, BAR); c.globalAlpha = base; if (!b.cutL) mark(c, b.mark, b.x + 4, b.y + BAR / 2, 8); if (!b.cutR) c.fillRect(b.x + b.bw - 3, b.y - 3, 3, BAR + 6); let y = b.y + BAR + 4; if (b.v.img) { pic(c, env.doc, b.v.img, b.x, y, Math.min(b.w, BW), IMG); y += IMG + 6; } y = put(b.D, b.x, y, F2, false, C); y = put(b.H, b.x, y, F1, true, ink); put(b.S, b.x, y, F2, false, ink); }
      for (const q of A.legend) { c.fillStyle = col(q.color); mark(c, q.mark, q.x + 8, q.y, 7); c.font = KB.font({ size: F2 }); c.fillStyle = ink; c.fillText(q.name, q.x + 22, q.y); }
    },
    edit: (e, app) => T.edit(e, app),
    actions: (e, app) => [btn('pen', 'Edytuj oś|Edit timeline', () => T.edit(e, app), { text: L('Edytuj|Edit') }), btn('minus', 'Pokaż dłuższy okres|Show a longer period', () => app.replace(T.zoom(e, 2)), { disabled: !T.clean(e).view }), btn('plus', 'Powiększ fragment osi|Zoom into the timeline', () => app.replace(T.zoom(e, .5))), btn('prev', 'Wcześniej|Earlier', () => app.replace(T.zoom(e, 1, -.4)), { disabled: !T.clean(e).view }), btn('next', 'Później|Later', () => app.replace(T.zoom(e, 1, .4)), { disabled: !T.clean(e).view }), btn('fit', 'Cała oś|Whole timeline', () => app.replace(T.refit({ ...e, view: null }, e)), { disabled: !T.clean(e).view }), btn(null, 'Wieki na osi|Centuries on the axis', () => app.replace(T.refit({ ...e, cent: !e.cent }, e)), { text: L('Wieki|Centuries'), on: !!e.cent }), btn(null, 'Ukryj daty wydarzeń|Hide event dates', () => app.replace(T.refit({ ...e, hide: !e.hide }, e)), { text: L('Ukryj daty|Hide dates'), on: !!e.hide })]
  };
  const rr = (c, x, y, w, H, r) => { c.beginPath(); c.roundRect(x, y, w, H, r); };
  KB.types['time.slots'] = { name: () => 'Pola na wydarzenia|Slots for events', draw(c, e, env) { const s = { ...e, x: -e.w / 2, y: -e.h / 2 }, r0 = T.slot(s, 0), k = r0.w / CW; c.strokeStyle = c.fillStyle = KB.color(e.color, env.dark); c.font = KB.font({ size: 20 * k, bold: true }); c.textBaseline = 'middle'; c.fillText(L('najwcześniej → najpóźniej|earliest → latest'), s.x, s.y + 14 * k); c.textAlign = 'center'; c.lineWidth = 2 * k; c.setLineDash([9 * k, 7 * k]); for (let i = 0; i < r0.n; i++) { const r = T.slot(s, i); rr(c, r.x, r.y, r.w, r.h, 12 * k); c.stroke(); c.font = KB.font({ size: 40 * k }); c.globalAlpha = .55; c.fillText(String(i + 1), r.x + r.w / 2, r.y + r.h / 2); c.globalAlpha = 1; } } };
  KB.types['time.card'] = {
    name: e => { const t = str(e.t, 60).replace(/\|/g, ' '); return `Karta: ${t}|Card: ${t}`; },
    draw(c, e, env) {
      const k = Math.abs(e.w) / CW || 1, H = Math.abs(e.h) / k; c.scale(k, k); const ink = KB.color(e.color, env.dark), m = obj(e.mark), on = m.x === e.x && m.y === e.y, C = on ? KB.color(m.ok ? 'green' : 'red', env.dark) : ink; c.fillStyle = env.dark ? '#2b3138' : '#ffffff'; c.strokeStyle = C; c.lineWidth = on ? 5 : 2.5; rr(c, -CW / 2 + 2, -H / 2 + 2, CW - 4, H - 4, 12); c.fill(); c.stroke();
      const date = e.show && T.valid(e.a) ? txt(T.formatRange(pickD(e.a), pickD(e.b)), F2, false, CW - 24) : [], im = e.img ? 74 : 0, room = H - 16 - im - date.length * lh(F2); let size = 24, LS; do LS = txt(str(e.t, 300), size, true, CW - 24); while (LS.length * lh(size) > room && --size > 14);
      let y = -(LS.length * lh(size) + im + date.length * lh(F2)) / 2; if (im) { pic(c, env.doc, e.img, -CW / 2 + 12, y, CW - 24, im - 4, true); y += im; } c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = ink; c.font = KB.font({ size, bold: true }); for (const s of LS) { c.fillText(s, 0, y + lh(size) / 2); y += lh(size); } c.font = KB.font({ size: F2 }); for (const s of date) { c.fillText(s, 0, y + lh(F2) / 2); y += lh(F2); }
      if (on) { const x = CW / 2 - 8, z = -H / 2 + 8; c.fillStyle = C; c.beginPath(); c.arc(x, z, 15, 0, 7); c.fill(); c.strokeStyle = env.dark ? '#111' : '#fff'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); if (m.ok) { c.moveTo(x - 7, z); c.lineTo(x - 2, z + 6); c.lineTo(x + 7, z - 6); } else { c.moveTo(x - 6, z - 6); c.lineTo(x + 6, z + 6); c.moveTo(x + 6, z - 6); c.lineTo(x - 6, z + 6); } c.stroke(); }
    },
    actions: (e, app) => T.exerciseButtons(app)
  };

  const setEls = (app, els) => app.commit(KB.withPage(app.doc, app.doc.pages.indexOf(app.page), { els }));
  /* Wstawia element na środku pustej strony albo pod tym, co już na niej jest. */
  T.insert = (app, e) => { const U = KB.union(app.els.map(KB.bounds)), F = KB.FRAME; app.add({ ...e, x: (U ? U.x + U.w / 2 : F.x + F.w / 2) - e.w / 2, y: U ? U.y + U.h + 50 : F.y + Math.max(20, (F.h - e.h) / 2) }); app.fit(); };
  T.current = app => app.selected.find(e => e.type === 'time.line') || app.els.filter(e => e.type === 'time.line').pop() || null;

  /* Ćwiczenie: na pustej stronie od razu, w innym wypadku na nowej stronie obok. */
  T.startExercise = (app, ev, max) => { const els = T.exercise(ev, { max }); if (els.length < 3) { KB.toast('Potrzebne są co najmniej dwa wydarzenia.|At least two events are needed.'); return false; } const i = app.doc.pages.indexOf(app.page); app.setTool('select'); if (!app.els.length) { setEls(app, els); app.fit(); } else { const p = { ...KB.newPage(app.page.bg, L('Chronologia|Chronology')), els }, ps = app.doc.pages.slice(); ps.splice(i + 1, 0, p); app.commit({ ...app.doc, pages: ps }); app.goPage(i + 1); } return true; };
  const exSet = app => { const s = app.selected.find(e => e.type === 'time.card') || app.els.filter(e => e.type === 'time.card').pop(), id = s && s.set, slots = s && app.els.find(e => e.type === 'time.slots' && e.set === id); if (!slots) { KB.toast('Na tej stronie nie ma ćwiczenia z kartami.|There is no card exercise on this page.'); return null; } return { id, slots, cards: app.els.filter(e => e.type === 'time.card' && e.set === id && T.valid(e.a)) }; };
  const onSlot = (S, c, i) => { const r = T.slot(S.slots, i); return { ...c, x: r.x + (r.w - c.w) / 2, y: r.y + (r.h - c.h) / 2 }; };
  const swap = (app, map) => setEls(app, app.els.map(e => map.get(e.id) || e));
  T.checkCards = app => {
    const S = exSet(app); if (!S) return null; const { inn, out } = T.order(S.slots, S.cards), n = inn.length, full = inn.map(q => q.k); if (out.length) { const k = out.length; KB.toast(`Umieść na polach wszystkie karty. Zostało: ${k}.|Put every card on a slot. Left: ${k}.`); return null; }
    if (new Set(full).size !== n) { KB.toast('Na jednym polu leżą dwie karty. Każda powinna mieć swoje.|Two cards share a slot. Each needs its own.'); return null; }
    const ok = T.check(inn.map(q => q.c.a)), good = ok.filter(Boolean).length; swap(app, new Map(inn.map((q, i) => { const c = onSlot(S, q.c, q.k); return [c.id, { ...c, mark: { x: c.x, y: c.y, ok: ok[i] } }]; })));
    KB.toast(good === n ? 'Brawo! Cała chronologia jest poprawna.|Well done! The whole order is correct.' : `Dobrze ustawione: ${good} z ${n}. Popraw karty oznaczone ✗.|Correct: ${good} of ${n}. Move the cards marked ✗.`, 5000); return good === n;
  };
  T.solveCards = app => { const S = exSet(app); if (S) swap(app, new Map(S.cards.slice().sort((a, b) => T.start(a.a) - T.start(b.a)).map((c, i) => { const { mark: _, ...o } = onSlot(S, c, i); return [c.id, { ...o, show: true }]; }))); };
  T.mixCards = app => { const S = exSet(app); if (!S) return; const mix = T.shuffle(S.cards, a => a.length > 1 && T.check(a.map(v => v.a)).every(Boolean)); swap(app, new Map(mix.map((c, i) => { const { mark: _, show: _s, ...o } = onSlot(S, c, i); return [c.id, { ...o, y: o.y + S.slots.h + 24 }]; }))); };
  T.showDates = app => { const S = exSet(app); if (!S) return; const on = !S.cards.every(c => c.show); swap(app, new Map(S.cards.map(c => [c.id, { ...c, show: on }]))); };
  T.removeCards = app => { const S = exSet(app); if (S) setEls(app, app.els.filter(e => e.set !== S.id || !/^time\.(card|slots)$/.test(e.type))); };
  T.exerciseButtons = app => [btn(null, 'Sprawdź kolejność|Check the order', () => T.checkCards(app), { text: L('Sprawdź|Check'), class: 'txt main' }), btn(null, 'Pokaż lub ukryj daty|Show or hide dates', () => T.showDates(app), { text: L('Daty|Dates'), class: 'txt' }), btn(null, 'Wymieszaj karty|Shuffle the cards', () => T.mixCards(app), { text: L('Wymieszaj|Shuffle'), class: 'txt' }), btn(null, 'Pokaż rozwiązanie|Show the solution', () => T.solveCards(app), { text: L('Rozwiązanie|Solution'), class: 'txt' }), btn(null, 'Usuń ćwiczenie|Remove the exercise', () => T.removeCards(app), { text: true, class: 'txt' })];

  /* ---------- okno edycji ---------- */
  const inp = 'width:100%;min-height:var(--b);padding:6px 10px;border:1px solid var(--mu);border-radius:8px;background:var(--bg);color:var(--tx)';
  T.field = (label, val, on, o = {}) => h('label', { style: `display:grid;gap:2px;flex:${o.flex || '1 1 160px'};min-width:0;font-size:.86rem` }, L(label), h('input', { value: val || '', maxlength: String(o.max || 300), placeholder: o.ph ? L(o.ph) : null, style: inp + ';font-size:1rem', oninput: e => on(e.target.value, e.target), onkeydown: o.enter && (e => { if (e.key === 'Enter') { e.preventDefault(); o.enter(); } }) }));
  const small = async f => { const r = await KB.readImage(f), im = new Image(); im.src = r.src; await im.decode(); const k = Math.min(1, 640 / Math.max(r.w, r.h)), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(r.w * k)); cv.height = Math.max(1, Math.round(r.h * k)); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); return k === 1 && r.src.length < 3e5 ? r.src : cv.toDataURL(f.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', .88); };
  const DATE_HINT = 'Datę wpisz jako 966, 753 p.n.e., 07.1410 albo 15.07.1410.|Enter dates as 966, 753 BC, 07.1410 or 15.07.1410 (day.month.year).';
  T.edit = (e, app) => {
    const o = T.clean(e), full = app.level !== 'basic', before = JSON.stringify(o), rows = o.ev.slice().sort((a, b) => T.start(a.a) - T.start(b.a)).map(v => ({ ...v, ta: T.input(v.a), tb: T.input(v.b) })), list = h('div', {}), catBox = h('div', {}); let d, skip = 0, rng = o.view && [T.input(T.fromT(o.view[0])), T.input(T.fromT(o.view[1]))] || ['', ''], rng0 = rng.join('~');
    const err = (r, k) => { const v = r[k].trim(); if (!v) return k === 'ta' ? 'Podaj datę|Enter a date' : ''; const p = T.parse(v); if (!p) return 'Nie rozumiem daty|Unknown date format'; if (k === 'tb') { const a = T.parse(r.ta); if (a && T.end(p) <= T.start(a)) return 'Koniec jest przed początkiem|The end is before the start'; } return ''; };
    const dateF = (r, k, label) => { const m = h('span', { style: 'color:var(--tx);font-weight:600', role: 'status' }), show = i => { const t = err(r, k); m.textContent = t ? '⚠ ' + L(t) : ''; i && i.setAttribute('aria-invalid', String(!!t)); }, f = T.field(label, r[k], (v, i) => { r[k] = v; show(i); }, { flex: '1 1 130px', max: 60, ph: k === 'ta' ? '966|966' : 'opcjonalnie|optional' }); f.append(m); if (r[k]) show(f.querySelector('input')); return f; };
    const row = r => { const img = r.src || r.img && app.doc.assets[r.img]; return h('div', { style: 'border:1px solid var(--ln);border-radius:12px;padding:8px 10px;margin:8px 0' }, h('div', { class: 'row', style: 'align-items:flex-start;margin:0' }, T.field('Wydarzenie|Event', r.t, v => { r.t = v; }, { flex: '2 1 220px' }), dateF(r, 'ta', full ? 'Data (początek)|Date (start)' : 'Data|Date'), full && dateF(r, 'tb', 'Koniec okresu|End of period')),
      h('div', { class: 'row', style: 'align-items:flex-end' }, full && T.field('Opis|Description', r.desc, v => { r.desc = v; }, { flex: '2 1 200px', max: 600 }), full && o.cats.length > 0 && h('label', { style: 'display:grid;gap:2px;font-size:.86rem;flex:1 1 130px' }, L('Kategoria|Category'), h('select', { style: inp, onchange: x => { r.c = x.target.value; } }, h('option', { value: '' }, '–'), o.cats.map(c => h('option', { value: c.id, selected: c.id === r.c }, c.name || '–')))), img && h('img', { src: img, alt: '', style: 'height:44px;max-width:80px;object-fit:contain' }), btn('image', img ? 'Zmień obraz|Change image' : 'Dodaj obraz|Add image', async () => { const f = await KB.pickFile('image/png,image/jpeg,image/webp,image/gif,image/svg+xml'); if (!f) return; try { r.src = await small(f); draw(); } catch (x) { console.warn(x); KB.toast('Nie udało się odczytać obrazu.|Could not read the image.'); } }, { text: L('Obraz|Image') }), img && btn('close', 'Usuń obraz|Remove image', () => { delete r.src; r.img = ''; draw(); }), btn('trash', 'Usuń wydarzenie|Delete event', () => { rows.splice(rows.indexOf(r), 1); draw(); }))); };
    const draw = () => list.replaceChildren(...rows.map(row)), drawCats = () => catBox.replaceChildren(h('h3', {}, L('Kategorie|Categories')), ...o.cats.map(c => h('div', { class: 'row', style: 'align-items:flex-end' }, T.field('Nazwa|Name', c.name, v => { c.name = v; }, { max: 80 }), h('label', { style: 'display:grid;gap:2px;font-size:.86rem' }, L('Kolor|Colour'), h('select', { style: inp, onchange: x => { c.color = x.target.value; } }, Object.entries(KB.INKS).map(([k, v]) => h('option', { value: k, selected: k === c.color }, L(v[2]))))), btn('trash', 'Usuń kategorię|Delete category', () => { o.cats.splice(o.cats.indexOf(c), 1); drawCats(); draw(); }))), o.cats.length < 8 ? btn('plus', 'Dodaj kategorię|Add category', () => { const used = new Set(o.cats.map(c => c.color)); o.cats.push({ id: KB.uid(), name: L('Kategoria|Category') + ' ' + (o.cats.length + 1), color: Object.keys(KB.INKS).find(k => k !== 'ink' && !used.has(k)) || 'ink' }); drawCats(); draw(); }, { text: true, class: 'txt' }) : '');
    const add = () => { rows.push({ id: KB.uid(), t: '', ta: '', tb: '', desc: '', img: '', c: '' }); draw(); list.lastElementChild.querySelector('input').focus(); };
    const blank = r => !r.t.trim() && !r.ta.trim() && !r.src && !r.img, save = () => {
      const ev = []; for (const r of rows) { if (blank(r)) continue; if (err(r, 'ta')) { skip++; continue; } const b = full && err(r, 'tb') ? null : T.parse(r.tb), v = { id: r.id || KB.uid(), t: r.t.trim(), a: T.parse(r.ta) }; if (b) v.b = b; if (r.desc) v.desc = r.desc.trim(); if (r.c) v.c = r.c; if (r.src) v.src = r.src; else if (r.img) v.img = r.img; ev.push(v); }
      let view = o.view; if (rng.join('~') !== rng0) { const a = T.parse(rng[0]), b = T.parse(rng[1]); view = a && b && T.end(b) > T.start(a) ? [T.start(a), T.end(b)] : null; if (!view && rng.join('').trim()) KB.toast('Zakres był niepoprawny, więc widać całą oś.|The range was not valid, so the whole timeline is shown.'); }
      const n = { ...e, title: o.title.trim(), cats: o.cats, len: o.len, view, ev }; if (JSON.stringify(T.clean({ ...n, ev: ev.map(({ src, ...v }) => ({ ...v, img: src ? 'new' : v.img })) })) === before) return; n.ev = ev.map(({ src, ...v }) => src ? { ...v, img: app.addAsset(src) } : v); app.replace(T.refit(n, e)); if (skip) KB.toast(`Pominięto wydarzenia bez poprawnej daty: ${skip}.|Events without a valid date were skipped: ${skip}.`, 6000);
    };
    draw(); if (full) drawCats();
    d = KB.dialog('Oś czasu|Timeline', [T.field('Tytuł osi|Timeline title', o.title, v => { o.title = v; }, { max: 200 }), h('p', {}, L(DATE_HINT)), list, h('div', { class: 'row' }, btn('plus', 'Dodaj wydarzenie|Add event', add, { text: true, class: 'txt' })), full && catBox, full && h('div', {}, h('h3', {}, L('Pokaż tylko okres|Show only this period')), h('div', { class: 'row' }, T.field('Od|From', rng[0], v => { rng = [v, rng[1]]; }, { max: 60 }), T.field('Do|To', rng[1], v => { rng = [rng[0], v]; }, { max: 60 })), h('p', {}, L('Puste pola pokazują całą oś.|Empty fields show the whole timeline.'))), KB.slider('Długość osi|Timeline length', 700, 3000, 50, Math.round(o.len), v => { o.len = v; }), h('div', { class: 'row end' }, h('button', { type: 'button', class: 'b txt main', onclick: () => { const bad = rows.findIndex(r => !blank(r) && (err(r, 'ta') || full && err(r, 'tb'))); if (bad >= 0) { const r = rows[bad], i = list.children[bad].querySelectorAll('input')[err(r, 'ta') ? 1 : 2]; i.focus(); i.dispatchEvent(new Event('input')); return; } d.close(); } }, L('Gotowe|Done')))], { onclose: save }); if (!rows.length) add();
  };
  /* Pole szybkiego dodawania do szuflady: tytuł, data, przycisk. */
  T.quickAdd = app => { let t = '', a = ''; const go = () => { const p = T.parse(a); if (!t.trim() || !p) { KB.toast(!t.trim() ? 'Wpisz nazwę wydarzenia.|Enter the event name.' : DATE_HINT, 5000); return; } const v = { id: KB.uid(), t: t.trim(), a: p }, e = T.current(app); if (e) { app.replace(T.refit({ ...e, view: null, ev: [...T.clean(e).ev, v] }, e)); app.select([e.id]); } else T.insert(app, T.make({ ev: [v] })); for (const i of box.querySelectorAll('input')) i.value = ''; t = a = ''; box.querySelector('input').focus(); }; const box = h('div', { class: 'row', style: 'align-items:flex-end' }, T.field('Wydarzenie|Event', '', v => { t = v; }, { enter: go, flex: '1 1 100%', ph: 'np. bitwa pod Grunwaldem|e.g. Battle of Grunwald' }), T.field('Data|Date', '', v => { a = v; }, { enter: go, max: 60, ph: '15.07.1410|15.07.1410', flex: '1 1 110px' }), btn('plus', 'Dodaj na oś|Add to timeline', go, { text: L('Dodaj|Add'), class: 'txt main' })); return box; };
})(typeof window !== 'undefined' ? window : globalThis);
