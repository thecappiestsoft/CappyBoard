/* CappyBoard Fizyka – obliczenia: wektory, obwody prądu stałego, symulacje ruchu. Działa w Node (testy). © 2026 CappySoft.pl, licencja MIT */
(function (G) {
  'use strict';
  const F = G.KapiFiz = {}, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), num = (v, d, a, b) => typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : d;

  /* ---------- wektory: [x, y], y w górę ---------- */
  F.sum = list => list.reduce((s, v) => [s[0] + v[0], s[1] + v[1]], [0, 0]);
  F.dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  F.polar = v => { const a = Math.atan2(v[1], v[0]) * 180 / Math.PI; return { len: Math.hypot(...v), deg: (a + 360) % 360 }; };
  F.fromPolar = (len, deg) => { const c = q => Math.abs(q) < 1e-15 ? 0 : q; return [len * c(Math.cos(deg * Math.PI / 180)), len * c(Math.sin(deg * Math.PI / 180))]; };
  F.angle = (a, b) => { const n = Math.hypot(...a) * Math.hypot(...b); return n ? Math.acos(clamp(F.dot(a, b) / n, -1, 1)) * 180 / Math.PI : null; };
  /* Składowe wzdłuż osi obróconych o deg względem poziomu. */
  F.components = (v, deg = 0) => { const e = F.fromPolar(1, deg), f = F.fromPolar(1, deg + 90), p = F.dot(v, e), q = F.dot(v, f); return { p, q, a: [e[0] * p, e[1] * p], b: [f[0] * q, f[1] * q] }; };

  /* ---------- obwody ---------- */
  /* Obwód to lista części. Każda leży na jednym odcinku siatki: { t, a: [kolumna, wiersz], b: [...], v, r, on }.
     t: wire, bat (v – napięcie, r – opór wewnętrzny, biegun + w b), res i bulb (v – opór), sw (on), am, volt. */
  const TYPES = F.PARTS = ['bat', 'bulb', 'sw', 'res', 'am', 'volt', 'wire'], COLS = F.COLS = 7, ROWS = F.ROWS = 4, key = p => p[0] + ',' + p[1];
  const DEF = F.DEF = { bat: 4.5, res: 10, bulb: 10 };
  F.edge = (a, b) => [key(a), key(b)].sort().join(' ');
  F.clean = list => { const seen = new Set(), out = []; const pt = q => Array.isArray(q) && Number.isInteger(q[0]) && Number.isInteger(q[1]) && q[0] >= 0 && q[1] >= 0 && q[0] < COLS && q[1] < ROWS; for (const p of Array.isArray(list) ? list : []) { if (!p || !TYPES.includes(p.t) || !pt(p.a) || !pt(p.b) || Math.abs(p.a[0] - p.b[0]) + Math.abs(p.a[1] - p.b[1]) !== 1) continue; const k = F.edge(p.a, p.b); if (seen.has(k)) continue; seen.add(k); const q = { t: p.t, a: [p.a[0], p.a[1]], b: [p.b[0], p.b[1]] }; if (p.t in DEF) q.v = num(p.v, DEF[p.t], p.t === 'bat' ? .001 : .001, p.t === 'bat' ? 1e5 : 1e9); if (p.t === 'bat' && num(p.r, 0, 0, 1e6) > 0) q.r = num(p.r, 0, 0, 1e6); if (p.t === 'sw') q.on = !!p.on; out.push(q); } return out; };
  /* Numery w kolejności na liście: R₁, R₂… */
  F.names = parts => { const n = {}; return parts.map(p => p.t === 'wire' ? 0 : n[p.t] = (n[p.t] || 0) + 1); };
  /* Układ równań metodą Gaussa z wyborem elementu głównego. */
  const gauss = F.gauss = (A, b) => { const n = b.length, M = A.map((r, i) => [...r, b[i]]); for (let i = 0; i < n; i++) { let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j; if (Math.abs(M[p][i]) < 1e-300) return null; [M[i], M[p]] = [M[p], M[i]]; for (let j = i + 1; j < n; j++) { const f = M[j][i] / M[i][i]; if (f) for (let k = i; k <= n; k++) M[j][k] -= f * M[i][k]; } } const x = new Array(n); for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let k = i + 1; k < n; k++) s -= M[i][k] * x[k]; x[i] = s / M[i][i]; } return x; };
  const isR = p => p.t === 'res' || p.t === 'bulb' || p.t === 'bat' && p.r > 0, isIdeal = p => p.t === 'wire' || p.t === 'am' || p.t === 'sw' && p.on || p.t === 'bat' && !p.r, emf = p => p.t === 'bat' ? p.v : 0;
  /* Spójne grupy węzłów połączonych częściami, dla których use(p) jest prawdą. */
  const groups = (parts, use) => { const g = new Map(), up = k => { while (g.get(k) !== k) k = g.get(k); return k; }; for (const p of parts) for (const q of [p.a, p.b]) if (!g.has(key(q))) g.set(key(q), key(q)); for (const p of parts) if (use(p)) g.set(up(key(p.a)), up(key(p.b))); return k => up(typeof k === 'string' ? k : key(k)); };
  const linked = (parts, p, use) => { const g = groups(parts, q => q !== p && use(q)); return g(p.a) === g(p.b); };
  /* Potencjały wewnątrz grup połączonych bez oporu; bad – grupy, w których wychodzi sprzeczność (zwarcie idealnego źródła). */
  const ideal = (parts, use = isIdeal) => { const adj = new Map(), pot = new Map(), root = new Map(), bad = new Set(), put = (a, b, u) => { if (!adj.has(a)) adj.set(a, []); if (b) adj.get(a).push([b, u]); }; for (const p of parts) { const a = key(p.a), b = key(p.b); put(a); put(b); if (use(p)) { put(a, b, emf(p)); put(b, a, -emf(p)); } } for (const s of adj.keys()) { if (pot.has(s)) continue; pot.set(s, 0); root.set(s, s); const st = [s]; while (st.length) { const k = st.pop(); for (const [m, u] of adj.get(k)) { if (!pot.has(m)) { pot.set(m, pot.get(k) + u); root.set(m, s); st.push(m); } else if (Math.abs(pot.get(m) - pot.get(k) - u) > 1e-9 * Math.max(1, Math.abs(u))) bad.add(s); } } } return { pot, root, bad }; };
  /* solve(parts) → { parts: [{ i, u, p, short, unsure }], warn: [{ code, at }], req, ends }. i płynie od a do b (kierunek umowny).
     Analiza węzłowa: nieznane są potencjały grup, źródła idealne i amperomierze leżą wewnątrz grup, a prądy w nich wynikają z I prawa Kirchhoffa. */
  F.solve = raw => {
    const parts = F.clean(raw), out = parts.map(() => ({ i: 0, u: 0, p: 0 })), warn = [], W = (code, at) => { if (!warn.some(w => w.code === code)) warn.push({ code, at }); }, cond = p => isR(p) || isIdeal(p);
    const { pot, root, bad } = ideal(parts), comp = groups(parts, cond), nodes = [...pot.keys()], V = new Map(), shorted = new Set([...bad].map(s => comp(s)));
    for (const c of new Set(nodes.map(comp))) {
      if (shorted.has(c)) continue; const roots = [...new Set(nodes.filter(k => comp(k) === c).map(k => root.get(k)))], ix = new Map(roots.map((r, i) => [r, i - 1])), n = roots.length - 1, A = Array.from({ length: n }, () => new Array(n).fill(0)), b = new Array(n).fill(0);
      /* Prąd od a do b w części z oporem: (Va − Vb + U) / R; Va = potencjał grupy + potencjał węzła w grupie. */
      for (const p of parts) { if (!isR(p)) continue; const a = key(p.a), q = key(p.b); if (comp(a) !== c) continue; const i = ix.get(root.get(a)), j = ix.get(root.get(q)), g = 1 / (p.t === 'bat' ? p.r : p.v), s = (pot.get(a) - pot.get(q) + emf(p)) * g; if (i === j) continue; if (i >= 0) { A[i][i] += g; b[i] -= s; if (j >= 0) A[i][j] -= g; } if (j >= 0) { A[j][j] += g; b[j] += s; if (i >= 0) A[j][i] -= g; } }
      const x = n ? gauss(A, b) : []; if (!x) { shorted.add(c); continue; } for (const k of nodes) if (comp(k) === c) { const i = ix.get(root.get(k)); V.set(k, pot.get(k) + (i >= 0 ? x[i] : 0)); }
    }
    parts.forEach((p, k) => { if (isR(p) && V.has(key(p.a))) out[k].i = (V.get(key(p.a)) - V.get(key(p.b)) + emf(p)) / (p.t === 'bat' ? p.r : p.v); });
    /* Prądy w przewodach, amperomierzach i źródłach idealnych. Równoległe przewody dzielą prąd jak odcinki o równym oporze. */
    for (const r of new Set(root.values())) { if (!V.has(r)) continue; const N = nodes.filter(k => root.get(k) === r), m = N.length - 1; if (m < 1) continue; const ix = new Map(N.map((k, i) => [k, i - 1])), A = Array.from({ length: m }, () => new Array(m).fill(0)), b = new Array(m).fill(0); parts.forEach((p, k) => { const i = ix.get(key(p.a)) ?? -1, j = ix.get(key(p.b)) ?? -1; if (isIdeal(p)) { if (!ix.has(key(p.a))) return; if (i >= 0) { A[i][i]++; if (j >= 0) A[i][j]--; } if (j >= 0) { A[j][j]++; if (i >= 0) A[j][i]--; } } else if (isR(p)) { if (i >= 0) b[i] -= out[k].i; if (j >= 0) b[j] += out[k].i; } }); const x = gauss(A, b); if (x) parts.forEach((p, k) => { if (isIdeal(p) && ix.has(key(p.a))) { const i = ix.get(key(p.a)), j = ix.get(key(p.b)); out[k].i = (i >= 0 ? x[i] : 0) - (j >= 0 ? x[j] : 0); } }); }
    const top = Math.max(0, ...out.map(o => Math.abs(o.i)));
    parts.forEach((p, k) => { const o = out[k], a = key(p.a), b = key(p.b); if (Math.abs(o.i) <= top * 1e-11) o.i = 0; if (shorted.has(comp(a)) || p.t === 'volt' && shorted.has(comp(b))) { o.short = true; o.i = o.u = o.p = null; return; } if (p.t === 'volt' && comp(a) !== comp(b)) { o.u = null; return; } o.u = V.get(b) - V.get(a); if (Math.abs(o.u) < 1e-11) o.u = 0; o.p = Math.abs(o.u * o.i); if (p.t === 'am' && linked(parts, p, isIdeal)) o.unsure = true; });
    /* Ostrzeżenia, od najważniejszych. */
    const bats = parts.filter(p => p.t === 'bat'), res = parts.filter(p => p.t === 'res' || p.t === 'bulb'), deg = new Map(); for (const p of parts) for (const q of [p.a, p.b]) deg.set(key(q), (deg.get(key(q)) || 0) + 1); const ends = [...deg].filter(q => q[1] === 1).map(q => q[0].split(',').map(Number));
    if (!parts.length) W('empty'); else if (!bats.length) W('nobat');
    for (const p of bats) { const r = ideal(parts.filter(q => q !== p)), direct = r.root.get(key(p.a)) === r.root.get(key(p.b)) && r.root.has(key(p.a)) && Math.abs(r.pot.get(key(p.a)) - r.pot.get(key(p.b))) < 1e-9; if (direct || out[parts.indexOf(p)].short) W(linked(parts.filter(q => q.t !== 'am'), p, isIdeal) || !linked(parts, p, isIdeal) || !parts.some(q => q.t === 'am') ? 'short' : 'amShort'); }
    for (const p of bats) if (!linked(parts, p, cond)) W(linked(parts, p, q => cond(q) || q.t === 'sw') ? 'switch' : linked(parts, p, q => cond(q) || q.t === 'volt') ? 'voltSeries' : 'open', ends); else if (out[parts.indexOf(p)].i === 0) W('oppose');
    if (out.some(o => o.unsure)) W('amBypass'); if (parts.some((p, k) => p.t === 'volt' && out[k].u === null && !out[k].short)) W('voltFree');
    if (top > 0 && res.some(p => linked(parts, p, isIdeal) && out[parts.indexOf(p)].i === 0)) W('bypass');
    let req = null, reqBy = ''; if (bats.length === 1) { const p = bats[0], k = parts.indexOf(p), i = out[k].i; if (i > 0 && !warn.some(w => w.code === 'short' || w.code === 'amShort')) { req = Math.abs(out[k].u) / i; reqBy = 'bat'; } } else if (!bats.length && ends.length === 2 && res.length) { req = F.resistance(parts, ends[0], ends[1]); reqBy = 'ends'; }
    return { list: parts, parts: out, warn, req, reqBy, ends };
  };
  /* Opór zastępczy między dwoma węzłami: próbne źródło 1 V i prawo Ohma. */
  F.resistance = (raw, a, b) => { const parts = F.clean(raw).filter(p => p.t !== 'bat'), g = groups(parts, isIdeal), all = groups(parts, p => isIdeal(p) || isR(p)); if (g(a) === g(b)) return 0; if (all(a) !== all(b)) return null; const N = [...new Set(parts.flatMap(p => [g(p.a), g(p.b)]))].filter(k => all(k) === all(a) && k !== g(b)), ix = new Map(N.map((k, i) => [k, i])), n = N.length, A = Array.from({ length: n }, () => new Array(n).fill(0)), J = new Array(n).fill(0); J[ix.get(g(a))] = 1; for (const p of parts) if (isR(p)) { const i = ix.get(g(p.a)) ?? -1, j = ix.get(g(p.b)) ?? -1; if (i === j) continue; if (i >= 0) A[i][i] += 1 / p.v; if (j >= 0) A[j][j] += 1 / p.v; if (i >= 0 && j >= 0) { A[i][j] -= 1 / p.v; A[j][i] -= 1 / p.v; } } const x = gauss(A, J); return x ? x[ix.get(g(a))] : null; };
  /* Redukcja szeregowo-równoległa krok po kroku. done: false oznacza układ mostkowy. Końce: bateria albo dwa wolne węzły. */
  F.reduce = raw => {
    const S = F.solve(raw), parts = S.list, names = F.names(parts); if (!S.reqBy) return null; const bat = parts.find(p => p.t === 'bat'), [A, B] = S.reqBy === 'bat' ? [bat.a, bat.b] : S.ends, rest = parts.filter(p => p !== bat), g = groups([...rest, { t: 'x', a: A, b: B }], isIdeal), a = g(A), b = g(B), steps = [];
    let E = rest.filter(p => p.t === 'res' || p.t === 'bulb').map(p => ({ n: { t: p.t, i: names[parts.indexOf(p)] }, a: g(p.a), b: g(p.b), v: p.v })).filter(e => e.a !== e.b), k = 0;
    for (let guard = 0; guard < 500; guard++) {
      const deg = new Map(); for (const e of E) for (const q of [e.a, e.b]) deg.set(q, (deg.get(q) || 0) + 1); const dead = E.find(e => [e.a, e.b].some(q => q !== a && q !== b && deg.get(q) === 1)); if (dead) { E = E.filter(e => e !== dead); continue; }
      const byPair = new Map(); for (const e of E) { const q = [e.a, e.b].sort().join(' '); byPair.set(q, [...byPair.get(q) || [], e]); } const par = [...byPair.values()].find(l => l.length > 1);
      if (par) { const v = 1 / par.reduce((s, e) => s + 1 / e.v, 0), n = { t: 'z', i: ++k }; steps.push({ kind: 'p', out: n, of: par.map(e => ({ n: e.n, v: e.v })), v }); E = [...E.filter(e => !par.includes(e)), { n, a: par[0].a, b: par[0].b, v }]; continue; }
      const mid = [...deg].find(([q, d]) => d === 2 && q !== a && q !== b); if (!mid) break; let run = E.filter(e => e.a === mid[0] || e.b === mid[0]); /* cały łańcuch naraz */
      for (let grew = true; grew;) { grew = false; for (const e of E) if (!run.includes(e) && [e.a, e.b].some(q => q !== a && q !== b && deg.get(q) === 2 && run.some(r => r.a === q || r.b === q))) { run = [...run, e]; grew = true; } }
      const cnt = new Map(); for (const e of run) for (const q of [e.a, e.b]) cnt.set(q, (cnt.get(q) || 0) + 1); const tips = [...cnt].filter(q => q[1] === 1).map(q => q[0]); if (tips.length !== 2) { E = E.filter(e => !run.includes(e)); continue; } const v = run.reduce((s, e) => s + e.v, 0), n = { t: 'z', i: ++k }; run = E.filter(e => run.includes(e)); steps.push({ kind: 's', out: n, of: run.map(e => ({ n: e.n, v: e.v })), v }); E = [...E.filter(e => !run.includes(e)), { n, a: tips[0], b: tips[1], v }];
    }
    return { steps, done: E.length === 1, req: S.req, last: E.length === 1 ? E[0] : null };
  };

  /* ---------- symulacje ---------- */
  /* parametr: [najmniejsza, największa, krok, domyślna] w jednostkach SI, kąty w stopniach */
  F.SIMS = {
    throw: { v0: [0, 50, .5, 15], ang: [-90, 90, 1, 45], h0: [0, 100, .5, 0], g: [.5, 25, .01, 9.81], m: [.1, 10, .1, 1], k: [0, .05, .001, 0] },
    incline: { ang: [0, 80, 1, 25], mus: [0, 1.5, .01, .3], muk: [0, 1.5, .01, .3], m: [.1, 50, .1, 2], g: [.5, 25, .01, 9.81], L: [.5, 20, .1, 3], v0: [0, 10, .1, 0] },
    pend: { L: [.1, 10, .05, 1], ang: [1, 170, 1, 20], m: [.1, 10, .1, 1], g: [.5, 25, .01, 9.81], b: [0, 2, .01, 0] }
  };
  F.params = (kind, p) => { const S = F.SIMS[kind], o = {}; for (const k in S) o[k] = num(p && p[k], S[k][3], S[k][0], S[k][1]); if (kind === 'incline') o.mus = Math.max(o.mus, o.muk); return o; };
  /* Jeden krok Rungego–Kutty 4. rzędu dla y' = f(y). */
  const rk = F.rk = (f, y, h) => { const ad = (a, b, q) => a.map((v, i) => v + b[i] * q), k1 = f(y), k2 = f(ad(y, k1, h / 2)), k3 = f(ad(y, k2, h / 2)), k4 = f(ad(y, k3, h)); return y.map((v, i) => v + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])); };
  /* Liczy do tMax albo do chwili, gdy stop(y) spadnie poniżej zera; tę chwilę znajduje połowieniem kroku. */
  const run = (f, y, h, tMax, stop) => { const t = [0], Y = [y]; let T = 0; while (T < tMax - 1e-12 && t.length < 60000) { const q = Math.min(h, tMax - T), n = rk(f, y, q); if (stop && stop(n) < 0) { let a = 0, b = q; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; stop(rk(f, y, m)) < 0 ? b = m : a = m; } y = rk(f, y, a); T += a; t.push(T); Y.push(y); return { t, Y, hit: true }; } y = n; T += q; t.push(T); Y.push(y); } return { t, Y, hit: false }; };
  const memo = new Map();
  /* simulate(rodzaj, parametry) → { t: [], c: { kolumna: [] }, end, info }. */
  F.simulate = (kind, raw) => {
    if (!Object.hasOwn(F.SIMS, kind)) kind = 'throw'; const p = F.params(kind, raw), id = kind + JSON.stringify(p); if (memo.has(id)) return memo.get(id); const r = MODEL[kind](p); r.kind = kind; r.p = p; r.end = r.t[r.t.length - 1]; if (memo.size > 24) memo.delete(memo.keys().next().value); memo.set(id, r); return r;
  };
  const MODEL = {
    /* Rzut ukośny z oporem k·v² (k = 0: bez oporu). */
    throw(p) {
      const c = p.k / p.m, acc = (vx, vy) => { const v = Math.hypot(vx, vy); return [-c * v * vx, -p.g - c * v * vy]; }, [vx, vy] = F.fromPolar(p.v0, p.ang), f = y => { const a = acc(y[2], y[3]); return [y[2], y[3], a[0], a[1]]; };
      const R = p.h0 === 0 && vy <= 0 ? { t: [0], Y: [[0, 0, vx, vy]] } : run(f, [0, p.h0, vx, vy], .005, 200, y => y[1]), C = { x: [], y: [], vx: [], vy: [], v: [], ax: [], ay: [], Ek: [], Ep: [], E: [] }; let top = p.h0; const last = R.Y.length - 1;
      R.Y.forEach((y, i) => { if (i === last && i) y[1] = Math.abs(y[1]) < 1e-9 ? 0 : y[1]; const a = acc(y[2], y[3]), v = Math.hypot(y[2], y[3]), Ek = p.m * v * v / 2, Ep = p.m * p.g * y[1]; C.x.push(y[0]); C.y.push(y[1]); C.vx.push(y[2]); C.vy.push(y[3]); C.v.push(v); C.ax.push(a[0]); C.ay.push(a[1]); C.Ek.push(Ek); C.Ep.push(Ep); C.E.push(Ek + Ep); if (i) { /* wierzchołek: między próbkami prędkość pionowa zmienia znak */ const q = R.Y[i - 1]; if (q[3] > 0 && y[3] <= 0) { const h = q[3] / (q[3] - y[3]) * (R.t[i] - R.t[i - 1]); top = Math.max(top, rk(f, q, h)[1]); } } });
      return { t: R.t, c: C, info: { range: C.x[last], top, time: R.t[last], v: C.v[last], still: last === 0 } };
    },
    /* Klocek na równi: droga s od górnego końca w dół. */
    incline(p) {
      const s = Math.sin(p.ang * Math.PI / 180), c = Math.cos(p.ang * Math.PI / 180), Fg = p.m * p.g, Fs = Fg * s, N = Fg * c, slides = Fs > p.mus * N * (1 + 1e-12) + 1e-12, moves = p.v0 > 0 || slides, a0 = p.g * (s - p.muk * c); let R;
      if (!moves) R = { t: [0, 3], Y: [[0, 0], [0, 0]] }; else { const h = Math.min(.005, p.L / Math.max(p.v0, .5) / 50); R = run(y => [y[1], a0], [0, p.v0], h, 200, y => Math.min(p.L - y[0], a0 < 0 ? y[1] : 1)); }
      const last = R.Y.length - 1, C = { s: [], v: [], a: [], Ek: [], Ep: [], E: [], Q: [] }, bottom = moves && Math.abs(R.Y[last][0] - p.L) < 1e-6; if (moves && R.hit && !bottom) R.Y[last][1] = 0;
      R.Y.forEach(y => { const Ek = p.m * y[1] ** 2 / 2, Ep = Fs * (p.L - y[0]); C.s.push(y[0]); C.v.push(y[1]); C.a.push(moves ? a0 : 0); C.Ek.push(Ek); C.Ep.push(Ep); C.E.push(Ek + Ep); C.Q.push(p.muk * N * y[0]); });
      return { t: R.t, c: C, info: { Fg, Fs, N, T: moves ? p.muk * N : Fs, Tmax: p.mus * N, a: moves ? a0 : 0, moves, slides, bottom, stopped: moves && !bottom, s: R.Y[last][0], v: R.Y[last][1], time: moves ? R.t[last] : null } };
    },
    /* Wahadło matematyczne bez przybliżenia małych kątów; opór proporcjonalny do prędkości (b). */
    pend(p) {
      const w2 = p.g / p.L, c = p.b / p.m, T0 = 2 * Math.PI / Math.sqrt(w2), T = F.period(p.L, p.g, p.ang), f = y => [y[1], -w2 * Math.sin(y[0]) - c * y[1]], R = run(f, [p.ang * Math.PI / 180, 0], T0 / 400, 5 * T), C = { deg: [], v: [], a: [], Ek: [], Ep: [], E: [] }, zero = [];
      R.Y.forEach((y, i) => { const v = p.L * y[1], Ek = p.m * v * v / 2, Ep = p.m * p.g * p.L * (1 - Math.cos(y[0])); C.deg.push(y[0] * 180 / Math.PI); C.v.push(v); C.a.push(p.L * f(y)[1]); C.Ek.push(Ek); C.Ep.push(Ep); C.E.push(Ek + Ep); if (i) { const q = R.Y[i - 1]; if (q[0] > 0 && y[0] <= 0) zero.push(R.t[i - 1] + (R.t[i] - R.t[i - 1]) * q[0] / (q[0] - y[0])); } });
      return { t: R.t, c: C, info: { T0, T: zero.length > 1 ? zero[1] - zero[0] : null, vmax: Math.max(...C.v.map(Math.abs)) } };
    }
  };
  /* Dokładny okres wahadła bez oporu: 2π√(L/g) / średnia arytmetyczno-geometryczna(1, cos(α/2)). */
  F.period = (L, g, deg) => { let a = 1, b = Math.cos(deg * Math.PI / 360); for (let i = 0; i < 40 && Math.abs(a - b) > 1e-15; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)]; return 2 * Math.PI * Math.sqrt(L / g) / a; };
  /* Stan w chwili t: wszystkie kolumny, odczytane między próbkami. */
  F.at = (S, t) => { const T = S.t, o = { t: clamp(num(t, 0, 0, 1e6), 0, S.end) }; let a = 0, b = T.length - 1; while (b - a > 1) { const m = (a + b) >> 1; T[m] <= o.t ? a = m : b = m; } const q = b > a && T[b] > T[a] ? (o.t - T[a]) / (T[b] - T[a]) : 0; for (const k in S.c) o[k] = S.c[k][a] + (S.c[k][b] - S.c[k][a]) * q; return o; };
  /* Tabela pomiarów co dt. */
  F.table = (S, cols, dt) => { const n = Math.min(2000, Math.floor(S.end / dt + 1e-9)), out = []; for (let i = 0; i <= n; i++) { const r = F.at(S, i * dt); out.push([i * dt, ...cols.map(c => r[c])]); } if (S.end - n * dt > 1e-6) { const r = F.at(S, S.end); out.push([S.end, ...cols.map(c => r[c])]); } return out; };
  /* Okrągła podziałka osi: co 1, 2 lub 5 razy potęga dziesięciu, najwyżej n kresek. */
  F.nice = (span, n) => { if (!(span > 0)) return 1; const e = 10 ** Math.floor(Math.log10(span / n)); for (const m of [1, 2, 5, 10]) if (span / (e * m) <= n) return e * m; return 10 * e; };
})(typeof window !== 'undefined' ? window : globalThis);
