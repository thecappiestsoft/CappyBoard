/* CappyBoard – model dokumentu, geometria, historia, pliki. Działa w przeglądarce i w Node (testy). © 2026 CappySoft.pl, licencja MIT */
(function (G) {
  'use strict';
  const KB = G.KB = G.KB || {};
  KB.VERSION = '1.0.0'; KB.FORMAT = 1;
  /* Ramka strony: do niej dopasowuje się widok, wydruk i obraz tła przypięty do tablicy. */
  KB.FRAME = { x: 0, y: 0, w: 1280, h: 720 };
  KB.uid = () => { const a = new Uint8Array(9); G.crypto.getRandomValues(a); return Array.from(a, b => (b % 36).toString(36)).join('') + Date.now().toString(36).slice(-4); };
  const clamp = KB.clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- kolory ---------- */
  /* Kolor jest rolą: na jasnym tle bierze pierwszą wartość, na ciemnym drugą. */
  KB.INKS = { ink: ['#1a1a1a', '#ffffff', 'Podstawowy|Main'], blue: ['#1746a2', '#9cc4ff', 'Niebieski|Blue'], red: ['#b3201f', '#ffa8a0', 'Czerwony|Red'], green: ['#1d6b2f', '#a5e8a0', 'Zielony|Green'], violet: ['#6a2fa0', '#d9b8ff', 'Fioletowy|Violet'], orange: ['#9a4a00', '#ffc27a', 'Pomarańczowy|Orange'], teal: ['#0a6470', '#8fe3ea', 'Morski|Teal'], pink: ['#a01d63', '#ffb0d8', 'Różowy|Pink'] };
  KB.MARKS = { yellow: ['#ffe100', '#ffe100', 'Żółty|Yellow'], lime: ['#7ee04a', '#7ee04a', 'Limonkowy|Lime'], sky: ['#5cc8ff', '#5cc8ff', 'Błękitny|Sky blue'], rose: ['#ff8ac4', '#ff8ac4', 'Różowy|Pink'], amber: ['#ffae42', '#ffae42', 'Pomarańczowy|Orange'] };
  const HEX = /^#[0-9a-f]{6}$/i;
  KB.color = (c, dark) => { const p = KB.INKS[c] || KB.MARKS[c]; return p ? p[dark ? 1 : 0] : HEX.test(c) ? c : p === undefined && dark ? '#ffffff' : '#1a1a1a'; };
  KB.lum = hex => { const f = i => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }; return .2126 * f(1) + .7152 * f(3) + .0722 * f(5); };
  KB.contrast = (a, b) => { const x = typeof a === 'number' ? a : KB.lum(a), y = typeof b === 'number' ? b : KB.lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

  /* ---------- tła ---------- */
  KB.BGS = {
    white: ['Biała tablica|Whiteboard', '#fdfdfb', 'none'], grid: ['Zeszyt w kratkę|Squared paper', '#fdfdfb', 'grid'], lines: ['Zeszyt w linie|Lined paper', '#fdfdfb', 'lines'],
    dots: ['Papier kropkowany|Dotted paper', '#fdfdfb', 'dots'], mm: ['Papier milimetrowy|Graph paper', '#fffdf8', 'mm'], axes: ['Układ współrzędnych|Coordinate axes', '#fdfdfb', 'axes'],
    green: ['Zielona tablica|Green chalkboard', '#1f3d33', 'none'], black: ['Czarna tablica|Blackboard', '#111111', 'none'], graphite: ['Ciemny grafit|Dark graphite', '#202428', 'none'], cream: ['Kremowy papier|Cream paper', '#fbf3df', 'none'],
    iso: ['Siatka izometryczna|Isometric grid', '#fdfdfb', 'iso'], tri: ['Siatka trójkątna|Triangular grid', '#fdfdfb', 'tri'], hex: ['Siatka heksagonalna|Hexagonal grid', '#fdfdfb', 'hex'], music: ['Papier nutowy|Music paper', '#fdfdfb', 'music'], writing: ['Nauka pisania|Handwriting lines', '#fdfdfb', 'writing']
  };
  KB.BG_MAIN = ['white', 'grid', 'lines', 'dots', 'mm', 'axes', 'green', 'black', 'graphite', 'cream'];
  KB.BG_MORE = ['iso', 'tri', 'hex', 'music', 'writing'];
  KB.PATTERNS = ['none', 'grid', 'lines', 'dots', 'mm', 'axes', 'iso', 'tri', 'hex', 'music', 'writing'];
  KB.FITS = { cover: 'Wypełnij|Fill', contain: 'Dopasuj|Fit', stretch: 'Rozciągnij|Stretch', tile: 'Kafelki|Tile', center: 'Wyśrodkuj|Centre' };
  KB.bgInfo = bg => { const p = KB.BGS[bg.type]; return p ? { color: p[1], pattern: p[2] } : { color: HEX.test(bg.color) ? bg.color : '#fdfdfb', pattern: bg.pattern || 'none' }; };
  /* Jasność tła 0–1; przy obrazie uwzględnia krycie i rozjaśnienie. imgLum liczy się przy wgraniu. */
  KB.bgLum = bg => { const l = KB.lum(KB.bgInfo(bg).color); if (bg.type !== 'custom' || !bg.asset) return l; const s = bg.shade || 0, i = (bg.imgLum ?? .5) * (1 - Math.abs(s)) + (s > 0 ? s : 0), o = bg.opacity ?? 1; return i * o + l * (1 - o); };
  KB.isDark = bg => KB.contrast(KB.bgLum(bg), 1) > KB.contrast(KB.bgLum(bg), 0);
  /* Gdzie rysować obraz tła o wymiarach iw×ih w obszarze R. */
  KB.fitRect = (fit, iw, ih, R) => { if (fit === 'stretch') return { ...R }; let s = fit === 'cover' ? Math.max(R.w / iw, R.h / ih) : fit === 'contain' ? Math.min(R.w / iw, R.h / ih) : 1; const w = iw * s, h = ih * s; return { x: R.x + (R.w - w) / 2, y: R.y + (R.h - h) / 2, w, h }; };

  /* ---------- dokument ---------- */
  /* Strony i elementy są niezmienne (każda zmiana tworzy kopię), więc historia może trzymać całe stany prawie za darmo. */
  KB.newPage = (bg, name) => ({ id: KB.uid(), name: name || '', bg: bg || { type: 'white' }, els: [] });
  KB.newDoc = title => { const t = new Date().toISOString(); return { format: 'KapiBoard', formatVersion: KB.FORMAT, applicationVersion: KB.VERSION, id: KB.uid(), title: title || '', createdAt: t, updatedAt: t, modules: ['core'], assets: {}, pages: [KB.newPage()] }; };
  KB.withPage = (doc, i, ch) => ({ ...doc, pages: doc.pages.map((p, k) => k === i ? { ...p, ...ch } : p) });

  /* Ten sam wygląd i układ. Po cudzych zmianach sąsiednie stany historii bywają równe i „Cofnij” je pomija. */
  KB.sameDoc = (a, b) => a === b || a.title === b.title && a.pages.length === b.pages.length && a.pages.every((p, i) => { const q = b.pages[i]; return p === q || p.id === q.id && p.name === q.name && p.bg === q.bg && p.els.length === q.els.length && p.els.every((e, k) => e === q.els[k]); });
  class History {
    constructor(doc) { this.reset(doc); }
    reset(doc) { this.doc = this.base = doc; this.past = []; this.future = []; }
    live(doc) { this.doc = doc; }
    commit(doc) { if (doc) this.doc = doc; if (this.doc === this.base) return false; this.past.push(this.base); if (this.past.length > 300) this.past.shift(); this.future = []; this.base = this.doc; return true; }
    cancel() { this.doc = this.base; }
    undo() { this.cancel(); while (this.past.length) { const d = this.past.pop(); if (KB.sameDoc(d, this.base)) continue; this.future.push(this.base); this.doc = this.base = d; return true; } return false; }
    redo() { this.cancel(); while (this.future.length) { const d = this.future.pop(); if (KB.sameDoc(d, this.base)) continue; this.past.push(this.base); this.doc = this.base = d; return true; } return false; }
  }
  KB.History = History;

  /* ---------- geometria ---------- */
  const rot = KB.rot = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
  const segDist = KB.segDist = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0; return Math.hypot(px - ax - t * dx, py - ay - t * dy); };
  KB.isLine = e => e.type === 'shape' && (e.kind === 'line' || e.kind === 'arrow');
  KB.center = e => [e.x + e.w / 2, e.y + e.h / 2];
  KB.bounds = e => {
    const [cx, cy] = KB.center(e), a = e.rot || 0; let w = Math.abs(e.w) / 2, h = Math.abs(e.h) / 2;
    if (a) { const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); [w, h] = [w * c + h * s, w * s + h * c]; }
    return { x: cx - w, y: cy - h, w: 2 * w, h: 2 * h };
  };
  KB.union = list => { if (!list.length) return null; let a = 1 / 0, b = 1 / 0, c = -1 / 0, d = -1 / 0; for (const r of list) { a = Math.min(a, r.x); b = Math.min(b, r.y); c = Math.max(c, r.x + r.w); d = Math.max(d, r.y + r.h); } return { x: a, y: b, w: c - a, h: d - b }; };
  KB.pad = (r, p) => ({ x: r.x - p, y: r.y - p, w: r.w + 2 * p, h: r.h + 2 * p });
  KB.overlap = (a, b) => a.x <= b.x + b.w && b.x <= a.x + a.w && a.y <= b.y + b.h && b.y <= a.y + a.h;
  KB.inside = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
  /* Zasięg rysowania: ramka elementu razem z grubością kreski i grotem. */
  KB.paintBounds = e => KB.pad(KB.bounds(e), (e.size && e.type !== 'text' ? e.size * (e.kind === 'arrow' ? 4 : 1) : 0) + 2);

  /* Kreska: pts = [x, y, nacisk, …] względem (x, y), w skali bw×bh. */
  KB.strokePts = e => { const sx = e.bw ? e.w / e.bw : 1, sy = e.bh ? e.h / e.bh : 1, o = new Array(e.pts.length); for (let i = 0; i < o.length; i += 3) { o[i] = e.pts[i] * sx; o[i + 1] = e.pts[i + 1] * sy; o[i + 2] = e.pts[i + 2]; } return o; };
  const r2 = v => Math.round(v * 100) / 100;
  KB.makeStroke = (abs, props) => { let a = 1 / 0, b = 1 / 0, c = -1 / 0, d = -1 / 0; for (let i = 0; i < abs.length; i += 3) { a = Math.min(a, abs[i]); c = Math.max(c, abs[i]); b = Math.min(b, abs[i + 1]); d = Math.max(d, abs[i + 1]); } const pts = abs.map((v, i) => i % 3 === 0 ? r2(v - a) : i % 3 === 1 ? r2(v - b) : r2(v)); return { id: KB.uid(), type: 'stroke', x: r2(a), y: r2(b), w: r2(c - a), h: r2(d - b), bw: r2(c - a), bh: r2(d - b), pts, ...props }; };
  /* Upraszczanie Douglasa–Peuckera; nacisk zostaje przy zachowanych punktach. */
  KB.simplify = (p, eps) => {
    const n = p.length / 3; if (n < 3) return p.slice(); const keep = new Uint8Array(n), st = [[0, n - 1]]; keep[0] = keep[n - 1] = 1;
    while (st.length) { const [a, b] = st.pop(); let m = eps, k = -1; for (let i = a + 1; i < b; i++) { const d = segDist(p[i * 3], p[i * 3 + 1], p[a * 3], p[a * 3 + 1], p[b * 3], p[b * 3 + 1]) + Math.abs(p[i * 3 + 2] - (p[a * 3 + 2] + p[b * 3 + 2]) / 2) * eps * 2; if (d > m) { m = d; k = i; } } if (k > 0) { keep[k] = 1; st.push([a, k], [k, b]); } }
    const o = []; for (let i = 0; i < n; i++) if (keep[i]) o.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); return o;
  };
  /* Gumka fragmentu: zwraca null, gdy kreska nietknięta, albo listę pozostałych kawałków. */
  KB.eraseAt = (e, x, y, r) => {
    const R = r + (e.size || 0) / 2; if (!KB.overlap(KB.pad(KB.bounds(e), R), { x, y, w: 0, h: 0 })) return null;
    const p = KB.strokePts(e), [cx, cy] = KB.center(e), a = e.rot || 0, W = []; for (let i = 0; i < p.length; i += 3) { const [dx, dy] = rot(p[i] + e.x - cx, p[i + 1] + e.y - cy, a); W.push(cx + dx, cy + dy, p[i + 2]); }
    let hit = W.length === 3 && Math.hypot(W[0] - x, W[1] - y) <= R; for (let i = 3; i < W.length && !hit; i += 3) hit = segDist(x, y, W[i - 3], W[i - 2], W[i], W[i + 1]) <= R; if (!hit) return null;
    const parts = []; let cur = []; const step = Math.max(1, r / 3), put = (px, py, pr) => { if (Math.hypot(px - x, py - y) <= R) { if (cur.length) parts.push(cur); cur = []; } else cur.push(px, py, pr); };
    put(W[0], W[1], W[2]);
    for (let i = 3; i < W.length; i += 3) { const l = Math.hypot(W[i] - W[i - 3], W[i + 1] - W[i - 2]), near = segDist(x, y, W[i - 3], W[i - 2], W[i], W[i + 1]) <= R, n = near ? Math.ceil(l / step) : 1; for (let k = 1; k <= n; k++) { const t = k / n; put(W[i - 3] + (W[i] - W[i - 3]) * t, W[i - 2] + (W[i + 1] - W[i - 2]) * t, W[i - 1] + (W[i + 2] - W[i - 1]) * t); } }
    if (cur.length) parts.push(cur);
    const { id, x: _x, y: _y, w, h, bw, bh, pts, rot: _r, type, ...props } = e; return parts.filter(q => q.length > 3).map(q => KB.makeStroke(q, props));
  };

  /* Trafienie: 2 = w kreskę lub treść, 1 = wnętrze pustej figury, 0 = nic. */
  KB.hit = (e, x, y, tol) => {
    const T = KB.types && KB.types[e.type]; if (T && T.hit) return T.hit(e, x, y, tol);
    const [cx, cy] = KB.center(e), [dx, dy] = rot(x - cx, y - cy, -(e.rot || 0)), t = tol + (e.type === 'text' ? 0 : (e.size || 0) / 2), hw = Math.abs(e.w) / 2, hh = Math.abs(e.h) / 2;
    if (Math.abs(dx) > hw + t || Math.abs(dy) > hh + t) return 0;
    if (e.type === 'stroke') { const p = KB.strokePts(e), X = dx + e.w / 2, Y = dy + e.h / 2; if (p.length === 3) return 2; for (let i = 3; i < p.length; i += 3) if (segDist(X, Y, p[i - 3], p[i - 2], p[i], p[i + 1]) <= t) return 2; return 0; }
    if (KB.isLine(e)) return segDist(dx, dy, -e.w / 2, -e.h / 2, e.w / 2, e.h / 2) <= t ? 2 : 0;
    if (e.type === 'shape') { const P = KB.outline(e.kind, e.w, e.h); let inn = false, d = 1 / 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, ay] = P[i], [bx, by] = P[j]; d = Math.min(d, segDist(dx, dy, ax, ay, bx, by)); if ((ay > dy) !== (by > dy) && dx < (bx - ax) * (dy - ay) / (by - ay) + ax) inn = !inn; } return d <= t || inn && e.fill ? 2 : inn ? 1 : 0; }
    return 2;
  };
  /* Obrys figury względem środka, jako wielokąt. */
  KB.outline = (kind, w, h) => {
    const a = w / 2, b = h / 2;
    if (kind === 'ellipse') return Array.from({ length: 48 }, (_, i) => [a * Math.cos(i * Math.PI / 24), b * Math.sin(i * Math.PI / 24)]);
    if (kind === 'triangle') return [[0, -b], [a, b], [-a, b]];
    if (kind === 'diamond') return [[0, -b], [a, 0], [0, b], [-a, 0]];
    if (kind === 'star') return Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? .4 : 1, t = -Math.PI / 2 + i * Math.PI / 5; return [a * r * Math.cos(t), b * r * Math.sin(t)]; });
    return [[-a, -b], [a, -b], [a, b], [-a, b]];
  };
  KB.pick = (els, x, y, tol) => { let weak = null; for (let i = els.length - 1; i >= 0; i--) { const k = KB.hit(els[i], x, y, tol); if (k === 2) return weak && KB.bounds(weak).w < KB.bounds(els[i]).w && els[i].type !== 'stroke' && !KB.isLine(els[i]) ? weak : els[i]; if (k === 1 && !weak) weak = els[i]; } return weak; };

  /* ---------- przekształcenia ---------- */
  KB.move = (e, dx, dy) => ({ ...e, x: e.x + dx, y: e.y + dy });
  /* Ramka zaznaczenia: jeden element zachowuje obrót, kilka ma wspólny prostokąt. */
  KB.selBox = els => els.length === 1 ? { x: Math.min(els[0].x, els[0].x + els[0].w), y: Math.min(els[0].y, els[0].y + els[0].h), w: Math.abs(els[0].w), h: Math.abs(els[0].h), rot: els[0].rot || 0 } : { ...KB.union(els.map(KB.bounds)), rot: 0 };
  /* Skalowanie uchwytem (hx, hy ∈ −1,0,1) do punktu (px, py); przeciwległy brzeg stoi w miejscu. */
  KB.resizeBox = (b, hx, hy, px, py, keep, min) => {
    min = min || 8; const cx = b.x + b.w / 2, cy = b.y + b.h / 2, [ax, ay] = rot(-hx * b.w / 2, -hy * b.h / 2, b.rot), X = cx + ax, Y = cy + ay, [dx, dy] = rot(px - X, py - Y, -b.rot);
    let w = hx ? Math.max(min, hx * dx) : b.w, h = hy ? Math.max(min, hy * dy) : b.h;
    if (keep && b.w && b.h) { const s = hx && hy ? Math.max(w / b.w, h / b.h) : hx ? w / b.w : h / b.h; w = b.w * s; h = b.h * s; }
    const [mx, my] = rot(hx * w / 2, hy * h / 2, b.rot); return { x: X + mx - w / 2, y: Y + my - h / 2, w, h, rot: b.rot };
  };
  KB.applyBox = (e, a, b) => {
    const sx = a.w ? b.w / a.w : 1, sy = a.h ? b.h / a.h : 1, o = { ...e };
    if (KB.isLine(e)) { o.x = b.x + (e.x - a.x) * sx; o.y = b.y + (e.y - a.y) * sy; o.w = e.w * sx; o.h = e.h * sy; }
    else { const [cx, cy] = KB.center(e); o.w = e.w * sx; o.h = e.h * sy; o.x = b.x + (cx - a.x) * sx - o.w / 2; o.y = b.y + (cy - a.y) * sy - o.h / 2; }
    if (e.type === 'text') { if (Math.abs(sx - sy) < 1e-6) o.size = e.size * sx; else o.wrap = true; }
    if (e.type === 'stroke') o.size = e.size * Math.sqrt(sx * sy); return o;
  };
  KB.rotateAround = (e, cx, cy, a) => { const [ex, ey] = KB.center(e), [dx, dy] = rot(ex - cx, ey - cy, a); if (KB.isLine(e)) { const [w, h] = rot(e.w, e.h, a); return { ...e, w, h, x: cx + dx - w / 2, y: cy + dy - h / 2 }; } return { ...e, x: cx + dx - e.w / 2, y: cy + dy - e.h / 2, rot: ((e.rot || 0) + a) % (2 * Math.PI) }; };
  KB.cloneEls = (els, dx, dy) => { const g = {}; return els.map(e => { const o = { ...e, id: KB.uid(), x: e.x + dx, y: e.y + dy }; delete o.locked; delete o.by; if (e.group) o.group = g[e.group] = g[e.group] || KB.uid(); return o; }); };
  KB.reorder = (els, ids, dir) => { const s = els.filter(e => ids.has(e.id)), r = els.filter(e => !ids.has(e.id)); return dir > 0 ? [...r, ...s] : [...s, ...r]; };

  /* ---------- tekst ---------- */
  KB.FONT = '"Segoe UI", system-ui, -apple-system, Roboto, "Noto Sans", Arial, sans-serif'; KB.LH = 1.3;
  KB.font = (e, k) => `${e.italic ? 'italic ' : ''}${e.bold ? '700 ' : '400 '}${e.size * (k || 1)}px ${KB.FONT}`;
  KB.measure = (s, e) => s.length * e.size * .55;
  KB.layout = (e, maxW) => {
    const out = [], m = s => KB.measure(s, e);
    for (const line of String(e.text).split('\n')) {
      if (!maxW || m(line) <= maxW + .5) { out.push(line); continue; }
      let cur = ''; for (let w of line.split(/(?<= )/)) { if (m((cur + w).trimEnd()) <= maxW) { cur += w; continue; } if (cur) { out.push(cur.trimEnd()); cur = ''; } while (w.length > 1 && m(w.trimEnd()) > maxW) { let k = 1; while (k < w.length && m(w.slice(0, k + 1)) <= maxW) k++; out.push(w.slice(0, k)); w = w.slice(k); } cur = w; } out.push(cur.trimEnd());
    } return out;
  };
  KB.fitText = e => { const w = e.wrap ? Math.max(e.w, e.size) : 0, L = KB.layout(e, w), nw = w || Math.max(e.size * .6, ...L.map(s => KB.measure(s, e))), nh = L.length * e.size * KB.LH; if (!e.rot) return { ...e, w: nw, h: nh }; const [dx, dy] = rot((nw - e.w) / 2, (nh - e.h) / 2, e.rot), [cx, cy] = KB.center(e); return { ...e, w: nw, h: nh, x: cx + dx - nw / 2, y: cy + dy - nh / 2 }; };

  /* ---------- pliki ---------- */
  KB.IMG_RE = /^data:image\/(png|jpeg|webp|gif|svg\+xml)[;,]/i;
  class FileError extends Error { constructor(code) { super(code); this.code = code; } } KB.FileError = FileError;
  const num = (v, d, a = -1e7, b = 1e7) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d, str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '', isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  /* Sprawdza plik i naprawia drobiazgi. Nieznane typy elementów i pola zostają nietknięte. */
  KB.parse = text => {
    let d; try { d = JSON.parse(text); } catch { throw new FileError('json'); }
    if (!isObj(d) || d.format !== 'KapiBoard' || !Array.isArray(d.pages) || !d.pages.length) throw new FileError('format');
    if (!(num(d.formatVersion, 0) <= KB.FORMAT)) throw new FileError('newer');
    const assets = {}; for (const [k, v] of Object.entries(isObj(d.assets) ? d.assets : {})) if (typeof v === 'string' && KB.IMG_RE.test(v)) assets[k] = v;
    const ids = new Set(), id = v => { let s = typeof v === 'string' && v ? v.slice(0, 80) : KB.uid(); if (ids.has(s)) s = KB.uid(); ids.add(s); return s; };
    const el = e => {
      if (!isObj(e) || typeof e.type !== 'string') return null; const o = { ...e, id: id(e.id), x: num(e.x, 0), y: num(e.y, 0), w: num(e.w, 0), h: num(e.h, 0) }; if ('rot' in e) o.rot = num(e.rot, 0);
      if (e.type === 'stroke') { if (!Array.isArray(e.pts) || e.pts.length < 3) return null; o.pts = e.pts.slice(0, e.pts.length - e.pts.length % 3).map((v, i) => num(v, i % 3 === 2 ? .5 : 0)); o.size = num(e.size, 4, .2, 500); o.bw = num(e.bw, o.w, 0); o.bh = num(e.bh, o.h, 0); }
      if (e.type === 'shape') { o.size = num(e.size, 4, .2, 500); o.kind = str(e.kind, 30) || 'rect'; }
      if (e.type === 'text') { o.text = str(e.text, 50000); o.size = num(e.size, 28, 2, 2000); }
      return o;
    };
    const pages = d.pages.filter(isObj).map(p => { const b = isObj(p.bg) ? { ...p.bg } : { type: 'white' }; if (b.type !== 'custom' && !Object.hasOwn(KB.BGS, b.type)) b.type = 'white'; if (b.asset && !assets[b.asset]) delete b.asset; for (const [k, a, z] of [['opacity', 0, 1], ['shade', -1, 1], ['scale', .05, 10], ['imgLum', 0, 1], ['cell', 8, 400]]) if (k in b) { b[k] = num(b[k], null, a, z); if (b[k] === null) delete b[k]; } if ('fit' in b && !Object.hasOwn(KB.FITS, b.fit)) b.fit = 'cover'; if ('pattern' in b && !KB.PATTERNS.includes(b.pattern)) b.pattern = 'none'; return { ...p, id: id(p.id), name: str(p.name, 200), bg: b, els: (Array.isArray(p.els) ? p.els : []).map(el).filter(Boolean) }; });
    if (!pages.length) throw new FileError('format');
    return { ...d, id: typeof d.id === 'string' && d.id ? d.id.slice(0, 80) : KB.uid(), title: str(d.title, 200), createdAt: str(d.createdAt, 40) || new Date().toISOString(), updatedAt: str(d.updatedAt, 40) || new Date().toISOString(), modules: Array.isArray(d.modules) ? d.modules.filter(m => typeof m === 'string') : ['core'], assets, pages };
  };
  /* Zapis pomija obrazy, do których nic się już nie odwołuje. */
  KB.pack = doc => { const s = JSON.stringify(doc.pages), assets = {}; for (const k in doc.assets) if (s.includes(JSON.stringify(k))) assets[k] = doc.assets[k]; return { ...doc, format: 'KapiBoard', formatVersion: KB.FORMAT, applicationVersion: KB.VERSION, assets }; };
  KB.fileName = (t, ext) => ((t || 'tablica').normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+|\.+$/g, '').slice(0, 80) || 'tablica') + ext;
})(typeof window !== 'undefined' ? window : globalThis);
