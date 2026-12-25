/* CappyBoard Matematyka – geometria dynamiczna: jedna konstrukcja to jeden element z punktami i zależnościami. Obliczenia działają w Node. © 2026 CappySoft.pl, licencja MIT */
(function (G) {
  'use strict';
  const KB = G.KB = G.KB || {}, GE = KB.geo = {}, UNIT = GE.UNIT = 40, isPl = () => KB.lang !== 'en', r3 = v => Math.round(v * 1000) / 1000;
  /* Obiekty: { id, k, … }, każdy odwołuje się tylko do wcześniejszych.
     Punkty: free (x, y), mid (a, b), on (o, t), int (a, b, i). Linie: seg i line (a, b), par i perp (o, p). circ (c, p), tri (a, b, c). */
  GE.isPoint = o => ['free', 'mid', 'on', 'int'].includes(o.k); GE.isLine = o => ['seg', 'line', 'par', 'perp'].includes(o.k);
  const REF = { free: [], mid: ['a', 'b'], on: ['o'], int: ['a', 'b'], seg: ['a', 'b'], line: ['a', 'b'], par: ['o', 'p'], perp: ['o', 'p'], circ: ['c', 'p'], tri: ['a', 'b', 'c'] };
  GE.refs = o => (REF[o.k] || []).map(k => o[k]);
  /* Przecięcie dwóch linii lub okręgów; lista punktów w stałej kolejności, żeby punkt nie przeskakiwał. */
  GE.cross = (A, B) => {
    const inn = (l, t) => !l.seg || t >= -1e-9 && t <= 1 + 1e-9;
    if (A.T === 'l' && B.T === 'l') { const d = A.dx * B.dy - A.dy * B.dx; if (Math.abs(d) < 1e-9 * Math.hypot(A.dx, A.dy) * Math.hypot(B.dx, B.dy)) return [null]; const t = ((B.x - A.x) * B.dy - (B.y - A.y) * B.dx) / d, s = ((B.x - A.x) * A.dy - (B.y - A.y) * A.dx) / d; return [inn(A, t) && inn(B, s) ? { x: A.x + t * A.dx, y: A.y + t * A.dy } : null]; }
    if (A.T === 'c' && B.T === 'l') return GE.cross(B, A);
    if (A.T === 'l' && B.T === 'c') { const a = A.dx ** 2 + A.dy ** 2, fx = A.x - B.x, fy = A.y - B.y, b = fx * A.dx + fy * A.dy, c = fx * fx + fy * fy - B.r * B.r; let D = b * b - a * c; if (D < 0) { if (D > -1e-9 * a * B.r * B.r) D = 0; else return [null, null]; } const q = Math.sqrt(D); return [(-b - q) / a, (-b + q) / a].map(t => inn(A, t) ? { x: A.x + t * A.dx, y: A.y + t * A.dy } : null); }
    if (A.T === 'c' && B.T === 'c') { const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy); if (d < 1e-9) return [null, null]; const a = (d * d + A.r * A.r - B.r * B.r) / (2 * d); let h2 = A.r * A.r - a * a; if (h2 < 0) { if (h2 > -1e-9 * A.r * A.r) h2 = 0; else return [null, null]; } const q = Math.sqrt(h2), x = A.x + a * dx / d, y = A.y + a * dy / d; return [{ x: x - q * dy / d, y: y + q * dx / d }, { x: x + q * dy / d, y: y - q * dx / d }]; } return [];
  };
  /* solve(obiekty, map?) → Map id → { T: 'p'|'l'|'c'|'t', … }. Obiekt, którego nie da się wyznaczyć, nie trafia do wyniku. */
  GE.solve = (objs, at) => {
    const M = new Map(); for (const o of Array.isArray(objs) ? objs.slice(0, 500) : []) {
      if (!o || typeof o.id !== 'string' || M.has(o.id) || !Object.hasOwn(REF, o.k)) continue; const R = GE.refs(o).map(i => M.get(i)); if (R.some(r => !r)) continue; const P = R.every(r => r.T === 'p'), [a, b, c] = R; let v = null;
      if (o.k === 'free') { if (Number.isFinite(o.x) && Number.isFinite(o.y)) { const [x, y] = at ? at(o.x, o.y) : [o.x, o.y]; v = { T: 'p', x, y }; } }
      else if (o.k === 'mid') { if (P) v = { T: 'p', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
      else if (o.k === 'on') { if (Number.isFinite(o.t)) v = a.T === 'l' ? { T: 'p', x: a.x + o.t * a.dx, y: a.y + o.t * a.dy } : a.T === 'c' ? { T: 'p', x: a.x + a.r * Math.cos(a.a + o.t), y: a.y + a.r * Math.sin(a.a + o.t) } : null; }
      else if (o.k === 'int') { const q = GE.cross(a, b)[o.i === 1 ? 1 : 0]; if (q) v = { T: 'p', ...q }; }
      else if (o.k === 'seg' || o.k === 'line') { if (P && Math.hypot(b.x - a.x, b.y - a.y) > 1e-6) v = { T: 'l', x: a.x, y: a.y, dx: b.x - a.x, dy: b.y - a.y, seg: o.k === 'seg' }; }
      else if (o.k === 'par' || o.k === 'perp') { if (a.T === 'l' && b.T === 'p') v = { T: 'l', x: b.x, y: b.y, dx: o.k === 'par' ? a.dx : -a.dy, dy: o.k === 'par' ? a.dy : a.dx, base: a }; }
      else if (o.k === 'circ') { const r = P ? Math.hypot(b.x - a.x, b.y - a.y) : 0; if (r > 1e-6) v = { T: 'c', x: a.x, y: a.y, r, a: Math.atan2(b.y - a.y, b.x - a.x) }; }
      else if (o.k === 'tri') { if (P) v = { T: 't', P: [a, b, c] }; } if (v) M.set(o.id, v);
    } return M;
  };
  GE.dist = (v, x, y) => { if (v.T === 'p') return Math.hypot(x - v.x, y - v.y); if (v.T === 'c') return Math.abs(Math.hypot(x - v.x, y - v.y) - v.r); if (v.T === 'l') { const l = v.dx ** 2 + v.dy ** 2; let t = ((x - v.x) * v.dx + (y - v.y) * v.dy) / l; if (v.seg) t = Math.min(1, Math.max(0, t)); return Math.hypot(x - v.x - t * v.dx, y - v.y - t * v.dy); } return 1 / 0; };
  GE.param = (v, x, y) => { if (v.T === 'c') return Math.atan2(y - v.y, x - v.x) - v.a; let t = ((x - v.x) * v.dx + (y - v.y) * v.dy) / (v.dx ** 2 + v.dy ** 2); return v.seg ? Math.min(1, Math.max(0, t)) : t; };
  GE.inTri = (v, x, y) => { const [a, b, c] = v.P, s = (p, q) => (q.x - p.x) * (y - p.y) - (q.y - p.y) * (x - p.x), u = [s(a, b), s(b, c), s(c, a)]; return u.every(k => k >= 0) || u.every(k => k <= 0); };
  /* Kąty trójkąta w dziesiątych częściach stopnia. Zaokrąglone tak, żeby suma była dokładnie 180°; każdy różni się od prawdziwego o mniej niż 0,1°. */
  GE.angles = P => { const A = P.map((p, i) => { const q = P[(i + 1) % 3], r = P[(i + 2) % 3], ux = q.x - p.x, uy = q.y - p.y, vx = r.x - p.x, vy = r.y - p.y; return Math.atan2(Math.abs(ux * vy - uy * vx), ux * vx + uy * vy) * 1800 / Math.PI; }), F = A.map(v => Math.floor(v + 1e-7)); let k = 1800 - F.reduce((a, b) => a + b, 0); for (const i of [0, 1, 2].sort((i, j) => (A[j] - F[j]) - (A[i] - F[i]))) if (k-- > 0) F[i]++; return F; };
  GE.name = objs => { const u = new Set(objs.map(o => o.n)); for (let k = 0; ; k++) for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') { const n = c + (k ? String(k).replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[d]) : ''); if (!u.has(n)) return n; } };
  /* Usuwa obiekt i wszystko, co od niego zależy. */
  GE.without = (objs, id) => { const gone = new Set([id]); for (const o of objs) if (GE.refs(o).some(r => gone.has(r))) gone.add(o.id); return objs.filter(o => !gone.has(o.id)); };

  /* ---------- element a współrzędne tablicy ---------- */
  /* Punkty swobodne są zapisane względem lewego górnego rogu ramki bw × bh; ramkę silnik może przesunąć, obrócić i powiększyć. */
  GE.toWorld = e => { const s = (e.w || 1) / (e.bw || e.w || 1), [cx, cy] = KB.center(e), a = e.rot || 0; return (x, y) => { const [dx, dy] = KB.rot(x * s - e.w / 2, y * s - e.h / 2, a); return [cx + dx, cy + dy]; }; };
  /* Konstrukcja ze współrzędnymi tablicy: { objs, M }. */
  GE.open = e => { const at = GE.toWorld(e), objs = (Array.isArray(e.objs) ? e.objs : []).filter(o => o && typeof o.id === 'string').map(o => o.k === 'free' && Number.isFinite(o.x) && Number.isFinite(o.y) ? { ...o, x: at(o.x, o.y)[0], y: at(o.x, o.y)[1] } : o); return { objs, M: GE.solve(objs) }; };
  const PAD = 64;
  /* Składa element z obiektów we współrzędnych tablicy; ramka obejmuje punkty i okręgi. */
  GE.close = (e, objs) => { const M = GE.solve(objs); let a = 1 / 0, b = 1 / 0, c = -1 / 0, d = -1 / 0; for (const v of M.values()) { const r = v.T === 'c' ? v.r : v.T === 'p' ? 0 : -1; if (r < 0) continue; a = Math.min(a, v.x - r); b = Math.min(b, v.y - r); c = Math.max(c, v.x + r); d = Math.max(d, v.y + r); } if (!(c >= a)) return null; const x = r3(a - PAD), y = r3(b - PAD), w = r3(c - a + 2 * PAD), h = r3(d - b + 2 * PAD), { rot, ...o } = e; return { ...o, x, y, w, h, bw: w, bh: h, objs: objs.map(q => q.k === 'free' ? { ...q, x: r3(q.x - x), y: r3(q.y - y) } : q) }; };
  GE.element = (objs, o = {}) => GE.close({ id: KB.uid(), type: 'math.geo', x: 0, y: 0, w: 0, h: 0, color: 'blue', meas: false, ...o }, objs);
  GE.triangle = (pts, o) => { const n = ['A', 'B', 'C'], P = pts.map(([x, y], i) => ({ id: 'p' + i, k: 'free', x, y, n: n[i] })); return GE.element([...P, { id: 's0', k: 'seg', a: 'p0', b: 'p1' }, { id: 's1', k: 'seg', a: 'p1', b: 'p2' }, { id: 's2', k: 'seg', a: 'p2', b: 'p0' }, { id: 't0', k: 'tri', a: 'p0', b: 'p1', c: 'p2' }], o); };
  /* Najbliższy obiekt: najpierw punkty, potem linie i okręgi. */
  GE.near = (S, x, y, tol, want) => { let best = null, bd = tol; for (const o of S.objs) { const v = S.M.get(o.id); if (!v || v.T !== 'p' || want && !want(o)) continue; const d = GE.dist(v, x, y); if (d <= bd) { bd = d; best = o; } } if (best) return best; bd = tol * .75; for (const o of S.objs) { const v = S.M.get(o.id); if (!v || v.T === 'p' || want && !want(o)) continue; const d = GE.dist(v, x, y); if (d <= bd) { bd = d; best = o; } } return best; };
  /* Punkt w miejscu kliknięcia: istniejący, przecięcie, na obiekcie albo nowy swobodny. → { objs, id } */
  GE.pointAt = (S, x, y, tol, snap) => { const p = GE.near(S, x, y, tol, GE.isPoint); if (p) return { objs: S.objs, id: p.id }; const id = KB.uid(), n = GE.name(S.objs), L = S.objs.filter(o => { const v = S.M.get(o.id); return v && (v.T === 'l' || v.T === 'c') && GE.dist(v, x, y) <= tol * .75; }); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const q = GE.cross(S.M.get(L[i].id), S.M.get(L[j].id)); let b = -1, bd = tol * 1.5; q.forEach((c, k) => { if (c && Math.hypot(c.x - x, c.y - y) < bd) { bd = Math.hypot(c.x - x, c.y - y); b = k; } }); if (b >= 0) return { objs: [...S.objs, { id, k: 'int', a: L[i].id, b: L[j].id, i: b, n }], id }; } if (L.length) return { objs: [...S.objs, { id, k: 'on', o: L[0].id, t: GE.param(S.M.get(L[0].id), x, y), n }], id }; const [X, Y] = snap ? snap(x, y) : [x, y]; return { objs: [...S.objs, { id, k: 'free', x: X, y: Y, n }], id }; };
  GE.len = px => { const v = px / UNIT, r = Math.round(v * 100) / 100, s = String(r); return { v: r, approx: Math.abs(r - v) > 1e-4, text: isPl() ? s.replace('.', ',') : s }; };
  if (typeof document === 'undefined' || !KB.types) return;

  /* ---------- rysowanie ---------- */
  const { L, btn } = KB, TAU = Math.PI * 2;
  /* Część prostej w prostokącie 0…w × 0…h. */
  const clip = (l, w, h) => { let a = -1 / 0, b = 1 / 0; for (const [p, d, m] of [[l.x, l.dx, w], [l.y, l.dy, h]]) { if (Math.abs(d) < 1e-12) { if (p < 0 || p > m) return null; continue; } const s = -p / d, t = (m - p) / d; a = Math.max(a, Math.min(s, t)); b = Math.min(b, Math.max(s, t)); } return a < b ? [a, b] : null; };
  function draw(c, e, env) {
    const w = e.w, h = e.h, s = w / (e.bw || w), M = GE.solve(e.objs, (x, y) => [x * s, y * s]), dark = env.dark, col = KB.color(e.color, dark), ink = dark ? '#ffffff' : '#1a1a1a', halo = dark ? 'rgba(20,24,28,.85)' : 'rgba(253,253,251,.9)', objs = (Array.isArray(e.objs) ? e.objs : []).filter(o => o && M.has(o.id)); c.translate(-w / 2, -h / 2); c.lineJoin = c.lineCap = 'round';
    const text = (t, x, y, f, k) => { c.font = f; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 5; c.strokeStyle = halo; c.strokeText(t, x, y); c.fillStyle = k; c.fillText(t, x, y); }, P = objs.map(o => M.get(o.id)).filter(v => v.T === 'p'), gx = P.reduce((a, p) => a + p.x, 0) / (P.length || 1), gy = P.reduce((a, p) => a + p.y, 0) / (P.length || 1), FM = `20px ${KB.FONT}`;
    for (const o of objs) { const v = M.get(o.id); c.strokeStyle = c.fillStyle = col; if (v.T === 't') { c.save(); c.globalAlpha *= .13; c.beginPath(); v.P.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.fill(); c.restore(); } else if (v.T === 'c') { c.lineWidth = 3; c.beginPath(); c.arc(v.x, v.y, v.r, 0, TAU); c.stroke(); } else if (v.T === 'l') { const q = v.seg ? [0, 1] : clip(v, w, h); if (!q) continue; c.lineWidth = v.seg ? 3.5 : 2.5; c.beginPath(); c.moveTo(v.x + q[0] * v.dx, v.y + q[0] * v.dy); c.lineTo(v.x + q[1] * v.dx, v.y + q[1] * v.dy); c.stroke();
      if (o.k === 'perp') { const b = v.base, l = b.dx ** 2 + b.dy ** 2, t = ((v.x - b.x) * b.dx + (v.y - b.y) * b.dy) / l, x = b.x + t * b.dx, y = b.y + t * b.dy, k = 14 / Math.sqrt(l), ux = b.dx * k, uy = b.dy * k, sg = (v.x - x) * -uy + (v.y - y) * ux < 0 ? -1 : 1; if (x > 0 && y > 0 && x < w && y < h) { c.lineWidth = 2; c.beginPath(); c.moveTo(x + ux, y + uy); c.lineTo(x + ux - uy * sg, y + uy + ux * sg); c.lineTo(x - uy * sg, y + ux * sg); c.stroke(); } } } }
    if (e.meas) for (const o of objs) {
      const v = M.get(o.id); if (o.k === 'seg') { const l = Math.hypot(v.dx, v.dy), q = GE.len(l), mx = v.x + v.dx / 2, my = v.y + v.dy / 2; let nx = -v.dy / l, ny = v.dx / l; if ((mx - gx) * nx + (my - gy) * ny < -1e-6 || Math.abs((mx - gx) * nx + (my - gy) * ny) < 1e-6 && ny > 0) { nx = -nx; ny = -ny; } text((q.approx ? '≈ ' : '') + q.text, mx + nx * 26, my + ny * 20, FM, ink); }
      else if (o.k === 'circ') { const q = GE.len(v.r); c.save(); c.setLineDash([6, 6]); c.strokeStyle = col; c.lineWidth = 2; const x = v.x + v.r * Math.cos(v.a), y = v.y + v.r * Math.sin(v.a); c.beginPath(); c.moveTo(v.x, v.y); c.lineTo(x, y); c.stroke(); c.restore(); text(`r ${q.approx ? '≈' : '='} ${q.text}`, (v.x + x) / 2 + 18 * Math.sin(v.a), (v.y + y) / 2 - 18 * Math.cos(v.a) - 2, FM, ink); }
      else if (o.k === 'tri') { const A = GE.angles(v.P); v.P.forEach((p, i) => { const q = v.P[(i + 1) % 3], r = v.P[(i + 2) % 3], a = Math.atan2(q.y - p.y, q.x - p.x), b = Math.atan2(r.y - p.y, r.x - p.x); let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; const m = a + d / 2, R = Math.min(120, Math.max(46, 22 / Math.max(.05, Math.sin(Math.abs(d) / 2)))), rr = Math.min(30, Math.hypot(q.x - p.x, q.y - p.y) / 2, Math.hypot(r.x - p.x, r.y - p.y) / 2); c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.arc(p.x, p.y, rr, a, b, d < 0); c.stroke(); const t = String(A[i] / 10); text((isPl() ? t.replace('.', ',') : t) + '°', p.x + R * Math.cos(m), p.y + R * Math.sin(m), FM, ink); }); const [p, q, r] = v.P; if (Math.abs((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)) > 36000) text('Σ = 180°', (p.x + q.x + r.x) / 3, (p.y + q.y + r.y) / 3, FM, col); }
    }
    for (const o of objs) { const v = M.get(o.id); if (v.T !== 'p') continue; c.beginPath(); c.arc(v.x, v.y, o.k === 'free' ? 7 : 6, 0, TAU); c.fillStyle = o.k === 'free' ? col : dark ? '#202428' : '#ffffff'; c.fill(); c.strokeStyle = o.k === 'free' ? halo : col; c.lineWidth = o.k === 'free' ? 1.5 : 3; c.stroke(); if (e.names === false || typeof o.n !== 'string') continue; let dx = v.x - gx, dy = v.y - gy; const l = Math.hypot(dx, dy); if (l < 8) { dx = .6; dy = -.8; } else { dx /= l; dy /= l; } text(o.n.slice(0, 4), v.x + dx * 24, v.y + dy * 24, `italic 600 24px Cambria, "Times New Roman", serif`, ink); }
  }
  KB.types['math.geo'] = {
    name: e => { const n = (Array.isArray(e.objs) ? e.objs : []).filter(o => o && o.n).map(o => o.n).join(', ').slice(0, 50); return `Konstrukcja: ${n}|Construction: ${n}`; }, draw,
    actions(e, app) { return [btn(null, 'Długości i kąty|Lengths and angles', () => app.replace({ ...e, meas: !e.meas }), { text: L('Miary|Measures'), class: 'txt', on: !!e.meas }), btn(null, 'Nazwy punktów|Point names', () => app.replace({ ...e, names: e.names === false }), { text: L('Nazwy|Names'), class: 'txt', on: e.names !== false })]; }
  };
  /* Klikalne są tylko punkty i linie konstrukcji, a nie cała jej ramka, więc nie zasłania rzeczy pod spodem. */
  const hit0 = KB.hit; KB.hit = (e, x, y, tol) => { if (e.type !== 'math.geo') return hit0(e, x, y, tol); if (!KB.overlap(KB.pad(KB.bounds(e), tol), { x, y, w: 0, h: 0 })) return 0; const S = GE.open(e); if (GE.near(S, x, y, tol + 6)) return 2; for (const v of S.M.values()) if (v.T === 't' && GE.inTri(v, x, y)) return 1; return 0; };
  /* Przyciąganie: punkty konstrukcji, potem kratka, jeśli tło ją ma. */
  GE.snap = (app, x, y, tol, skip) => { let b = null, bd = tol; for (const e of app.els) if (e.type === 'math.geo' && e.id !== skip) for (const v of GE.open(e).M.values()) if (v.T === 'p') { const d = Math.hypot(v.x - x, v.y - y); if (d < bd) { bd = d; b = [v.x, v.y]; } } if (b) return b; const bg = app.page.bg; if (app.settings.mathSnap === false || !['grid', 'dots', 'mm', 'axes'].includes(KB.bgInfo(bg).pattern)) return [x, y]; const s = bg.cell || UNIT, X = Math.round(x / s) * s, Y = Math.round(y / s) * s; return Math.hypot(X - x, Y - y) < tol ? [X, Y] : [x, y]; };
})(typeof window !== 'undefined' ? window : globalThis);
