/* CappyBoard Chemia – szuflada, układ okresowy i elementy tablicy. © 2026 CappySoft.pl, licencja MIT */
(function () {
  'use strict';
  const KB = window.KB, C = window.KapiChem, P = window.KapiPierwiastki, L = KB.L, h = KB.h, TAU = Math.PI * 2;
  const S = { q: '', by: 'class', src: '', above: '', below: '', eq: '', calc: 'molar', f: {} };
  const lang = () => KB.lang, up = s => s.charAt(0).toUpperCase() + s.slice(1), name = e => up(e[lang()] || e.pl), str = (v, n) => typeof v === 'string' ? v.slice(0, n || C.MAX) : '', safe = s => String(s || '').replace(/\|/g, '¦'), uiDark = () => document.documentElement.dataset.theme === 'dark';

  document.head.append(h('style', {}, `
.chem{padding:10px 12px 18px;display:grid;gap:10px;align-content:start}
.chem h3{font-size:1rem;margin:6px 0 0}.chem p{margin:0}.chem .mu{color:var(--mu);font-size:.9rem}
.chem .seg .b.txt{padding:0 10px}
.chem input:not([type=checkbox]),.chem select,.chem-f{width:100%;min-height:var(--b);padding:6px 10px;border:1px solid var(--mu);border-radius:10px;background:var(--bg);color:var(--tx);min-width:0}
.chem label.f{display:grid;gap:3px;font-size:.9rem}
.chem .two{display:grid;grid-template-columns:1fr 1fr;gap:8px}.chem .val{display:grid;grid-template-columns:1fr auto;gap:6px;align-items:center}.chem .val select{width:auto}
.chem-pv{min-height:52px;padding:8px 10px;border-radius:10px;background:var(--hv);font-size:1.35rem;line-height:1.7;overflow-wrap:anywhere}
.chem-pv sub,.chem-pv sup{font-size:.68em;line-height:0}.chem-er{color:#b3201f}:root[data-theme=dark] .chem-er{color:#ffa8a0}
.chem-ins{display:flex;flex-wrap:wrap;gap:4px}.chem-ins .b{border-color:var(--ln);padding:0 6px}
.chem-chips{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:6px}
.chem-chip{display:grid;place-items:center;min-height:58px;padding:4px 2px;border:1px solid var(--mu);border-radius:10px;cursor:grab;color:var(--et);background:var(--ec);text-align:center;overflow:hidden}
.chem-chip b{font-size:1.25rem;line-height:1.1}.chem-chip small{font-size:.72rem;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.chem-map{padding:8px;border:2px solid var(--ln);border-radius:12px;background:none;cursor:pointer;display:grid;gap:6px;font-weight:600;text-align:center}.chem-map:hover{background:var(--hv)}.chem-map canvas{width:100%}
.chem-lines{margin:0;padding:10px 10px 10px 30px;background:var(--hv);border-radius:10px;overflow-wrap:anywhere}
.chem-tab{border-collapse:collapse;font-variant-numeric:tabular-nums}.chem-tab td,.chem-tab th{border:1px solid var(--ln);padding:4px 10px;text-align:center;white-space:nowrap}.chem-tab .no{font-weight:700;background:#b3201f;color:#fff}.chem-scroll{overflow-x:auto}
.dlg.chem-wide{width:min(1240px,97vw)}
.chem-pt{display:grid;grid-template-columns:repeat(18,minmax(48px,1fr));gap:3px;min-width:915px}
.chem-pt button,.chem-pt span{min-height:48px;border-radius:6px;font-size:.8rem}
.chem-pt button{border:1px solid transparent;background:var(--ec);color:var(--et);padding:1px 2px;cursor:pointer;display:grid;line-height:1.1;align-content:center}
.chem-pt button{scroll-margin:60px 60px 170px}.chem-pt button b{font-size:1.15rem}.chem-pt button.dim{opacity:.22}.chem-pt button[aria-pressed=true]{outline:3px solid var(--tx);outline-offset:0}
.chem-pt span{display:grid;place-items:center;color:var(--mu)}.chem-pt .gr{min-height:20px}
.chem-leg{display:flex;flex-wrap:wrap;gap:6px}.chem-leg .b{background:var(--ec);color:var(--et);border-color:var(--mu);height:auto;min-height:36px}.chem-leg .b[aria-pressed=true]{outline:3px solid var(--tx);background:var(--ec);color:var(--et)}
.chem-top{display:grid;grid-template-columns:minmax(180px,280px) 1fr;gap:10px;align-items:center;margin-bottom:10px}
.chem-info{display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin-top:12px;padding:10px;border-radius:12px;background:var(--hv);border:1px solid var(--ln)}@media(min-width:641px) and (min-height:600px){.chem-info{position:sticky;bottom:0}}.chem-info canvas{flex:none}.chem-info dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(128px,auto));gap:6px 16px;margin:0;flex:1 1 200px}.chem-info dt{color:var(--mu);font-size:.85rem}.chem-info dd{margin:0;font-weight:600}
.chem-eq{display:flex;flex-wrap:wrap;gap:10px 8px;align-items:center;font-size:1.5rem}.chem-eq .sp1{display:flex;align-items:center;gap:6px;white-space:nowrap}.chem-eq sub,.chem-eq sup{font-size:.68em;line-height:0}
.chem-step{display:grid;justify-items:center}.chem-step .b{height:34px}.chem-step input{width:58px;height:44px;text-align:center;border:2px solid var(--ac);border-radius:10px;background:var(--bg);color:var(--tx);font-weight:700}
@media(max-width:640px){.chem-wide .body{display:flex;flex-direction:column;padding:12px}.chem-wide .body>*{min-width:0;flex:none}.chem-top{order:-2}.chem-info{order:-1;margin:0 0 10px}.chem-leg{flex-wrap:nowrap;overflow-x:auto}.chem-top{grid-template-columns:1fr}}
.chem-tabs .seg{display:grid;grid-template-columns:1fr 1fr}
@media(max-width:640px){body.present #app .dock{bottom:10px;display:flex}}`));

  /* ---------- opisy i kolory ---------- */
  /* Każda grupa: nazwa, tło na jasnej tablicy, tło na ciemnej. Napisy: czarne i białe. */
  const CLS = { alkali: ['Litowce|Alkali metals', '#ffc9c2', '#7a2a24'], alkaline: ['Berylowce|Alkaline earth metals', '#ffdcae', '#6b4300'], transition: ['Metale przejściowe|Transition metals', '#fff0a8', '#5a4d00'], post: ['Inne metale|Other metals', '#cfe3c4', '#35552a'], metalloid: ['Półmetale|Metalloids', '#bfe8dc', '#12574a'], nonmetal: ['Inne niemetale|Other nonmetals', '#c5ddff', '#1f4580'], halogen: ['Fluorowce|Halogens', '#d9cdfb', '#4a3388'], noble: ['Gazy szlachetne|Noble gases', '#f6c9ea', '#6b2360'], lanthanoid: ['Lantanowce|Lanthanoids', '#c2ecf5', '#165564'], actinoid: ['Aktynowce|Actinoids', '#e6d3c0', '#5c4330'], unknown: ['Właściwości nieznane|Unknown properties', '#e3e3e3', '#4a4a4a'] };
  const BY = {
    class: ['Rodziny|Families', CLS, e => e.cls],
    kind: ['Metale i niemetale|Metals, nonmetals', { metal: ['Metale|Metals', '#ffe2a6', '#6b4a00'], metalloid: ['Półmetale|Metalloids', '#bfe8dc', '#12574a'], nonmetal: ['Niemetale|Nonmetals', '#c5ddff', '#1f4580'], unknown: ['Nieznane|Unknown', '#e3e3e3', '#4a4a4a'] }, C.kind],
    state: ['Stan skupienia|State', { s: ['Stały|Solid', '#e6d3c0', '#5c4330'], l: ['Ciekły|Liquid', '#a9d3ff', '#1f4580'], g: ['Gazowy|Gas', '#f6c9ea', '#6b2360'], '?': ['Nieznany|Unknown', '#e3e3e3', '#4a4a4a'] }, e => e.state],
    block: ['Bloki s, p, d, f|Blocks s, p, d, f', { s: ['Blok s|s block', '#ffc9c2', '#7a2a24'], p: ['Blok p|p block', '#c5ddff', '#1f4580'], d: ['Blok d|d block', '#fff0a8', '#5a4d00'], f: ['Blok f|f block', '#c2ecf5', '#165564'] }, C.block]
  };
  const own = (o, k, d) => Object.hasOwn(o, k) ? k : d, byKey = k => own(BY, String(k), 'class'), cat = (e, by) => BY[by][1][BY[by][2](e)], tint = (e, by, dark) => cat(e, by)[dark ? 2 : 1], bySet = level => Object.fromEntries(Object.entries(BY).filter(([k]) => k !== 'block' || level === 'adv').map(([k, v]) => [k, v[0]]));
  const vars = (e, by) => `--ec:${tint(e, by, uiDark())};--et:${uiDark() ? '#fff' : '#1a1a1a'}`;
  const FULL = { alkali: 'metal, litowiec|alkali metal', alkaline: 'metal, berylowiec|alkaline earth metal', transition: 'metal przejściowy|transition metal', post: 'metal|metal', metalloid: 'półmetal|metalloid', nonmetal: 'niemetal|nonmetal', halogen: 'niemetal, fluorowiec|nonmetal, halogen', noble: 'gaz szlachetny|noble gas', lanthanoid: 'metal, lantanowiec|metal, lanthanoid', actinoid: 'metal, aktynowiec|metal, actinoid', unknown: 'właściwości nieznane|properties unknown' }, STATE = { s: 'stały|solid', l: 'ciekły|liquid', g: 'gazowy|gas', '?': 'nieznany|unknown' };
  /* Dane pierwiastka dla poziomu: pary [nazwa, wartość]. */
  const facts = (e, level) => [
    [L('Liczba atomowa|Atomic number'), String(e.z)], [L(e.radio ? 'Liczba masowa|Mass number' : 'Masa atomowa|Atomic mass'), C.massText(e, lang())], [L('Rodzaj|Type'), L(FULL[e.cls])],
    ...level === 'basic' ? [[L('Stan w 25°C|State at 25°C'), L(STATE[e.state])]] : [[L('Grupa, okres|Group, period'), `${e.group || '–'}, ${e.period}`], [L('Stan w 25°C|State at 25°C'), L(STATE[e.state])], [L('Stopnie utlenienia|Oxidation states'), C.oxText(e) || '–'], [L('Elektrony|Electrons'), C.shells(e).join(', ')]],
    ...level === 'adv' ? [[L(e.predicted ? 'Konfiguracja (przewidywana)|Configuration (predicted)' : 'Konfiguracja|Configuration'), C.confUni(e.conf)]] : []];

  /* ---------- rysowanie wzorów ---------- */
  const ink = (e, env) => KB.color(e.color, env.dark), W = (s, size, bold) => KB.measure(s, { size, bold }), font = (c, size, bold) => { c.font = KB.font({ size, bold }); };
  /* Układa kawałki w jednym wierszu: { items, w }. boxes: współczynniki w ramkach (ćwiczenie). */
  function layRuns(runs, fs, o = {}) {
    let x = 0; const items = [], gap = fs * .28; let prev = null;
    for (const r of runs) {
      if (r.arrow) { const cs = fs * .6, ab = o.above ? C.tokens(o.above) : [], be = o.below ? C.tokens(o.below) : [], la = ab.length ? layRuns(ab, cs) : { w: 0, items: [] }, lb = be.length ? layRuns(be, cs) : { w: 0, items: [] }, w = Math.max(fs * 1.7, la.w + fs * .8, lb.w + fs * .8); x += gap; items.push({ x, arrow: r.arrow, w, la, lb, fs }); x += w + gap; prev = null; continue; }
      if (r.op) { x += gap; items.push({ x, t: '+', size: fs, dy: 0 }); x += W('+', fs) + gap; prev = null; continue; }
      if (r.box != null) { const t = String(r.box), w = Math.max(fs * 1.05, W(t, fs, true) + fs * .4); items.push({ x, box: t, w, size: fs, good: r.good }); x += w + fs * .16; prev = null; continue; }
      const k = r.sub || r.sup ? .66 : r.small ? .72 : 1, size = fs * k, dy = r.sub ? fs * .24 : r.sup ? -fs * .34 : 0; let at = x;
      /* Ładunek staje nad indeksem: SO₄²⁻ jest wtedy węższe i czytelne. */
      if (r.sup && prev && prev.sub) at = prev.x; items.push({ x: at, t: r.t, size, dy }); const end = at + W(r.t, size) + (r.coef ? fs * .16 : r.sub || r.sup ? fs * .03 : 0); x = Math.max(x, end); prev = { sub: r.sub, x: at };
    }
    return { items, w: x };
  }
  function drawLine(c, l, x0, y) {
    c.textAlign = 'left'; c.textBaseline = 'middle';
    for (const i of l.items) {
      const x = x0 + i.x; if (i.box != null) { c.lineWidth = i.size * .05; c.strokeRect(x, y - i.size * .62, i.w, i.size * 1.2); font(c, i.size, true); c.textAlign = 'center'; c.fillText(i.box, x + i.w / 2, y); c.textAlign = 'left'; continue; }
      if (i.arrow) { const f = i.fs, a = f * .2; c.lineWidth = Math.max(1.5, f * .055); c.lineCap = c.lineJoin = 'round'; const one = (yy, dir, half) => { const p = dir > 0 ? x + i.w : x, b = dir > 0 ? x : x + i.w; c.beginPath(); c.moveTo(b, yy); c.lineTo(p, yy); c.lineTo(p - dir * a, yy - (dir > 0 ? a : -a)); if (!half) { c.moveTo(p, yy); c.lineTo(p - dir * a, yy + a); } c.stroke(); }; if (i.arrow === '⇌') { one(y - f * .09, 1, true); one(y + f * .09, -1, true); } else one(y, 1); drawLine(c, i.la, x + (i.w - i.la.w) / 2 - f * .05, y - f * .58); drawLine(c, i.lb, x + (i.w - i.lb.w) / 2 - f * .05, y + f * .62); continue; }
      font(c, i.size); c.fillText(i.t, x, y + i.dy);
    }
  }
  const lines = src => str(src).split('\n').slice(0, 12), LINE = 1.7;
  const layFormula = (e, fs) => { const ls = lines(e.src).map(s => layRuns(C.tokens(s), fs, { above: str(e.above, 80), below: str(e.below, 80) })), row = fs * (e.above || e.below ? 2.1 : LINE); return { ls, row, w: Math.max(fs, ...ls.map(l => l.w)), h: ls.length * row }; };
  const fit = (e, w, hh) => Math.min(Math.abs(e.w) / w, Math.abs(e.h) / hh) || 0;
  const formulaEl = (o, app, old) => { const fs = old ? 40 : Math.max(36, Math.round(app.tsize * 1.4)), e = { id: KB.uid(), type: 'chem.formula', color: app.color, ...old, src: o.src, above: o.above || '', below: o.below || '' }, l = layFormula(e, fs), k = old ? old.w / layFormula(old, fs).w || 1 : 1, w = l.w * k, hh = l.h * k, [x, y] = old ? KB.center(old) : app.middle(); const n = { ...e, w, h: hh, x: x - w / 2, y: y - hh / 2 }; return n; };
  /* W HTML: podgląd w szufladzie i oknach. */
  const html = src => lines(src).map((s, i) => [i ? h('br') : null, C.tokens(s).map(r => r.arrow ? ` ${r.arrow} ` : r.op ? ' + ' : r.sub ? h('sub', {}, r.t) : r.sup ? h('sup', {}, r.t) : r.coef ? r.t + ' ' : r.t)]);

  const ERR = {
    elem: a => `Nie ma pierwiastka „${a}”. Sprawdź wielkie i małe litery.|There is no element “${a}”. Check capital and small letters.`, case: a => `Symbol zaczyna się wielką literą („${a}”).|A symbol starts with a capital letter (“${a}”).`, bracket: () => 'Nawias nie ma pary.|A bracket has no match.', syntax: a => `Nie rozumiem zapisu${a ? ` „${a}”` : ''}.|I cannot read this${a ? `: “${a}”` : ''}.`, empty: () => 'Brakuje wzoru.|A formula is missing.', zero: () => 'Zero nie może być indeksem ani współczynnikiem.|Zero cannot be a subscript or coefficient.', big: () => 'Za duża liczba lub za dużo cząsteczek.|The number is too large or there are too many species.', arrow: () => 'Potrzebna jest jedna strzałka między stronami: ->|One arrow is needed between the sides: ->', single: () => 'Wpisz jeden wzór, bez równania.|Enter a single formula, not an equation.',
    value: () => 'Wpisz liczby większe od zera.|Enter numbers greater than zero.', solute: () => 'Masa substancji nie może być większa od masy roztworu.|The mass of solute cannot exceed the mass of solution.', percent: () => 'Stężenie procentowe nie może przekraczać 100%.|A mass percentage cannot exceed 100%.', dilute: () => 'Po dolaniu wody roztwór ma większą objętość i mniejsze stężenie. Sprawdź dane.|After adding water the volume is larger and the concentration lower. Check the data.'
  }, err = e => { if (!e.code || !ERR[e.code]) console.error(e); return L((ERR[e.code] || ERR.syntax)(safe(e.arg))); };

  /* ---------- karta pierwiastka ---------- */
  const zOf = e => P.list[(Number(e.z) | 0) - 1] || null, CARD = { basic: 236, mid: 330, adv: 372 };
  const lev = v => own(CARD, String(v), 'mid');
  const cardEl = (el, app, at) => { const w = 260, H = CARD[lev(app.level)], [x, y] = at || app.middle(); return { id: KB.uid(), type: 'chem.element', z: el.z, detail: lev(app.level), by: byKey(S.by), x: x - w / 2, y: y - H / 2, w, h: H }; };
  function fitFont(c, s, size, max, bold) { font(c, size, bold); const w = c.measureText(s).width; if (w > max) font(c, size * max / w, bold); }
  function card(c, el, d, by, dark) {
    const w = 260, H = CARD[d], x = -w / 2, y = -H / 2, fg = dark ? '#ffffff' : '#1a1a1a'; c.beginPath(); c.roundRect(x + 2, y + 2, w - 4, H - 4, 16); c.fillStyle = tint(el, by, dark); c.fill(); c.lineWidth = 3; c.strokeStyle = fg; c.stroke(); c.fillStyle = fg; c.textBaseline = 'middle';
    c.textAlign = 'left'; font(c, 30, true); c.fillText(String(el.z), x + 18, y + 34); c.textAlign = 'right'; font(c, 24); c.fillText(C.massText(el, lang()), x + w - 18, y + 34); c.textAlign = 'center'; font(c, 92, true); c.fillText(el.sym, 0, y + 104); const nm = name(el); fitFont(c, nm, 32, w - 30, true); c.fillText(nm, 0, y + 174);
    const rows = [L(FULL[el.cls])]; if (d !== 'basic') rows.push(`${L('grupa|group')} ${el.group || '–'} · ${L('okres|period')} ${el.period}`, `${L('stan|state')}: ${L(STATE[el.state])}`, `${L('st. utl.|ox.')}: ${C.oxText(el) || '–'}`); if (d === 'adv') rows.push(C.confUni(el.conf)); rows.forEach((s, i) => { fitFont(c, s, 21, w - 28); c.fillText(s, 0, y + 209 + i * 32 - (d === 'basic' ? 0 : 2)); });
  }
  const DETAIL = { basic: 'Podstawowe dane|Basic data', mid: 'Więcej danych|More data', adv: 'Z konfiguracją|With configuration' };
  KB.types['chem.element'] = {
    name: e => { const p = zOf(e); return p ? `Pierwiastek: ${up(p.pl)} (${p.sym})|Element: ${up(p.en)} (${p.sym})` : 'Karta pierwiastka|Element card'; },
    draw(c, e, env) { const p = zOf(e); if (!p) return; const d = lev(e.detail), k = fit(e, 260, CARD[d]); c.scale(k, k); card(c, p, d, byKey(e.by), env.dark); },
    edit(e, app) { table(app, zOf(e)); },
    actions: (e, app) => [KB.btn('text', 'Ilość danych|Amount of data', () => { const ks = Object.keys(CARD), d = lev(e.detail), n = ks[(ks.indexOf(d) + 1) % 3], k = Math.abs(e.w) / 260; app.replace({ ...e, detail: n, h: CARD[n] * k }); app.dock(); KB.toast(DETAIL[n], 1500); }, { text: true }), KB.btn('bg', 'Kolor według|Colour by', () => { const ks = Object.keys(bySet(app.level)), n = ks[(ks.indexOf(byKey(e.by)) + 1) % ks.length]; app.replace({ ...e, by: n }); app.dock(); KB.toast(BY[n][0], 1500); }, { text: true })]
  };

  /* ---------- układ okresowy ---------- */
  const CELL = 68, TW = 18 * CELL, TH = 26 + 9 * CELL + 16, cellAt = e => [(e.x - 1) * CELL, 26 + (e.y - 1) * CELL + (e.y > 7 ? 16 : 0)];
  function paintTable(c, by, dark, mini) {
    const fg = dark ? '#ffffff' : '#1a1a1a'; c.save(); c.translate(-TW / 2, -TH / 2); c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const e of P.list) { const [x, y] = cellAt(e); c.fillStyle = tint(e, by, dark); c.beginPath(); c.roundRect(x + 1.5, y + 1.5, CELL - 3, CELL - 3, 6); c.fill(); if (mini) continue; c.strokeStyle = fg; c.lineWidth = 1; c.stroke(); c.fillStyle = fg; font(c, 18); c.fillText(String(e.z), x + CELL / 2, y + 16); font(c, 30, true); c.fillText(e.sym, x + CELL / 2, y + 43); }
    if (!mini) { c.fillStyle = fg; font(c, 18); for (let g = 1; g <= 18; g++) c.fillText(String(g), (g - .5) * CELL, 13); [['57–71', 6], ['89–103', 7]].forEach(([t, p]) => c.fillText(t, 2.5 * CELL, 26 + (p - .5) * CELL));
      c.textAlign = 'left'; Object.values(BY[by][1]).forEach((q, i) => { const x = 2.4 * CELL + (i % 2) * 330, y = 26 + (i >> 1) * 33 + 4; c.fillStyle = q[dark ? 2 : 1]; c.fillRect(x, y + 4, 24, 24); c.strokeStyle = fg; c.strokeRect(x, y + 4, 24, 24); c.fillStyle = fg; font(c, 21); c.fillText(L(q[0]), x + 34, y + 17); }); }
    c.restore();
  }
  KB.types['chem.table'] = {
    name: () => 'Układ okresowy|Periodic table', draw(c, e, env) { const k = fit(e, TW, TH); c.scale(k, k); paintTable(c, byKey(e.by), env.dark); }, edit(e, app) { table(app); },
    actions: (e, app) => [KB.btn('bg', 'Kolor według|Colour by', () => { const ks = Object.keys(bySet(app.level)), n = ks[(ks.indexOf(byKey(e.by)) + 1) % ks.length]; app.replace({ ...e, by: n }); app.dock(); KB.toast(BY[n][0], 1500); }, { text: true })]
  };
  /* Nowy element trafia w wolne miejsce pod tym, co już jest; gdy wypadnie poza ekran, widok pokazuje całość. */
  const put = (app, el, fixed) => {
    if (!fixed) for (let i = 0, b; i < 40 && (b = app.els.find(o => KB.overlap(KB.bounds(o), el))); i++) { const q = KB.bounds(b); el.y = q.y + q.h + 24; }
    app.add(el); const v = app.view(), st = document.querySelector('.stage').getBoundingClientRect(); if (fixed !== 'drop' && !KB.inside(el, { x: v.x, y: v.y, w: st.width / v.z, h: st.height / v.z })) app.fit(); app.shut(); };
  const addCard = (el, app, at) => { const n = cardEl(el, app, at); /* kolejne karty obok siebie, nie jedna na drugiej */ if (!at) { const { x, y } = n; for (let i = 0; i < 60 && app.els.some(o => KB.overlap(KB.bounds(o), KB.pad(n, -8))); i++) { const k = i + 1, j = k % 5; n.x = x + [0, 1, -1, 2, -2][j] * 280; n.y = y + Math.floor(k / 5) * (CARD.adv + 20); } } put(app, n, at ? 'drop' : true); };
  /* Okno układu: wyszukiwanie, kolory, legenda jako filtr, szczegóły wybranego pierwiastka. */
  function table(app, start) {
    let cur = start || null, q = '', only = null; const grid = h('div', { class: 'chem-pt', role: 'group', 'aria-label': L('Układ okresowy|Periodic table') }), leg = h('div', { class: 'chem-leg' }), info = h('div', { class: 'chem-info', 'aria-live': 'polite' }), cells = new Map(); S.by = own(bySet(app.level), S.by, 'class');
    for (let g = 1; g <= 18; g++) grid.append(h('span', { class: 'gr', style: `grid-area:1/${g}` }, String(g))); [['57–71', 6], ['89–103', 7]].forEach(([t, p]) => grid.append(h('span', { style: `grid-area:${p + 1}/3` }, t))); grid.append(h('span', { class: 'gr', style: 'grid-area:9/1' }));
    const go = (e, d) => { for (let i = 1; i < 18; i++) { const n = P.list.find(o => o.x === e.x + d[0] * i && o.y === e.y + d[1] * i); if (n) { pick(n); cells.get(n.z).focus(); return; } } };
    for (const e of P.list) { const b = h('button', { type: 'button', style: `grid-area:${e.y + (e.y > 7 ? 2 : 1)}/${e.x}`, title: name(e), 'aria-label': `${e.z} ${name(e)}, ${e.sym}`, onclick: () => { pick(e); if (innerWidth <= 640) info.scrollIntoView({ block: 'center' }); }, onkeydown: k => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k.key]; if (d) { k.preventDefault(); go(e, d); } } }, String(e.z), h('b', {}, e.sym)); cells.set(e.z, b); }
    grid.append(...cells.values());
    const paint = () => { const hit = q.trim() ? new Set(C.search(q)) : null; for (const e of P.list) { const b = cells.get(e.z); b.style.cssText = `grid-area:${b.style.gridArea};${vars(e, S.by)}`; b.classList.toggle('dim', !!(hit && !hit.has(e) || only && BY[S.by][2](e) !== only)); b.setAttribute('aria-pressed', String(e === cur)); b.tabIndex = e === (cur || P.list[0]) ? 0 : -1; } leg.replaceChildren(...Object.entries(BY[S.by][1]).map(([k, v]) => h('button', { type: 'button', class: 'b', 'aria-pressed': String(only === k), style: `--ec:${v[uiDark() ? 2 : 1]};--et:${uiDark() ? '#fff' : '#1a1a1a'}`, onclick: () => { only = only === k ? null : k; paint(); } }, L(v[0])))); };
    const pick = e => { cur = e; paint(); const cv = h('canvas', { style: 'width:130px;height:118px', width: 260, height: 236, 'aria-hidden': 'true' }), c = cv.getContext('2d'); c.translate(130, 118); card(c, e, 'basic', S.by, uiDark()); info.replaceChildren(cv, h('dl', {}, facts(e, app.level).map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, b)))), h('div', { class: 'menu' }, h('button', { type: 'button', class: 'b main', onclick: () => { d.close(); addCard(e, app); } }, L('Karta na tablicę|Put card on board')))); };
    const input = h('input', { type: 'search', class: 'chem-f', placeholder: L('Szukaj: nazwa, symbol, numer|Search: name, symbol, number'), 'aria-label': L('Szukaj pierwiastka|Search for an element'), oninput: e => { q = e.target.value; const r = C.search(q); if (r.length && (r.length === 1 || r[0].sym.toLowerCase() === q.trim().toLowerCase())) { pick(r[0]); const b = cells.get(r[0].z), sc = grid.parentNode; if (innerWidth > 640) b.scrollIntoView({ block: 'nearest' }); sc.scrollLeft = b.offsetLeft - sc.offsetLeft - sc.clientWidth / 2; } else paint(); } });
    const d = KB.dialog('Układ okresowy|Periodic table', [h('div', { class: 'chem-top' }, input, KB.seg('Kolor według|Colour by', bySet(app.level), S.by, v => { S.by = v; only = null; cur ? pick(cur) : paint(); })), leg, h('div', { class: 'chem-scroll', style: 'padding:6px 3px;margin-top:8px' }, grid), info, h('div', { class: 'row end' }, h('button', { type: 'button', class: 'b txt', onclick: () => { d.close(); const [x, y] = app.middle(); put(app, { id: KB.uid(), type: 'chem.table', by: S.by, x: x - TW / 2, y: y - TH / 2, w: TW, h: TH }); } }, L('Cały układ na tablicę|Put the whole table on the board')))], { class: 'chem-wide', onclose: () => app.refresh() });
    cur ? pick(cur) : (paint(), info.replaceChildren(L('Wybierz pierwiastek, aby zobaczyć dane.|Choose an element to see its data.')));
  }

  /* ---------- wzory ---------- */
  const INS = [['→', ' -> ', 'Strzałka reakcji|Reaction arrow'], ['⇌', ' <=> ', 'Reakcja odwracalna|Reversible reaction'], ['x⁺', '^+', 'Ładunek 1+|Charge 1+'], ['x²⁺', '^2+', 'Ładunek 2+|Charge 2+'], ['x³⁺', '^3+', 'Ładunek 3+|Charge 3+'], ['x⁻', '^-', 'Ładunek 1−|Charge 1−'], ['x²⁻', '^2-', 'Ładunek 2−|Charge 2−'], ['x³⁻', '^3-', 'Ładunek 3−|Charge 3−'], ['↑', '↑', 'Gaz się ulatnia|Gas is given off'], ['↓', '↓', 'Osad|Precipitate'], ['·', '·', 'Kropka w hydracie|Hydrate dot']];
  const insert = (inp, t) => { const a = inp.selectionStart ?? inp.value.length, b = inp.selectionEnd ?? a; inp.value = inp.value.slice(0, a) + t + inp.value.slice(b); inp.setSelectionRange(a + t.length, a + t.length); inp.focus(); inp.dispatchEvent(new Event('input')); };
  const insRow = (inp, level) => h('div', { class: 'chem-ins' }, INS.filter((x, i) => level !== 'basic' || [0, 8, 9].includes(i)).map(([t, v, n]) => h('button', { type: 'button', class: 'b', title: L(n), 'aria-label': L(n), onclick: () => insert(inp, v) }, t)));
  /* Pole wzoru z podglądem; st to obiekt, do którego trafia zapis. */
  function formulaForm(st, level, label, done) {
    const pv = h('div', { class: 'chem-pv', 'aria-live': 'polite' }), er = h('p', { class: 'chem-er mu' }), ok = h('button', { type: 'button', class: 'b txt main', onclick: () => st.src.trim() && done() }, L(label)), show = () => { const e = st.src.trim() ? C.check(st.src) : null; pv.replaceChildren(...html(st.src).flat(9).filter(x => x)); er.textContent = e ? err(e) : ''; ok.disabled = !st.src.trim(); };
    const inp = h('input', { class: 'chem-f', value: st.src, maxlength: String(C.MAX), autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'H2SO4', oninput: e => { st.src = e.target.value; show(); }, onkeydown: e => { if (e.key === 'Enter' && st.src.trim()) done(); } }), cond = (k, t, ph) => h('label', { class: 'f' }, L(t), h('input', { class: 'chem-f', value: st[k], maxlength: '80', placeholder: ph, autocomplete: 'off', oninput: e => { st[k] = e.target.value; } }));
    show(); return h('div', { class: 'chem', style: 'padding:0' }, h('label', { class: 'f' }, L('Wzór lub równanie|Formula or equation'), inp), insRow(inp, level), pv, er, level !== 'basic' && h('div', { class: 'two' }, cond('above', 'Nad strzałką|Above the arrow', L('np. temp.|e.g. heat')), cond('below', 'Pod strzałką|Below the arrow', L('np. Pt|e.g. Pt'))), ok);
  }
  KB.types['chem.formula'] = {
    name: e => `Wzór: ${safe(C.uni(lines(e.src).join(' ')))}|Formula: ${safe(C.uni(lines(e.src).join(' ')))}`,
    draw(c, e, env) { const fs = 40, l = layFormula(e, fs), k = fit(e, l.w, l.h); if (!k) return; c.scale(k, k); c.fillStyle = c.strokeStyle = ink(e, env); l.ls.forEach((q, i) => drawLine(c, q, -l.w / 2, -l.h / 2 + l.row * (i + .5))); },
    edit(e, app) { const st = { src: str(e.src), above: str(e.above, 80), below: str(e.below, 80) }, d = KB.dialog('Popraw wzór|Edit formula', formulaForm(st, app.level, 'Zapisz|Save', () => { d.close(); app.replace(formulaEl(st, app, e)); }), { class: 'small' }); d.querySelector('input').focus(); },
    actions: (e, app) => [KB.btn('pen', 'Popraw|Edit', () => KB.types['chem.formula'].edit(e, app), { text: true }), app.level !== 'basic' && !C.check(e.src) && C.split(e.src).arrows.length === 1 && KB.btn('shape', 'Bilansuj|Balance', () => { try { C.equation(e.src); S.eq = str(e.src); tab(app, 'bal'); } catch (x) { KB.toast(err(x)); } }, { text: true })]
  };

  /* ---------- bilansowanie ---------- */
  const read = e => { try { const eq = C.equation(str(e.src)), k = eq.list.map((s, i) => { const v = Array.isArray(e.coefs) ? Number(e.coefs[i]) : 1; return Number.isInteger(v) && v >= 0 && v < 1e6 ? v : 1; }); return { eq, k, st: C.state(eq, k), rows: C.count(eq, k) }; } catch { return null; } };
  const ROW = r => r.charge ? L('ładunek|charge') : r.el, val = (r, v) => r.charge && v > 0 ? '+' + v : String(v).replace('-', '−');
  function layBalance(e) {
    const m = read(e), fs = 40; if (!m) return { l: layRuns(C.tokens(e.src), fs), w: 0, h: 70 }; const runs = [], done = m.st.min; let side = -1; m.eq.list.forEach((s, i) => { if (i) { if (s.side !== side) { runs.push({ arrow: m.eq.arrow }); side = s.side; } else runs.push({ t: '+', op: true }); } if (!done) runs.push({ box: m.k[i] || '?' }); else if (m.k[i] !== 1) runs.push({ t: String(m.k[i]), coef: true }); runs.push(...C.runs(s.src, true)); });
    const l = layRuns(runs, fs), T = 24, first = Math.max(...['Po lewej|Left', 'Po prawej|Right'].map(t => W(L(t), T))) + 24, cols = m.rows.map(r => Math.max(64, W(ROW(r), T, true) + 24, W(val(r, r.l), T) + 24, W(val(r, r.r), T) + 24)), tw = first + cols.reduce((a, b) => a + b, 0), tab = e.counter !== false; return { m, l, T, first, cols, tw, tab, w: Math.max(l.w, tab ? tw : 0, W(verdict(m), 26, true) + 10), h: 70 + 40 + (tab ? 4 * 36 + 14 : 0) };
  }
  const verdict = m => m.st.ok ? m.st.min ? L('✓ Zbilansowane|✓ Balanced') : L(`✓ Zgadza się, ale podziel wszystko przez ${m.st.div}|✓ Correct, but divide everything by ${m.st.div}`) : L('Uzupełnij współczynniki|Fill in the coefficients');
  const balEl = (src, coefs, app, old) => { const e = { id: KB.uid(), type: 'chem.balance', color: app.color, ...old, src, coefs }, l = layBalance(e), k = old ? fit(old, layBalance(old).w, layBalance(old).h) || 1 : Math.min(1.1, 1200 / l.w), [x, y] = old ? KB.center(old) : app.middle(), w = l.w * k, hh = l.h * k; return { ...e, x: x - w / 2, y: y - hh / 2, w, h: hh }; };
  KB.types['chem.balance'] = {
    name: e => `Bilansowanie: ${safe(C.uni(str(e.src)))}|Balancing: ${safe(C.uni(str(e.src)))}`,
    draw(c, e, env) {
      const q = layBalance(e), w = q.w || q.l.w, k = fit(e, w, q.h); if (!k) return; c.scale(k, k); c.translate(0, -q.h / 2); c.fillStyle = c.strokeStyle = ink(e, env); drawLine(c, q.l, -q.l.w / 2, 35); if (!q.m) return; c.textAlign = 'center'; c.textBaseline = 'middle'; font(c, 26, true); c.fillStyle = q.m.st.min ? KB.color('green', env.dark) : ink(e, env); c.fillText(verdict(q.m), 0, 90); c.fillStyle = ink(e, env); if (!q.tab) return;
      const x0 = -q.tw / 2, y0 = 118, H = 36; c.lineWidth = 1.5; let x = x0; const cell = (t, cx, i, bold, col) => { font(c, q.T, bold); c.fillStyle = col || ink(e, env); c.fillText(t, cx, y0 + H * (i + .5) + 1); }; cell(L('Po lewej|Left'), x + q.first / 2, 1); cell(L('Po prawej|Right'), x + q.first / 2, 2); x += q.first;
      q.m.rows.forEach((r, j) => { const cx = x + q.cols[j] / 2; cell(ROW(r), cx, 0, true); cell(val(r, r.l), cx, 1); cell(val(r, r.r), cx, 2); cell(r.ok ? '✓' : '✗', cx, 3, true, KB.color(r.ok ? 'green' : 'red', env.dark)); c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y0 + H * 4); c.stroke(); x += q.cols[j]; }); c.beginPath(); for (const i of [0, 1, 2, 3, 4]) { c.moveTo(x0, y0 + H * i); c.lineTo(x0 + q.tw, y0 + H * i); } for (const v of [x0, x0 + q.tw]) { c.moveTo(v, y0); c.lineTo(v, y0 + H * 4); } c.stroke();
    },
    edit(e, app) { balance(e, app); },
    tap(e, app) { balance(e, app); },
    actions: (e, app) => { const m = read(e); return [KB.btn('pen', 'Uzupełnij|Fill in', () => balance(e, app), { text: true }), m && KB.btn('shape', 'Licznik atomów|Atom counter', () => { app.replace(balEl(e.src, m.k, app, { ...e, counter: e.counter === false })); app.dock(); }, { on: e.counter !== false, text: true })]; }
  };
  const HINT = (eq, g) => ({ done: () => 'Wszystko się zgadza.|Everything matches.', divide: () => `Zgadza się. Podziel wszystkie współczynniki przez ${g.by}.|Correct. Divide all coefficients by ${g.by}.`, none: () => 'Tego równania nie da się zbilansować. Sprawdź wzory.|This equation cannot be balanced. Check the formulas.',
    diff: () => { const l = g.rows.map(r => (r.charge ? ['ładunek', 'charge'] : [r.el, r.el]).map(n => `${n} (${val(r, r.l)} ≠ ${val(r, r.r)})`)); return `Nie zgadza się: ${l.map(x => x[0]).join(', ')}.${g.many ? ' To równanie ma wiele rozwiązań.' : ''}|Not equal: ${l.map(x => x[1]).join(', ')}.${g.many ? ' This equation has many solutions.' : ''}`; },
    start: () => g.charge ? 'Atomy się zgadzają. Wyrównaj teraz ładunek po obu stronach.|The atoms match. Now make the charge equal on both sides.' : `Zacznij od ${g.el}: po lewej ${g.l}, po prawej ${g.r}.${g.one ? ' Ten pierwiastek jest w jednym wzorze po każdej stronie.' : ''}${g.l && g.r ? ` Szukaj wspólnej wielokrotności.` : ''}|Start with ${g.el}: ${g.l} on the left, ${g.r} on the right.${g.one ? ' This element is in one formula on each side.' : ''}${g.l && g.r ? ' Look for a common multiple.' : ''}`,
    coef: () => { const s = C.uni(eq.list[g.i].core); return `Przed ${s} ma stać ${g.value}.|Put ${g.value} in front of ${s}.`; } })[g.kind]();
  /* Okno ćwiczenia: współczynniki, licznik na żywo, wskazówki i wynik. Całość to jeden krok cofania. */
  function balance(e, app) {
    const m = read(e); if (!m) { KB.toast('Tego równania nie da się odczytać.|This equation cannot be read.'); return; } const { eq } = m; let k = m.k.slice(), n = 0, before = k.join(); const tab = h('div', { class: 'chem-scroll' }), msg = h('p', { style: 'min-height:3em;font-weight:600', role: 'status' }), inputs = [];
    const show = () => { const rows = C.count(eq, k), st = C.state(eq, k); inputs.forEach((i, j) => { if (document.activeElement !== i) i.value = String(k[j] || ''); }); tab.replaceChildren(h('table', { class: 'chem-tab' }, h('tr', {}, h('th', {}), rows.map(r => h('th', {}, ROW(r)))), ...[['Po lewej|Left', 'l'], ['Po prawej|Right', 'r']].map(([t, s]) => h('tr', {}, h('th', {}, L(t)), rows.map(r => h('td', {}, val(r, r[s]))))), h('tr', {}, h('th', {}), rows.map(r => h('td', { class: r.ok ? '' : 'no' }, r.ok ? '✓' : '✗'))))); if (st.ok) { msg.textContent = verdict({ st }); n = 0; } };
    const setK = (i, v) => { k[i] = KB.clamp(Math.round(v) || 0, 0, 99999); msg.textContent = ''; show(); }, hint = () => { const g = C.hint(eq, k, ++n); msg.textContent = L(HINT(eq, g)); };
    const sp = (s, i) => { const inp = h('input', { inputmode: 'numeric', value: String(k[i]), 'aria-label': `${L('Współczynnik|Coefficient')} ${C.uni(s.core)}`, oninput: x => setK(i, parseInt(x.target.value, 10)), onfocus: x => x.target.select() }); inputs.push(inp); return h('span', { class: 'sp1' }, h('span', { class: 'chem-step' }, KB.btn('plus', 'Więcej|More', () => setK(i, k[i] + 1)), inp, KB.btn('minus', 'Mniej|Less', () => setK(i, Math.max(1, k[i] - 1)))), h('span', {}, C.runs(s.src, true).map(r => r.sub ? h('sub', {}, r.t) : r.sup ? h('sup', {}, r.t) : r.t))); };
    const line = h('div', { class: 'chem-eq' }); eq.list.forEach((s, i) => { if (i) line.append(s.side !== eq.list[i - 1].side ? eq.arrow : '+'); line.append(sp(s, i)); }); const res = C.balance(eq);
    const d = KB.dialog('Bilansowanie|Balancing', [line, h('div', { style: 'height:14px' }), tab, msg, h('div', { class: 'row' }, h('button', { type: 'button', class: 'b txt', onclick: hint }, L('Wskazówka|Hint')), res.status === 'ok' && h('button', { type: 'button', class: 'b txt', onclick: () => { k = res.coefs.slice(); document.activeElement.blur(); show(); } }, L('Pokaż wynik|Show result')), h('button', { type: 'button', class: 'b txt', onclick: () => { k = k.map(() => 1); n = 0; msg.textContent = ''; show(); } }, L('Od nowa|Reset')), h('span', { class: 'sp' }), h('button', { type: 'button', class: 'b txt main', onclick: () => d.close() }, L('Gotowe|Done')))], { onclose: () => { k = k.map(v => v || 1); if (k.join() !== before && app.els.some(o => o.id === e.id)) { app.replace(balEl(e.src, k, app, app.els.find(o => o.id === e.id))); app.dock(); } } }); show();
  }

  /* ---------- kroki obliczeń ---------- */
  const SW = 900, SF = 30, stepLines = e => { const l = e.lines && (e.lines[lang()] || e.lines.pl); return (Array.isArray(l) ? l : []).slice(0, 30).map(s => str(s)); };
  const layS = memo => { const all = stepLines(memo).map(s => KB.layout({ text: s, size: SF, bold: false }, SW)); let H = 0; const at = all.map(l => { const y = H; H += l.length * SF * 1.35 + 8; return y; }); return { all, at, w: Math.max(200, ...all.flat().map(s => W(s, SF))) + 4, h: Math.max(SF, H) }; };
  const shownOf = e => KB.clamp(Number(e.shown) | 0, 1, Math.max(1, stepLines(e).length));
  const stepsEl = (ls, app, shown) => { const e = { id: KB.uid(), type: 'chem.steps', color: app.color, lines: ls, shown }, { w, h: H } = layS(e), [x, y] = app.middle(); return { ...e, x: x - w / 2, y: y - H / 2, w, h: H }; };
  KB.types['chem.steps'] = {
    name: e => `Obliczenia: ${safe(stepLines(e)[0])}|Calculation: ${safe(stepLines(e)[0])}`,
    draw(c, e, env) { const l = layS(e), k = fit(e, l.w, l.h); if (!k) return; c.scale(k, k); c.fillStyle = ink(e, env); c.textAlign = 'left'; c.textBaseline = 'middle'; font(c, SF); const n = shownOf(e); l.all.slice(0, n).forEach((ls, i) => ls.forEach((s, j) => c.fillText(s, -l.w / 2, -l.h / 2 + l.at[i] + SF * 1.35 * (j + .5)))); if (n < l.all.length) { font(c, 24); c.fillText(L(`Krok ${n} z ${l.all.length}|Step ${n} of ${l.all.length}`), -l.w / 2, -l.h / 2 + l.at[n] + SF * .7); } },
    edit(e, app) { if (shownOf(e) < stepLines(e).length) app.replace({ ...e, shown: shownOf(e) + 1 }); },
    tap(e, app) { if (shownOf(e) < stepLines(e).length) app.replace({ ...e, shown: shownOf(e) + 1 }); },
    actions: (e, app) => { const n = shownOf(e), N = stepLines(e).length, to = v => { app.replace({ ...app.els.find(o => o.id === e.id), shown: v }); app.dock(); }; return [KB.btn('next', 'Następny krok|Next step', () => to(n + 1), { text: true, disabled: n >= N }), KB.btn('front', 'Wszystkie kroki|All steps', () => to(N), { disabled: n >= N }), KB.btn('reset', 'Od pierwszego kroku|From the first step', () => to(1), { disabled: n <= 1 })]; }
  };

  /* ---------- szuflada ---------- */
  const TABS = { el: 'Pierwiastki|Elements', f: 'Wzory|Formulas', bal: 'Bilans|Balance', calc: 'Obliczenia|Calculate' }, tabs = level => level === 'basic' ? { el: TABS.el, f: TABS.f } : TABS;
  function tab(app, t) { app.settings.chemTab = t; app.settings.mini = false; app.keep(); app.refresh(); }
  const COMMON = 'H,C,N,O,Na,Mg,Al,S,Cl,K,Ca,Fe,Cu,Zn,Ag,I'.split(',').map(s => P.by[s]);
  function elements(app) {
    const chips = h('div', { class: 'chem-chips' }), cv = h('canvas', { width: 612, height: 330, 'aria-hidden': 'true' }), c = cv.getContext('2d'); S.by = own(bySet(app.level), S.by, 'class'); c.translate(306, 165); c.scale(.5, .5); paintTable(c, S.by, uiDark(), true);
    const fill = () => { const l = S.q.trim() ? C.search(S.q).slice(0, 24) : COMMON; chips.replaceChildren(...l.map(e => h('button', { type: 'button', class: 'chem-chip', draggable: 'true', style: vars(e, S.by), title: `${name(e)} – ${L('przeciągnij lub kliknij|drag or click')}`, 'aria-label': `${name(e)}, ${L('karta na tablicę|card on board')}`, onclick: () => addCard(e, app), ondragstart: x => { x.dataTransfer.setData('application/x-kapi-element', String(e.z)); x.dataTransfer.setData('text/plain', e.sym); x.dataTransfer.effectAllowed = 'copy'; } }, h('b', {}, e.sym), h('small', {}, name(e))))); if (!l.length) chips.replaceChildren(h('p', { style: 'grid-column:1/-1' }, L('Nie ma takiego pierwiastka.|No such element.'))); }; fill();
    return [h('button', { type: 'button', class: 'chem-map', onclick: () => table(app) }, cv, L('Otwórz układ okresowy|Open the periodic table')), h('input', { type: 'search', value: S.q, placeholder: L('Szukaj: nazwa, symbol, numer|Search: name, symbol, number'), 'aria-label': L('Szukaj pierwiastka|Search for an element'), oninput: e => { S.q = e.target.value; fill(); } }), h('p', { class: 'mu' }, L('Przeciągnij kartę na tablicę albo kliknij.|Drag a card onto the board or click it.')), chips];
  }
  const formulas = app => [formulaForm(S, app.level, 'Wstaw na tablicę|Put on the board', () => put(app, formulaEl(S, app))), h('p', { class: 'mu' }, L(app.level === 'basic' ? 'Wpisz H2SO4, a cyfry same staną się indeksami. Liczba przed wzorem to współczynnik.|Type H2SO4 and the digits become subscripts. A number before a formula is a coefficient.' : 'Cyfry same stają się indeksami. Ładunek po daszku: SO4^2-, Fe^3+. Hydrat z kropką: CuSO4·5H2O.|Digits become subscripts. Charge after a caret: SO4^2-, Fe^3+. Hydrate with a dot: CuSO4·5H2O.'))];
  function balancing(app) {
    const pv = h('div', { class: 'chem-pv' }), out = h('div', { 'aria-live': 'polite' }), a = h('button', { type: 'button', class: 'b txt main', onclick: () => go(false) }, L('Zadanie na tablicę|Put exercise on board')), b = h('button', { type: 'button', class: 'b txt', onclick: () => go(true) }, L('Gotowy wynik na tablicę|Put solution on board')); let eq = null, res = null;
    const go = solved => { if (!eq || solved && res.status !== 'ok') return; put(app, balEl(C.write(eq, eq.list.map(() => 1)), solved ? res.coefs : C.start(eq), app)); if (!solved) KB.toast('Kliknij zadanie, aby wpisywać współczynniki.|Click the exercise to fill in coefficients.'); };
    const show = () => { eq = res = null; pv.replaceChildren(...html(S.eq).flat(9).filter(x => x)); out.className = ''; if (!S.eq.trim()) out.replaceChildren(L('Wpisz równanie albo wybierz przykład.|Type an equation or choose an example.')); else try { eq = C.equation(S.eq); res = C.balance(eq); const k = C.start(eq), st = C.state(eq, k), diff = C.count(eq, k).filter(r => !r.ok); out.replaceChildren(L(res.status === 'none' ? 'Tego równania nie da się zbilansować. Sprawdź wzory.|This equation cannot be balanced. Check the formulas.' : res.status === 'many' ? 'To równanie ma wiele rozwiązań, bo łączy kilka reakcji. Można je bilansować tylko samodzielnie.|This equation has many solutions because it combines several reactions. It can only be balanced by hand.' : st.ok ? st.min ? 'To równanie jest już zbilansowane.|This equation is already balanced.' : `Zgadza się, ale współczynniki można podzielić przez ${st.div}.|Correct, but the coefficients can be divided by ${st.div}.` : `Nie zgadza się: ${diff.map(r => r.charge ? 'ładunek' : r.el).join(', ')}.|Not equal: ${diff.map(r => r.charge ? 'charge' : r.el).join(', ')}.`)); } catch (x) { eq = null; out.className = 'chem-er'; out.replaceChildren(err(x)); } a.disabled = !eq || res.status === 'none'; b.disabled = !eq || res.status !== 'ok'; };
    const inp = h('input', { value: S.eq, maxlength: String(C.MAX), autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'H2 + O2 -> H2O', oninput: e => { S.eq = e.target.value; show(); } }), ex = h('select', { onchange: e => { if (e.target.value) { S.eq = inp.value = e.target.value; e.target.value = ''; show(); } } }, h('option', { value: '' }, L('Wybierz przykład…|Choose an example…')), C.EXAMPLES.map((s, i) => h('option', { value: s }, `${i + 1}. ${C.uni(s)}`))); show();
    return [h('label', { class: 'f' }, L('Równanie|Equation'), inp), insRow(inp, app.level), h('label', { class: 'f' }, L('Przykłady od łatwych do trudnych|Examples from easy to hard'), ex), pv, out, a, b];
  }
  const CALC = { molar: 'Masa molowa|Molar mass', moles: 'Liczba moli|Moles', percent: 'Stężenie procentowe|Mass percentage', conc: 'Stężenie molowe|Molar concentration', convert: 'Przeliczanie stężeń|Converting concentrations', dilute: 'Rozcieńczanie|Dilution' };
  function calculator(app) {
    const F = Object.assign(S.f, { src: 'H2SO4', known: 'm', nv: '', pf: 'ms', pc: '5', pms: '10', pmr: '200', cf: 'c', cc: '0,5', cm: '4', cV: '500', unit: 'cm³', vf: 'm', vv: '36', vd: '1,18', df: 'V1', d1: '2', d2: '0,5', dV1: '50', dV2: '200', school: false, ...S.f }), kinds = Object.fromEntries(Object.entries(CALC).filter(([k]) => app.level === 'adv' || k !== 'convert' && k !== 'dilute')); S.calc = own(kinds, S.calc, 'molar'); const t = S.calc;
    const out = h('div', { 'aria-live': 'polite' }), form = h('div', { class: 'chem', style: 'padding:0' }), bt = h('div', { class: 'menu' }); let r = null;
    const dec = v => lang() === 'en' ? String(v).replace(',', '.') : String(v).replace('.', ',');
    const f = (label, k, unit, ph) => h('label', { class: 'f' }, L(label), h('span', { class: 'val' }, h('input', { inputmode: 'decimal', value: dec(F[k]), placeholder: ph || '', autocomplete: 'off', oninput: e => { F[k] = e.target.value; run(); } }), h('span', {}, unit || ''))), src = () => h('label', { class: 'f' }, L('Wzór substancji|Formula of the substance'), h('input', { value: F.src, maxlength: '120', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', oninput: e => { F.src = e.target.value; run(); } })), sel = (label, k, o) => h('label', { class: 'f' }, L(label), h('select', { onchange: e => { F[k] = e.target.value; build(); } }, Object.entries(o).map(([v, n]) => h('option', { value: v, selected: v === F[k] }, L(n)))));
    const find = (k, o) => sel('Szukane|Find', k, o), school = () => h('label', { class: 'row', style: 'margin:0;flex-wrap:nowrap' }, h('input', { type: 'checkbox', checked: F.school, onchange: e => { F.school = e.target.checked; run(); } }), L('Masy zaokrąglone do całości (Cl 35,5)|Masses rounded to whole numbers (Cl 35.5)'));
    const FORM = {
      molar: () => [src(), school()],
      moles: () => [src(), sel('Dane|Given', 'known', { m: 'Masa (g)|Mass (g)', n: 'Liczba moli (mol)|Moles (mol)', V: 'Objętość gazu, 0°C i 1013 hPa (dm³)|Gas volume, 0°C and 1013 hPa (dm³)', N: 'Liczba cząsteczek|Number of particles' }), f('Wartość|Value', 'nv', { m: 'g', n: 'mol', V: 'dm³', N: '' }[F.known], F.known === 'N' ? '6,02e23' : ''), school()],
      percent: () => [find('pf', { c: 'Stężenie|Percentage', ms: 'Masa substancji|Mass of solute', mr: 'Masa roztworu|Mass of solution' }), F.pf !== 'c' && f('Stężenie|Percentage', 'pc', '%'), F.pf !== 'ms' && f('Masa substancji|Mass of solute', 'pms', 'g'), F.pf !== 'mr' && f('Masa roztworu|Mass of solution', 'pmr', 'g')],
      conc: () => [src(), find('cf', { c: 'Stężenie molowe|Concentration', m: 'Masa substancji|Mass of solute', V: 'Objętość roztworu|Volume of solution' }), F.cf !== 'c' && f('Stężenie molowe|Concentration', 'cc', 'mol/dm³'), F.cf !== 'm' && f('Masa substancji|Mass of solute', 'cm', 'g'), F.cf !== 'V' && [f(`Objętość roztworu|Volume of solution`, 'cV', F.unit), KB.seg('Jednostka objętości|Volume unit', { 'cm³': 'cm³ (ml)', 'dm³': 'dm³ (l)' }, F.unit, v => { F.unit = v; build(); })], school()],
      convert: () => [src(), find('vf', { m: 'Stężenie molowe z procentowego|Molar from percentage', p: 'Stężenie procentowe z molowego|Percentage from molar' }), f(F.vf === 'm' ? 'Stężenie procentowe|Mass percentage' : 'Stężenie molowe|Molar concentration', 'vv', F.vf === 'm' ? '%' : 'mol/dm³'), f('Gęstość roztworu|Density of solution', 'vd', 'g/cm³'), school()],
      dilute: () => [find('df', { V1: 'Ile roztworu wziąć (V₁)|How much solution to take (V₁)', c2: 'Stężenie po rozcieńczeniu (c₂)|Concentration after dilution (c₂)' }), f('Stężenie początkowe c₁|Initial concentration c₁', 'd1', 'mol/dm³'), F.df === 'V1' ? f('Stężenie końcowe c₂|Final concentration c₂', 'd2', 'mol/dm³') : f('Objętość początkowa V₁|Initial volume V₁', 'dV1', 'cm³'), f('Objętość końcowa V₂|Final volume V₂', 'dV2', 'cm³')]
    }, RUN = { molar: () => C.molar(F.src, F), moles: () => C.moles({ src: F.src, school: F.school, known: F.known, value: F.nv, gas: F.known === 'V' }), percent: () => C.percent({ find: F.pf, c: F.pc, ms: F.pms, mr: F.pmr }), conc: () => C.conc({ src: F.src, school: F.school, find: F.cf, c: F.cc, m: F.cm, V: F.cV, unit: F.unit }), convert: () => C.convert({ src: F.src, school: F.school, find: F.vf, value: F.vv, d: F.vd }), dilute: () => C.dilute({ find: F.df, c1: F.d1, c2: F.d2, V1: F.dV1, V2: F.dV2 }) };
    const run = () => { r = null; try { r = RUN[t](); out.className = ''; out.replaceChildren(h('ol', { class: 'chem-lines' }, r.lines[lang()].map(s => h('li', {}, s)))); } catch (x) { const blank = x.code === 'value' && t === 'moles' && !String(F.nv).trim(); out.className = blank ? 'mu' : 'chem-er'; out.replaceChildren(blank ? L('Wpisz wartość, aby zobaczyć obliczenia.|Enter a value to see the calculation.') : err(x)); } for (const b of bt.children) b.disabled = !r; };
    const build = () => { form.replaceChildren(...FORM[t]().flat(9).filter(Boolean)); run(); }; bt.append(h('button', { type: 'button', class: 'b main', onclick: () => put(app, stepsEl(r.lines, app, 1)) }, L('Na tablicę krok po kroku|Put on board step by step')), h('button', { type: 'button', class: 'b', onclick: () => put(app, stepsEl(r.lines, app, r.lines.pl.length)) }, L('Na tablicę w całości|Put on board in full'))); build();
    return [h('label', { class: 'f' }, L('Co obliczyć|What to calculate'), h('select', { onchange: e => { S.calc = e.target.value; app.refresh(); } }, Object.entries(kinds).map(([k, n]) => h('option', { value: k, selected: k === t }, L(n))))), form, out, bt];
  }
  const drawer = app => {
    const T = tabs(app.level), t = own(T, String(app.settings.chemTab), 'el');
    return h('div', { class: 'chem-full' }, h('div', { class: 'chem' }, h('div', { class: 'chem-tabs' }, KB.seg('Pomoce|Tools', T, t, v => tab(app, v))), { el: elements, f: formulas, bal: balancing, calc: calculator }[t](app)));
  };
  const ondrop = (e, at, app) => { const p = P.list[Number(e.dataTransfer.getData('application/x-kapi-element')) - 1]; if (p) addCard(p, app, at); };
  /* Po zmianie jasnego i ciemnego interfejsu próbki w szufladzie muszą zmienić kolory. */
  new MutationObserver(() => { if (KB.app && !document.querySelector('dialog[open]')) KB.app.refresh(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.KapiChemia = { drawer, ondrop };
})();
