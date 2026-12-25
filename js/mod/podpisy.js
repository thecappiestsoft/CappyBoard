/* CappyBoard – podpisy ze strzałkami na ilustracji albo własnym zdjęciu, z ukrywaniem i ćwiczeniem. © 2026 CappySoft.pl, licencja MIT

   Moduł jest samodzielny: potrzebuje tylko silnika (core, render, ui, app). Układ i ocena działają też w Node (testy).
   KB.podpisy.ART[nazwa]                     ilustracje rysowane w kodzie: { name, w, h, draw(c, dark), labels: [{ k, t, x, y, lv, side }] }
                                             lv: poziomy oddzielone odstępem, side: l | r | m (m = kolumna w miejscu mid ilustracji)
   KB.podpisy.set(nazwa, poziom)             zestaw podpisów ilustracji dla poziomu → [{ k }]
   KB.podpisy.make({ art, lv } | { img, iw, ih, labels }) → element „pod.obraz”
   KB.podpisy.insert(app, element)           wstawia w wolne miejsce strony
   KB.podpisy.photo(app, plik?)              własne zdjęcie: wybór pliku i okno podpisywania
   KB.podpisy.fromImage(app, element)        zamienia zwykły obraz z tablicy na obraz z podpisami
   KB.podpisy.edit(element, app)             okno podpisów
   KB.podpisy.grab(typ, f)                   przeciąganie wewnątrz elementu: f(e, app, x, y) → { move(x, y), end(x, y, przesunięto), cancel() } albo null
   Dane: { art | img, iw, ih, seed, extra: [mylące nazwy], labels: [{ k | t, x, y (0–1), side, bx, by (własne miejsce napisu), hid }] } */
