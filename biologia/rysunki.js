/* CappyBoard Biologia – sześć własnych ilustracji rysowanych w kodzie. © 2026 CappySoft.pl, licencja MIT
   Każda: { name, w, h, draw(c, dark), labels: [{ k, t: 'polski|angielski', x, y, lv, side }] }, współrzędne w jednostkach rysunku.
   Kolory: tętnice i krew utlenowana czerwone, żyły i krew odtlenowana niebieskie. Strona „prawa” i „lewa” są stronami ciała, a nie obrazka.
   Nazwy porównane w grudniu 2026 z zpe.gov.pl: komórka (D12k4XsMi, D1AsoqBic, DyZveOAPR), serce (D8s3OXqmC), układ oddechowy (DpduCQG5g, DF4OXZG39),
   układ pokarmowy (D9UDJO3EP, Dkpz9Yfwf), korzeń (D9JDJCJ6S, DIedAx1k3). */
(function (G) {
  'use strict';
  const TAU = Math.PI * 2, r1 = v => Math.round(v * 10) / 10;

  /* ---------- pędzle ---------- */
  /* Gładka krzywa przez punkty (Catmull–Rom zamieniony na krzywe Béziera). */
  const curve = (p, closed, k = 1) => { const n = p.length, at = i => closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]; let s = `M${p[0][0]} ${p[0][1]}`; for (let i = 0; i < (closed ? n : n - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), q = k / 6; s += `C${r1(b[0] + (c[0] - a[0]) * q)} ${r1(b[1] + (c[1] - a[1]) * q)} ${r1(c[0] - (d[0] - b[0]) * q)} ${r1(c[1] - (d[1] - b[1]) * q)} ${c[0]} ${c[1]}`; } return closed ? s + 'Z' : s; };
  const memo = new Map(), path = s => { let p = memo.get(s); if (!p) memo.set(s, p = new Path2D(s)); return p; }, O = p => curve(p, true), Q = p => curve(p, false);
  /* Mały zestaw narzędzi na jednym płótnie. */
  const kit = c => {
    c.lineCap = c.lineJoin = 'round'; const g = {
      c, f(d, fill, stroke, lw) { const p = typeof d === 'string' ? path(d) : d; if (fill) { c.fillStyle = fill; c.fill(p); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 4; c.stroke(p); } return p; },
      e(x, y, rx, ry, rot, fill, stroke, lw) { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 4; c.stroke(); } },
      dots(list, r, fill, stroke) { c.beginPath(); for (const [x, y] of list) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fillStyle = fill; c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.5; c.stroke(); } },
      /* rurka: kontur, ścianka i światło */
      tube(d, w, edge, wall, lum, wk = .62) { g.f(d, null, edge, w + 5); g.f(d, null, wall, w); if (lum) g.f(d, null, lum, w * wk); },
      rad: (x, y, r, a, b, x1 = x - r * .3, y1 = y - r * .35) => { const q = c.createRadialGradient(x1, y1, r * .05, x, y, r); q.addColorStop(0, a); q.addColorStop(1, b); return q; },
      lin: (x0, y0, x1, y1, ...s) => { const q = c.createLinearGradient(x0, y0, x1, y1); s.forEach((v, i) => q.addColorStop(i / (s.length - 1), v)); return q; },
      at(x, y, rot, s, fn) { c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (s !== 1) c.scale(s, s); fn(); c.restore(); }
    }; return g;
  };

  /* ================= komórki ================= */
  const K = { mem: '#b8652c', memL: '#ffdcb5', nuc: '#6b3fa0', nucL: '#efe4fa', er: '#2f5fa8', erL: '#bcd4f5', ser: '#1f7f86', serL: '#bfe9ea', gol: '#a8407d', golL: '#f7c1df', mit: '#9b3420', mitI: '#f08a66', mitL: '#ffe0c8', chl: '#1d5c1b', chlF: '#58a93f', chlL: '#b5e08c', gra: '#1f6e25', lys: '#8a6300', lysL: '#ffd968', per: '#4d5a66', perL: '#cfd8df', rib: '#5a2d1c', vac: '#2f79a3' };
  const mito = (g, x, y, rot, s) => g.at(x, y, rot, s, () => {
    const { c } = g; g.e(0, 0, 76, 38, 0, K.mitI, K.mit, 5); c.save(); c.beginPath(); c.ellipse(0, 0, 73, 35, 0, 0, TAU); c.clip(); g.e(0, 0, 64, 27, 0, K.mitL, K.mit, 3.5);
    /* grzebienie: wpuklenia błony wewnętrznej do macierzy */
    const F = [[-46, 1, 24], [-29, -1, 34], [-12, 1, 36], [5, -1, 36], [22, 1, 35], [38, -1, 29]].map(([X, d, l]) => { const y0 = d * 29 * Math.sqrt(1 - (X / 66) ** 2); return `M${X} ${r1(y0)}Q${X + 5 * d} ${r1(y0 - d * l * .5)} ${X + 2} ${r1(y0 - d * l)}`; }).join('');
    g.f(F, null, K.mit, 12); g.f(F, null, K.mitI, 6); c.restore();
  });
  const chloro = (g, x, y, rot, s, starch) => g.at(x, y, rot, s, () => {
    g.e(0, 0, 80, 42, 0, K.chlF, K.chl, 5); g.e(0, 0, 71, 33.5, 0, K.chlL, K.chl, 2.5);
    g.f('M-54 6H54M-48-8H-14M10-12H46M-40 17H30', null, K.gra, 3);
    /* grana: stosy tylakoidów */
    for (const [X, Y, n] of [[-44, 1, 4], [-16, -1, 6], [14, 1, 6], [43, 0, 4]]) for (let i = 0; i < n; i++) { g.c.beginPath(); g.c.roundRect(X - 11, Y + (i - n / 2) * 7.5, 22, 6, 3); g.c.fillStyle = K.gra; g.c.fill(); }
    if (starch) g.e(30, 22, 11, 6, 0, '#fffdf2', '#7d8a55', 2);
  });
  const nucleus = (g, x, y, R) => {
    const { c } = g; g.e(x, y, R, R * .94, 0, g.rad(x, y, R, K.nucL, '#cbb0e8'), K.nuc, 13); g.e(x, y, R, R * .94, 0, null, '#efe4fa', 5);
    /* pory w otoczce jądrowej */
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + .2, q = (r, h) => [x + Math.cos(a + h) * r, y + Math.sin(a + h) * r * .94]; const [ax, ay] = q(R - 9, 0), [bx, by] = q(R + 9, 0); c.lineCap = 'butt'; c.strokeStyle = K.nuc; c.lineWidth = 15; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); c.strokeStyle = '#efe4fa'; c.lineWidth = 9; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); c.lineCap = 'round'; }
    const k = R / 130; g.at(x, y, 0, k, () => {
      g.f('M-88-30q18-34 40-12t34-24q22-6 20 16M-70 50q20-26 38-4t36 8q10 28 34 12M-20 84q24-20 44-2t34-14M62-64q26 8 14 32t18 30M-96 14q14 8 22-6M20-92q16 14 34 2', null, '#a582cf', 8);
    });
    const nx = x + R * .28, ny = y + R * .1, nr = R * .3; g.e(nx, ny, nr, nr * .95, 0, g.rad(nx, ny, nr, '#a678d6', '#6a3a9f'), '#4d2580', 3);
  };
  /* Szorstka siateczka: połączone ze sobą cysterny wokół jądra, obsadzone rybosomami. */
  const rer = (g, x, y, R, a0, a1, n = 3, gap = 27, w = 15) => {
    let d = '', dots = []; const pt = (r, a) => [r1(x + Math.cos(a) * r), r1(y + Math.sin(a) * r * .95)];
    for (let i = 0; i < n; i++) { const r = R + i * gap, p = []; for (let k = 0; k <= 14; k++) { const a = a0 + (a1 - a0) * k / 14; p.push(pt(r + Math.sin(k * 1.7) * 1.6, a)); } d += Q(p); for (let k = 0; k <= 12 + i * 2; k++) { const a = a0 + (a1 - a0) * (k + .5) / (13 + i * 2); dots.push(pt(r - w * .72, a), pt(r + w * .72, a)); } }
    for (let i = 0; i < n - 1; i++) { const a = i % 2 ? a0 + .02 : a1 - .02, p = pt(R + i * gap, a), q = pt(R + (i + 1) * gap, a); d += `M${p}L${q}`; }
    g.f(d, null, K.er, w); g.f(d, null, K.erL, w - 7); g.dots(dots, 3.4, K.rib);
  };
  const golgi = (g, x, y, rot, s) => g.at(x, y, rot, s, () => {
    const d = [[-78, 30, 0], [-86, 12, 4], [-90, -7, 8], [-84, -27, 14], [-68, -46, 18]].map(([X, Y, b]) => `M${X} ${Y}Q0 ${Y + 34 - b} ${-X} ${Y}`).join(''); g.f(d, null, K.gol, 17); g.f(d, null, K.golL, 10);
    for (const [X, Y, r] of [[-104, 34, 9], [104, 22, 10], [100, 48, 8], [-28, 76, 9], [28, 80, 11], [-94, -44, 8], [92, -46, 9], [70, 66, 8]]) g.e(X, Y, r, r, 0, K.golL, K.gol, 3.5);
  });
  const lyso = (g, x, y, r) => { g.e(x, y, r, r, 0, g.rad(x, y, r, '#fff0b8', '#f0b73a'), K.lys, 4); g.dots([[-.4, -.2], [.1, -.45], [.45, .05], [.05, .1], [-.3, .4], [.3, .5]].map(([a, b]) => [x + a * r, y + b * r]), r * .11, K.lys); };
  const pero = (g, x, y, r) => { g.e(x, y, r, r, 0, g.rad(x, y, r, '#f3f7fa', '#aebbc6'), K.per, 4); g.c.beginPath(); const p = [[-.42, -.3], [.36, -.42], [.46, .28], [-.3, .42]]; p.forEach(([a, b], i) => g.c[i ? 'lineTo' : 'moveTo'](x + a * r, y + b * r)); g.c.closePath(); g.c.fillStyle = '#6d7f8e'; g.c.fill(); };
  const RIB = (g, list) => g.dots(list, 4, K.rib);

  const animal = (c, dark) => {
    const g = kit(c), out = O([[62, 340], [88, 190], [190, 92], [330, 62], [470, 78], [610, 50], [745, 92], [838, 200], [856, 345], [838, 490], [770, 606], [640, 664], [490, 646], [350, 676], [205, 632], [104, 520]]);
    if (dark) g.f(out, null, '#fff3e4', 21); g.f(out, g.rad(450, 360, 460, '#fff6e6', '#ffdcb0', 400, 300), K.mem, 17); g.f(out, null, K.memL, 7);
    /* gładka siateczka: sieć rurek bez rybosomów, połączona z szorstką */
    const se = Q([[588, 214], [622, 184], [660, 196], [700, 160], [742, 176]]) + Q([[606, 252], [648, 236], [690, 246], [728, 216], [772, 232]]) + Q([[660, 196], [652, 216], [648, 236]]) + Q([[700, 160], [716, 188], [728, 216]]) + Q([[690, 246], [700, 276], [742, 284], [772, 232]]) + Q([[640, 132], [656, 160], [660, 196]]) + Q([[640, 132], [676, 124], [700, 160]]);
    g.f(se, null, K.ser, 17); g.f(se, null, K.serL, 9.5);
    g.f('M484 246L506 230M500 366L532 376', null, K.er, 15); rer(g, 380, 330, 162, -.92, .8); g.f('M484 246L506 230M500 366L532 376', null, K.erL, 8); nucleus(g, 380, 330, 130);
    golgi(g, 716, 424, -.5, .84);
    mito(g, 196, 190, -.75, .98); mito(g, 172, 452, .95, .98); mito(g, 574, 588, -.08, 1); mito(g, 742, 566, -.72, .8); mito(g, 330, 118, .02, .72);
    lyso(g, 300, 566, 29); lyso(g, 376, 604, 22); lyso(g, 792, 330, 23); pero(g, 452, 566, 26); pero(g, 138, 322, 22);
    for (const [x, y, r] of [[240, 590, 17], [470, 622, 13], [302, 622, 13]]) g.e(x, y, r, r, 0, '#d9f0fb', K.vac, 3.5);
    /* centrosom: dwie prostopadłe centriole */
    const cen = (x, y, rot) => g.at(x, y, rot, 1, () => { g.c.beginPath(); g.c.roundRect(-30, -17, 54, 34, 4); g.c.fillStyle = '#ffb45c'; g.c.fill(); g.c.strokeStyle = '#8a4600'; g.c.lineWidth = 3.5; g.c.stroke(); g.f('M-28-9H22M-28 0H22M-28 9H22', null, '#8a4600', 2.5); g.e(25, 0, 10, 17, 0, '#ffe0b3', '#8a4600', 3.5); g.dots(Array.from({ length: 9 }, (_, i) => [25 + Math.cos(i * TAU / 9) * 6, Math.sin(i * TAU / 9) * 11.5]), 2.2, '#8a4600'); });
    cen(494, 124, -.25); cen(556, 150, 1.32);
    RIB(g, [[120, 250], [140, 262], [128, 276], [262, 128], [250, 142], [246, 500], [262, 508], [250, 520], [404, 520], [420, 528], [520, 520], [536, 512], [530, 532], [640, 610], [655, 618], [668, 604], [800, 440], [812, 452], [796, 460], [790, 268], [440, 140], [430, 154], [560, 92], [574, 100], [690, 100], [704, 110], [510, 616], [240, 288], [226, 300], [236, 312], [690, 520], [704, 528]]);
  };

  const wallPath = i => { const l = 36 + i, r = 864 - i, t = 34 + i, b = 686 - i, q = 88 - i * .55, k = q * .32; return `M${l + q} ${t}H${r - q}Q${r - k} ${t} ${r - k * .6} ${t + q * .8}L${r} ${t + q * 1.7}V${b - q * 1.7}L${r - k * .6} ${b - q * .8}Q${r - k} ${b} ${r - q} ${b}H${l + q}Q${l + k} ${b} ${l + k * .6} ${b - q * .8}L${l} ${b - q * 1.7}V${t + q * 1.7}L${l + k * .6} ${t + q * .8}Q${l + k} ${t} ${l + q} ${t}Z`; };
  const plant = (c, dark) => {
    const g = kit(c); if (dark) g.f(wallPath(0), null, '#eaf7d8', 12); g.f(wallPath(0), '#9dbf62', '#3f6a20', 6); g.f(wallPath(12), null, '#c6de97', 5);
    const inn = wallPath(34); g.f(inn, g.rad(450, 360, 520, '#fbfff0', '#e0f2bd', 420, 320), K.mem, 15); g.f(inn, null, K.memL, 6);
    /* plazmodesmy: kanaliki w ścianie */
    for (const [x, y, a] of [[300, 51, 0], [330, 51, 0], [600, 669, 0], [630, 669, 0], [53, 520, 1.571], [53, 490, 1.571], [847, 330, 1.571], [847, 360, 1.571]]) g.at(x, y, a, 1, () => { g.c.fillStyle = '#f2fadc'; g.c.fillRect(-7, -20, 14, 40); g.f('M-7-20V20M7-20V20', null, K.mem, 3.5); g.f('M0-19V19', null, K.er, 2.5); });
    const vac = O([[392, 300], [440, 212], [560, 186], [690, 200], [748, 280], [752, 390], [716, 480], [610, 518], [480, 510], [404, 430]]); g.f(vac, g.rad(570, 350, 220, '#e9f8ff', '#a9d8ef'), K.vac, 9); g.f(vac, null, '#d3effb', 3);
    const se = Q([[330, 292], [312, 256], [338, 226], [318, 200]]) + Q([[312, 256], [276, 246], [258, 262]]) + Q([[338, 226], [366, 212], [388, 226]]) + Q([[276, 246], [282, 216], [318, 200]]); g.f(se, null, K.ser, 14); g.f(se, null, K.serL, 7.5);
    rer(g, 208, 438, 114, -1.5, .32, 3, 23, 13); nucleus(g, 208, 438, 92);
    chloro(g, 196, 134, -.12, .96, true); chloro(g, 420, 128, .03, .96); chloro(g, 640, 130, -.02, .96, true); chloro(g, 772, 214, 1.15, .82); chloro(g, 340, 598, .04, .94, true); chloro(g, 540, 590, -.04, .9); chloro(g, 764, 560, -.95, .86);
    golgi(g, 146, 252, .1, .62); mito(g, 798, 420, 1.5, .66); mito(g, 172, 590, .32, .72); mito(g, 664, 574, -.2, .62); pero(g, 444, 606, 20); pero(g, 252, 566, 17);
    RIB(g, [[90, 330], [102, 342], [92, 352], [290, 168], [302, 178], [524, 168], [536, 162], [744, 120], [758, 130], [748, 142], [396, 540], [410, 548], [640, 618], [440, 560], [820, 500], [812, 512], [106, 180], [100, 194], [380, 470], [372, 486], [768, 320], [776, 334], [600, 540], [614, 544]]);
  };

  /* ================= roślina ================= */
  const flora = (c, dark) => {
    const g = kit(c), GR = '#2f6b22', ST = '#5a9a3c';
    /* gleba w przekroju */
    const soil = O([[40, 640], [150, 622], [300, 630], [440, 622], [600, 632], [664, 650], [668, 760], [640, 860], [520, 902], [340, 912], [160, 898], [56, 850], [30, 740]]); g.f(soil, g.lin(0, 620, 0, 910, '#a87a4e', '#7b5433'), dark ? '#e0bd92' : '#5b3b20', 5);
    for (const [x, y, a, b, r] of [[110, 700, 20, 13, .3], [590, 700, 24, 15, -.2], [100, 820, 26, 16, -.1], [600, 820, 18, 13, .4], [505, 868, 22, 12, 0], [205, 868, 16, 10, .2]]) g.e(x, y, a, b, r, '#c9b094', '#6b4a2e', 2.5);
    /* korzenie: główny i boczne, z włośnikami przy końcach */
    const root = '#f7e8c6', re = '#7a5524', side = [[[345, 676], [280, 690], [214, 716], [168, 760]], [[352, 690], [420, 700], [486, 728], [530, 778]], [[342, 730], [292, 760], [250, 800], [236, 846]], [[354, 748], [404, 776], [440, 812], [452, 856]], [[280, 690], [236, 684], [180, 692]], [[420, 700], [468, 690], [524, 696]]];
    for (const p of side) { const q = p[p.length - 1], o = p[p.length - 2]; let d = ''; for (let i = 1; i < 9; i++) { const t = i / 9, x = o[0] + (q[0] - o[0]) * t, y = o[1] + (q[1] - o[1]) * t, l = Math.hypot(q[0] - o[0], q[1] - o[1]), nx = -(q[1] - o[1]) / l, ny = (q[0] - o[0]) / l; d += `M${r1(x - nx * 14)} ${r1(y - ny * 14)}L${r1(x + nx * 14)} ${r1(y + ny * 14)}`; } g.f(d, null, root, 1.8); }
    for (const p of side) { g.f(Q(p), null, re, 13); } g.f('M330 616C332 700 338 800 346 890C356 800 366 700 372 616Z', root, re, 4); for (const p of side) g.f(Q(p), null, root, 8); g.f('M334 640C336 700 340 790 346 868C354 790 362 700 368 640Z', root); g.e(346, 886, 5, 8, 0, '#c99a4d', re, 2);
    /* pędy */
    const br = Q([[356, 330], [410, 292], [462, 254], [492, 206]]), fr = Q([[344, 372], [300, 340], [250, 328], [214, 342]]), stem = 'M334 632C340 520 340 420 338 330C337 260 336 200 340 128L352 128C354 200 356 260 360 330C366 420 368 520 372 632Z';
    const twig = (d, w) => { g.f(d, null, GR, w + 6); g.f(d, null, ST, w); };
    const leaf = (x, y, a, l, w, fl = 1) => g.at(x, y, a, 1, () => { const p = l * .2; twig(`M0 0Q${p * .5} ${-4 * fl} ${p} 0`, 6); const B = `M${p} 0C${p + l * .12} ${-w * .75} ${p + l * .5} ${-w * .72} ${l + p} ${4 * fl}C${p + l * .55} ${w * .72} ${p + l * .15} ${w * .7} ${p} 0Z`; g.f(B, g.lin(0, -w * .6, 0, w * .6, fl > 0 ? '#8fd062' : '#5fae42', fl > 0 ? '#5fae42' : '#8fd062'), GR, 4); let v = `M${p} 0Q${p + l * .5} ${-2 * fl} ${p + l * .94} ${3 * fl}`; for (let i = 1; i < 6; i++) { const X = p + l * (.06 + i * .135), h = w * (.42 - Math.abs(i - 2) * .1); v += `M${r1(X)} 0q${r1(l * .05)} ${r1(-h * .6)} ${r1(l * .12)} ${r1(-h)}M${r1(X)} 0q${r1(l * .05)} ${r1(h * .6)} ${r1(l * .12)} ${r1(h)}`; } g.f(v, null, '#e2f7c4', 3); });
    twig(br, 10); twig(fr, 9);
    leaf(364, 566, -.32, 196, 118); leaf(336, 588, Math.PI + .26, 190, 112, -1); leaf(360, 408, -.12, 186, 108); leaf(338, 318, Math.PI + .34, 172, 104, -1); leaf(432, 276, .28, 128, 72);
    g.f(stem, g.lin(334, 0, 372, 0, '#7cbd55', '#4a8a31'), GR, 4);
    /* pąk kątowy w kącie liścia, pąk wierzchołkowy na szczycie */
    g.f('M366 402C366 384 376 372 388 368C392 382 386 398 372 408Z', '#b9e08a', GR, 3.5); leaf(347, 176, -.95, 92, 44); leaf(343, 196, Math.PI + .95, 92, 44, -1);
    g.f('M346 140C318 118 322 76 346 50C370 76 374 118 346 140Z', g.lin(322, 0, 370, 0, '#c4e894', '#7fbf55'), GR, 4); g.f('M346 138C340 112 341 84 346 56M331 122C330 104 334 88 341 74M361 122C362 104 358 88 351 74', null, GR, 2.5);
    /* owoc na szypułce */
    g.at(0, -104, 0, 1, () => { g.f(O([[196, 456], [168, 462], [146, 492], [148, 530], [176, 556], [212, 558], [244, 536], [252, 498], [236, 466]]), g.rad(200, 508, 58, '#ff9a80', '#d13a28'), '#7d1a10', 4); g.f('M176 478q-12 10-14 26', null, '#ffd9cd', 6); g.f('M212 450C196 444 184 448 172 462C186 462 194 464 200 470C202 478 204 484 208 490C212 482 216 476 220 470C230 466 238 466 250 470C242 454 228 446 212 450Z', '#6fb04a', GR, 3.5); });
    /* kwiat: działki kielicha, płatki korony, pręciki, słupek */
    g.at(520, 146, .1, 1, () => {
      for (let i = 0; i < 5; i++) g.at(0, 0, i * TAU / 5 + TAU / 10 - Math.PI / 2, 1, () => g.f('M30-14C58-22 82-10 98 0C82 10 58 22 30 14Z', '#7cbb52', GR, 3.5));
      for (let i = 0; i < 5; i++) g.at(0, 0, i * TAU / 5 - Math.PI / 2, 1, () => { g.f('M14-10C28-52 78-54 98-22C104-8 104 8 98 22C78 54 28 52 14 10Z', g.lin(14, 0, 100, 0, '#fff3c4', '#ffc9de', '#f58ab4'), '#a02a62', 4); g.f('M34 0H78M36-12Q56-22 74-24M36 12Q56 22 74 24', null, '#d4588f', 2); });
      for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + .3, r = 44, x = Math.cos(a) * r, y = Math.sin(a) * r; g.f(`M${r1(x * .4)} ${r1(y * .4)}L${r1(x)} ${r1(y)}`, null, '#8c7a1c', 3); g.e(x, y, 8, 5, a + 1.57, '#ffcf33', '#8a5a00', 2.5); }
      g.e(0, 0, 17, 17, 0, g.rad(0, 0, 17, '#d8f0a0', '#7fb23c'), GR, 3.5); g.f('M0 0L0-6M0 0L5 4M0 0L-5 4', null, GR, 3.5);
    });
  };

  const RED = '#d2322d', RD = '#7e1410', BLU = '#3f6fd0', BD = '#173a86';
  /* ================= sylwetka: głowa z profilu, tułów z przodu ================= */
  const skin = dark => dark ? { f: '#454e56', e: '#c3ccd3', in: '#5a646d' } : { f: '#ece6dc', e: '#7d766b', in: '#d9d0c2' };
  const bust = (g, dark, H) => {
    const s = skin(dark), { c } = g, d = 'M372 18C318 18 280 48 270 92C266 110 268 122 262 136C254 152 238 164 234 174C232 182 240 186 252 187C254 192 248 197 246 203C245 208 250 210 253 213C248 216 246 222 248 228C250 234 256 236 255 244C252 262 258 280 284 284C304 286 318 288 324 302C330 324 328 350 312 366C286 388 216 396 164 414C116 432 98 470 92 520C82 610 74 720 66 1100H674C666 720 658 610 648 520C642 470 622 432 574 414C528 398 474 388 452 366C438 350 438 318 446 292C458 264 492 226 494 160C496 72 444 18 372 18Z';
    c.save(); c.beginPath(); c.rect(0, 0, 740, H); c.clip(); g.f(d, s.f, s.e, 5); g.f(`M166 566C164 640 176 740 172 820C166 880 150 940 146 1100M574 566C576 640 564 740 568 820C574 880 590 940 594 1100`, null, s.e, 4); c.restore();
    /* ucho i oko – tylko zaznaczone */
    g.f('M404 142C410 122 436 124 436 148C436 168 420 172 416 188C410 194 402 188 404 178', null, s.e, 4); g.f('M284 112Q296 104 308 112', null, s.e, 4);
  };

  const breath = (c, dark) => {
    const g = kit(c); bust(g, dark, 730); const E = '#8f3a3a';
    /* jama nosowa z małżowinami, gardło, jama ustna */
    const air = '#cfe9f5', aE = '#2c6f8f';
    g.f('M262 222C284 214 312 214 338 220L346 236C324 240 292 240 268 236Z', '#f6cfc6', E, 3); g.f('M270 238C286 224 318 222 340 240C346 254 344 268 338 276C316 272 288 262 270 238Z', '#e58a84', E, 3);
    g.f('M246 180C258 156 276 134 300 130C330 128 356 140 366 162C376 190 376 226 372 262C371 280 368 292 366 300L344 298C346 280 350 262 348 240C346 218 340 206 326 202C300 198 270 200 246 180Z', air, aE, 4); g.f('M282 152C300 146 322 150 332 160M272 168C294 162 320 166 334 176M266 183C290 180 316 182 330 190', null, '#d9736d', 7);
    /* nagłośnia i krtań */
    g.f('M340 300C330 288 326 274 332 262C342 270 348 284 350 298Z', '#ffd27d', '#8a5a00', 3.5);
    /* przepona */
    const dia = 'M150 690C176 628 262 604 330 634C350 642 384 642 406 640C470 612 560 636 590 690C520 656 452 668 370 682C290 668 222 656 150 690Z';
    /* płuca: prawe z trzema płatami, lewe z dwoma i wcięciem sercowym */
    const RL = 'M322 400C290 372 252 396 226 440C196 492 174 570 172 640C206 616 280 594 334 622C344 560 346 460 322 400Z', LL = 'M410 400C442 372 482 396 508 440C540 494 562 572 566 642C532 618 492 604 448 616C440 596 420 584 412 560C404 530 408 460 410 400Z', lung = x => g.lin(x, 390, x, 650, '#ffb9b4', '#e98783');
    g.f(RL, lung(260), E, 5); g.f(LL, lung(480), E, 5); g.f('M198 508C246 502 300 484 340 484M190 540C236 552 284 580 312 616M412 508C452 530 510 562 548 594', null, E, 4);
    /* tchawica i oskrzela */
    const T = 'M364 352V462', B = Q([[364, 456], [346, 478], [318, 494], [286, 510]]) + Q([[364, 456], [386, 480], [420, 500], [456, 516]]), b2 = Q([[318, 494], [290, 474], [266, 456]]) + Q([[290, 508], [262, 536], [232, 562]]) + Q([[290, 508], [288, 546], [286, 586]]) + Q([[290, 508], [252, 508], [224, 512]]) + Q([[440, 508], [456, 474], [470, 448]]) + Q([[456, 516], [488, 540], [518, 572]]) + Q([[456, 516], [462, 552], [464, 586]]), b3 = 'M266 456L244 454M266 456L262 432M232 562L208 566M232 562L224 590M286 586L270 604M286 586L302 602M224 512L204 498M470 448L460 424M470 448L494 446M518 572L540 580M518 572L516 600M464 586L450 602M464 586L482 602M488 540L512 532M262 536L248 520';
    const wall = '#f7f2e2', we = '#5b6b3a'; g.f(b3, null, we, 7); g.f(b3, null, wall, 3); g.f(b2, null, we, 13); g.f(b2, null, wall, 8); g.f(T, null, we, 40); g.f(B, null, we, 24); g.f(T, null, wall, 33); g.f(B, null, wall, 17); g.f(b2, null, wall, 8);
    let rings = ''; for (let y = 366; y < 456; y += 14) rings += `M350 ${y}q14 8 28 0`; g.f(rings, null, '#7f9455', 5);
    g.f('M334 300H386C392 316 390 340 382 358H346C334 342 328 318 334 300Z', '#ffd890', '#8a5a00', 4); g.f('M338 318H386M342 338H384M360 302V316', null, '#8a5a00', 3);
    g.f(dia, '#c9685d', '#7b2a22', 4); g.f('M196 652q40-14 90-10M446 648q50-12 96 6', null, '#e9a49b', 4);
    /* powiększenie: pęcherzyki płucne oplecione naczyniami włosowatymi */
    const X = 790, Y = 560, R = 160; c.setLineDash([10, 9]); g.f(`M544 574L${X - 110} ${Y - 116}M544 586L${X - 104} ${Y + 122}`, null, dark ? '#e8edf0' : '#44505a', 3); g.e(540, 580, 14, 14, 0, null, dark ? '#e8edf0' : '#44505a', 3); c.setLineDash([]); g.e(X, Y, R, R, 0, dark ? '#2b3238' : '#ffffff', dark ? '#e8edf0' : '#44505a', 5);
    c.save(); c.beginPath(); c.arc(X, Y, R - 3, 0, TAU); c.clip(); const tb = Q([[632, 400], [676, 440], [716, 486], [748, 530]]), A = [[738, 596, 42], [760, 648, 41], [818, 662, 43], [862, 620, 44], [862, 560, 43], [812, 516, 40], [806, 588, 50]]; g.f(tb, null, we, 50);
    for (const [x, y, r] of A) g.e(x, y, r, r, 0, null, E, 8); g.f(tb, null, wall, 40); for (const [x, y, r] of A) g.e(x, y, r, r, 0, g.rad(x, y, r, '#fff3f1', '#f6a8a1')); g.f(tb, null, wall, 30); for (const [x, y, r] of A) { c.beginPath(); c.arc(x, y, r - 2, .7, 2.6); c.strokeStyle = '#d9736d'; c.lineWidth = 2.5; c.stroke(); }
    /* żyłka i tętniczka po obu stronach siatki naczyń włosowatych */
    g.f(Q([[806, 548], [846, 580], [840, 626], [796, 640], [764, 616], [770, 572], [806, 548]]) + Q([[846, 580], [884, 588], [898, 560]]) + Q([[840, 626], [872, 646], [880, 640]]) + Q([[796, 640], [792, 676], [776, 684]]) + Q([[764, 616], [726, 618]]) + Q([[770, 572], [736, 568]]) + Q([[846, 580], [848, 536]]) + Q([[806, 588], [770, 572]]) + Q([[806, 588], [840, 626]]) + Q([[806, 588], [806, 548]]), null, '#8a4aa0', 5.5);
    g.f(Q([[950, 470], [916, 486], [880, 500], [848, 536]]), null, BLU, 12); g.f(Q([[776, 684], [830, 716], [880, 696], [950, 690]]), null, RED, 12); g.f(Q([[880, 640], [884, 672], [880, 696]]), null, RED, 7); c.restore(); g.e(X, Y, R, R, 0, null, dark ? '#e8edf0' : '#44505a', 5);
  };

  const digest = (c, dark) => {
    const g = kit(c); bust(g, dark, 1080); const E = '#7d2f2a';
    /* jama ustna, zęby, język, ślinianki, gardło, przełyk */
    const eso = Q([[354, 214], [368, 250], [374, 320], [378, 440], [380, 560], [394, 612], [424, 634]]); g.f(eso, null, E, 30); g.f(eso, null, '#f3a79b', 23); g.f(eso, null, '#fbd3c9', 7);
    g.f('M254 213C274 196 320 194 356 208L366 236C346 250 300 252 276 246C260 240 256 226 254 213Z', '#f9d3ca', E, 4); g.f('M276 246C282 222 322 214 352 234C356 246 348 258 334 260C310 262 288 258 276 246Z', '#e2736d', E, 3.5);
    c.fillStyle = '#ffffff'; c.strokeStyle = '#6b5f52'; c.lineWidth = 2; for (let i = 0; i < 5; i++) for (const y of [203, 226]) { c.beginPath(); c.roundRect(263 + i * 11 + (y > 210 ? 1 : 0), y - (y < 210 ? i * 1 : -i * .5), 10, 13, 3); c.fill(); c.stroke(); }
    for (const [x, y, a, b, r] of [[398, 214, 17, 26, .1], [322, 276, 21, 10, .1], [296, 266, 17, 7, .2]]) { g.e(x, y, a, b, r, '#ffcf8f', '#8a5200', 3.5); } g.f('M390 206q8 6 14 2M390 220q8 6 14 2M312 276h18', null, '#8a5200', 2.5); g.f('M384 206Q352 192 322 196', null, '#8a5200', 3);
    /* jelito grube: kątnica, okrężnica, esica, odbytnica */
    const colon = [[232, 962], [226, 924], [224, 880], [226, 836], [236, 806], [270, 800], [320, 812], [372, 820], [424, 808], [472, 788], [508, 786], [520, 816], [522, 860], [518, 908], [504, 940], [468, 950], [440, 936], [412, 938], [392, 962], [376, 986]], CP = curve(colon, false), cE = '#7a3d14', cF = '#e2a067', cL = '#f6cda2';
    const sm = () => { /* jelito cienkie: jedna ciągła, pozwijana rurka od dwunastnicy do kątnicy */ const p = [[372, 772], [410, 776], [466, 812], [482, 838], [446, 846], [396, 846], [340, 842], [286, 836], [262, 856], [290, 876], [342, 874], [400, 878], [456, 872], [486, 892], [452, 910], [398, 908], [340, 906], [286, 904], [264, 924], [296, 938], [340, 934], [372, 944], [352, 968], [306, 966], [262, 948], [240, 940]], d = Q(p); g.f(d, null, '#8d3140', 31); g.f(d, null, '#f29aa0', 24); g.f(d, null, '#fbc4c4', 8); };
    const rect = 'M376 978C370 996 370 1016 372 1040'; g.f(rect, null, cE, 44); g.f(rect, null, cF, 36);
    sm();
    g.f(CP, null, cE, 48); /* uwypuklenia okrężnicy */ const hz = []; for (let i = 0; i < colon.length - 1; i++) { const [a, b] = [colon[i], colon[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 30)); for (let k = 0; k < n; k++) hz.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } g.dots(hz, 25.5, cE); g.f(CP, null, cF, 38); g.dots(hz, 22, cF); g.f(CP, null, cL, 9); g.f(rect, null, cF, 36); g.f(rect, null, cL, 8);
    g.f('M236 976C240 996 256 1002 268 996', null, cE, 15); g.f('M236 976C240 996 256 1002 268 996', null, cF, 9);
    g.f('M356 1042Q372 1050 388 1042', null, cE, 7);
    /* dwunastnica i trzustka */
    const duo = Q([[352, 700], [318, 696], [296, 716], [292, 750], [306, 780], [338, 786], [372, 774]]); g.f(duo, null, '#8d3140', 33); g.f(duo, null, '#f29aa0', 26); g.f(duo, null, '#fbc4c4', 8);
    g.f(O([[316, 734], [346, 722], [400, 736], [456, 722], [506, 700], [520, 712], [496, 740], [440, 762], [380, 770], [326, 766]]), '#ffd36b', '#8a5a00', 4); g.f('M500 716C450 738 390 752 326 750M470 730l-6-12M430 743l-4-14M392 750l0-14M446 740l6 10M408 749l5 10', null, '#8a5a00', 3);
    /* żołądek */
    const st = 'M412 616C424 604 440 612 446 600C458 566 500 560 526 590C552 624 548 684 516 718C482 750 430 752 392 730C376 722 366 716 350 716L348 684C372 682 396 690 416 684C438 676 440 654 432 640Z'; g.f(st, g.rad(490, 650, 120, '#ffc0b2', '#e67b70'), E, 5); g.f('M500 588C526 612 524 668 498 696M478 598C500 622 500 660 476 688M390 712C420 722 450 718 474 706M349 700h4', null, '#b94c45', 4);
    /* wątroba, pęcherzyk żółciowy z przewodem */
    g.f('M300 690C302 706 306 724 306 742', null, '#3f6b1e', 7); g.f('M286 672C272 684 262 712 272 726C286 734 300 716 302 694Z', '#8cc152', '#3a5f16', 4);
    g.f('M172 676C160 622 184 576 246 562C318 548 400 566 452 590C458 602 446 612 428 616C402 622 384 640 352 650C300 664 268 690 222 712C194 722 178 704 172 676Z', g.lin(200, 560, 330, 700, '#b8543f', '#83301f'), '#4b160c', 5); g.f('M358 566C366 592 364 622 352 648', null, '#4b160c', 4); g.f('M196 640C200 610 220 592 252 584', null, '#dc8d79', 6);
  };

  /* ================= układ krwionośny ================= */
  const blood = (c, dark) => {
    const g = kit(c), s = skin(dark), cx = 170, m = p => p.map(([x, y]) => [x, y]).concat(p.slice().reverse().map(([x, y]) => [2 * cx - x, y]));
    /* sylwetka z przodu, symetryczna */
    const half = 'M170 16C194 16 208 36 207 62C206 82 198 98 190 106C188 118 190 128 198 134C216 142 240 144 252 158C264 174 264 200 268 232C274 280 286 330 294 380C300 396 304 412 300 432C298 446 288 448 284 436C280 424 276 408 270 392C258 342 246 300 238 250C236 290 234 320 236 350C242 400 244 440 238 500C234 540 234 560 232 600C230 650 224 700 220 744C224 758 240 770 238 780C222 786 200 784 194 776C192 720 194 680 192 620C190 560 182 500 172 442L170 440';
    g.f(new Path2D(half + 'Z'), s.f); c.save(); c.translate(2 * cx, 0); c.scale(-1, 1); g.f(new Path2D(half + 'Z'), s.f); c.restore(); g.f(half, null, s.e, 4); c.save(); c.translate(2 * cx, 0); c.scale(-1, 1); g.f(half, null, s.e, 4); c.restore(); g.c.fillStyle = s.f; g.c.fillRect(166, 20, 8, 416);
    /* naczynia: tętnice i żyły biegną obok siebie, na końcach łączą je naczynia włosowate */
    const mir = p => p.map(([x, y]) => [2 * cx - x, y]);
    const arm = [[176, 214], [200, 168], [236, 178], [248, 236], [266, 312], [284, 384], [289, 416]], armV = [[166, 206], [202, 158], [246, 172], [257, 236], [275, 312], [291, 382], [294, 412]], leg = [[172, 400], [190, 430], [204, 500], [208, 580], [210, 660], [210, 738]], legV = [[166, 402], [200, 434], [216, 500], [219, 580], [220, 660], [218, 738]], neck = [[176, 200], [184, 150], [186, 110], [184, 70]], neckV = [[164, 196], [194, 148], [196, 110], [194, 72]];
    const A = Q([[178, 226], [176, 180], [186, 176], [190, 196], [184, 250], [178, 320], [174, 400]]) + Q(arm) + Q([[176, 214], ...mir(arm).slice(1)]) + Q(leg) + Q([[174, 400], ...mir(leg).slice(1)]) + Q(neck) + Q([[172, 196], ...mir(neck).slice(1)]), V = Q([[164, 170], [162, 240], [164, 320], [164, 402]]) + Q(armV) + Q([[164, 190], ...mir(armV).slice(1)]) + Q(legV) + Q([[164, 402], ...mir(legV).slice(1)]) + Q(neckV) + Q([[160, 190], ...mir(neckV).slice(1)]);
    g.f(V, null, dark ? '#0d2350' : '#fff', 9); g.f(V, null, dark ? '#7ea6ff' : BLU, 6); g.f(A, null, dark ? '#3d0b09' : '#fff', 9); g.f(A, null, dark ? '#ff7a70' : RED, 6);
    const cap = (x, y, w, h) => { let d = ''; for (let i = 0; i < 4; i++) d += `M${x - w} ${r1(y - h + i * h * .66)}Q${x} ${r1(y - h + i * h * .66 + (i % 2 ? 8 : -8))} ${x + w} ${r1(y - h + i * h * .66)}`; for (let i = 0; i < 3; i++) d += `M${r1(x - w * .6 + i * w * .6)} ${y - h}Q${r1(x - w * .6 + i * w * .6 + 5)} ${y} ${r1(x - w * .6 + i * w * .6)} ${y + h}`; g.f(d, null, dark ? '#d9a5ff' : '#8a3fb0', 2.6); };
    cap(170, 50, 25, 18); cap(214, 756, 10, 14); cap(126, 756, 10, 14); cap(292, 424, 7, 12); cap(48, 424, 7, 12); cap(170, 350, 30, 16);
    /* serce na swoim miejscu: koniuszek w lewą stronę ciała */
    g.f('M158 214C158 200 172 196 180 204C194 196 210 208 206 226C204 244 196 256 190 262C174 252 158 236 158 214Z', '#e0564c', RD, 4);
    /* powiększenie */
    const L = dark ? '#e8edf0' : '#44505a'; g.e(182, 230, 42, 42, 0, null, L, 4); c.setLineDash([10, 9]); g.f('M220 212L262 194M220 248L262 266', null, L, 3); c.setLineDash([]);

    /* serce w przekroju: stoi przodem do nas, więc jego prawa strona jest po lewej stronie obrazka */
    c.save(); c.translate(100, 0); const mus = g.lin(560, 320, 900, 760, '#e8877a', '#b8463c');
    /* tył: aorta zstępująca, żyły płucne prawe i prawa tętnica płucna */
    g.tube(Q([[838, 172], [856, 220], [858, 330], [820, 500], [740, 690], [716, 740], [716, 806]]), 60, RD, '#f0a79d', RED, .7); g.tube('M506 398H600M506 446H600', 26, RD, '#f0a79d', RED); g.tube(Q([[800, 262], [720, 270], [620, 282], [506, 300]]), 40, BD, '#b7caf3', BLU);
    
    /* żyły główne */
    g.tube('M606 96C606 200 606 280 610 380', 52, BD, '#b7caf3', BLU); g.tube('M622 800C622 700 616 600 612 470', 54, BD, '#b7caf3', BLU);
    /* mięsień sercowy */
    const body = O([[556, 408], [570, 350], [630, 326], [700, 330], [780, 316], [862, 330], [908, 390], [916, 480], [914, 580], [890, 680], [838, 752], [790, 758], [720, 716], [640, 646], [580, 570], [556, 490]]); g.f(body, mus, '#6d1511', 6);
    /* lewa strona serca: przedsionek, komora, aorta */
    const LA = O([[800, 372], [850, 362], [886, 392], [886, 436], [850, 460], [806, 456], [786, 418]]), LV = O([[786, 500], [830, 486], [862, 504], [868, 580], [850, 660], [822, 706], [800, 690], [786, 620], [770, 550]]), mv = 'M826 440V510', out = Q([[800, 560], [772, 500], [728, 452], [698, 400], [688, 330]]), arch = Q([[688, 340], [682, 270], [688, 200], [730, 150], [796, 146], [838, 172], [856, 220]]);
    const pvn = 'M850 398H980M850 448H980', hd = Q([[694, 178], [684, 130], [680, 78]]) + Q([[740, 150], [742, 112], [744, 70]]) + Q([[796, 150], [808, 112], [816, 74]]);
    g.f(pvn, null, RD, 33); g.f(pvn, null, '#f0a79d', 28); g.f(hd, null, RD, 33); g.f(arch, null, RD, 65); g.f(out, null, RD, 65); g.f(hd, null, '#f0a79d', 28); g.f(arch, null, '#f0a79d', 60); g.f(out, null, '#f0a79d', 60); for (const d of [LA, LV]) g.f(d, null, RD, 9); g.f(mv, null, RD, 47); g.f(hd, null, RED, 17); g.f(arch, null, RED, 42); g.f(out, null, RED, 42); g.f(mv, null, RED, 40); for (const d of [LA, LV]) g.f(d, RED); g.f(pvn, null, RED, 17);
    /* prawa strona serca: przedsionek, komora, pień płucny */
    const RA = O([[566, 420], [582, 362], [636, 350], [676, 390], [674, 446], [650, 478], [602, 482], [574, 460]]), RV = O([[590, 536], [640, 516], [704, 518], [738, 566], [764, 640], [782, 712], [742, 696], [672, 640], [616, 582]]), tv = 'M628 460V545', pt = Q([[690, 566], [716, 500], [752, 430], [776, 360], [786, 290]]), pl = 'M790 270L719 272', pb = Q([[786, 296], [810, 262], [860, 258], [968, 286]]);
    c.lineCap = 'butt'; g.f(pl, null, BD, 45); g.f(pl, null, '#b7caf3', 40); c.lineCap = 'round'; g.f(pb, null, BD, 51); g.f(pt, null, BD, 65); for (const d of [RA, RV]) g.f(d, null, BD, 9); g.f(tv, null, BD, 69); g.f(pb, null, '#b7caf3', 45); g.f(pt, null, '#b7caf3', 59); g.f(pb, null, BLU, 30); g.f(pt, null, BLU, 42); c.lineCap = 'butt'; g.f(pl, null, BLU, 26); c.lineCap = 'round'; g.f(tv, null, BLU, 61); for (const d of [RA, RV]) g.f(d, BLU); c.lineCap = 'butt'; g.f('M607 310L610 400M613 440V500', null, BLU, 32); c.lineCap = 'round';
    /* zastawki */
    const val = '#fff6d8', ve = '#4a3200'; const flap = d => { g.f(d, null, ve, 9); g.f(d, null, val, 5); };
    flap('M598 494Q614 512 624 532M658 494Q642 512 632 532'); flap('M804 470Q818 484 823 502M848 470Q834 484 829 502'); flap('M736 420Q750 424 758 410M780 428Q768 428 760 414'); flap('M690 424Q704 426 710 412M728 402Q718 412 712 412');
    /* kierunek przepływu krwi */
    const arr = (x0, y0, x1, y1) => { const a = Math.atan2(y1 - y0, x1 - x0), q = 13; g.f(`M${x0} ${y0}L${x1} ${y1}M${r1(x1 - q * Math.cos(a - .6))} ${r1(y1 - q * Math.sin(a - .6))}L${x1} ${y1}L${r1(x1 - q * Math.cos(a + .6))} ${r1(y1 - q * Math.sin(a + .6))}`, null, '#fff', 5); };
    arr(606, 130, 606, 180); arr(622, 780, 621, 730); arr(660, 576, 690, 610); arr(776, 366, 784, 322); arr(890, 262, 936, 274); arr(560, 292, 524, 297); arr(960, 398, 916, 398); arr(960, 448, 916, 448); arr(824, 540, 822, 600); arr(685, 300, 684, 250); arr(836, 170, 853, 214); arr(716, 740, 716, 786); c.restore();
  };

  /* ================= podpisy ================= */
  const ART = {
    zwierzeca: { name: 'Komórka zwierzęca|Animal cell', w: 900, h: 720, draw: animal, labels: [
      { k: 'blona', t: 'błona komórkowa|cell membrane', x: 63, y: 392, lv: 'basic mid adv', side: 'l' },
      { k: 'cyto', t: 'cytoplazma|cytoplasm', x: 604, y: 506, lv: 'basic mid adv', side: 'r' },
      { k: 'jadro', t: 'jądro komórkowe|cell nucleus', x: 296, y: 300, lv: 'basic mid adv', side: 'l' },
      { k: 'jaderko', t: 'jąderko|nucleolus', x: 394, y: 346, lv: 'mid adv', side: 'l' },
      { k: 'otoczka', t: 'otoczka jądrowa|nuclear envelope', x: 256, y: 372, lv: 'adv', side: 'l' },
      { k: 'chromatyna', t: 'chromatyna|chromatin', x: 312, y: 262, lv: 'adv', side: 'l' },
      { k: 'mito', t: 'mitochondrium|mitochondrion', x: 770, y: 548, lv: 'basic mid adv', side: 'r' },
      { k: 'er', t: 'siateczka śródplazmatyczna|endoplasmic reticulum', x: 590, y: 300, lv: 'mid', side: 'r' },
      { k: 'rer', t: 'siateczka śródplazmatyczna szorstka|rough endoplasmic reticulum', x: 590, y: 300, lv: 'adv', side: 'r' },
      { k: 'ser', t: 'siateczka śródplazmatyczna gładka|smooth endoplasmic reticulum', x: 764, y: 234, lv: 'adv', side: 'r' },
      { k: 'golgi', t: 'aparat Golgiego|Golgi apparatus', x: 764, y: 392, lv: 'mid adv', side: 'r' },
      { k: 'rybosomy', t: 'rybosomy|ribosomes', x: 704, y: 108, lv: 'mid adv', side: 'r' },
      { k: 'lizosom', t: 'lizosom|lysosome', x: 290, y: 582, lv: 'mid adv', side: 'l' },
      { k: 'centriole', t: 'centriole|centrioles', x: 492, y: 112, lv: 'mid adv', side: 'r' },
      { k: 'wodniczka', t: 'wodniczka|small vacuole', x: 232, y: 598, lv: 'basic mid adv', side: 'l' },
      { k: 'peroksysom', t: 'peroksysom|peroxisome', x: 126, y: 322, lv: 'adv', side: 'l' }
    ] },
    roslinna: { name: 'Komórka roślinna|Plant cell', w: 900, h: 720, draw: plant, labels: [
      { k: 'sciana', t: 'ściana komórkowa|cell wall', x: 48, y: 196, lv: 'basic mid adv', side: 'l' },
      { k: 'blona', t: 'błona komórkowa|cell membrane', x: 70, y: 352, lv: 'basic mid adv', side: 'l' },
      { k: 'cyto', t: 'cytoplazma|cytoplasm', x: 752, y: 496, lv: 'basic mid adv', side: 'r' },
      { k: 'jadro', t: 'jądro komórkowe|cell nucleus', x: 150, y: 420, lv: 'basic mid adv', side: 'l' },
      { k: 'jaderko', t: 'jąderko|nucleolus', x: 222, y: 448, lv: 'mid adv', side: 'l' },
      { k: 'otoczka', t: 'otoczka jądrowa|nuclear envelope', x: 124, y: 480, lv: 'adv', side: 'l' },
      { k: 'chloroplast', t: 'chloroplast|chloroplast', x: 792, y: 204, lv: 'basic mid adv', side: 'r' },
      { k: 'skrobia', t: 'ziarno skrobi|starch grain', x: 222, y: 152, lv: 'adv', side: 'l' },
      { k: 'wakuola', t: 'wakuola|vacuole', x: 640, y: 350, lv: 'basic mid adv', side: 'r' },
      { k: 'tonoplast', t: 'tonoplast|tonoplast', x: 742, y: 268, lv: 'adv', side: 'r' },
      { k: 'mito', t: 'mitochondrium|mitochondrion', x: 804, y: 424, lv: 'basic mid adv', side: 'r' },
      { k: 'er', t: 'siateczka śródplazmatyczna|endoplasmic reticulum', x: 232, y: 302, lv: 'mid', side: 'l' },
      { k: 'rer', t: 'siateczka śródplazmatyczna szorstka|rough endoplasmic reticulum', x: 232, y: 302, lv: 'adv', side: 'l' },
      { k: 'ser', t: 'siateczka śródplazmatyczna gładka|smooth endoplasmic reticulum', x: 278, y: 226, lv: 'adv', side: 'l' },
      { k: 'golgi', t: 'aparat Golgiego|Golgi apparatus', x: 98, y: 252, lv: 'mid adv', side: 'l' },
      { k: 'rybosomy', t: 'rybosomy|ribosomes', x: 752, y: 126, lv: 'mid adv', side: 'r' },
      { k: 'peroksysom', t: 'peroksysom|peroxisome', x: 240, y: 568, lv: 'adv', side: 'l' },
      { k: 'plazmodesma', t: 'plazmodesma|plasmodesma', x: 849, y: 345, lv: 'adv', side: 'r' }
    ] },
    roslina: { name: 'Budowa rośliny|Parts of a plant', w: 700, h: 930, draw: flora, labels: [
      { k: 'kwiat', t: 'kwiat|flower', x: 596, y: 150, lv: 'basic mid', side: 'r' },
      { k: 'lisc', t: 'liść|leaf', x: 520, y: 392, lv: 'basic', side: 'r' },
      { k: 'owoc', t: 'owoc|fruit', x: 156, y: 404, lv: 'basic mid adv', side: 'l' },
      { k: 'lodyga', t: 'łodyga|stem', x: 343, y: 232, lv: 'basic mid adv', side: 'l' },
      { k: 'korzen', t: 'korzeń|root', x: 356, y: 770, lv: 'basic', side: 'r' },
      { k: 'pak', t: 'pąk wierzchołkowy|terminal bud', x: 328, y: 96, lv: 'mid adv', side: 'l' },
      { k: 'blaszka', t: 'blaszka liściowa|leaf blade', x: 530, y: 396, lv: 'mid adv', side: 'r' },
      { k: 'ogonek', t: 'ogonek liściowy|petiole (leaf stalk)', x: 384, y: 558, lv: 'mid adv', side: 'r' },
      { k: 'nerw', t: 'nerw liścia|leaf vein', x: 488, y: 526, lv: 'adv', side: 'r' },
      { k: 'glowny', t: 'korzeń główny|main (tap) root', x: 350, y: 800, lv: 'mid adv', side: 'l' },
      { k: 'boczny', t: 'korzeń boczny|lateral root', x: 446, y: 710, lv: 'mid adv', side: 'r' },
      { k: 'wlosniki', t: 'włośniki|root hairs', x: 520, y: 758, lv: 'mid adv', side: 'r' },
      { k: 'wezel', t: 'węzeł|node', x: 342, y: 410, lv: 'adv', side: 'l' },
      { k: 'miedzywezle', t: 'międzywęźle|internode', x: 342, y: 500, lv: 'adv', side: 'l' },
      { k: 'katowy', t: 'pąk kątowy (boczny)|axillary (lateral) bud', x: 386, y: 384, lv: 'adv', side: 'r' },
      { k: 'czapeczka', t: 'czapeczka korzeniowa|root cap', x: 345, y: 888, lv: 'adv', side: 'l' },
      { k: 'platek', t: 'płatek korony|petal', x: 606, y: 178, lv: 'adv', side: 'r' },
      { k: 'dzialka', t: 'działka kielicha|sepal', x: 583, y: 76, lv: 'adv', side: 'r' },
      { k: 'precik', t: 'pręcik|stamen', x: 562, y: 138, lv: 'adv', side: 'r' },
      { k: 'slupek', t: 'słupek|pistil', x: 524, y: 150, lv: 'adv', side: 'r' }
    ] },
    krwionosny: { name: 'Układ krwionośny|Circulatory system', w: 1100, h: 820, mid: 440, draw: blood, labels: [
      { k: 'naczynia', t: 'naczynia włosowate|capillaries', x: 126, y: 752, lv: 'basic mid adv', side: 'l' },
      { k: 'serce', t: 'serce|heart', x: 166, y: 226, lv: 'basic mid adv', side: 'l' },
      { k: 'tetnica', t: 'tętnica|artery', x: 133, y: 540, lv: 'basic mid', side: 'l' },
      { k: 'zyla', t: 'żyła|vein', x: 122, y: 470, lv: 'basic mid', side: 'l' },
      { k: 'szyjna', t: 'tętnica szyjna|carotid artery', x: 154, y: 112, lv: 'adv', side: 'l' },
      { k: 'zszyjna', t: 'żyła szyjna|jugular vein', x: 144, y: 140, lv: 'adv', side: 'l' },
      { k: 'udowa', t: 'tętnica udowa|femoral artery', x: 135, y: 500, lv: 'adv', side: 'l' },
      { k: 'aorta', t: 'aorta|aorta', x: 868, y: 160, lv: 'basic mid adv', side: 'r' },
      { k: 'gorna', t: 'żyła główna górna|superior vena cava', x: 690, y: 150, lv: 'mid adv', side: 'm' },
      { k: 'dolna', t: 'żyła główna dolna|inferior vena cava', x: 704, y: 758, lv: 'mid adv', side: 'm' },
      { k: 'pien', t: 'pień płucny|pulmonary trunk', x: 880, y: 330, lv: 'adv', side: 'r' },
      { k: 'plucna', t: 'tętnica płucna|pulmonary artery', x: 1030, y: 268, lv: 'mid adv', side: 'r' },
      { k: 'zplucne', t: 'żyły płucne|pulmonary veins', x: 1060, y: 424, lv: 'mid adv', side: 'r' },
      { k: 'pp', t: 'przedsionek prawy|right atrium', x: 682, y: 410, lv: 'basic mid adv', side: 'm' },
      { k: 'kp', t: 'komora prawa|right ventricle', x: 738, y: 572, lv: 'basic mid adv', side: 'm' },
      { k: 'pl', t: 'przedsionek lewy|left atrium', x: 970, y: 436, lv: 'basic mid adv', side: 'r' },
      { k: 'kl', t: 'komora lewa|left ventricle', x: 948, y: 610, lv: 'basic mid adv', side: 'r' },
      { k: 'trojdzielna', t: 'zastawka trójdzielna|tricuspid valve', x: 708, y: 512, lv: 'mid adv', side: 'm' },
      { k: 'dwudzielna', t: 'zastawka dwudzielna (mitralna)|bicuspid (mitral) valve', x: 938, y: 488, lv: 'mid adv', side: 'r' },
      { k: 'zaortalna', t: 'zastawka aortalna|aortic valve', x: 794, y: 424, lv: 'adv', side: 'm' },
      { k: 'zplucna', t: 'zastawka pnia płucnego|pulmonary valve', x: 870, y: 426, lv: 'adv', side: 'r' },
      { k: 'przegroda', t: 'przegroda międzykomorowa|interventricular septum', x: 872, y: 606, lv: 'adv', side: 'r' },
      { k: 'miesien', t: 'mięsień sercowy|heart muscle', x: 1000, y: 560, lv: 'adv', side: 'r' }
    ] },
    oddechowy: { name: 'Układ oddechowy|Respiratory system', w: 960, h: 740, draw: breath, labels: [
      { k: 'nosowa', t: 'jama nosowa|nasal cavity', x: 262, y: 180, lv: 'basic mid adv', side: 'l' },
      { k: 'gardlo', t: 'gardło|pharynx (throat)', x: 364, y: 236, lv: 'basic mid adv', side: 'r' },
      { k: 'naglosnia', t: 'nagłośnia|epiglottis', x: 332, y: 276, lv: 'mid adv', side: 'l' },
      { k: 'krtan', t: 'krtań|larynx', x: 338, y: 330, lv: 'basic mid adv', side: 'l' },
      { k: 'tchawica', t: 'tchawica|trachea', x: 366, y: 404, lv: 'basic mid adv', side: 'r' },
      { k: 'oskrzele', t: 'oskrzele|bronchus', x: 316, y: 494, lv: 'basic', side: 'l' },
      { k: 'oglowne', t: 'oskrzele główne|main bronchus', x: 330, y: 486, lv: 'mid adv', side: 'l' },
      { k: 'pluco', t: 'płuco|lung', x: 206, y: 560, lv: 'basic mid', side: 'l' },
      { k: 'plucop', t: 'płuco prawe (trzy płaty)|right lung (three lobes)', x: 206, y: 540, lv: 'adv', side: 'l' },
      { k: 'plucol', t: 'płuco lewe (dwa płaty)|left lung (two lobes)', x: 492, y: 436, lv: 'adv', side: 'r' },
      { k: 'oskrzelik', t: 'oskrzelik|bronchiole', x: 694, y: 462, lv: 'mid adv', side: 'r' },
      { k: 'pecherzyki', t: 'pęcherzyki płucne|alveoli', x: 830, y: 524, lv: 'basic mid adv', side: 'r' },
      { k: 'wlosowate', t: 'naczynia włosowate|capillaries', x: 846, y: 612, lv: 'mid adv', side: 'r' },
      { k: 'przepona', t: 'przepona|diaphragm', x: 188, y: 660, lv: 'basic mid adv', side: 'l' }
    ] },
    pokarmowy: { name: 'Układ pokarmowy|Digestive system', w: 740, h: 1080, draw: digest, labels: [
      { k: 'ustna', t: 'jama ustna|mouth cavity', x: 262, y: 222, lv: 'basic mid adv', side: 'l' },
      { k: 'zeby', t: 'zęby|teeth', x: 290, y: 207, lv: 'mid adv', side: 'l' },
      { k: 'jezyk', t: 'język|tongue', x: 306, y: 242, lv: 'mid adv', side: 'l' },
      { k: 'slinianka', t: 'ślinianka|salivary gland', x: 408, y: 214, lv: 'mid adv', side: 'r' },
      { k: 'gardlo', t: 'gardło|pharynx (throat)', x: 366, y: 240, lv: 'basic mid adv', side: 'r' },
      { k: 'przelyk', t: 'przełyk|oesophagus', x: 386, y: 440, lv: 'basic mid adv', side: 'r' },
      { k: 'watroba', t: 'wątroba|liver', x: 200, y: 640, lv: 'basic mid adv', side: 'l' },
      { k: 'zoladek', t: 'żołądek|stomach', x: 528, y: 650, lv: 'basic mid adv', side: 'r' },
      { k: 'pecherzyk', t: 'pęcherzyk żółciowy|gallbladder', x: 272, y: 704, lv: 'mid adv', side: 'l' },
      { k: 'trzustka', t: 'trzustka|pancreas', x: 498, y: 726, lv: 'basic mid adv', side: 'r' },
      { k: 'dwunastnica', t: 'dwunastnica|duodenum', x: 294, y: 752, lv: 'mid adv', side: 'l' },
      { k: 'cienkie', t: 'jelito cienkie|small intestine', x: 470, y: 876, lv: 'basic mid adv', side: 'r' },
      { k: 'grube', t: 'jelito grube|large intestine', x: 522, y: 850, lv: 'basic mid', side: 'r' },
      { k: 'wstepujaca', t: 'okrężnica wstępująca|ascending colon', x: 216, y: 880, lv: 'adv', side: 'l' },
      { k: 'poprzeczna', t: 'okrężnica poprzeczna|transverse colon', x: 440, y: 806, lv: 'adv', side: 'r' },
      { k: 'zstepujaca', t: 'okrężnica zstępująca|descending colon', x: 528, y: 850, lv: 'adv', side: 'r' },
      { k: 'esowata', t: 'okrężnica esowata (esica)|sigmoid colon', x: 470, y: 952, lv: 'adv', side: 'r' },
      { k: 'katnica', t: 'kątnica|caecum', x: 220, y: 950, lv: 'adv', side: 'l' },
      { k: 'wyrostek', t: 'wyrostek robaczkowy|appendix', x: 256, y: 1000, lv: 'mid adv', side: 'l' },
      { k: 'odbytnica', t: 'odbytnica|rectum', x: 380, y: 1012, lv: 'mid adv', side: 'r' },
      { k: 'odbyt', t: 'odbyt|anus', x: 366, y: 1044, lv: 'basic mid adv', side: 'l' }
    ] }
  };
  G.KapiRysunki = ART; if (G.KB && G.KB.podpisy) Object.assign(G.KB.podpisy.ART, ART);
})(typeof window !== 'undefined' ? window : globalThis);
