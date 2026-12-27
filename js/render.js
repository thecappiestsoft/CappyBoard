/* CappyBoard – rysowanie tablicy, teł i elementów na płótnie. © 2026 CappySoft.pl, licencja MIT */
(function () {
  'use strict';
  const KB = window.KB, TAU = Math.PI * 2;
  const mc = document.createElement('canvas').getContext('2d');
  KB.measure = (s, e) => { const f = KB.font(e); if (mc.font !== f) mc.font = f; return mc.measureText(s).width; };

  /* ---------- obrazy ---------- */
  const imgs = new Map(); KB.onImage = () => {};
  KB.image = (doc, id) => { const src = doc.assets[id]; if (!src) return null; let r = imgs.get(src); if (!r) { r = new Image(); r.ready = new Promise(ok => { r.onload = () => { ok(); KB.onImage(); }; r.onerror = ok; }); r.src = src; imgs.set(src, r); } return r; };
  KB.dropImage = src => { imgs.delete(src); };
  KB.loadImages = doc => Promise.all(Object.keys(doc.assets).map(k => KB.image(doc, k).ready));
  const good = i => i && i.complete && i.naturalWidth > 0;

  /* ---------- wzory tła ---------- */
  function lines(c, n0, n1, f) { c.beginPath(); for (let i = n0; i <= n1; i++) f(i); c.stroke(); }
  function pattern(c, kind, v, W, H, dark, cell) {
    if (kind === 'none') return; const z = v.z, light = a => dark ? `rgba(255,255,255,${a})` : `rgba(52,118,182,${a})`, sx = x => (x - v.x) * z, sy = y => (y - v.y) * z, crisp = q => Math.round(q) + .5;
    let s = cell || 40; const x1 = v.x + W / z, y1 = v.y + H / z; c.lineWidth = 1;
    const sq = (st, col, ox = 0, oy = 0) => { c.strokeStyle = col; lines(c, Math.ceil((v.x - ox) / st), (x1 - ox) / st, i => { const X = crisp(sx(ox + i * st)); c.moveTo(X, 0); c.lineTo(X, H); }); lines(c, Math.ceil((v.y - oy) / st), (y1 - oy) / st, i => { const Y = crisp(sy(oy + i * st)); c.moveTo(0, Y); c.lineTo(W, Y); }); };
    if (kind === 'mm') { const o = a => dark ? `rgba(255,255,255,${a})` : `rgba(214,120,40,${a})`; if (s / 5 * z >= 4) sq(s / 5, o(.18)); if (s * z >= 4) sq(s, o(.4)); while (s * 2 * z < 8) s *= 5; c.lineWidth = 1.5; sq(s * 2, o(.55)); return; }
    while (s * z < 9 && !['music', 'writing'].includes(kind)) s *= kind === 'grid' || kind === 'axes' ? 5 : 2;
    if (kind === 'grid') sq(s, light(.32));
    else if (kind === 'lines') { c.strokeStyle = light(.4); lines(c, Math.ceil(v.y / s), y1 / s, i => { const Y = crisp(sy(i * s)); c.moveTo(0, Y); c.lineTo(W, Y); }); c.strokeStyle = dark ? 'rgba(255,150,150,.6)' : 'rgba(214,60,60,.5)'; c.beginPath(); c.moveTo(crisp(sx(120)), 0); c.lineTo(crisp(sx(120)), H); c.stroke(); }
    else if (kind === 'dots') { c.fillStyle = light(.6); const r = Math.max(1, 1.6 * Math.min(z, 2)); for (let i = Math.ceil(v.x / s); i <= x1 / s; i++) for (let j = Math.ceil(v.y / s); j <= y1 / s; j++) c.fillRect(sx(i * s) - r, sy(j * s) - r, 2 * r, 2 * r); }
    else if (kind === 'axes') {
      const ox = KB.FRAME.w / 2, oy = KB.FRAME.h / 2, base = cell || 40; sq(s, light(.28), ox, oy); const X = sx(ox), Y = sy(oy), ink = dark ? '#ffffff' : '#1a1a1a'; c.strokeStyle = c.fillStyle = ink; c.lineWidth = 2; c.beginPath(); c.moveTo(0, Y); c.lineTo(W, Y); c.moveTo(X, 0); c.lineTo(X, H); c.moveTo(W - 12, Y - 6); c.lineTo(W - 1, Y); c.lineTo(W - 12, Y + 6); c.moveTo(X - 6, 12); c.lineTo(X, 1); c.lineTo(X + 6, 12); c.stroke();
      const fs = KB.clamp(16 * z, 12, 28); let st = s; while (st * z < fs * 1.9) st *= st / base % 5 === 0 ? 2 : 5; c.font = `${fs}px ${KB.FONT}`; c.lineWidth = 1.5; c.textBaseline = 'top'; c.textAlign = 'center'; c.beginPath();
      for (let i = Math.ceil((v.x - ox) / st); i <= (x1 - ox) / st; i++) if (i) { const q = sx(ox + i * st); if (q > W - 20) continue; c.moveTo(q, Y - 5); c.lineTo(q, Y + 5); c.fillText(String(i * st / base).replace('-', '−'), q, Y + 7); }
      c.textAlign = 'right'; c.textBaseline = 'middle'; for (let j = Math.ceil((v.y - oy) / st); j <= (y1 - oy) / st; j++) if (j) { const q = sy(oy + j * st); if (q < 20) continue; c.moveTo(X - 5, q); c.lineTo(X + 5, q); c.fillText(String(-j * st / base).replace('-', '−'), X - 8, q); }
      c.stroke(); c.textBaseline = 'top'; c.fillText('0', X - 6, Y + 6); c.font = `italic ${fs * 1.15}px Georgia, serif`; c.fillText('x', W - 14, Y + 8); c.textAlign = 'left'; c.fillText('y', X + 12, 4);
    }
    else if (kind === 'iso' || kind === 'tri') { /* trzy rodziny prostych co 60° */ c.strokeStyle = light(.32); const d = s * Math.sqrt(3) / 2; for (const a of kind === 'tri' ? [0, 60, 120] : [30, 90, 150]) { const t = a * Math.PI / 180, nx = -Math.sin(t), ny = Math.cos(t), q = [[v.x, v.y], [x1, v.y], [v.x, y1], [x1, y1]].map(p => p[0] * nx + p[1] * ny), L = (W + H) / z; lines(c, Math.ceil(Math.min(...q) / d), Math.max(...q) / d, i => { const m = (v.x + x1) / 2, n = (v.y + y1) / 2, k = i * d - (m * nx + n * ny), px = m + nx * k, py = n + ny * k; c.moveTo(sx(px - ny * L), sy(py + nx * L)); c.lineTo(sx(px + ny * L), sy(py - nx * L)); }); } }
    else if (kind === 'hex') { c.strokeStyle = light(.4); const R = s * .8, dx = R * Math.sqrt(3), dy = R * 1.5; c.beginPath(); for (let j = Math.floor(v.y / dy) - 1; j <= y1 / dy + 1; j++) for (let i = Math.floor(v.x / dx) - 1; i <= x1 / dx + 1; i++) { const cx = i * dx + (j & 1 ? dx / 2 : 0), cy = j * dy; for (let k = 0; k <= 3; k++) { const t = -Math.PI / 2 + k * Math.PI / 3, X = sx(cx + R * Math.cos(t)), Y = sy(cy + R * Math.sin(t)); k ? c.lineTo(X, Y) : c.moveTo(X, Y); } } c.stroke(); }
    else if (kind === 'music') { const g = s * .4, per = g * 11; if (g * z < 2.5) return; c.strokeStyle = dark ? 'rgba(255,255,255,.65)' : 'rgba(26,26,26,.6)'; lines(c, Math.floor(v.y / per) - 1, y1 / per, i => { for (let k = 0; k < 5; k++) { const Y = crisp(sy(i * per + g * (4 + k))); c.moveTo(0, Y); c.lineTo(W, Y); } }); }
    else if (kind === 'writing') { const u = s * .8, per = u * 4; if (u * z < 3) return; for (let i = Math.floor(v.y / per); i <= y1 / per; i++) for (let k = 0; k < 4; k++) { const Y = crisp(sy(i * per + u * (k + .5))), main = k === 1 || k === 2; c.strokeStyle = light(main ? .75 : .32); c.lineWidth = main ? 1.5 : 1; c.beginPath(); c.moveTo(0, Y); c.lineTo(W, Y); c.stroke(); } }
  }
  KB.paintBg = (c, doc, bg, v, W, H) => {
    const I = KB.bgInfo(bg), dark = KB.isDark(bg); c.fillStyle = I.color; c.fillRect(0, 0, W, H);
    const im = bg.type === 'custom' && bg.asset ? KB.image(doc, bg.asset) : null;
    if (good(im)) {
      const scr = bg.anchor === 'screen', F = KB.FRAME, k = scr ? 1 : v.z, R = scr ? { x: 0, y: 0, w: W, h: H } : { x: (F.x - v.x) * k, y: (F.y - v.y) * k, w: F.w * k, h: F.h * k }, iw = im.naturalWidth * k, ih = im.naturalHeight * k, fit = bg.fit || 'cover';
      c.save(); c.globalAlpha = bg.opacity ?? 1; const sh = bg.shade || 0, veil = (x, y, w, h) => { if (sh) { c.globalAlpha = Math.abs(sh) * (bg.opacity ?? 1); c.fillStyle = sh > 0 ? '#fff' : '#000'; c.fillRect(x, y, w, h); } };
      if (fit === 'tile') { const s = bg.scale || 1, pt = c.createPattern(im, 'repeat'), m = new DOMMatrix([k * s, 0, 0, k * s, R.x, R.y]); pt.setTransform(m); c.fillStyle = pt; c.fillRect(0, 0, W, H); veil(0, 0, W, H); }
      else { const q = KB.fitRect(fit, iw, ih, R); if (fit === 'cover') { c.beginPath(); c.rect(R.x, R.y, R.w, R.h); c.clip(); } c.drawImage(im, q.x, q.y, q.w, q.h); veil(q.x, q.y, q.w, q.h); }
      c.restore();
    }
    c.save(); pattern(c, I.pattern, v, W, H, dark, bg.cell); c.restore();
  };

  /* ---------- elementy ---------- */
  const paths = new WeakMap();
  /* Bez nacisku kreska to jedna gładka ścieżka; z naciskiem – odcinki o zmiennej grubości. */
  KB.paintStroke = (c, p, size) => {
    c.lineCap = c.lineJoin = 'round'; const n = p.length; if (n === 3) { c.beginPath(); c.arc(p[0], p[1], size * (.4 + 1.2 * p[2]) / 2, 0, TAU); c.fill(); return; }
    let flat = true; for (let i = 2; i < n && flat; i += 3) flat = p[i] === .5;
    if (flat) { c.lineWidth = size; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 3; i < n - 3; i += 3) c.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 3]) / 2, (p[i + 1] + p[i + 4]) / 2); c.lineTo(p[n - 3], p[n - 2]); c.stroke(); return; }
    let ax = p[0], ay = p[1]; for (let i = 3; i < n; i += 3) { const last = i === n - 3, bx = last ? p[i] : (p[i] + p[i + 3]) / 2, by = last ? p[i + 1] : (p[i + 1] + p[i + 4]) / 2; c.lineWidth = Math.max(.4, size * (.4 + .6 * (p[i - 1] + p[i + 2]))); c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(p[i], p[i + 1], bx, by); c.stroke(); ax = bx; ay = by; }
  };
  /* Moduły przedmiotowe dopisują tu własne typy: draw(ctx, e, env) z początkiem układu w środku elementu. */
  KB.types = {
    stroke: { name: e => e.hl ? 'Zakreślenie|Highlight' : 'Kreska|Stroke', draw(c, e, env) { let p = paths.get(e); if (!p) paths.set(e, p = KB.strokePts(e)); c.translate(-e.w / 2, -e.h / 2); if (e.hl) { c.globalAlpha *= env.dark ? .4 : .45; if (!env.dark) c.globalCompositeOperation = 'multiply'; } c.strokeStyle = c.fillStyle = KB.color(e.color, env.dark); KB.paintStroke(c, p, e.size); } },
    shape: {
      name: e => ({ rect: 'Prostokąt|Rectangle', ellipse: 'Elipsa|Ellipse', triangle: 'Trójkąt|Triangle', diamond: 'Romb|Diamond', star: 'Gwiazda|Star', line: 'Linia|Line', arrow: 'Strzałka|Arrow' })[e.kind] || 'Figura|Shape',
      draw(c, e, env) {
        const col = KB.color(e.color, env.dark); c.strokeStyle = c.fillStyle = col; c.lineWidth = e.size; c.lineJoin = 'round'; c.lineCap = 'round';
        if (KB.isLine(e)) { const x = e.w / 2, y = e.h / 2, L = Math.hypot(e.w, e.h); let bx = x, by = y; if (e.kind === 'arrow' && L) { const a = Math.min(e.size * 4 + 6, L), ux = e.w / L, uy = e.h / L; bx = x - ux * a * .7; by = y - uy * a * .7; c.beginPath(); c.moveTo(x, y); c.lineTo(x - ux * a - uy * a * .5, y - uy * a + ux * a * .5); c.lineTo(bx, by); c.lineTo(x - ux * a + uy * a * .5, y - uy * a - ux * a * .5); c.closePath(); c.fill(); } c.beginPath(); c.moveTo(-x, -y); c.lineTo(bx, by); c.stroke(); return; }
        c.beginPath(); if (e.kind === 'ellipse') c.ellipse(0, 0, Math.abs(e.w / 2), Math.abs(e.h / 2), 0, 0, TAU); else { KB.outline(e.kind, e.w, e.h).forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); }
        if (e.fill) { c.save(); c.globalAlpha *= .22; c.fill(); c.restore(); } c.stroke();
      }
    },
    text: { name: e => `${String(e.text).replace(/\s+/g, ' ').replace(/\|/g, '¦').slice(0, 60)}`, draw(c, e, env) { let L = paths.get(e); if (!L) paths.set(e, L = KB.layout(e, e.wrap ? e.w : 0)); c.font = KB.font(e); c.fillStyle = KB.color(e.color, env.dark); c.textBaseline = 'middle'; const al = e.align || 'left', X = al === 'center' ? 0 : al === 'right' ? e.w / 2 : -e.w / 2, lh = e.size * KB.LH; c.textAlign = al; L.forEach((s, i) => c.fillText(s, X, -e.h / 2 + lh * (i + .5))); } },
    image: { name: () => 'Obraz|Image', draw(c, e, env) { const im = KB.image(env.doc, e.asset); if (good(im)) c.drawImage(im, -e.w / 2, -e.h / 2, e.w, e.h); else { c.strokeStyle = '#888'; c.setLineDash([6, 6]); c.strokeRect(-e.w / 2, -e.h / 2, e.w, e.h); } } }
  };
  /* Element z nieznanego modułu: zapisany podgląd albo podpisana ramka. */
  const unknown = { name: e => 'Element: |Element: ' + e.type, draw(c, e, env) { const im = typeof e.fallback === 'string' ? KB.image(env.doc, e.fallback) : null; if (good(im)) { c.drawImage(im, -e.w / 2, -e.h / 2, e.w, e.h); return; } const w = Math.abs(e.w), h = Math.abs(e.h); c.strokeStyle = c.fillStyle = env.dark ? '#ccc' : '#666'; c.lineWidth = 2; c.setLineDash([8, 6]); c.strokeRect(-w / 2, -h / 2, w, h); c.font = `20px ${KB.FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e.type, 0, 0, w); } };
  /* Podgląd elementów przedmiotowych: inna tablica serii pokaże go zamiast elementu, którego nie zna. */
  const CORE = new Set(Object.keys(KB.types)), prev = new WeakMap();
  KB.CORE = CORE;
  KB.withPreviews = doc => {
    const assets = { ...doc.assets }; let any = false;
    const pages = doc.pages.map(p => ({ ...p, els: p.els.map(e => {
      if (CORE.has(e.type) || !Object.hasOwn(KB.types, e.type) || !e.w || !e.h) return e; const D = KB.isDark(p.bg); let r = prev.get(e);
      if (!r || r.D !== D) { const w = Math.abs(e.w), h = Math.abs(e.h), s = Math.min(1.5, 1200 / Math.max(w, h)), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w * s)); cv.height = Math.max(1, Math.ceil(h * s)); const c = cv.getContext('2d'); c.scale(s, s); KB.paintEl(c, { ...e, x: 0, y: 0, rot: 0 }, { doc, dark: D }); let src = ''; try { src = cv.toDataURL('image/png'); } catch { /* element zostaje bez podglądu */ } prev.set(e, r = { D, src }); }
      if (!r.src) return e; any = true; const id = 'fb-' + e.id; assets[id] = r.src; return { ...e, fallback: id };
    }) })); return any ? { ...doc, pages, assets } : doc;
  };
  KB.typeOf = e => Object.hasOwn(KB.types, e.type) ? KB.types[e.type] : unknown;
  /* ---------- tablica słowami ---------- */
  /* Kreski leżące blisko siebie tworzą jeden rysunek. Wynik: [{ els, name, alt, where }] w kolejności czytania. */
  KB.words = page => {
    const L = KB.L, G = [], S = [], gap = 40;
    for (const e of page.els) {
      if (e.type !== 'stroke' || e.hl) { G.push({ els: [e], b: KB.bounds(e) }); continue; }
      let g = { els: [e], b: KB.bounds(e), s: 1 }; const near = S.filter(o => KB.overlap(KB.pad(o.b, gap), g.b));
      for (const o of near) { g = { els: [...o.els, ...g.els], b: KB.union([o.b, g.b]), s: 1 }; S.splice(S.indexOf(o), 1); } S.push(g);
    }
    const all = [...G, ...S], F = KB.FRAME;
    for (const g of all) {
      const e = g.els[0], x = g.b.x + g.b.w / 2, y = g.b.y + g.b.h / 2, k = g.els.filter(o => o.alt).map(o => o.alt), ink = e.color && KB.INKS[e.color], n = g.els.length;
      g.alt = [...new Set(k)].join('; ').slice(0, 500);
      g.name = g.s ? L(`Rysunek lub pismo odręczne, kresek: ${n}|Drawing or handwriting, strokes: ${n}`) : e.type === 'text' ? L('Tekst|Text') + `: ${String(e.text).replace(/\s+/g, ' ').trim()}` : L(KB.typeOf(e).name(e)) + (e.type === 'shape' && ink && e.color !== 'ink' ? `, ${L('kolor|colour')} ${L(ink[2]).toLowerCase()}` : '');
      const out = x < F.x || y < F.y || x > F.x + F.w || y > F.y + F.h, v = y < F.y + F.h / 3 ? 'u góry|top' : y > F.y + F.h * 2 / 3 ? 'na dole|bottom' : 'na środku|middle', q = x < F.x + F.w / 3 ? 'po lewej|left' : x > F.x + F.w * 2 / 3 ? 'po prawej|right' : 'pośrodku|centre';
      g.where = out ? L('poza kartką|outside the page') : v[0] === 'n' && v[3] === 'ś' && q[3] === 'r' ? L('na środku|centre') : `${L(v)} ${L(q)}`;
    }
    /* wiersze: elementy na podobnej wysokości czytamy od lewej */
    all.sort((a, b) => a.b.y - b.b.y); const rows = []; for (const g of all) { const m = g.b.y + Math.min(g.b.h, 120) / 2, r = rows.find(o => Math.abs(o.m - m) < 45); if (r) r.l.push(g); else rows.push({ m, l: [g] }); }
    return rows.flatMap(r => r.l.sort((a, b) => a.b.x - b.b.x));
  };
  KB.wordsIntro = (page, i, n, G) => { const L = KB.L, t = page.bg && KB.BGS[page.bg.type]; return `${L('Strona|Page')} ${i + 1} ${L('z|of')} ${n}. ${L('Tło|Background')}: ${t ? L(t[0]).toLowerCase() : L('własne|custom')}. ` + (G.length ? `${L('Elementów|Elements')}: ${G.length}.` : L('Strona jest pusta.|This page is empty.')); };
  KB.paintEl = (c, e, env) => { const [x, y] = KB.center(e); c.save(); c.translate(x, y); if (e.rot) c.rotate(e.rot); if (e.opacity != null) c.globalAlpha *= e.opacity; try { KB.typeOf(e).draw(c, e, env); } catch (err) { console.error('CappyBoard:', e.type, err); } c.restore(); };
  /* o: { doc, page, view, W, H, bg, skip, els, k } – k to gęstość pikseli. */
  KB.paint = (c, o) => {
    const { doc, page, view: v, W, H } = o, k = o.k || 1, dark = o.dark ?? KB.isDark(page.bg); c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H); if (o.bg !== false) KB.paintBg(c, doc, page.bg, v, W, H);
    const see = { x: v.x, y: v.y, w: W / v.z, h: H / v.z }, env = { doc, dark }; c.setTransform(k * v.z, 0, 0, k * v.z, -v.x * v.z * k, -v.y * v.z * k);
    for (const e of o.els || page.els) if (e.id !== o.skip && KB.overlap(KB.paintBounds(e), see)) KB.paintEl(c, e, env); c.setTransform(1, 0, 0, 1, 0, 0);
  };
  /* Obraz wybranego obszaru; rozmiar ograniczony, żeby przeglądarka nie odmówiła. */
  KB.snapshot = async (doc, page, area, o = {}) => { await KB.loadImages(doc); const s = Math.min(o.scale || 2, 8000 / area.w, 8000 / area.h, Math.sqrt(4e7 / (area.w * area.h))), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(area.w * s)); cv.height = Math.max(1, Math.round(area.h * s)); const c = cv.getContext('2d'), v = { x: area.x, y: area.y, z: 1 }; KB.paint(c, { doc, page, view: v, W: area.w, H: area.h, bg: o.bg, els: o.els, k: s, dark: o.bg === false ? !!o.dark : undefined }); return cv; };
  KB.pageArea = page => { const b = KB.union(page.els.map(KB.paintBounds)); return !b || KB.inside(b, KB.FRAME) ? KB.FRAME : KB.pad(KB.union([b, KB.FRAME]), 0); };
})();
