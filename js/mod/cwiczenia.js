/* CappyBoard – ćwiczenia: wybór, prawda/fałsz, luki, pary, kolejność, podpisywanie obrazu. © 2026 CappySoft.pl, licencja MIT

   Moduł jest samodzielny: potrzebuje tylko silnika (core, render, ui, app). Model i układ działają też w Node (testy).
   KB.cw.KINDS                      rodzaje ćwiczeń: one, many, tf, gaps, pairs, order, label
   KB.cw.editor(app, rodzaj)        okno nowego ćwiczenia; KB.cw.editor(app, rodzaj, null, dane) otwiera je z gotową treścią
   KB.cw.buttons(app)               przyciski wszystkich rodzajów do szuflady
   KB.cw.make(dane) → element       KB.cw.place(app, element albo lista) wstawia w wolne miejsce strony
   KB.cw.parsePairs(tekst)          „kot = cat” w wierszach → [['kot', 'cat']]
   KB.cw.sentence(zdanie, {lower})  dane rozsypanki z jednego zdania
   KB.cw.extra                      funkcja () → element HTML dokładany do okien z polami tekstu (np. klawisze znaków)
   Klocki dla innych elementów z polami do klikania: flow, paintBox, locate, scale, resized, pointer.
   Dane: { kind, q, hint, okMsg, noMsg, img, iw, ih, seed } oraz
     one, many: opts [{t, ok}], shuffle · tf: items [{t, ok}] · pairs: pairs [[lewa, prawa]]
     gaps: text z [luką] i [odpowiedzią|inną poprawną] · label: pts [{x, y, t}] (0–1) · obie: mode 'bank' | 'type', extra [mylące słowa], strict
     order: items [..], row (słowa w wierszu), alts [inne poprawne zdania], end (znak na końcu zdania) */