(function (G) {
  'use strict';
  const KB = G.KB, P = KB.podpisy = {}, clamp = KB.clamp, L = s => { const i = s.indexOf('|'); return i < 0 ? s : KB.lang === 'en' ? s.slice(i + 1) : s.slice(0, i); };
  const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '', arr = v => Array.isArray(v) ? v : [], obj = v => v && typeof v === 'object' ? v : {}, num = (v, d, a, b) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d;
  P.ART = {}; const artOf = n => typeof n === 'string' && Object.hasOwn(P.ART, n) ? P.ART[n] : null;
  P.set = (name, lv) => (artOf(name)?.labels || []).filter(l => !lv || l.lv.split(' ').includes(lv)).map(l => ({ k: l.k }));

  /* ---------- model ---------- */
  P.clean = data => {
    const d = obj(data), A = artOf(d.art), o = { art: str(d.art, 60), img: str(d.img, 80), iw: num(d.iw, 4, 1, 1e5), ih: num(d.ih, 3, 1, 1e5), seed: num(d.seed, 1, 0, 1e9), extra: arr(d.extra).slice(0, 20).map(s => str(s, 80)).filter(s => s.trim()) };
    if (A) { o.iw = A.w; o.ih = A.h; }
    o.labels = arr(d.labels).slice(0, 40).map(v => { v = obj(v); const q = A && A.labels.find(l => l.k === v.k), p = { x: num(v.x, q ? q.x / A.w : .5, 0, 1), y: num(v.y, q ? q.y / A.h : .5, 0, 1), side: ['l', 'r', 'm'].includes(v.side) ? v.side : q && q.side || '', hid: !!v.hid, t: typeof v.t === 'string' ? str(v.t, 80) : q ? L(q.t) : '', raw: v }; if (typeof v.bx === 'number' && typeof v.by === 'number') { p.bx = num(v.bx, 0, -2, 3); p.by = num(v.by, 0, -2, 3); } return p; });
    return o;
  };
  P.norm = s => String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
  P.shuffle = (n, seed) => { let s = (seed * 2654435761 ^ 0x9e3779b9) >>> 0; const a = Array.from({ length: n }, (_, i) => i), r = () => { s = s + 0x6D2B79F5 >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  P.bank = d => [...d.labels.map(l => l.t), ...d.extra];
  /* ans[i] = numer nazwy z banku włożonej w miejsce i albo null; każda nazwa najwyżej raz. */
  P.answers = (d, ans) => { const n = P.bank(d).length, used = new Set(); return d.labels.map((_, i) => { const v = arr(ans)[i]; return Number.isInteger(v) && v >= 0 && v < n && !used.has(v) ? (used.add(v), v) : null; }); };
  P.put = (d, ans, slot, name) => { const a = P.answers(d, ans); for (let i = 0; i < a.length; i++) if (a[i] === name) a[i] = null; if (slot >= 0 && slot < a.length) a[slot] = name; return a; };
  P.score = (d, ans) => { const a = P.answers(d, ans), B = P.bank(d), ok = a.map((v, i) => v === null ? null : P.norm(B[v]) === P.norm(d.labels[i].t)), n = ok.filter(v => v).length; return { ok, n, total: ok.length, empty: ok.filter(v => v === null).length, all: ok.length > 0 && n === ok.length }; };

  /* ---------- układ ---------- */
  const FS = 22, LH = 1.25, M = 10, GAP = 26, TOTAL = 640, MAXW = 236, wrap = (t, w, fs = FS) => KB.layout({ text: t, size: fs, bold: true }, w), wid = (t, fs = FS) => KB.measure(t, { size: fs, bold: true });
  const box = (t, max, min = 0) => { const lines = wrap(t || '…', max - 22), w = Math.max(min, Math.min(max, Math.max(...lines.map(s => wid(s))) + 22)); return { lines, w, h: lines.length * FS * LH + 12 }; };
  /* Miejsce w ćwiczeniu ma stałą wysokość, żeby układ nie skakał: długa nazwa dostaje mniejszą czcionkę albo dwa wiersze. */
  const slot = (t, w) => { let fs = FS; while (fs > 18 && wid(t, fs) > w - 16) fs--; const one = wid(t, fs) <= w - 16; if (!one) fs = 17; return { lines: one ? [t] : wrap(t, w - 10, fs).slice(0, 2), fs, w, h: 44 }; };
  /* Ustawia napisy jednej kolumny jeden pod drugim, jak najbliżej celów i bez krzyżowania strzałek. */
  const stack = (B, H, X) => {
    if (!B.length) return H; const g = 7, sum = B.reduce((s, b) => s + b.h, 0) + g * (B.length - 1); H = Math.max(H, sum); let o = B.slice().sort((a, b) => a.ty - b.ty);
    const run = () => { let y = 0; for (const b of o) { b.y = Math.max(y, b.ty - b.h / 2); y = b.y + b.h + g; } y = H; for (let i = o.length - 1; i >= 0; i--) { o[i].y = Math.min(o[i].y, y - o[i].h); y = o[i].y - g; } };
    const cross = (a, b) => { const x = X(a), x2 = X(b), f = (p, q, r, s, t, u) => (q - s) * (t - r) - (p - r) * (u - s), a1 = [x, a.y + a.h / 2, a.tx, a.ty], b1 = [x2, b.y + b.h / 2, b.tx, b.ty]; return f(a1[0], a1[1], b1[0], b1[1], b1[2], b1[3]) * f(a1[2], a1[3], b1[0], b1[1], b1[2], b1[3]) < 0 && f(b1[0], b1[1], a1[0], a1[1], a1[2], a1[3]) * f(b1[2], b1[3], a1[0], a1[1], a1[2], a1[3]) < 0; };
    run(); for (let k = 0; k < 60; k++) { const i = o.findIndex((b, j) => j + 1 < o.length && cross(b, o[j + 1])); if (i < 0) break; [o[i], o[i + 1]] = [o[i + 1], o[i]]; run(); } return H;
  };
  const flow = (B, x, y, w, gap = 8) => { let row = [], cx = 0; const rows = [row]; for (const b of B) { if (row.length && cx + b.w > w) { rows.push(row = []); cx = 0; } row.push(b); cx += b.w + gap; } for (const r of rows) { if (!r.length) continue; let X = x + (w - r.reduce((s, b) => s + b.w, 0) - gap * (r.length - 1)) / 2; const h = Math.max(...r.map(b => b.h)); for (const b of r) { b.x = X; b.y = y + (h - b.h) / 2; X += b.w + gap; } y += h + gap; } return y; };
  const cache = new WeakMap();
  P.layout = e => {
    let c = cache.get(e); if (c && c.lang === KB.lang) return c.v; const d = P.clean(e.data), A = artOf(d.art), quiz = !!e.quiz && d.labels.length > 0, rev = quiz && !!e.reveal, bank = P.bank(d), ans = quiz ? rev ? d.labels.map((_, i) => i) : P.answers(d, e.ans) : [], sc = quiz && (rev || e.checked) ? P.score(d, ans) : null;
    const midq = quiz && !!(A && A.mid) && d.labels.some(l => l.side === 'm'), slotW = quiz ? clamp(Math.max(90, ...bank.map(t => box(t, MAXW).w)), 90, midq ? 204 : MAXW) : 0;
    const chips = quiz ? P.shuffle(bank.length, d.seed).map(j => ({ k: 'chip', j, ...box(bank[j], 420), used: ans.includes(j) })) : [];
    const T = quiz ? [['check', 'Sprawdź|Check', !rev], ['reset', 'Od nowa|Start again', true], ['reveal', rev ? 'Ukryj odpowiedzi|Hide answers' : 'Pokaż odpowiedzi|Show answers', true]] : [['all', d.labels.some(l => !l.hid) ? 'Ukryj podpisy|Hide labels' : 'Pokaż podpisy|Show labels', d.labels.length > 0], ['quiz', 'Zamień w ćwiczenie|Turn into an exercise', d.labels.length > 0]], btns = T.filter(b => b[2]).map(([act, t]) => ({ k: 'btn', act, main: act === 'check', lines: [L(t)], w: wid(L(t), 19) + 32, h: 38 }));
    let msg = '', role = ''; if (rev) { msg = L('Poprawne odpowiedzi|Correct answers'); role = 'green'; } else if (sc) { role = sc.all ? 'green' : 'red'; msg = sc.all ? `✓ ${L('Bardzo dobrze!|Well done!')} ${sc.n}/${sc.total}` : `✗ ${L('Dobrze|Correct')}: ${sc.n}/${sc.total}${sc.empty ? ` · ${L('brakuje|missing')}: ${sc.empty}` : ''}`; }
    /* podpisy w kolumnach obok obrazu, a w ćwiczeniu nazwy leżą pod nim; całość ma stałą wysokość, żeby mieściła się na stronie */
    const labs = d.labels.map((l, i) => { const v = quiz ? ans[i] === null ? '' : bank[ans[i]] : l.t, b = quiz ? slot(v, slotW) : box(v, MAXW); return { k: quiz ? 'slot' : 'lab', i, ...b, hid: !quiz && l.hid, filled: quiz && ans[i] !== null, mark: sc ? sc.ok[i] : null, side: l.side || (l.x < .5 ? 'l' : 'r'), l, name: v }; });
    const col = s => labs.filter(b => b.side === s && b.l.bx === undefined), wl = Math.max(0, ...col('l').map(b => b.w)), wr = Math.max(0, ...col('r').map(b => b.w)), need = s => col(s).reduce((q, b) => q + b.h + 7, 0);
    let PH = TOTAL, ph = 0; const pic = { x: 0, y: M, w: 0, h: 0 }; let W = 0; const wide = bank.length > 12 ? 1240 : 900;
    for (let k = 0; k < 4; k++) { ph = Math.max(quiz ? midq ? 580 : 300 : 560, PH); pic.h = ph; pic.w = ph * d.iw / d.ih; if (pic.w > 900) { pic.w = 900; pic.h = 900 * d.ih / d.iw; } W = 2 * M + pic.w + (wl ? wl + GAP : 0) + (wr ? wr + GAP : 0); if (!quiz) break; const bh = flow(chips.map(c => ({ ...c })), 0, 0, Math.max(W, wide) - 2 * M) + 8; if (Math.abs(TOTAL + 6 - bh - PH) < 1) break; PH = TOTAL + 6 - bh; }
    if (quiz) W = Math.max(W, wide); const inner = pic.w + (wl ? wl + GAP : 0) + (wr ? wr + GAP : 0); pic.x = (W - inner) / 2 + (wl ? wl + GAP : 0); const colH = Math.max(pic.h, need('l'), need('r'), need('m')), mx = A && A.mid ? pic.x + A.mid / A.w * pic.w : pic.x + pic.w / 2; pic.y = M + (colH - pic.h) / 2;
    for (const b of labs) { b.tx = pic.x + b.l.x * pic.w; b.ty = pic.y + b.l.y * pic.h - M; b.x = b.side === 'l' ? pic.x - GAP - b.w : b.side === 'r' ? pic.x + pic.w + GAP : mx - b.w / 2; }
    for (const s of ['l', 'r', 'm']) stack(col(s), colH, b => s === 'l' ? b.x + b.w : s === 'r' ? b.x : b.tx > b.x + b.w / 2 ? b.x + b.w : b.x);
    for (const b of labs) { b.y += M; b.ty += M; if (b.l.bx !== undefined) { b.x = pic.x + b.l.bx * pic.w - b.w / 2; b.y = pic.y + b.l.by * pic.h - b.h / 2; } }
    /* numery miejsc idą po kolei: lewa kolumna z góry na dół, środkowa, prawa */
    [...labs].sort((a, b) => 'lmr'.indexOf(a.side) - 'lmr'.indexOf(b.side) || a.y - b.y).forEach((b, i) => { b.num = i + 1; });
    let y = M + colH + 12; if (quiz) y = flow(chips, M, y, W - 2 * M) + 4; const note = msg ? { k: 'msg', lines: [msg], role, w: wid(msg) + 16, h: 38 } : null; const row = note ? [...btns, note] : btns; if (row.length) y = flow(row, M, y, W - 2 * M, 12);
    /* napisy przeciągnięte poza obraz powiększają element */
    const all = [...labs, ...chips, ...row], u = KB.union([{ x: 0, y: 0, w: W, h: y - 8 + M }, ...all.map(b => KB.pad(b, M))]), dx = -u.x, dy = -u.y; for (const b of all) { b.x += dx; b.y += dy; if (b.tx !== undefined) { b.tx += dx; b.ty += dy; } } pic.x += dx; pic.y += dy;
    const v = { w: u.w, h: u.h, ox: dx, oy: dy, pic, labs, chips, btns, note, d, quiz, bank, ans, sc, msg, rev }; cache.set(e, { lang: KB.lang, v }); return v;
  };
  P.scale = (e, l) => Math.min(Math.abs(e.w) / l.w, Math.abs(e.h) / l.h) || 0;
  /* Punkt tablicy w układzie elementu i z powrotem. */
  P.local = (e, l, x, y) => { const [cx, cy] = KB.center(e), [dx, dy] = KB.rot(x - cx, y - cy, -(e.rot || 0)), k = P.scale(e, l) || 1; return [dx / k + l.w / 2, dy / k + l.h / 2]; };
  /* Zmiana treści zmienia wymiary; obraz zostaje na swoim miejscu i w swojej skali, a w ćwiczeniu lewy górny róg. */
  P.update = (e, ch) => { const n = { ...e, ...ch }, a = P.layout(e), b = P.layout(n), k = P.scale(e, a) || 1, w = b.w * k, h = b.h * k, keep = a.quiz === b.quiz && Math.abs(a.pic.h - b.pic.h) < 1, ax = keep ? (a.pic.x - a.w / 2) * k - (b.pic.x - b.w / 2) * k : (w - a.w * k) / 2, ay = keep ? (a.pic.y - a.h / 2) * k - (b.pic.y - b.h / 2) * k : (h - a.h * k) / 2, [cx, cy] = KB.center(e), [dx, dy] = KB.rot(ax, ay, e.rot || 0); return { ...n, w, h, x: cx + dx - w / 2, y: cy + dy - h / 2 }; };
  /* Ilustracja ↔ ćwiczenie: górna krawędź i mniej więcej wysokość zostają, ale napisy nie schodzą poniżej 18 px przy zwykłej wielkości.
     648 px wysokości zostawia w prezentacji miejsce na dolny pasek. */
  P.toggle = e => { const n = { ...e, quiz: !e.quiz, ans: [], checked: false, reveal: false }, b = P.layout(n), s = Math.abs(e.h) / 648, k = Math.min(Math.max(Math.abs(e.h) / b.h, .82 * Math.min(1, s)), Math.max(1256 * Math.min(1, s), Math.abs(e.w)) / b.w), [cx, cy] = KB.center(e), w = b.w * k, h = b.h * k, [dx, dy] = KB.rot(0, (h - Math.abs(e.h)) / 2, e.rot || 0); return { ...n, w, h, x: cx + dx - w / 2, y: cy + dy - h / 2 }; };
  P.make = o => { const d = { seed: Math.floor(Math.random() * 1e6), labels: o.art && !o.labels ? P.set(o.art, o.lv) : [], ...o }; delete d.lv; const e = { id: KB.uid(), type: 'pod.obraz', color: 'ink', x: 0, y: 0, w: 1, h: 1, data: d, ans: [] }, l = P.layout(e), k = Math.min(1, 1256 / l.w, 648 / l.h); return { ...e, w: l.w * k, h: l.h * k }; };
  const find = (l, x, y, m = 3) => { const at = b => x >= b.x - m && x <= b.x + b.w + m && y >= b.y - m && y <= b.y + b.h + m; for (const g of [l.btns, l.labs, l.chips]) for (let i = g.length - 1; i >= 0; i--) if (at(g[i])) return g[i]; return null; };
  P.at = (e, x, y) => { const l = P.layout(e); return find(l, ...P.local(e, l, x, y)); };

  if (!KB.types || !KB.h) return;
  /* ================= przeglądarka ================= */
  const h = KB.h, btn = KB.btn, cur = (e, app) => app.els.find(o => o.id === e.id), UI = new Map();

  /* ---------- przeciąganie wewnątrz elementu ---------- */
  /* Silnik przesuwa tylko całe elementy, więc moduł przejmuje wskaźnik, zanim silnik go zobaczy. Działa też „rączką” w prezentacji. */
  const grabs = new Map(); let dr = null; P.grab = (type, f) => grabs.set(type, f);
  const world = (ev, app) => { const r = document.getElementById('ov').getBoundingClientRect(), v = app.view(); return [(ev.clientX - r.left) / v.z + v.x, (ev.clientY - r.top) / v.z + v.y]; };
  document.addEventListener('pointerdown', ev => {
    const app = KB.app; if (dr) { if (ev.target.id === 'ov') ev.stopPropagation(); return; } if (!app || !ev.target || ev.target.id !== 'ov' || ev.button || ev.shiftKey || ev.ctrlKey || document.getElementById('edit') || !['select', 'hand'].includes(app.tool)) return;
    const [x, y] = world(ev, app), z = app.view().z, e = KB.pick(app.els, x, y, 4 / z), f = e && grabs.get(e.type); if (!f || app.selected.length > 1 && app.selected.includes(e)) return;
    /* uchwyty rozmiaru i obrotu mają pierwszeństwo */
    if (app.selected.includes(e)) { const [cx, cy] = KB.center(e), [dx, dy] = KB.rot(x - cx, y - cy, -(e.rot || 0)); if (Math.hypot(Math.abs(dx) - Math.abs(e.w) / 2, Math.abs(dy) - Math.abs(e.h) / 2) * z < (ev.pointerType === 'mouse' ? 12 : 22)) return; }
    const s = f(e, app, x, y); if (!s) return; ev.stopPropagation(); const ov = ev.target; ov.focus({ preventScroll: true }); try { ov.setPointerCapture(ev.pointerId); } catch { /* zdarzenie testowe */ } dr = { s, app, id: ev.pointerId, x: ev.clientX, y: ev.clientY, lim: ev.pointerType === 'mouse' ? 4 : 9, moved: false };
  }, true);
  document.addEventListener('pointermove', ev => { if (!dr || ev.pointerId !== dr.id) return; ev.stopPropagation(); if (!dr.moved && Math.hypot(ev.clientX - dr.x, ev.clientY - dr.y) < dr.lim) return; dr.moved = true; if (dr.s.move) dr.s.move(...world(ev, dr.app)); }, true);
  const stop = (ev, ok) => { if (!dr || ev.pointerId !== dr.id) return; ev.stopPropagation(); const d = dr; dr = null; if (ok) d.s.end(...world(ev, d.app), d.moved); else if (d.s.cancel) d.s.cancel(); d.app.redraw(); };
  document.addEventListener('pointerup', ev => stop(ev, true), true); document.addEventListener('pointercancel', ev => stop(ev, false), true);
  document.addEventListener('keydown', ev => { if (dr && ev.key === 'Escape') { ev.stopPropagation(); const d = dr; dr = null; d.s.cancel && d.s.cancel(); d.app.redraw(); } }, true);

  /* ---------- rysowanie ---------- */
  /* Ilustracja jest rysowana raz do pamięci dla danej wielkości, żeby przesuwanie tablicy było płynne. */
  const pics = new Map(), picture = (name, dark, px) => { const q = Math.min(2600, Math.ceil(px / 160) * 160), key = `${name}/${dark}/${q}`; let v = pics.get(key); if (!v) { const A = artOf(name); v = document.createElement('canvas'); v.height = q; v.width = Math.ceil(q * A.w / A.h); const c = v.getContext('2d'); c.scale(q / A.h, q / A.h); A.draw(c, dark); if (pics.size > 11) pics.delete(pics.keys().next().value); } else pics.delete(key); pics.set(key, v); return v; };
  P.thumb = (name, dark, px) => { const v = picture(name, dark, px), c = document.createElement('canvas'); c.width = v.width; c.height = v.height; c.getContext('2d').drawImage(v, 0, 0); return c; };
  const paper = D => D ? '#14181b' : '#ffffff', rr = (c, b, r) => { c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, Math.min(r, b.h / 2)); };
  const drawPic = (c, d, p, env) => { const A = artOf(d.art); if (A) { const m = c.getTransform(); c.imageSmoothingQuality = 'high'; c.drawImage(picture(d.art, env.dark, p.h * Math.hypot(m.a, m.b)), p.x, p.y, p.w, p.h); return; } const im = d.img && KB.image(env.doc, d.img); if (im && im.complete && im.naturalWidth) { c.drawImage(im, p.x, p.y, p.w, p.h); return; } c.save(); c.strokeStyle = c.fillStyle = env.dark ? '#ccc' : '#666'; c.lineWidth = 2; c.setLineDash([8, 6]); c.strokeRect(p.x, p.y, p.w, p.h); c.font = KB.font({ size: 22 }); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(d.art || L('Brak obrazu|No image'), p.x + p.w / 2, p.y + p.h / 2, p.w); c.restore(); };
  const words = (c, b, col, fs = b.fs || FS) => { c.fillStyle = col; c.font = KB.font({ size: fs, bold: true }); c.textAlign = 'center'; c.textBaseline = 'middle'; b.lines.forEach((s, i) => c.fillText(s, b.x + b.w / 2, b.y + b.h / 2 + (i - (b.lines.length - 1) / 2) * fs * LH + 1)); };
  const leader = (c, b, ink, pap) => { const l = b.x + b.w < b.tx, r = b.x > b.tx, x0 = l ? b.x + b.w : r ? b.x : clamp(b.tx, b.x + 8, b.x + b.w - 8), y0 = l || r ? clamp(b.ty, b.y + b.h / 2, b.y + b.h / 2) : b.ty < b.y ? b.y : b.y + b.h, a = Math.atan2(b.ty - y0, b.tx - x0), n = Math.hypot(b.tx - x0, b.ty - y0); if (n < 4) return; const g = Math.min(17, n), q = .42, path = () => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(b.tx - Math.cos(a) * g * .7, b.ty - Math.sin(a) * g * .7); }, head = () => { c.beginPath(); c.moveTo(b.tx, b.ty); c.lineTo(b.tx - g * Math.cos(a - q), b.ty - g * Math.sin(a - q)); c.lineTo(b.tx - g * Math.cos(a + q), b.ty - g * Math.sin(a + q)); c.closePath(); }; c.strokeStyle = pap; c.lineWidth = 7; path(); c.stroke(); head(); c.lineWidth = 5; c.stroke(); c.strokeStyle = c.fillStyle = ink; c.lineWidth = 2.6; path(); c.stroke(); head(); c.fill(); };
  const mark = (c, b, D) => { const x = b.x + b.w - 3, y = b.y + 2; c.beginPath(); c.arc(x, y, 13, 0, 7); c.fillStyle = KB.color(b.mark ? 'green' : 'red', D); c.fill(); c.strokeStyle = paper(D); c.lineWidth = 3; c.beginPath(); if (b.mark) { c.moveTo(x - 6, y); c.lineTo(x - 1, y + 5); c.lineTo(x + 6, y - 5); } else { c.moveTo(x - 5, y - 5); c.lineTo(x + 5, y + 5); c.moveTo(x + 5, y - 5); c.lineTo(x - 5, y + 5); } c.stroke(); };
  P.button = (c, b, ink, pap) => { rr(c, b, 19); c.fillStyle = b.main ? ink : pap; c.fill(); c.lineWidth = 1.8; c.strokeStyle = ink; c.stroke(); words(c, b, b.main ? pap : ink, 19); };
  P.paint = (c, e, l, env, ui = {}) => {
    const D = env.dark, ink = KB.color(e.color, D), pap = paper(D); c.lineJoin = c.lineCap = 'round'; drawPic(c, l.d, l.pic, env);
    const labs = l.labs.map(b => ui.i === b.i ? { ...b, ...ui.box } : b); for (const b of labs) leader(c, b, ink, pap);
    for (const b of labs) {
      const hot = ui.over === b.i || ui.pick?.slot === b.i; rr(c, b, 9); c.fillStyle = hot ? KB.color('blue', D) : pap; c.fill(); c.lineWidth = b.mark === null ? 1.8 : 3.5; c.strokeStyle = b.mark === null ? ink : KB.color(b.mark ? 'green' : 'red', D); if (b.k === 'slot' && !b.filled || b.hid) c.setLineDash([6, 5]); c.stroke(); c.setLineDash([]);
      const drag = ui.ghost && b.filled && l.ans[b.i] === ui.ghost.j; if (b.k === 'slot' && (!b.filled || drag)) words(c, { ...b, fs: FS, lines: [String(b.num)] }, hot ? pap : ink); else words(c, b.hid ? { ...b, lines: ['?'] } : b, hot ? pap : ink); if (b.mark !== null) mark(c, b, D);
    }
    for (const b of l.chips) { const on = ui.pick?.j === b.j, gone = b.used || ui.ghost?.j === b.j; c.save(); if (gone) c.globalAlpha *= .25; rr(c, b, 9); c.fillStyle = on ? KB.color('blue', D) : D ? '#2d363c' : '#eef1ea'; c.fill(); c.lineWidth = 2; c.strokeStyle = ink; c.stroke(); words(c, b, on ? pap : ink); c.restore(); }
    for (const b of l.btns) P.button(c, b, ink, pap); if (l.note) words(c, l.note, KB.color(l.note.role, D));
    if (ui.ghost) { const g = ui.ghost; c.save(); c.shadowColor = '#0008'; c.shadowBlur = 12; rr(c, g, 9); c.fillStyle = KB.color('blue', D); c.fill(); c.restore(); words(c, g, pap); }
  };

  /* ---------- działania ---------- */
  const setLab = (e, i, ch) => ({ ...e.data, labels: arr(e.data.labels).map((l, k) => { if (k !== i) return l; const n = { ...l, ...ch }; for (const q in n) if (n[q] === undefined) delete n[q]; return n; }) });
  P.act = (e, app, b) => {
    const put = ch => { UI.delete(e.id); app.replace(P.update(e, ch)); }, l = P.layout(e); if (!b) return;
    if (b.act === 'all') { const hid = l.d.labels.some(q => !q.hid); return put({ data: { ...e.data, labels: e.data.labels.map(q => { const { hid: _, ...o } = q; return hid ? { ...o, hid: true } : o; }) } }); }
    if (b.act === 'quiz') { UI.delete(e.id); app.replace(P.toggle(e)); return; } if (b.act === 'check') return put({ checked: true, reveal: false }); if (b.act === 'reveal') return put({ reveal: !e.reveal });
    if (b.act === 'reset') return put({ ans: [], checked: false, reveal: false, data: { ...e.data, seed: (l.d.seed + 7) % 1e9 } });
    if (b.k === 'lab') return put({ data: setLab(e, b.i, { hid: b.hid ? undefined : true }) });
    if (l.rev) return; const ui = UI.get(e.id) || {}, pick = ui.pick, set = p => { UI.set(e.id, { pick: p }); app.redraw(); };
    if (b.k === 'chip') { if (b.used) return; if (pick && pick.slot !== undefined) return put({ ans: P.put(l.d, e.ans, pick.slot, b.j), checked: false }); return set(pick && pick.j === b.j ? null : { j: b.j }); }
    if (b.k === 'slot') { if (pick && pick.j !== undefined) return put({ ans: P.put(l.d, e.ans, b.i, pick.j), checked: false }); if (b.filled) return put({ ans: P.put(l.d, e.ans, -1, l.ans[b.i]), checked: false }); return set(pick && pick.slot === b.i ? null : { slot: b.i }); }
  };
  P.grab('pod.obraz', (e, app, x, y) => {
    const l = P.layout(e), [px, py] = P.local(e, l, x, y), b = find(l, px, py), hand = app.tool === 'hand', mine = !hand && app.selected.includes(e) && !e.locked, clear = () => { UI.delete(e.id); app.redraw(); };
    if (b && b.k === 'btn') return { end: (u, v, m) => { if (!m) P.act(cur(e, app) || e, app, b); } };
    if (l.quiz) {
      if (!b || l.rev) return null; const j = b.k === 'chip' ? b.used ? null : b.j : b.filled ? l.ans[b.i] : null, q = j === null ? null : box(l.bank[j], 420), over = (u, v) => { const [X, Y] = P.local(e, l, u, v), s = l.labs.map(s => ({ i: s.i, d: Math.hypot(Math.max(s.x - X, 0, X - s.x - s.w), Math.max(s.y - Y, 0, Y - s.y - s.h)) })).sort((a, b) => a.d - b.d)[0]; return s && s.d < 14 ? s.i : -1; };
      return { move: (u, v) => { if (j === null) return; const [X, Y] = P.local(e, l, u, v); UI.set(e.id, { ghost: { j, ...q, x: X - q.w / 2, y: Y - q.h / 2 }, over: over(u, v) }); app.redraw(); }, end: (u, v, m) => { const n = cur(e, app); if (!n) return; if (!m) { P.act(n, app, b); return; } clear(); if (j === null) return; const i = over(u, v); if (i < 0 && b.k === 'chip' || i === b.i) return; app.replace(P.update(n, { ans: P.put(l.d, n.ans, i, j), checked: false })); }, cancel: clear };
    }
    if (!mine) return null; /* zaznaczona ilustracja: napis i grot strzałki można przesunąć */
    const t = b ? null : l.labs.find(s => Math.hypot(s.tx - px, s.ty - py) < 15), s = b || t; if (!s) return null; const T = !!t, pos = (u, v) => { const [X, Y] = P.local(e, l, u, v); return [X - px, Y - py]; };
    return { move: (u, v) => { const [dx, dy] = pos(u, v); UI.set(e.id, { i: s.i, box: T ? { tx: s.tx + dx, ty: s.ty + dy } : { x: s.x + dx, y: s.y + dy } }); app.redraw(); }, end: (u, v, m) => { clear(); const n = cur(e, app); if (!n) return; if (!m) { if (!T) P.act(n, app, s); return; } const [dx, dy] = pos(u, v), p = l.pic; app.replace(P.update(n, { data: setLab(n, s.i, T ? { x: clamp((s.tx + dx - p.x) / p.w, 0, 1), y: clamp((s.ty + dy - p.y) / p.h, 0, 1), side: s.side } : { bx: clamp((s.x + dx + s.w / 2 - p.x) / p.w, -1.5, 2.5), by: clamp((s.y + dy + s.h / 2 - p.y) / p.h, -1.5, 2.5) }) })); }, cancel: clear };
  });
  KB.types['pod.obraz'] = {
    name: e => { const A = artOf(e.data && e.data.art), n = arr(e.data && e.data.labels).length, [a, b] = (A ? A.name : 'Obraz|Image').split('|'); return e.quiz ? `${a}: ćwiczenie z podpisami (${n})|${b}: labelling exercise (${n})` : `${a}: podpisy (${n})|${b}: labels (${n})`; },
    draw(c, e, env) { const l = P.layout(e), k = P.scale(e, l); if (!k) return; c.scale(k, k); c.translate(-l.w / 2, -l.h / 2); P.paint(c, e, l, env, UI.get(e.id)); },
    tap(e, app, x, y) { P.act(e, app, P.at(e, x, y)); },
    edit(e, app) { e.quiz ? P.solve(e, app) : P.edit(e, app); },
    actions: (e, app) => { const l = P.layout(e), moved = l.d.labels.some(q => q.bx !== undefined); return [btn('pen', 'Edytuj podpisy|Edit labels', () => P.edit(e, app), { text: L('Podpisy|Labels') }), !e.quiz && l.d.labels.length > 0 && btn(null, l.btns[0].act === 'all' ? l.btns[0].lines[0] : '', () => P.act(cur(e, app), app, { act: 'all' }), { text: true }), l.d.labels.length > 0 && btn(null, e.quiz ? 'Pokaż jako ilustrację|Show as a picture' : 'Zamień w ćwiczenie|Turn into an exercise', () => P.act(cur(e, app), app, { act: 'quiz' }), { text: L(e.quiz ? 'Ilustracja|Picture' : 'Ćwiczenie|Exercise') }), e.quiz && btn('play', 'Rozwiąż w oknie|Solve in a window', () => P.solve(e, app), { text: L('Rozwiąż|Solve') }), moved && btn('reset', 'Ułóż napisy na nowo|Rearrange the labels', () => app.replace(P.update(e, { data: { ...e.data, labels: e.data.labels.map(({ bx, by, ...o }) => o) } })))].filter(Boolean); }
  };

  /* ---------- wstawianie ---------- */
  P.insert = (app, e) => {
    const F = KB.FRAME, occ = app.els.map(b => KB.pad(KB.bounds(b), 14)), free = (x, y) => !occ.some(b => KB.overlap(b, { x, y, w: e.w, h: e.h })); let at = null;
    const y0 = Math.max(8, (F.h - 64 - e.h) / 2); if (free((F.w - e.w) / 2, y0)) at = [(F.w - e.w) / 2, y0]; for (let y = 8; !at && y + e.h <= F.h; y += 20) for (let x = 8; !at && x + e.w <= F.w; x += 20) if (free(x, y)) at = [x, y];
    if (!at) { const U = KB.union([F, ...app.els.map(KB.bounds)]), r = [U.x + U.w + 40, 8], b = [(F.w - e.w) / 2, U.y + U.h + 40]; at = (r[0] + e.w) / F.w < (b[1] + e.h) / F.h ? r : b; }
    app.add({ ...e, x: at[0], y: at[1] }); app.fit(); if (innerWidth <= 640 && document.querySelector('.drawer:not(.mini)')) { app.settings.mini = true; app.keep(); app.refresh(); } return e.id;
  };
  P.photo = async (app, f) => { f = f || await KB.pickFile('image/png,image/jpeg,image/webp,image/svg+xml'); if (!f) return; let im; try { im = await KB.readImage(f); } catch { KB.toast('Nie udało się odczytać obrazu. Użyj PNG, JPEG, WebP lub SVG.|Could not read the image. Use PNG, JPEG, WebP or SVG.'); return; } const id = P.insert(app, P.make({ img: app.addAsset(im.src), iw: im.w, ih: im.h, labels: [] })); P.edit(app.els.find(o => o.id === id), app); };
  P.fromImage = (app, e) => { const n = P.make({ img: e.asset, iw: Math.abs(e.w), ih: Math.abs(e.h), labels: [] }), k = Math.min(n.w, n.h * 1.6) ? Math.max(.6, Math.min(1.2, Math.abs(e.h) / n.h)) : 1, [cx, cy] = KB.center(e), r = { ...n, id: e.id, w: n.w * k, h: n.h * k }; app.replace({ ...r, x: cx - r.w / 2, y: cy - r.h / 2 }); P.edit(app.els.find(o => o.id === e.id), app); };

  /* ---------- okno podpisów ---------- */
  document.head.append(h('style', {}, `
.pod-pic{position:relative;width:fit-content;max-width:100%;margin:0 auto 10px;cursor:crosshair;touch-action:manipulation;border:1px solid var(--ln);border-radius:10px;overflow:hidden}.pod-pic canvas{display:block;max-width:100%;max-height:44vh}
.pod-pic b{position:absolute;min-width:28px;height:28px;margin:-14px;border-radius:14px;background:#111417;color:#fff;border:2px solid #fff;display:grid;place-items:center;pointer-events:none;font-size:.85rem}
.pod-row{display:grid;grid-template-columns:2.2em 1fr auto auto;gap:8px;align-items:center;margin:6px 0}.pod-in{width:100%;min-width:0;min-height:var(--b);padding:6px 10px;border:1px solid var(--mu);border-radius:10px;background:var(--bg);color:var(--tx);font:inherit}.pod-row input[type=checkbox]{width:24px;height:24px;accent-color:var(--ac)}.pod-row label{display:flex;gap:6px;align-items:center;font-size:.9rem;min-height:var(--b)}`));
  const LV = { basic: 'Podstawowy|Basic', mid: 'Średni|Medium', adv: 'Pełny|Full' };
  P.edit = (e0, app) => {
    const e = cur(e0, app) || e0, d = P.clean(e.data), A = artOf(d.art); let labels = arr(e.data.labels).slice(0, 40).map(l => ({ ...l })), extra = d.extra.join(', '), lv = null; const body = h('div'), was = JSON.stringify([labels, extra]), pic = h('div', { class: 'pod-pic' }), rows = h('div');
    const full = () => P.clean({ ...e.data, labels }).labels, H = Math.min(520, innerHeight * .44), cv = h('canvas', { role: 'img', 'aria-label': A ? L(A.name) : L('Obraz do podpisania|Image to label') }), paint = () => { const k = Math.min(H / d.ih, 660 / d.iw), r = Math.min(2, window.devicePixelRatio || 1); cv.width = d.iw * k * r; cv.height = d.ih * k * r; cv.style.width = d.iw * k + 'px'; const c = cv.getContext('2d'); c.fillStyle = app.dark ? '#202428' : '#fdfdfb'; c.fillRect(0, 0, cv.width, cv.height); drawPic(c, d, { x: 0, y: 0, w: cv.width, h: cv.height }, { doc: app.doc, dark: app.dark }); }; paint(); if (d.img) { const im = KB.image(app.doc, d.img); if (im && !im.complete) im.ready.then(paint); }
    pic.onclick = x => { const r = cv.getBoundingClientRect(); if (labels.length >= 40) return; labels.push({ t: '', x: clamp((x.clientX - r.left) / r.width, 0, 1), y: clamp((x.clientY - r.top) / r.height, 0, 1) }); fill(); [...rows.querySelectorAll('.pod-in')].pop()?.focus(); };
    const fill = () => { const F = full(); pic.replaceChildren(cv, ...F.map((l, i) => h('b', { style: `left:${l.x * 100}%;top:${l.y * 100}%` }, String(i + 1)))); rows.replaceChildren(...F.map((l, i) => h('div', { class: 'pod-row' }, h('b', {}, `${i + 1}.`), h('input', { class: 'pod-in', value: l.t, maxlength: '80', autocomplete: 'off', placeholder: L('Podpis|Label'), 'aria-label': `${L('Podpis|Label')} ${i + 1}`, oninput: x => { const { k, ...o } = labels[i]; labels[i] = { ...o, t: x.target.value, x: l.x, y: l.y, ...l.side && { side: l.side } }; } }), h('label', {}, h('input', { type: 'checkbox', checked: !l.hid, onchange: x => { if (x.target.checked) delete labels[i].hid; else labels[i].hid = true; } }), L('widoczny|visible')), btn('trash', 'Usuń podpis|Delete label', () => { labels.splice(i, 1); fill(); })))); };
    fill(); body.append(...[A && h('div', {}, h('p', { style: 'margin:0 0 6px' }, L('Zestaw podpisów|Label set')), KB.seg('Zestaw podpisów|Label set', LV, lv, v => { labels = [...P.set(d.art, v), ...labels.filter(l => !l.k)]; fill(); })), h('p', {}, L('Kliknij na obrazie miejsce, które chcesz podpisać. Na tablicy możesz potem przeciągać napisy i groty strzałek zaznaczonej ilustracji.|Click a place on the picture to label it. On the board you can drag the labels and arrow tips of a selected picture.')), pic, rows, h('label', { style: 'display:grid;gap:4px;margin-top:12px' }, L('Dodatkowe nazwy dla zmyłki w ćwiczeniu (po przecinku)|Extra distractor names for the exercise (comma separated)'), h('input', { class: 'pod-in', value: extra, maxlength: '600', oninput: x => { extra = x.target.value; } })), h('div', { class: 'row end' }, h('button', { type: 'button', class: 'b txt main', onclick: () => dl.close() }, L('Gotowe|Done')))].filter(Boolean));
    const dl = KB.dialog('Podpisy|Labels', body, { onclose: () => { const n = cur(e, app); if (!n || JSON.stringify([labels, extra]) === was) return; const list = labels.filter(l => l.k || String(l.t || '').trim()); UI.delete(e.id); app.replace(P.update(n, { data: { ...n.data, labels: list, extra: extra.split(',').map(s => s.trim()).filter(Boolean).slice(0, 20) }, ans: [], checked: false, reveal: false })); if (!n.data.labels.length) app.fit(); } });
  };
  /* To samo ćwiczenie w oknie, dla klawiatury i czytnika ekranu. */
  P.solve = (e0, app) => {
    const box = h('div'), live = h('p', { role: 'status', style: 'font-weight:700;min-height:1.5em' }), cv = h('canvas', { style: 'display:block;max-width:100%;margin:0 auto;border-radius:10px', role: 'img', 'aria-label': L('Ilustracja z ponumerowanymi miejscami|Picture with numbered places') }), draw = () => {
      const e = cur(e0, app); if (!e) { dl.close(); return; } const l = P.layout(e), order = P.shuffle(l.bank.length, l.d.seed), k = Math.min(1.4, 1100 / l.w), bottom = l.chips.length ? Math.min(...l.chips.map(b => b.y)) - 4 : l.h; cv.width = l.w * k; cv.height = bottom * k; const c = cv.getContext('2d'); c.scale(k, k); c.fillStyle = app.dark ? '#202428' : '#fdfdfb'; c.fillRect(0, 0, l.w, l.h); P.paint(c, e, l, { doc: app.doc, dark: app.dark });
      const f = [...box.querySelectorAll('select')].indexOf(document.activeElement); box.replaceChildren(...[...l.labs].sort((a, b) => a.num - b.num).map(b => h('div', { class: 'pod-row', style: 'grid-template-columns:2.2em 1fr 1.5em' }, h('b', {}, `${b.num}.`), h('select', { class: 'pod-in', disabled: l.rev, 'aria-label': `${L('Miejsce|Place')} ${b.num}`, onchange: x => { const n = cur(e0, app), v = x.target.value; app.replace(P.update(n, { ans: v === '' ? P.put(l.d, n.ans, -1, l.ans[b.i]) : P.put(l.d, n.ans, b.i, +v), checked: false })); draw(); } }, h('option', { value: '' }, '—'), order.map(j => h('option', { value: String(j), selected: l.ans[b.i] === j }, l.bank[j]))), h('b', {}, b.mark === null ? '' : b.mark ? '✓' : '✗')))); live.textContent = l.msg; if (f >= 0) box.querySelectorAll('select')[f]?.focus();
    }, go = act => () => { P.act(cur(e0, app), app, { act }); draw(); }, dl = KB.dialog('Podpisz ilustrację|Label the picture', [cv, box, live, h('div', { class: 'row end' }, h('button', { type: 'button', class: 'b txt', onclick: go('reset') }, L('Od nowa|Start again')), h('button', { type: 'button', class: 'b txt', onclick: go('reveal') }, L('Pokaż lub ukryj odpowiedzi|Show or hide answers')), h('button', { type: 'button', class: 'b txt main', onclick: go('check') }, L('Sprawdź|Check')))]); draw();
  };
})(typeof window !== 'undefined' ? window : globalThis);