(function (G) {
  'use strict';
  const KB = G.KB, C = KB.cw = {}, clamp = KB.clamp, L = s => { const i = s.indexOf('|'); return i < 0 ? s : KB.lang === 'en' ? s.slice(i + 1) : s.slice(0, i); };
  const str = (v, n = 600) => typeof v === 'string' ? v.slice(0, n) : '', arr = v => Array.isArray(v) ? v : [], obj = v => v && typeof v === 'object' ? v : {}, num = (v, d, a, b) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d, safe = s => String(s).replace(/\s+/g, ' ').replace(/\|/g, '¦').slice(0, 60);
  C.KINDS = { one: 'Jedna odpowiedź|Single choice', many: 'Kilka odpowiedzi|Multiple choice', tf: 'Prawda czy fałsz|True or false', gaps: 'Luki w tekście|Fill in the gaps', pairs: 'Pary|Matching pairs', order: 'Kolejność|Put in order', label: 'Podpisz obraz|Label the image' };
  const FIRST = { one: 'Wybierz poprawną odpowiedź.|Choose the correct answer.', many: 'Zaznacz wszystkie poprawne odpowiedzi.|Select all correct answers.', tf: 'Prawda czy fałsz?|True or false?', gaps: 'Uzupełnij luki.|Fill in the gaps.', pairs: 'Połącz w pary.|Match the pairs.', order: 'Ułóż we właściwej kolejności.|Put in the right order.', label: 'Podpisz elementy na obrazie.|Label the picture.' };

  /* ---------- model ---------- */
  C.clean = data => {
    const d = obj(data), kind = Object.hasOwn(C.KINDS, d.kind) ? d.kind : 'one', o = { kind, q: str(d.q), hint: str(d.hint), okMsg: str(d.okMsg, 200), noMsg: str(d.noMsg, 200), img: str(d.img, 80), iw: num(d.iw, 4, 1, 1e5), ih: num(d.ih, 3, 1, 1e5), seed: num(d.seed, 1, 0, 1e9) }, to = (a, n) => arr(a).slice(0, n).map(x => ({ t: str(obj(x).t, 300), ok: !!obj(x).ok }));
    if (kind === 'one' || kind === 'many') { o.opts = to(d.opts, 12); o.shuffle = d.shuffle !== false; }
    if (kind === 'tf') o.items = to(d.items, 20);
    if (kind === 'gaps' || kind === 'label') { o.mode = d.mode === 'type' ? 'type' : 'bank'; o.extra = arr(d.extra).slice(0, 20).map(s => str(s, 100)).filter(s => s.trim()); o.strict = !!d.strict; }
    if (kind === 'gaps') o.text = str(d.text, 4000);
    if (kind === 'label') o.pts = arr(d.pts).slice(0, 30).map(p => ({ x: num(obj(p).x, .5, 0, 1), y: num(obj(p).y, .5, 0, 1), t: str(obj(p).t, 100) }));
    if (kind === 'pairs') o.pairs = arr(d.pairs).slice(0, 14).map(p => [str(arr(p)[0], 200), str(arr(p)[1], 200)]);
    if (kind === 'order') { o.items = arr(d.items).slice(0, 30).map(s => str(s, 300)); o.row = !!d.row; o.alts = arr(d.alts).slice(0, 12).map(s => str(s)); o.end = str(d.end, 6); }
    return o;
  };
  /* Porównanie wpisanych odpowiedzi: bez różnicy w odstępach i apostrofach, a bez „strict” także w wielkości liter. Znaki diakrytyczne zawsze się liczą. */
  C.norm = (s, strict) => { s = String(s ?? '').normalize('NFC').replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').trim(); return strict ? s : s.toLowerCase(); };
  C.shuffle = (n, seed) => { let s = (seed * 2654435761 ^ 0x9e3779b9) >>> 0; const a = Array.from({ length: n }, (_, i) => i), r = () => { s = s + 0x6D2B79F5 >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /* Rozsypane elementy nie mogą od razu stać w dobrej kolejności. */
  const mixed = (list, seed) => { let p = []; for (let k = 0; k < 12; k++) { p = C.shuffle(list.length, seed + k); if (p.some((j, i) => list[j] !== list[i])) break; } return p; };
  const altsOf = s => s.split('|').map(x => x.trim()).filter(Boolean);
  /* „Ala ma [kota|psa].” → kawałki tekstu { s } i luki { g: ['kota', 'psa'] }. */
  C.gaps = text => { const o = []; let at = 0; for (const m of String(text).matchAll(/\[([^[\]\n]{1,200})\]/g)) { const g = altsOf(m[1]); if (!g.length) continue; if (m.index > at) o.push({ s: text.slice(at, m.index) }); o.push({ g }); at = m.index + m[0].length; } if (at < text.length) o.push({ s: text.slice(at) }); return o; };
  const slots = d => d.kind === 'gaps' ? C.gaps(d.text).filter(p => p.g).map(p => p.g) : d.kind === 'label' ? d.pts.map(p => altsOf(p.t)) : [], bank = (d, S = slots(d)) => [...S.map(g => g[0] || ''), ...d.extra];
  C.words = text => [...String(text).matchAll(/\[[^[\]\n]*\]|[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*/gu)].map(m => ({ t: m[0].replace(/^\[|\]$/g, ''), gap: m[0][0] === '[', a: m.index, b: m.index + m[0].length }));
  C.toggleGap = (text, i) => { const w = C.words(text)[i]; return w ? text.slice(0, w.a) + (w.gap ? w.t.split('|')[0] : `[${w.t}]`) + text.slice(w.b) : text; };
  C.parsePairs = text => String(text).split('\n').map(s => { const m = /^(.+?)(?:\s*=\s*|\t+|\s+[–—-]\s+|\s*;\s*)(.+)$/.exec(s.trim()); return m && [m[1].trim(), m[2].trim()]; }).filter(Boolean);
  C.sentence = (line, o = {}) => { let s = String(line).replace(/\s+/g, ' ').trim(), end = ''; const m = /[.!?…]+$/.exec(s); if (m) { end = m[0].slice(0, 6); s = s.slice(0, m.index).trim(); } const items = s ? s.split(' ') : []; if (o.lower && items[0]) items[0] = items[0].charAt(0).toLowerCase() + items[0].slice(1); return { kind: 'order', q: L('Ułóż zdanie.|Put the words in order.'), items, row: true, end, alts: [] }; };

  const total = d => ({ one: 1, many: 1, tf: d.items?.length, pairs: d.pairs?.length, order: d.items?.length })[d.kind] ?? slots(d).length;
  C.cleanAns = (d, ans) => {
    const a = arr(ans), idx = (v, n) => Number.isInteger(v) && v >= 0 && v < n, used = new Set(), uniq = (v, n) => idx(v, n) && !used.has(v) && (used.add(v), true);
    if (d.kind === 'one' || d.kind === 'many') return a.filter(v => uniq(v, d.opts.length)).slice(0, d.kind === 'one' ? 1 : 99);
    if (d.kind === 'order') return a.filter(v => uniq(v, d.items.length));
    const n = total(d), W = d.kind === 'gaps' || d.kind === 'label' ? bank(d).length : n;
    return Array.from({ length: n }, (_, i) => d.kind === 'tf' ? typeof a[i] === 'boolean' ? a[i] : null : d.mode === 'type' ? str(a[i], 100) || null : uniq(a[i], W) ? a[i] : null);
  };
  C.solution = d => ({ one: () => d.opts.map((o, i) => o.ok ? i : -1).filter(i => i >= 0).slice(0, 1), many: () => d.opts.map((o, i) => o.ok ? i : -1).filter(i => i >= 0), tf: () => d.items.map(o => o.ok), pairs: () => d.pairs.map((_, i) => i), order: () => d.items.map((_, i) => i) })[d.kind]?.() ?? slots(d).map((g, i) => d.mode === 'type' ? g[0] || '' : i);
  /* ok[i]: true, false albo null (puste); n z total trafień, bad – błędne, empty – ile brakuje. */
  C.score = (d, ans) => {
    const a = C.cleanAns(d, ans); let ok = [], all, T = total(d);
    if (d.kind === 'one' || d.kind === 'many') { ok = d.opts.map((o, i) => a.includes(i) ? o.ok : null); T = d.kind === 'one' ? 1 : d.opts.filter(o => o.ok).length; const n = ok.filter(v => v).length, bad = ok.filter(v => v === false).length; return { ok, n, bad, total: T, empty: a.length ? 0 : 1, all: n > 0 && !bad && n === T }; }
    if (d.kind === 'tf') ok = a.map((v, i) => v === null ? null : v === d.items[i].ok);
    else if (d.kind === 'pairs') ok = a.map((j, i) => j === null ? null : d.pairs.some(p => C.norm(p[0], true) === C.norm(d.pairs[i][0], true) && C.norm(p[1], true) === C.norm(d.pairs[j][1], true)));
    else if (d.kind === 'order') { const say = l => C.norm(l.join(' ')).replace(/[.!?…]+$/, '').trim(), alt = a.length === T && d.row && d.alts.some(s => s.trim() && say([s]) === say(a.map(i => d.items[i]))); ok = d.items.map((t, i) => i >= a.length ? null : alt || d.items[a[i]] === t); }
    else { const S = slots(d), B = bank(d, S); ok = a.map((v, i) => v === null ? null : S[i].some(g => C.norm(g, d.strict) === C.norm(d.mode === 'type' ? v : B[v], d.strict))); }
    const n = ok.filter(v => v).length, bad = ok.filter(v => v === false).length; all = T > 0 && n === T; return { ok, n, bad, total: T, empty: ok.filter(v => v === null).length, all };
  };
  /* Czego brakuje, żeby ćwiczenie dało się rozwiązać. Pusty napis = gotowe. */
  C.problem = data => {
    const d = C.clean(data), full = l => l.every(s => s.trim()), P = 'Uzupełnij wszystkie puste pola.|Fill in all empty fields.';
    if (d.kind === 'one' || d.kind === 'many') return d.opts.length < 2 ? 'Dodaj co najmniej dwie odpowiedzi.|Add at least two answers.' : !full(d.opts.map(o => o.t)) ? P : !d.opts.some(o => o.ok) ? 'Zaznacz poprawną odpowiedź.|Mark the correct answer.' : '';
    if (d.kind === 'tf') return !d.items.length ? 'Dodaj zdanie.|Add a statement.' : full(d.items.map(o => o.t)) ? '' : P;
    if (d.kind === 'pairs') return d.pairs.length < 2 ? 'Dodaj co najmniej dwie pary.|Add at least two pairs.' : full(d.pairs.flat()) ? '' : P;
    if (d.kind === 'order') return d.items.length < 2 ? 'Dodaj co najmniej dwa elementy.|Add at least two items.' : full(d.items) ? '' : P;
    if (d.kind === 'gaps') return !d.text.trim() ? 'Wpisz tekst.|Type the text.' : slots(d).length ? '' : 'Wybierz słowa, które mają być lukami.|Choose the words to turn into gaps.';
    return !d.img ? 'Wgraj obraz.|Upload an image.' : !d.pts.length ? 'Kliknij na obrazie miejsca do podpisania.|Click the places to label on the image.' : full(d.pts.map(p => p.t.replace(/\|/g, ''))) ? '' : P;
  };
  /* Kliknięcie pola: zwraca nowe odpowiedzi i to, co czeka na drugie kliknięcie. */
  C.act = (d, ans, pick, a) => {
    ans = C.cleanAns(d, ans).slice(); const free = v => { const k = ans.indexOf(v); if (k >= 0) ans[k] = null; };
    if (a.k === 'opt') return { ans: d.kind === 'one' ? [a.i] : ans.includes(a.i) ? ans.filter(i => i !== a.i) : [...ans, a.i], pick: null };
    if (a.k === 'tf') { ans[a.i] = ans[a.i] === a.v ? null : a.v; return { ans, pick: null }; }
    if (a.k === 'put') return { ans: ans.includes(a.i) ? ans : [...ans, a.i], pick: null };
    if (a.k === 'un') return { ans: ans.filter((_, k) => k !== a.i), pick: null };
    if (a.k === 'gap') { if (pick?.k === 'bank') { free(pick.i); ans[a.i] = pick.i; return { ans, pick: null }; } if (ans[a.i] !== null) { ans[a.i] = null; return { ans, pick: a }; } return { ans, pick: pick?.k === 'gap' && pick.i === a.i ? null : a }; }
    if (a.k === 'bank') { if (pick?.k === 'gap') { free(a.i); ans[pick.i] = a.i; return { ans, pick: null }; } return { ans, pick: pick?.k === 'bank' && pick.i === a.i ? null : a }; }
    if (a.k === 'L') { if (pick?.k === 'R') { free(pick.i); ans[a.i] = pick.i; return { ans, pick: null }; } if (ans[a.i] !== null) { ans[a.i] = null; return { ans, pick: a }; } return { ans, pick: pick?.k === 'L' && pick.i === a.i ? null : a }; }
    if (a.k === 'R') { if (pick?.k === 'L') { free(a.i); ans[pick.i] = a.i; return { ans, pick: null }; } if (ans.includes(a.i)) { free(a.i); return { ans, pick: null }; } return { ans, pick: pick?.k === 'R' && pick.i === a.i ? null : a }; }
    return { ans, pick };
  };

  /* ---------- układ: lista pól { x, y, w, h, k, t, act, … } od lewego górnego rogu ---------- */
  const PAD = 24, LH = 1.3, meas = (s, fs, bold) => KB.measure(s, { size: fs, bold }), wrap = (t, fs, w, bold) => KB.layout({ text: t, size: fs, bold }, w);
  /* Układa ciągi w wierszach. run = { w, h, parts: [{ dx, … }] } albo { nl: true }. */
  C.flow = (runs, x, y, w, gap, vg = 10) => { const out = []; let cx = x, cy = y, rh = 0, row = []; const end = () => { for (const r of row) for (const p of r.parts) out.push({ ...p, x: r.x + p.dx, y: cy + (rh - p.h) / 2 }); if (row.length) cy += rh + vg; row = []; rh = 0; cx = x; }; for (const r of runs) { if (r.nl) { if (!row.length) cy += 18; end(); continue; } if (row.length && cx + r.w > x + w + .5) end(); row.push({ ...r, x: cx }); cx += r.w + gap; rh = Math.max(rh, r.h); } end(); return { boxes: out, y: cy }; };
  const FS = 28, CH = 48;
  /* Jedno pole ze słowem: tekst szerszy niż max zawija się, a zbyt długie słowo ma mniejszą czcionkę (najmniej 18 px). */
  const chip = (t, max, o = {}) => { let fs = o.fs || FS; const long = t.split(/\s+/); while (fs > 18 && long.some(q => meas(q, fs, o.bold) > max - 28)) fs -= 2; const lines = wrap(t, fs, max - 28, o.bold), w = Math.min(max, Math.max(o.min || 0, Math.max(...lines.map(s => meas(s, fs, o.bold))) + 28)); return { k: 'chip', lines, fs, w, h: Math.max(CH, lines.length * fs * LH + 12), dx: 0, t, ...o, fs }; }, single = b => ({ w: b.w, h: b.h, parts: [b] });
  const cache = new WeakMap();
  C.width = d => d.kind === 'order' && d.row || d.kind === 'gaps' ? 860 : d.kind === 'pairs' || d.kind === 'label' ? 760 : 680;
  C.layout = (e, W0) => {
    const key = `${KB.lang}/${W0 || ''}`; let m = cache.get(e); if (!m) cache.set(e, m = {}); if (m[key]) return m[key];
    const d = C.clean(e.data), W = W0 || C.width(d), iw = W - 2 * PAD, B = [], rev = !!e.reveal, ans = C.cleanAns(d, rev ? C.solution(d) : e.ans), sc = rev || e.checked ? C.score(d, ans) : null, mk = i => sc ? sc.ok[i] ?? null : null; let y = PAD;
    const put = b => { B.push(b); return b; }, para = (t, fs, o = {}) => { const lines = wrap(t, fs, iw, o.bold), h = lines.length * fs * LH; put({ k: 'text', x: PAD, y, w: iw, h, lines, fs, t, ...o }); y += h; };
    para(d.q || L(FIRST[d.kind]), FS, { bold: true }); y += 16;
    if (d.img && d.kind !== 'label') { const k = Math.min(iw / d.iw, 280 / d.ih), w = d.iw * k, h = d.ih * k; put({ k: 'img', x: PAD + (iw - w) / 2, y, w, h, img: d.img }); y += h + 16; }
    if (d.kind === 'one' || d.kind === 'many') { const P = d.shuffle ? C.shuffle(d.opts.length, d.seed) : d.opts.map((_, i) => i); for (const i of P) { const o = d.opts[i], lines = wrap(o.t, FS, iw - 80), h = Math.max(54, lines.length * FS * LH + 16), on = ans.includes(i); put({ k: 'opt', round: d.kind === 'one', x: PAD, y, w: iw, h, lines, fs: FS, t: o.t, on, mark: on ? mk(i) : null, act: { k: 'opt', i } }); y += h + 10; } }
    if (d.kind === 'tf') { const big = W >= 560, cw = big ? 118 : 48, T = big ? ['Prawda|True', 'Fałsz|False'] : ['P|T', 'F|F']; d.items.forEach((o, i) => { const lines = wrap(o.t, FS, iw - 2 * cw - 40), h = Math.max(CH, lines.length * FS * LH); put({ k: 'text', x: PAD, y: y + (h - lines.length * FS * LH) / 2, w: iw - 2 * cw - 40, h: lines.length * FS * LH, lines, fs: FS, t: o.t }); [true, false].forEach((v, q) => { const on = ans[i] === v; put({ ...chip(L(T[q]), cw, { min: cw, fs: big ? 24 : FS }), x: W - PAD - 2 * cw - 14 + q * (cw + 14), y: y + (h - CH) / 2, on, mark: on ? mk(i) : null, act: { k: 'tf', i, v }, al: `${o.t}: ${L(v ? 'Prawda|True' : 'Fałsz|False')}` }); }); y += h + 14; }); }
    if (d.kind === 'gaps' || d.kind === 'label') {
      const S = slots(d), wd = bank(d, S), typed = d.mode === 'type', fs = FS, val = i => ans[i] === null ? '' : typed ? ans[i] : wd[ans[i]], cands = typed ? S.flat() : wd, gw = clamp(Math.max(70, ...cands.map(s => meas(s, fs))) + 36, 100, Math.min(iw, 420));
      const gap = (i, o = {}) => ({ ...chip(val(i), iw, { min: Math.min(gw, iw - (o.dx || 0)) }), k: 'slot', filled: ans[i] !== null, mark: mk(i), act: { k: 'gap', i }, al: `${L('Luka|Gap')} ${i + 1}: ${val(i) || L('pusta|empty')}`, ...o });
      if (d.kind === 'gaps') {
        const runs = []; let cur = null, g = 0; const flush = () => { if (cur) runs.push(cur); cur = null; }, add = p => { cur = cur || { w: 0, h: 0, parts: [] }; p.dx = cur.w; cur.parts.push(p); cur.w += p.w; cur.h = Math.max(cur.h, p.h); };
        for (const p of C.gaps(d.text)) { if (p.g) { add(gap(g++)); continue; } for (const t of p.s.split(/(\s+)/)) { if (!t) continue; if (/^\s+$/.test(t)) { flush(); for (const c of t) if (c === '\n') runs.push({ nl: true }); continue; } for (const s of wrap(t, fs, iw)) { if (cur && cur.w + meas(s, fs) > iw) flush(); add({ k: 'text', w: meas(s, fs), h: fs * LH, lines: [s], fs, t: s }); } } } flush();
        const f = C.flow(runs, PAD, y, iw, meas(' ', fs), 12); B.push(...f.boxes); y = f.y + 8;
      } else {
        const k = Math.min(iw / d.iw, 460 / d.ih), w = d.iw * k, h = d.ih * k, x0 = PAD + (iw - w) / 2; put({ k: 'img', x: x0, y, w, h, img: d.img }); d.pts.forEach((p, i) => put({ k: 'num', x: x0 + p.x * w - 20, y: y + p.y * h - 20, w: 40, h: 40, t: String(i + 1), act: { k: 'gap', i }, al: `${L('Punkt|Point')} ${i + 1}: ${val(i) || L('pusty|empty')}` })); y += h + 16;
        const f = C.flow(d.pts.map((_, i) => { const n = { k: 'text', w: 44, h: fs * LH, lines: [`${i + 1}.`], fs, bold: true, dx: 0 }, s = gap(i, { dx: 44 }); return { w: 44 + s.w, h: s.h, parts: [n, s] }; }), PAD, y, iw, 20); B.push(...f.boxes); y = f.y + 8;
      }
      if (!typed) { put({ k: 'rule', x: PAD, y, w: iw, h: 2 }); y += 14; const f = C.flow(C.shuffle(wd.length, d.seed).map(j => { const used = ans.includes(j); return single(chip(wd[j], iw, { used, act: used ? null : { k: 'bank', i: j } })); }), PAD, y, iw, 12); B.push(...f.boxes); y = f.y; }
    }
    if (d.kind === 'pairs') {
      const col = W < 560 ? .43 : .38, cw = iw * col, R = mixed(d.pairs.map(p => p[1]), d.seed), at = {}, hs = d.pairs.map((p, r) => Math.max(CH, chip(p[0], cw).h, chip(d.pairs[R[r]][1], cw).h));
      d.pairs.forEach((p, r) => { const j = R[r], own = ans.indexOf(j); at['L' + r] = put({ ...chip(p[0], cw, { min: cw }), x: PAD, y, h: hs[r], n: ans[r] !== null ? r + 1 : 0, col: r, act: { k: 'L', i: r }, mark: mk(r), al: `${p[0]} – ${ans[r] === null ? L('bez pary|no pair') : d.pairs[ans[r]][1]}` }); at['R' + j] = put({ ...chip(d.pairs[j][1], cw, { min: cw }), x: W - PAD - cw, y, h: hs[r], n: own >= 0 ? own + 1 : 0, col: own, act: { k: 'R', i: j }, al: d.pairs[j][1] }); y += hs[r] + 12; });
      ans.forEach((j, i) => { if (j === null) return; const a = at['L' + i], b = at['R' + j]; B.unshift({ k: 'link', x: a.x + a.w, y: a.y + a.h / 2, w: b.x - a.x - a.w, h: b.y + b.h / 2 - a.y - a.h / 2, col: i, bad: sc && sc.ok[i] === false }); });
    }
    if (d.kind === 'order') {
      const P = mixed(d.items, d.seed), left = P.filter(i => !ans.includes(i));
      if (d.row) { const runs = ans.map((i, k) => single(chip(d.items[i], iw - 24, { act: { k: 'un', i: k }, mark: mk(k), al: `${k + 1}. ${d.items[i]}` }))); if (d.end) runs.push(single({ k: 'text', w: meas(d.end, FS, true), h: FS * LH, lines: [d.end], fs: FS, bold: true, dx: 0 })); const f = C.flow(runs, PAD + 12, y + 12, iw - 24, 10), all = C.flow([...d.items.map(t => single(chip(t, iw - 24))), ...d.end ? [runs[runs.length - 1]] : []], PAD + 12, y + 12, iw - 24, 10).y, h = Math.max(CH + 24, f.y - y + 2, all - y + 2); put({ k: 'area', x: PAD, y, w: iw, h }); B.push(...f.boxes); y += h + 18; const b = C.flow(P.map(i => single(chip(d.items[i], iw, { used: ans.includes(i), act: ans.includes(i) ? null : { k: 'put', i } }))), PAD, y, iw, 10); B.push(...b.boxes); y = b.y; }
      else { const cw = (iw - 24) / 2, H = Math.max(CH, ...d.items.map(t => chip(t, cw - 40).h)); d.items.forEach((_, k) => { const i = ans[k], yy = y + k * (H + 10); put({ k: 'text', x: PAD, y: yy + (H - FS * LH) / 2, w: 40, h: FS * LH, lines: [`${k + 1}.`], fs: FS, bold: true }); put({ ...chip(i === undefined ? '' : d.items[i], cw - 40, { min: cw - 40 }), k: 'slot', filled: i !== undefined, x: PAD + 40, y: yy, h: H, mark: mk(k), act: i === undefined ? null : { k: 'un', i: k }, al: i === undefined ? '' : `${k + 1}. ${d.items[i]}` }); }); P.forEach((i, k) => { if (left.includes(i)) put({ ...chip(d.items[i], cw, { min: cw }), x: PAD + cw + 24, y: y + k * (H + 10), h: H, act: { k: 'put', i } }); }); y += d.items.length * (H + 10); }
    }
    /* Miejsce na wskazówkę i wynik jest zawsze, żeby ćwiczenie nie rosło i nie zasłaniało sąsiadów. */
    if (d.hint) { y += 6; const n = B.length; para(`${L('Wskazówka|Hint')}: ${d.hint}`, 24, { italic: true }); if (!e.hint) B.length = n; y += 6; }
    y += 10; const bs = [['check', 'Sprawdź|Check', !rev], ['reset', 'Od nowa|Start again', true], ['hint', e.hint ? 'Ukryj wskazówkę|Hide hint' : 'Wskazówka|Hint', !!d.hint], ['reveal', rev ? 'Ukryj odpowiedzi|Hide answers' : 'Pokaż odpowiedzi|Show answers', rev || sc && !sc.all]].filter(b => b[2]);
    const f = C.flow(bs.map(([k, t]) => single({ ...chip(L(t), iw, { fs: 22, bold: k === 'check' }), k: 'btn', main: k === 'check', act: { k } })), PAD, y, iw, 10); B.push(...f.boxes); y = f.y + 2;
    let msg = '', role = ''; if (rev) { msg = L('Poprawne odpowiedzi|Correct answers'); role = 'green'; } else if (sc) { const n = d.kind === 'one' ? '' : ` ${sc.n}/${sc.total}`; if (sc.all) { msg = `✓ ${d.okMsg || L('Bardzo dobrze!|Well done!')}${n}`; role = 'green'; } else { msg = `✗ ${d.noMsg || L('Jeszcze nie wszystko się zgadza.|Not everything is right yet.')}${n}${sc.empty ? L(` · brakuje: ${sc.empty}| · missing: ${sc.empty}`) : ''}`; role = 'red'; } }
    if (msg) para(msg, 26, { bold: true, role, live: true }); else y += 26 * LH; y += PAD - 6; return m[key] = { w: W, h: y, boxes: B, msg };
  };

  /* ---------- rysowanie ---------- */
  const PAL = ['blue', 'red', 'green', 'violet', 'orange', 'teal', 'pink'], rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); };
  C.paintBox = (c, b, env, col, pick) => {
    const D = env.dark, ink = KB.color(col, D), paper = D ? '#111417' : '#ffffff', sel = b.on || pick && b.act && pick.k === b.act.k && pick.i === b.act.i, ok = KB.color('green', D), no = KB.color('red', D), mc = b.mark === true ? ok : b.mark === false ? no : null, text = (color, x, al) => { c.fillStyle = color; c.textAlign = al; c.textBaseline = 'middle'; c.font = KB.font({ size: b.fs, bold: b.bold, italic: b.italic }); const h = b.fs * LH; b.lines.forEach((s, i) => c.fillText(s, x, b.y + b.h / 2 + (i - (b.lines.length - 1) / 2) * h)); };
    c.save(); c.lineJoin = c.lineCap = 'round';
    if (b.k === 'text') text(b.role ? KB.color(b.role, D) : ink, b.x, 'left');
    else if (b.k === 'rule') { c.globalAlpha *= .3; c.fillStyle = ink; c.fillRect(b.x, b.y, b.w, b.h); }
    else if (b.k === 'area') { c.strokeStyle = ink; c.lineWidth = 2; c.setLineDash([8, 7]); c.globalAlpha *= .6; rr(c, b.x, b.y, b.w, b.h, 12); c.stroke(); }
    else if (b.k === 'link') { c.strokeStyle = KB.color(PAL[b.col % 7], D); c.lineWidth = 5; if (b.bad) c.setLineDash([12, 10]); c.beginPath(); c.moveTo(b.x + 6, b.y); c.bezierCurveTo(b.x + b.w * .4, b.y, b.x + b.w * .6, b.y + b.h, b.x + b.w - 6, b.y + b.h); c.stroke(); }
    else if (b.k === 'img') { const im = b.img && KB.image(env.doc, b.img); if (im && im.complete && im.naturalWidth) c.drawImage(im, b.x, b.y, b.w, b.h); else { c.strokeStyle = ink; c.setLineDash([6, 6]); c.strokeRect(b.x, b.y, b.w, b.h); } }
    else if (b.k === 'num') { c.beginPath(); c.arc(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, 0, 7); c.fillStyle = sel ? KB.INKS.blue[0] : '#111417'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke(); c.fillStyle = '#fff'; c.font = KB.font({ size: 22, bold: true }); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(b.t, b.x + b.w / 2, b.y + b.h / 2 + 1); }
    else {
      const fill = sel && b.k !== 'opt' || b.main; if (b.used) c.globalAlpha *= .3; rr(c, b.x, b.y, b.w, b.h, b.k === 'btn' ? 24 : 12); c.fillStyle = fill ? ink : D ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.045)'; c.fill(); c.lineWidth = mc || b.k === 'opt' && b.on ? 4 : 2; c.strokeStyle = mc || ink; if (b.k === 'slot' && !b.filled) c.setLineDash([7, 6]); c.stroke(); c.setLineDash([]);
      if (b.k === 'opt') { const cx = b.x + 32, cy = b.y + b.h / 2; c.lineWidth = 3; c.strokeStyle = ink; c.beginPath(); b.round ? c.arc(cx, cy, 13, 0, 7) : c.roundRect(cx - 13, cy - 13, 26, 26, 5); c.stroke(); if (b.on) { c.beginPath(); if (b.round) { c.arc(cx, cy, 7, 0, 7); c.fillStyle = ink; c.fill(); } else { c.moveTo(cx - 7, cy); c.lineTo(cx - 2, cy + 6); c.lineTo(cx + 8, cy - 7); c.stroke(); } } text(ink, b.x + 60, 'left'); }
      else text(fill ? paper : ink, b.x + b.w / 2, 'center');
      if (b.n) { const x = b.act.k === 'L' ? b.x + b.w : b.x; c.beginPath(); c.arc(x, b.y + b.h / 2, 15, 0, 7); c.fillStyle = KB.color(PAL[b.col % 7], D); c.fill(); c.fillStyle = paper; c.font = KB.font({ size: 19, bold: true }); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(b.n), x, b.y + b.h / 2 + 1); }
      if (mc) { const x = b.k === 'opt' ? b.x + b.w - 26 : b.x + (b.act && b.act.k === 'L' ? 4 : b.w - 4), y = b.k === 'opt' ? b.y + b.h / 2 : b.y + 2; c.beginPath(); c.arc(x, y, 13, 0, 7); c.fillStyle = mc; c.fill(); c.strokeStyle = paper; c.lineWidth = 3; c.beginPath(); if (b.mark) { c.moveTo(x - 6, y); c.lineTo(x - 1, y + 5); c.lineTo(x + 6, y - 5); } else { c.moveTo(x - 5, y - 5); c.lineTo(x + 5, y + 5); c.moveTo(x + 5, y - 5); c.lineTo(x - 5, y + 5); } c.stroke(); }
    }
    c.restore();
  };
  C.panel = (c, w, h, env, col) => { c.save(); rr(c, 1, 1, w - 2, h - 2, 18); c.fillStyle = env.dark ? 'rgba(16,20,24,.6)' : 'rgba(255,255,255,.88)'; c.fill(); c.globalAlpha *= .4; c.lineWidth = 2; c.strokeStyle = KB.color(col, env.dark); c.stroke(); c.restore(); };
  const UI = new Map(); C.pick = (id, v) => { if (v !== undefined) UI.set(id, v); return UI.get(id) || null; };
  C.scale = (e, l) => Math.min(Math.abs(e.w) / l.w, Math.abs(e.h) / l.h) || 0;
  C.paintLayout = (c, e, l, env, pick) => { C.panel(c, l.w, l.h, env, e.color); for (const b of l.boxes) C.paintBox(c, b, env, e.color, pick); };
  /* Pole pod punktem tablicy (x, y); działa też po obrocie elementu. */
  C.locate = (e, l, x, y, m = 4) => { const [cx, cy] = KB.center(e), [dx, dy] = KB.rot(x - cx, y - cy, -(e.rot || 0)), k = C.scale(e, l); if (!k) return null; const px = dx / k + l.w / 2, py = dy / k + l.h / 2; for (let i = l.boxes.length - 1; i >= 0; i--) { const b = l.boxes[i]; if (b.act && px >= b.x - m && px <= b.x + b.w + m && py >= b.y - m && py <= b.y + b.h + m) return b; } return null; };
  /* Nowa treść zmienia wysokość elementu, a skala i lewy górny róg zostają. */
  C.resized = (n, e, a, b) => { const k = C.scale(e, a) || 1, w = b.w * k, h = b.h * k, [cx, cy] = KB.center(e), [dx, dy] = KB.rot((w - Math.abs(e.w)) / 2, (h - Math.abs(e.h)) / 2, e.rot || 0); return { ...n, w, h, x: cx + dx - w / 2, y: cy + dy - h / 2 }; };
  C.update = (e, ch) => { const n = { ...e, ...ch }; return C.resized(n, e, C.layout(e), C.layout(n)); };
  C.make = (data, color) => { const d = C.clean({ seed: Math.floor(Math.random() * 1e6), ...data }), e = { id: KB.uid(), type: 'cw.quiz', color: color || 'ink', x: 0, y: 0, w: 1, h: 1, data: d, ans: [] }, l = C.layout(e); return { ...e, w: l.w, h: l.h }; };

  /* Wolne miejsce na stronie; gdy go nie ma, obok albo pod innymi elementami, tak żeby całość wyszła jak najmniejsza. */
  C.spot = (occ, w, h) => {
    const F = KB.FRAME, hit = r => occ.some(b => KB.overlap(KB.pad(b, 12), r)); for (let y = F.y + 24; y + h <= F.y + F.h - 16; y += 24) for (let x = F.x + 24; x + w <= F.x + F.w - 16; x += 24) if (!hit({ x, y, w, h })) return { x, y };
    if (!occ.length) return { x: Math.max(24, (F.w - w) / 2), y: 24 }; let best = null; const G = 30;
    for (const b of occ) for (const [x, y] of [[b.x + b.w + G, b.y], [b.x + b.w + G, 24], [b.x, b.y + b.h + G], [24, b.y + b.h + G]]) { const q = { x, y, w, h }; if (hit(q)) continue; const u = KB.union([F, ...occ, q]), s = Math.max(u.w / F.w, u.h / F.h) + (u.w / F.w + u.h / F.h) * .01 + (x + y) * 1e-7; if (!best || s < best.s) best = { x, y, s }; }
    if (best) return { x: best.x, y: best.y }; const U = KB.union(occ); return { x: U.x, y: U.y + U.h + G };
  };
  C.place = (app, list) => { const occ = app.els.map(KB.bounds), one = !Array.isArray(list); list = [].concat(list).map(e => { const n = { ...e, ...(({ x, y }) => ({ x, y }))(C.spot(occ, e.w, e.h)) }; occ.push(KB.bounds(n)); return n; }); app.add(list); if (!one && list.length > 1) app.select([]); const U = KB.union(list.map(KB.bounds)), v = app.view(), s = document.querySelector('.stage'); if (innerWidth <= 640 && !document.querySelector('.drawer.mini') && document.querySelector('.drawer')) { app.settings.mini = true; app.keep(); app.refresh(); } if (!KB.inside(U, { x: v.x, y: v.y, w: s.clientWidth / v.z, h: (s.clientHeight - 76) / v.z })) app.fit(); return list; };

  if (!KB.types) return;
  /* ---------- na tablicy ---------- */
  const cur = (e, app) => app.els.find(o => o.id === e.id), h = KB.h;
  C.tapAct = (e, app, a, then = () => {}) => {
    const d = C.clean(e.data), put = ch => { app.replace(C.update(e, ch)); then(); }; if (!a) return;
    if (a.k === 'check') { C.pick(e.id, 0); return put({ checked: true, reveal: false }); } if (a.k === 'reset') { C.pick(e.id, 0); return put({ ans: [], checked: false, reveal: false, hint: false, data: { ...e.data, seed: (d.seed + 7) % 1e9 } }); } if (a.k === 'hint') return put({ hint: !e.hint }); if (a.k === 'reveal') { C.pick(e.id, 0); return put({ reveal: !e.reveal }); }
    if (e.reveal) return;
    if (a.k === 'gap' && d.mode === 'type') { const v = C.cleanAns(d, e.ans); C.ask(`Luka ${a.i + 1}|Gap ${a.i + 1}`, v[a.i] || '', s => { const o = cur(e, app); if (!o) return; const n = C.cleanAns(d, o.ans); n[a.i] = s.trim() || null; e = o; put({ ans: n, checked: false }); }); return; }
    const r = C.act(d, e.ans, C.pick(e.id), a); C.pick(e.id, r.pick || 0); if (JSON.stringify(r.ans) === JSON.stringify(C.cleanAns(d, e.ans))) { app.redraw(); then(); } else put({ ans: r.ans, checked: false });
  };
  C.ask = (title, val, ok) => { const i = h('input', { value: val, maxlength: '100', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': L(title), style: 'width:100%;min-height:52px;font-size:1.3rem;padding:6px 12px;border:1px solid var(--mu);border-radius:10px;background:var(--bg);color:var(--tx)', onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); go(); } } }), go = () => { d.close(); ok(i.value); }, d = KB.dialog(title, [i, C.extra && C.extra(), h('div', { class: 'row end' }, h('button', { type: 'button', class: 'b txt main', onclick: go }, L('Wpisz|Enter')))], { class: 'small' }); i.focus(); i.select(); };
  /* Silnik nie podaje miejsca kliknięcia zaznaczonego elementu, dlatego moduł sam je zapamiętuje. */
  let last = null; document.addEventListener('pointerdown', e => { last = e.target && e.target.id === 'ov' ? [e.clientX, e.clientY] : null; }, true); document.addEventListener('keydown', () => { last = null; }, true);
  C.pointer = app => { if (!last) return null; const r = document.getElementById('ov').getBoundingClientRect(), v = app.view(); return [(last[0] - r.left) / v.z + v.x, (last[1] - r.top) / v.z + v.y]; };
  const tap = (e, app, x, y) => { const b = C.locate(e, C.layout(e), x, y); if (b) C.tapAct(e, app, b.act); };
  KB.types['cw.quiz'] = {
    name: e => { const d = C.clean(e.data), t = safe(d.q) || safe(L(C.KINDS[d.kind])); return `Ćwiczenie: ${t}|Exercise: ${t}`; },
    draw(c, e, env) { const l = C.layout(e), k = C.scale(e, l); if (!k) return; c.scale(k, k); c.translate(-l.w / 2, -l.h / 2); C.paintLayout(c, e, l, env, C.pick(e.id)); },
    tap, edit(e, app) { const p = C.pointer(app); p ? tap(e, app, ...p) : C.play(e, app); },
    actions: (e, app) => [KB.btn('play', 'Rozwiąż w oknie|Solve in a window', () => C.play(e, app), { text: L('Rozwiąż|Solve') }), KB.btn('pen', 'Edytuj ćwiczenie|Edit exercise', () => C.editor(app, C.clean(e.data).kind, e), { text: L('Edytuj|Edit') }), KB.btn('reset', 'Od nowa|Start again', () => C.tapAct(cur(e, app), app, { k: 'reset' }))]
  };
  /* Rozwiązywanie w oknie: ten sam obraz, a każde pole jest zwykłym przyciskiem dla klawiatury i czytnika ekranu. */
  C.play = (e0, app) => {
    const box = h('div', { style: 'position:relative' }), live = h('p', { role: 'status', style: 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);margin:0' }), d = KB.dialog('Ćwiczenie|Exercise', [box, live], { class: 'cw-play' });
    const draw = () => {
      const e = cur(e0, app); if (!e) { d.close(); return; } const avail = Math.max(280, d.querySelector('.body').clientWidth - (innerWidth < 640 ? 16 : 40)), W = Math.min(C.width(C.clean(e.data)), Math.max(360, avail)), l = C.layout(e, W), k = Math.min(1, avail / W), r = Math.min(3, (window.devicePixelRatio || 1)) * k, cv = h('canvas', { width: Math.ceil(l.w * r), height: Math.ceil(l.h * r), 'aria-hidden': 'true', style: `width:${l.w * k}px;height:${l.h * k}px;display:block;border-radius:16px;background:${app.dark ? '#202428' : '#fdfdfb'}` }), c = cv.getContext('2d'), P = C.pick(e.id), at = [...box.querySelectorAll('button')].indexOf(document.activeElement);
      c.scale(r, r); C.paintLayout(c, e, l, { doc: app.doc, dark: app.dark }, P); const read = l.boxes.filter(b => b.k === 'text' && !b.act && !b.live).map(b => b.t).filter(Boolean).join(' ');
      box.style.width = l.w * k + 'px'; box.style.margin = '0 auto'; box.replaceChildren(cv, h('p', { style: 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);margin:0' }, read), ...l.boxes.filter(b => b.act).map(b => h('button', { type: 'button', 'aria-label': `${b.al || b.t}${b.mark === true ? ' ✓' : b.mark === false ? ' ✗' : ''}`, 'aria-pressed': ['opt', 'tf'].includes(b.act.k) ? String(!!b.on) : P && P.k === b.act.k && P.i === b.act.i ? 'true' : null, style: `position:absolute;left:${b.x * k}px;top:${b.y * k}px;width:${b.w * k}px;height:${b.h * k}px;background:none;border:0;border-radius:12px;padding:0;cursor:pointer`, onclick: () => C.tapAct(cur(e0, app), app, b.act, draw) }))); if (live.textContent !== l.msg) live.textContent = l.msg; if (at >= 0) { const bs = box.querySelectorAll('button'); (bs[at] || bs[bs.length - 1])?.focus({ preventScroll: true }); }
    }; if (innerWidth < 640) d.querySelector('.body').style.padding = '8px'; draw(); KB.loadImages(app.doc).then(() => d.isConnected && draw());
  };

  /* ---------- edytor ---------- */
  document.head.append(h('style', {}, `
.cw-ed{display:grid;gap:10px}.cw-ed>*{min-width:0}.cw-ed p{margin:0}.cw-ed .mu{color:var(--mu);font-size:.9rem}
.cw-ed label.f{display:grid;gap:3px;font-size:.9rem}.cw-in{width:100%;min-width:0;min-height:var(--b);padding:8px 10px;border:1px solid var(--mu);border-radius:10px;background:var(--bg);color:var(--tx);font:inherit;resize:vertical}
.cw-row{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:center;margin:6px 0}.cw-row.two{grid-template-columns:1fr 1fr auto}.cw-row input[type=radio],.cw-row input[type=checkbox]{width:26px;height:26px;accent-color:var(--ac);margin:0 4px}
.cw-ws{display:flex;flex-wrap:wrap;gap:6px}.cw-ws .b{border-color:var(--ln);height:auto;min-height:40px;max-width:100%}
.cw-pic{position:relative;cursor:crosshair;touch-action:manipulation;border:1px solid var(--ln);width:fit-content;max-width:100%}.cw-pic img{display:block;max-width:100%;max-height:46vh}.cw-pic b{position:absolute;width:32px;height:32px;margin:-16px;border-radius:50%;background:#111417;color:#fff;border:2px solid #fff;display:grid;place-items:center;pointer-events:none}
.cw-pv{overflow:auto;max-height:420px;border-radius:12px;background:var(--hv);padding:8px}.cw-pv canvas{display:block;margin:auto;max-width:100%}.cw-warn{font-weight:600;color:#9a4a00}:root[data-theme=dark] .cw-warn{color:#ffc27a}.dlg.cw-play{width:min(940px,96vw)}`));
  const area = (v, on, rows, o = {}) => { const t = h('textarea', { class: 'cw-in', rows: String(rows), maxlength: '4000', oninput: e => on(e.target.value), ...o }); t.value = v || ''; return t; }, inp = (v, on, o = {}) => h('input', { class: 'cw-in', value: v || '', maxlength: '300', autocomplete: 'off', oninput: e => on(e.target.value), ...o }), F = (label, el) => h('label', { class: 'f' }, L(label), el), check = (label, on, f) => h('label', { class: 'row', style: 'margin:0' }, h('input', { type: 'checkbox', checked: on, onchange: e => f(e.target.checked) }), L(label)), lines = v => v.split('\n').map(s => s.trim()).filter(Boolean);
  const NEW = { one: { opts: [{ t: '', ok: true }, { t: '' }, { t: '' }] }, many: { opts: [{ t: '' }, { t: '' }, { t: '' }] }, tf: { items: [{ t: '', ok: true }, { t: '' }] }, gaps: {}, pairs: { pairs: [] }, order: { items: [] }, label: { pts: [] } }, drafts = {};
  C.editor = (app, kind, e, start) => {
    if (start) drafts[kind] = { d: C.clean({ ...start, kind }) }; const st = e ? { d: C.clean(e.data) } : drafts[kind] = drafts[kind] || { d: C.clean({ ...NEW[kind], kind }) }, d = st.d, was = JSON.stringify(d), body = h('div', { class: 'cw-ed' }), warn = h('p', { class: 'cw-warn', role: 'status' }), pv = h('div', { class: 'cw-pv' }), ok = h('button', { type: 'button', class: 'b txt main', onclick: () => { saved = true; dl.close(); } }, L(e ? 'Zapisz zmiany|Save changes' : 'Wstaw na tablicę|Put on the board')); let saved = false, dl;
    const doc = () => st.src ? { ...app.doc, assets: { ...app.doc.assets, 'cw-tmp': st.src } } : app.doc;
    const show = () => { const p = C.problem(d); warn.textContent = L(p); ok.disabled = !!p && !e; const x = { ...C.make(d), color: 'ink' }, l = C.layout(x), cv = h('canvas', { width: Math.ceil(l.w), height: Math.ceil(l.h), role: 'img', 'aria-label': L('Podgląd ćwiczenia|Exercise preview'), style: `width:${l.w * .7}px;background:${app.dark ? '#202428' : '#fdfdfb'};border-radius:12px` }), go = () => { const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); C.paintLayout(c, x, l, { doc: doc(), dark: app.dark }, null); }; go(); if (d.img) { const im = KB.image(doc(), d.img); if (im && !im.complete) im.ready.then(go); } pv.replaceChildren(cv); };
    const again = () => { const a = body.contains(document.activeElement); body.replaceChildren(...[F('Polecenie|Instruction', area(d.q, v => { d.q = v; show(); }, 2, { placeholder: L(FIRST[kind]), maxlength: '600' })), ...FORM[kind](), more()].flat(9).filter(Boolean)); show(); if (a) body.querySelector('[data-f]')?.focus(); };
    const del = (list, i) => KB.btn('trash', 'Usuń|Delete', () => { list.splice(i, 1); again(); }), addB = (t, list, v, max) => list.length < max && KB.btn('plus', t, () => { list.push(v()); again(); [...body.querySelectorAll('.cw-row')].pop()?.querySelector('.cw-in')?.focus(); }, { text: true, class: 'txt' });
    const load = async f => { if (!f) return; try { const im = await KB.readImage(f); st.src = im.src; Object.assign(d, { img: 'cw-tmp', iw: im.w, ih: im.h }); again(); } catch { KB.toast('Nie udało się odczytać obrazu. Użyj PNG, JPEG, WebP lub SVG.|Could not read the image. Use PNG, JPEG, WebP or SVG.'); } }, pic = () => h('div', { class: 'row', style: 'margin:0' }, KB.btn('image', d.img ? 'Zmień obraz|Change image' : 'Wgraj obraz|Upload image', async () => load(await KB.pickFile('image/png,image/jpeg,image/webp,image/svg+xml')), { text: true, class: 'txt' }), d.img && kind !== 'label' && KB.btn('trash', 'Usuń obraz|Remove image', () => { d.img = ''; again(); }));
    let open = !!(d.hint || d.okMsg || d.noMsg || d.img && kind !== 'label');
    const more = () => h('details', { open, ontoggle: x => { open = x.target.open; } }, h('summary', { style: 'cursor:pointer;padding:8px 0;font-weight:600' }, L('Ilustracja, wskazówka i komunikaty|Picture, hint and messages')), h('div', { class: 'cw-ed' }, kind !== 'label' && pic(), F('Wskazówka|Hint', inp(d.hint, v => { d.hint = v; show(); })), F('Komunikat, gdy dobrze|Message when correct', inp(d.okMsg, v => { d.okMsg = v; }, { placeholder: L('Bardzo dobrze!|Well done!'), maxlength: '200' })), F('Komunikat, gdy źle|Message when wrong', inp(d.noMsg, v => { d.noMsg = v; }, { placeholder: L('Jeszcze nie wszystko się zgadza.|Not everything is right yet.'), maxlength: '200' }))));
    const opts = () => [h('p', { class: 'mu' }, L(kind === 'one' ? 'Zaznacz kółkiem poprawną odpowiedź.|Mark the correct answer.' : 'Zaznacz wszystkie poprawne odpowiedzi.|Tick all correct answers.')), h('div', {}, d.opts.map((o, i) => h('div', { class: 'cw-row' }, h('input', { type: kind === 'one' ? 'radio' : 'checkbox', name: 'cw-ok', checked: o.ok, 'aria-label': `${L('Poprawna|Correct')}: ${i + 1}`, onchange: x => { if (kind === 'one') d.opts.forEach(q => { q.ok = q === o; }); else o.ok = x.target.checked; show(); } }), inp(o.t, v => { o.t = v; show(); }, { 'aria-label': `${L('Odpowiedź|Answer')} ${i + 1}`, placeholder: `${L('Odpowiedź|Answer')} ${i + 1}` }), del(d.opts, i)))), addB('Dodaj odpowiedź|Add an answer', d.opts, () => ({ t: '', ok: false }), 12), check('Losowa kolejność odpowiedzi|Shuffle the answers', d.shuffle, v => { d.shuffle = v; show(); })];
    const modes = () => [KB.seg('Sposób uzupełniania|How to fill in', { bank: 'Słowa do wyboru|Word bank', type: 'Wpisywanie|Typing' }, d.mode, v => { d.mode = v; again(); }), d.mode === 'bank' ? F('Dodatkowe słowa dla zmyłki (po przecinku)|Extra distractor words (comma separated)', inp(d.extra.join(', '), v => { d.extra = v.split(',').map(s => s.trim()).filter(Boolean).slice(0, 20); show(); })) : check('Wielkość liter ma znaczenie|Capital letters matter', d.strict, v => { d.strict = v; })];
    const FORM = {
      one: opts, many: opts,
      tf: () => [h('div', {}, d.items.map((o, i) => h('div', { class: 'cw-row two', style: 'grid-template-columns:1fr auto auto' }, inp(o.t, v => { o.t = v; show(); }, { 'aria-label': `${L('Zdanie|Statement')} ${i + 1}`, placeholder: `${L('Zdanie|Statement')} ${i + 1}` }), h('select', { class: 'cw-in', style: 'width:auto', 'aria-label': `${L('Zdanie|Statement')} ${i + 1}`, onchange: x => { o.ok = x.target.value === '1'; show(); } }, h('option', { value: '1', selected: o.ok }, L('Prawda|True')), h('option', { value: '0', selected: !o.ok }, L('Fałsz|False'))), del(d.items, i)))), addB('Dodaj zdanie|Add a statement', d.items, () => ({ t: '', ok: false }), 20)],
      gaps: () => { const ws = h('div', { class: 'cw-ws' }), fill = () => { const w = C.words(d.text); ws.replaceChildren(...w.slice(0, 200).map((q, i) => h('button', { type: 'button', class: 'b', 'aria-pressed': String(q.gap), onclick: () => { d.text = ta.value = C.toggleGap(d.text, i); fill(); show(); ws.children[i]?.focus(); } }, q.t.replace(/\|/g, ' / ')))); hint.hidden = !w.length; }, hint = h('p', {}, L('Kliknij słowa, które mają zniknąć:|Click the words to hide:')), ta = area(d.text, v => { d.text = v; fill(); show(); }, 4, { 'data-f': '1', placeholder: L('Wczoraj Ania poszła do kina.|Yesterday Ann went to the cinema.') }); fill(); return [F('Tekst|Text', ta), hint, ws, h('p', { class: 'mu' }, L('Lukę można też wpisać w nawiasie: [poszła]. Kilka poprawnych odpowiedzi rozdziel kreską: [poszła¦poszedł].|You can also type a gap in brackets: [went]. Separate alternative answers with a bar: [went¦walked].').replace('¦', '|')), modes()]; },
      pairs: () => [F('Pary, każda w osobnym wierszu|Pairs, one per line', area(st.pt ?? d.pairs.map(p => p.join(' = ')).join('\n'), v => { st.pt = v; d.pairs = C.parsePairs(v).slice(0, 14); show(); }, 7, { 'data-f': '1', placeholder: L('kot = cat\npies = dog\nkoń = horse|cat = kot\ndog = pies\nhorse = koń') })), h('p', { class: 'mu' }, L('Lewą i prawą stronę oddziel znakiem =. Najwyżej 14 par.|Separate the left and right side with =. Up to 14 pairs.'))],
      order: () => [KB.seg('Układ|Layout', { list: 'Lista|List', row: 'Słowa w zdaniu|Words in a sentence' }, d.row ? 'row' : 'list', v => { if (d.row === (v === 'row')) return; d.row = v === 'row'; const s = st.pt; delete st.pt; if (!d.row) d.end = ''; if (s) { if (d.row) { const q = C.sentence(s); d.items = q.items; d.end = q.end; } else d.items = lines(s); } again(); }), d.row ? [F('Poprawne zdanie|Correct sentence', area(st.pt ?? (d.items.join(' ') + d.end), v => { st.pt = v; const q = C.sentence(v); d.items = q.items.slice(0, 30); d.end = q.end; show(); }, 2, { 'data-f': '1' })), F('Inne poprawne kolejności, każda w osobnym wierszu|Other correct orders, one per line', area(d.alts.join('\n'), v => { d.alts = lines(v).slice(0, 12); }, 2))] : F('Elementy w poprawnej kolejności, każdy w osobnym wierszu|Items in the correct order, one per line', area(st.pt ?? d.items.join('\n'), v => { st.pt = v; d.items = lines(v).slice(0, 30); show(); }, 7, { 'data-f': '1' }))],
      label: () => { const im = d.img && KB.image(doc(), d.img), box = im && h('div', { class: 'cw-pic', onclick: x => { const r = box.firstChild.getBoundingClientRect(); if (d.pts.length >= 30) return; d.pts.push({ x: clamp((x.clientX - r.left) / r.width, 0, 1), y: clamp((x.clientY - r.top) / r.height, 0, 1), t: '' }); again(); [...body.querySelectorAll('.cw-row')].pop()?.querySelector('.cw-in')?.focus(); } }, h('img', { src: im.src, alt: L('Obraz do podpisania|Image to label') }), d.pts.map((p, i) => h('b', { style: `left:${p.x * 100}%;top:${p.y * 100}%` }, String(i + 1)))); return [pic(), im && h('p', {}, L('Kliknij na obrazie miejsce, które uczeń ma podpisać.|Click a place on the image for the student to label.')), box, h('div', {}, d.pts.map((p, i) => h('div', { class: 'cw-row' }, h('b', {}, `${i + 1}.`), inp(p.t, v => { p.t = v; show(); }, { maxlength: '100', 'aria-label': `${L('Podpis|Label')} ${i + 1}`, placeholder: L('Podpis|Label') }), del(d.pts, i)))), modes()]; }
    };
    again(); dl = KB.dialog(C.KINDS[kind], [body, C.extra && C.extra(), h('h3', {}, L('Podgląd|Preview')), pv, warn, h('div', { class: 'row end' }, ok)], { onclose: () => {
      if (!e && !saved) return; if (e && JSON.stringify(d) === was && !st.src) return; if (d.img === 'cw-tmp') { d.img = app.addAsset(st.src); }
      if (e) { const o = cur(e, app); if (!o) return; C.pick(e.id, 0); app.replace(C.update(o, { data: d, ans: [], checked: false, reveal: false, hint: false })); const p = C.problem(d); if (p) KB.toast(p); } else { delete drafts[kind]; C.place(app, C.make(d)); KB.toast('Kliknij odpowiedź na tablicy albo wybierz „Rozwiąż”.|Click an answer on the board or choose “Solve”.'); }
    } }); if (!e) body.querySelector('.cw-in')?.focus();
  };
  C.buttons = app => Object.entries(C.KINDS).map(([k, t]) => h('button', { type: 'button', class: 'b txt', onclick: () => C.editor(app, k) }, L(t)));
})(typeof window !== 'undefined' ? window : globalThis);
