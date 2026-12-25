/* CappyBoard – mapy myśli i diagramy z automatycznym układem. Układ działa też w Node (testy). © 2026 CappySoft.pl, licencja MIT */
(function (G) {
  'use strict';
  const KB = G.KB, D = KB.dia = {}, clamp = KB.clamp, L = s => s.split('|')[KB.lang === 'en' ? 1 : 0];
  const PAL = ['blue', 'red', 'green', 'violet', 'orange', 'teal', 'pink'], pal = i => PAL[i % PAL.length], LH = 1.25;
  const str = (v, n = 600) => typeof v === 'string' ? v.slice(0, n) : '', arr = v => Array.isArray(v) ? v : [], obj = v => v && typeof v === 'object' ? v : {}, strs = (v, n) => arr(v).slice(0, n).map(s => str(s));
  D.KINDS = { mind: 'Mapa myśli|Mind map', tree: 'Hierarchia|Hierarchy', cause: 'Przyczyny i skutki|Cause and effect', cycle: 'Cykl|Cycle', venn: 'Diagram Venna|Venn diagram', table: 'Tabela|Table', steps: 'Kolejne etapy|Steps' };

  /* ---------- drzewo z wcięć ---------- */
  /* Każdy poziom to dwie spacje, tabulator albo myślnik na początku wiersza. Pierwszy wiersz to środek mapy. */
  D.parseTree = text => {
    const root = { t: '', k: [] }, st = [[-1, root]]; let first = true, n = 0;
    for (const line of String(text).split('\n')) { if (!line.trim() || ++n > 300) continue; if (first) { root.t = line.trim().replace(/^[-•*]+\s*/, ''); first = false; continue; } const q = /^([\s\-•*]*)(.*)$/.exec(line), dash = (q[1].match(/[-•*]/g) || []).length, sp = q[1].replace(/\t/g, '  ').replace(/[-•*]\s?/g, '').length, d = dash > 1 ? dash - 1 + Math.floor(sp / 2) : Math.floor(sp / 2), node = { t: q[2].trim(), k: [] }; while (st[st.length - 1][0] >= d) st.pop(); const p = st[st.length - 1][1]; p.k.push(node); st.push([Math.min(d, st.length + 20), node]); }
    return root;
  };
  /* Gałęzie pod środkiem mają w tekście wcięcie 0, więc środek i gałęzie stoją równo. */
  D.treeText = root => { const out = [root.t], go = (n, d) => { for (const k of n.k) { out.push('  '.repeat(d) + k.t); go(k, d + 1); } }; go(root, 0); return out.join('\n'); };

  /* ---------- czyszczenie danych ---------- */
  D.clean = (kind, data) => {
    const d = obj(data); let n = 0; const node = (v, dep) => { v = obj(v); n++; return { t: str(v.t, 400), k: dep > 12 ? [] : arr(v.k).slice(0, 60).filter(() => n < 300).map(k => node(k, dep + 1)) }; };
    if (kind === 'mind' || kind === 'tree') return node(d, 0);
    if (kind === 'cause') { const c = arr(d.cols).slice(0, 6).map(c => ({ h: str(obj(c).h, 200), items: strs(obj(c).items, 20) })); return { cols: c.length ? c : [{ h: '', items: [] }] }; }
    if (kind === 'cycle') return { title: str(d.title, 200), items: strs(d.items, 12) };
    if (kind === 'venn') { const s = strs(d.sets, 3); while (s.length < 2) s.push(''); const p = {}; for (const k of ['a', 'b', 'c', 'ab', 'ac', 'bc', 'abc']) p[k] = str(obj(d.parts)[k]); return { sets: s, parts: p }; }
    if (kind === 'table') { const head = strs(d.head, 8); if (!head.length) head.push(''); const rows = arr(d.rows).slice(0, 60).map(r => { r = strs(r, head.length); while (r.length < head.length) r.push(''); return r; }); return { title: str(d.title, 200), head, rows, first: d.first === true, minH: clamp(+d.minH || 0, 0, 600), w: clamp(+d.w || 1040, 300, 3000) }; }
    if (kind === 'steps') { const items = arr(d.items).slice(0, 24).map(q => ({ t: str(obj(q).t, 200), d: str(obj(q).d) })); return { title: str(d.title, 200), items, shown: d.shown == null ? null : clamp(Math.round(+d.shown) || 0, 0, items.length) }; }
    return {};
  };

  /* ---------- klocki układu ---------- */
  /* Prymitywy: box { x, y, w, h, c, tint, line, r, txt[] }, line { p: [[x, y]…], c, arrow, curve }, circle, text. */
  const T = (s, size, w, bold) => { const LS = s ? KB.layout({ text: s, size, bold }, w) : ['']; return { LS, size, bold: !!bold, w: Math.max(...LS.map(q => KB.measure(q, { size, bold }))), h: LS.length * size * LH }; };
  const text = (t, x, y, o = {}) => ({ k: 'text', ...t, x, y, al: o.al || 'left', c: o.c || 'ink' });
  const norm = (P, m = 6) => { const R = []; for (const p of P) { if (p.k === 'line') for (const q of p.p) R.push({ x: q[0], y: q[1], w: 0, h: 0 }); else if (p.k === 'circle') R.push({ x: p.x - p.r, y: p.y - p.r, w: 2 * p.r, h: 2 * p.r }); else if (p.k === 'text') R.push({ x: p.x - (p.al === 'center' ? p.w / 2 : 0), y: p.y, w: p.w, h: p.h }); else R.push(p); } const U = KB.union(R) || { x: 0, y: 0, w: 100, h: 60 }, dx = m - U.x, dy = m - U.y; return { w: Math.ceil(U.w + 2 * m), h: Math.ceil(U.h + 2 * m), prims: P.map(p => p.k === 'line' ? { ...p, p: p.p.map(q => [q[0] + dx, q[1] + dy]) } : { ...p, x: p.x + dx, y: p.y + dy }) }; };
  const title = (P, s, x, y, w) => { if (!s) return 0; const t = T(s, 26, w, true); P.push(text(t, x, y)); return t.h + 14; };
  const boxed = (t, x, y, w, H, o = {}) => ({ k: 'box', x, y, w, h: H, c: o.c || 'ink', tint: o.tint || 0, lw: o.lw ?? 2, r: o.r ?? 12, dash: o.dash, txt: [{ ...t, al: 'center' }], node: true });

  const LAY = {
    mind(d) {
      const P = [], SZ = i => i === 0 ? [30, 300, true] : i === 1 ? [24, 240, true] : [20, 230, false], VG = 14, HG = 56;
      const mk = (n, i, c) => { const t = T(n.t, ...SZ(i)), px = i < 2 ? 18 : 12, py = i < 2 ? 12 : 7, o = { t, i, c, w: Math.max(30, t.w) + 2 * px, h: t.h + 2 * py }; o.k = n.k.map((k, j) => mk(k, i + 1, i === 0 ? pal(j) : c)); o.kh = o.k.reduce((s, k) => s + k.sub, 0) + VG * Math.max(0, o.k.length - 1) * (i ? 1 : 1.6); o.sub = Math.max(o.h, o.kh); return o; };
      const R = mk(d, 0, 'ink'), all = R.k.reduce((s, k) => s + k.sub, 0), right = [], left = []; let acc = 0; for (const k of R.k) { if (!right.length || acc + k.sub / 2 <= all / 2) right.push(k); else left.push(k); acc += k.sub; }
      const box = (o, x, y) => P.push(boxed(o.t, x, y - o.h / 2, o.w, o.h, { c: o.c, tint: o.i === 0 ? .2 : o.i === 1 ? .16 : 0, lw: o.i === 0 ? 4 : o.i === 1 ? 3 : 1.5, r: o.i === 0 ? 26 : 12 }));
      /* każda grupa rodzeństwa ma wspólną kolumnę, zaczynającą się za najszerszym rodzicem */
      const side = (kids, dir, x, y, gap) => { let q = y - (kids.reduce((s, k) => s + k.sub, 0) + gap * (kids.length - 1)) / 2; for (const k of kids) { const cy = q + k.sub / 2, bx = dir > 0 ? x : x - k.w; k.cy = cy; k.in = x; k.out = dir > 0 ? x + k.w : x - k.w; box(k, bx, cy); if (k.k.length) { side(k.k, dir, k.out + dir * HG, cy, VG); for (const c of k.k) P.push({ k: 'line', curve: true, c: k.c, lw: 2.5, p: [[k.out, cy], [c.in, c.cy]] }); } q += k.sub + gap; } };
      box(R, -R.w / 2, 0); for (const [K, dir] of [[right, 1], [left, -1]]) { if (!K.length) continue; side(K, dir, dir * (R.w / 2 + HG + 14), 0, VG * 1.6); for (const c of K) P.push({ k: 'line', curve: true, c: c.c, lw: 4, p: [[dir * R.w / 2, 0], [c.in, c.cy]] }); } return P;
    },
    tree(d) {
      const P = [], HG = 28, VG = 46, IN = 30, SG = 14; const mk = (n, i, c) => { const t = T(n.t, i === 0 ? 26 : i === 1 ? 22 : 20, i === 0 ? 800 : 210, i < 2), o = { t, i, c, w: Math.max(40, t.w) + 28, h: t.h + 20 }; o.k = n.k.map((k, j) => mk(k, i + 1, i === 0 ? pal(j) : c)); o.stack = i > 0 && o.k.length > 0 && o.k.every(k => !k.k.length); if (o.stack) { const w = Math.max(...o.k.map(k => k.w)); for (const k of o.k) k.w = w; o.sw = Math.max(o.w, IN + w); } else o.sw = Math.max(o.w, o.k.reduce((s, k) => s + k.sw, 0) + HG * Math.max(0, o.k.length - 1)); return o; };
      const put = (o, x, y) => { /* x: lewy brzeg pasa poddrzewa */
        if (o.stack) { o.x = x; P.push(boxed(o.t, x, y, o.w, o.h, { c: o.c, tint: .16, lw: 2.5 })); let q = y + o.h + SG; for (const k of o.k) { P.push({ k: 'line', c: o.c, lw: 2, p: [[x + 14, y + o.h], [x + 14, q + k.h / 2], [x + IN, q + k.h / 2]] }, boxed(k.t, x + IN, q, k.w, k.h, { c: o.c, lw: 1.5 })); q += k.h + SG; } o.cx = x + o.w / 2; return; }
        const kw = o.k.reduce((s, k) => s + k.sw, 0) + HG * Math.max(0, o.k.length - 1); let q = x + (o.sw - kw) / 2; const kh = Math.max(0, ...o.k.map(k => k.h)); for (const k of o.k) { put(k, q, y + o.h + VG); q += k.sw + HG; } o.cx = o.k.length ? (o.k[0].cx + o.k[o.k.length - 1].cx) / 2 : x + o.sw / 2; o.cx = clamp(o.cx, x + o.w / 2, x + o.sw - o.w / 2);
        P.push(boxed(o.t, o.cx - o.w / 2, y, o.w, o.h, { c: o.c, tint: o.i === 0 ? .2 : o.i === 1 ? .16 : 0, lw: o.i === 0 ? 3.5 : 2 })); for (const k of o.k) P.push({ k: 'line', c: k.c, lw: 2.5, p: [[o.cx, y + o.h], [o.cx, y + o.h + VG / 2], [k.cx, y + o.h + VG / 2], [k.cx, y + o.h + VG]] }); void kh; };
      put(mk(d, 0, 'ink'), 0, 0); return P;
    },
    cause(d) {
      const P = [], CW = 230, GP = 74, VG = 14; let x = 0, prev = null; const cols = d.cols.map((c, i) => { const one = c.items.length === 1, bx = c.items.map(s => { const t = T(s, one ? 24 : 20, CW - 24, one); return { t, h: t.h + 22 }; }), H = c.h ? T(c.h, 20, CW, true) : null; return { bx, H, one, c: one ? 'ink' : pal(i), h: bx.reduce((s, b) => s + b.h, 0) + VG * Math.max(0, bx.length - 1) }; }), MH = Math.max(0, ...cols.map(c => c.h)), HH = Math.max(0, ...cols.map(c => c.H ? c.H.h : 0));
      for (const c of cols) { if (c.H) P.push(text(c.H, x + CW / 2, HH - c.H.h, { al: 'center', c: c.c })); let y = HH + 14 + (MH - c.h) / 2; c.mid = []; for (const b of c.bx) { P.push(boxed(b.t, x, y, CW, b.h, { c: c.c, tint: c.one ? .2 : .13, lw: c.one ? 4 : 2 })); c.mid.push(y + b.h / 2); y += b.h + VG; } if (prev && prev.mid.length && c.mid.length) { const ax = x - GP + 4, bx = x - 5; if (prev.one || c.one) for (const a of prev.mid) for (const b of c.mid) P.push({ k: 'line', c: prev.one ? c.c : prev.c, lw: 2.5, arrow: true, curve: true, p: [[ax, a], [bx, b]] }); else { const my = HH + 14 + MH / 2; P.push({ k: 'line', c: prev.c, lw: 7, arrow: true, p: [[ax + 6, my], [bx - 4, my]] }); } } prev = c; x += CW + GP; } return P;
    },
    cycle(d) {
      const n = d.items.length, P = [], B = d.items.map(s => { const t = T(s, 20, 180); return { t, w: Math.max(60, t.w) + 28, h: t.h + 22 }; }), mw = Math.max(0, ...B.map(b => b.w)), mh = Math.max(0, ...B.map(b => b.h)), rx = Math.max(190, n * (mw + 50) / 5.2), ry = Math.max(130, n * (mh + 60) / 5.2), at = i => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [rx * Math.cos(a), ry * Math.sin(a)]; };
      if (d.title) { const t = T(d.title, 26, rx * 1.1, true); P.push(text(t, 0, -t.h / 2, { al: 'center' })); }
      B.forEach((b, i) => { const [x, y] = at(i); b.r = { x: x - b.w / 2, y: y - b.h / 2, w: b.w, h: b.h }; P.push(boxed(b.t, b.r.x, b.r.y, b.w, b.h, { c: pal(i), tint: .15, lw: 2.5 })); });
      if (n > 1) for (let i = 0; i < n; i++) { const p = []; for (let k = 0; k <= 40; k++) { const [x, y] = at(i + k / 40), pt = { x, y, w: 0, h: 0 }; if (!KB.overlap(KB.pad(B[i].r, 6), pt) && !KB.overlap(KB.pad(B[(i + 1) % n].r, 8), pt)) p.push([x, y]); } if (p.length > 1) P.push({ k: 'line', c: 'ink', lw: 3, arrow: true, p }); } return P;
    },
    venn(d) {
      const three = d.sets.length > 2, q = d.parts, fit = r => three ? [['a', 0, -1.05, .84, .56], ['b', .91, .54, .8, .56], ['c', -.91, .54, .8, .56], ['ab', .53, -.31, .44, .4], ['ac', -.53, -.31, .44, .4], ['bc', 0, .62, .6, .34], ['abc', 0, 0, .5, .42]] : [['a', -.98, 0, .8, 1.15], ['b', .98, 0, .8, 1.15], ['ab', 0, 0, .62, 1.05]], S = 20;
      let r = three ? 190 : 210, A; for (; ; r += 15) { A = fit(r).map(([k, x, y, w, H]) => ({ x: x * r, y: y * r, t: q[k] ? T(q[k], S, w * r) : null, H: H * r, ok: q[k].split(/\s+/).every(s => KB.measure(s, { size: S }) <= w * r) })); if (r >= 520 || A.every(a => a.ok && (!a.t || a.t.h <= a.H))) break; }
      const C = three ? [[0, -.635], [.55, .3175], [-.55, .3175]] : [[-.575, 0], [.575, 0]], P = C.map(([x, y], i) => ({ k: 'circle', x: x * r, y: y * r, r, c: pal(i), tint: .13, lw: 3.5 }));
      d.sets.forEach((s, i) => { if (!s) return; const t = T(s, 24, r * 1.1, true), [x, y] = C[i], up = !three || i === 0; P.push(text(t, (three && i ? x * 1.5 : three ? 0 : x * 1.2) * r, up ? y * r - r - t.h - 8 : y * r + r + 8, { al: 'center', c: pal(i) })); });
      for (const a of A) if (a.t) P.push(text(a.t, a.x, a.y - a.t.h / 2, { al: 'center' })); return P;
    },
    table(d) {
      const P = [], n = d.head.length, W = Math.max(d.w, n * 150), PX = 12, wt = d.head.map((s, i) => { let m = KB.measure(s, { size: 22, bold: true }); for (const r of d.rows) m = Math.max(m, Math.min(420, KB.measure(r[i], { size: 20 }))); return Math.max(120, Math.min(420, m)); }), sum = wt.reduce((a, b) => a + b, 0), cw = d.first ? wt.map(v => v / sum * W) : wt.map(() => W / n); let y = title(P, d.title, 0, 0, W), x;
      const row = (cells, hd) => { const t = cells.map((s, i) => T(s, hd ? 22 : 20, cw[i] - 2 * PX, hd || d.first && !i)), H = Math.max(hd ? 46 : Math.max(44, d.minH), ...t.map(q => q.h + 18)); x = 0; t.forEach((q, i) => { const c = d.first ? 'ink' : pal(i); P.push({ k: 'box', x, y, w: cw[i], h: H, c: hd ? c : 'ink', tint: hd ? .2 : d.first && !i ? .08 : 0, lw: 1.5, r: 0, edge: 'ink', txt: [{ ...q, al: hd ? 'center' : 'left', top: !hd, px: PX }] }); x += cw[i]; }); y += H; };
      row(d.head, true); for (const r of d.rows) row(r); return P;
    },
    steps(d) {
      const P = [], n = d.items.length, cols = n <= 4 ? Math.max(1, Math.min(n, n === 4 ? 2 : 3)) : n === 8 || n === 7 ? 4 : 3, W = cols === 4 ? 262 : 340, GX = 44, GY = 44; let y = title(P, d.title, 0, 0, cols * (W + GX)); const pos = [];
      for (let r = 0; r * cols < n; r++) { const q = d.items.slice(r * cols, (r + 1) * cols).map((s, i) => ({ a: T(`${r * cols + i + 1}. ${s.t}`, 22, W - 28, true), b: s.d ? T(s.d, 18, W - 28) : null })), H = Math.max(...q.map(s => s.a.h + (s.b ? s.b.h + 6 : 0))) + 26; q.forEach((s, i) => { const k = r * cols + i, X = (r % 2 ? cols - 1 - i : i) * (W + GX), hid = d.shown != null && k >= d.shown, c = pal(r % 2 ? i + 3 : i); pos.push({ x: X, y, h: H }); P.push(hid ? { k: 'box', x: X, y, w: W, h: H, c: 'ink', tint: .05, lw: 2, r: 12, dash: true, txt: [{ ...T(`${k + 1}. ?`, 28, W, true), al: 'center' }], hidden: true } : { k: 'box', x: X, y, w: W, h: H, c, tint: .13, lw: 2.5, r: 12, txt: [{ ...s.a, al: 'left', top: true, px: 14, py: 12 }, ...(s.b ? [{ ...s.b, al: 'left', top: true, px: 14, py: 18 + s.a.h }] : [])] }); }); y += H + GY; }
      for (let i = 1; i < n; i++) { const a = pos[i - 1], b = pos[i]; P.push({ k: 'line', c: 'ink', lw: 4, arrow: true, p: a.y === b.y ? [[a.x < b.x ? a.x + W + 5 : a.x - 5, a.y + a.h / 2], [a.x < b.x ? b.x - 6 : b.x + W + 6, a.y + a.h / 2]] : [[a.x + W / 2, a.y + a.h + 4], [a.x + W / 2, b.y - 6]] }); } return P;
    }
  };
  D.layout = (kind, data) => norm(Object.hasOwn(LAY, kind) ? LAY[kind](D.clean(kind, data)) : []);
  /* Element diagramu: { type: 'dia.<rodzaj>', data }. Wstawiany w naturalnym rozmiarze. */
  D.make = (kind, data) => { const A = D.layout(kind, data); return { id: KB.uid(), type: 'dia.' + kind, color: 'ink', x: 0, y: 0, w: A.w, h: A.h, data }; };
  /* Nowe dane w tym samym elemencie: skala i środek zostają. */
  D.update = (e, data) => { const kind = e.type.slice(4), a = D.layout(kind, e.data), b = D.layout(kind, data), k = clamp(e.w / a.w || 1, .05, 20), [cx, cy] = KB.center(e); return { ...e, data, w: b.w * k, h: b.h * k, x: cx - b.w * k / 2, y: cy - b.h * k / 2 }; };
  /* Puste wzory do wypełnienia. */
  D.BLANKS = { mind: 'Mapa myśli|Mind map', tree: 'Hierarchia|Hierarchy', cause: 'Przyczyny i skutki|Cause and effect', cycle: 'Cykl|Cycle', venn: 'Diagram Venna|Venn diagram', kwl: 'Tabela KWL|KWL chart', pros: 'Za i przeciw|For and against', compare: 'Porównanie|Comparison', steps: 'Kolejne etapy|Steps' };
  D.blank = name => {
    const S = (p, n) => Array.from({ length: n }, (_, i) => `${L(p)} ${i + 1}`), tree = () => ({ t: L('Temat|Topic'), k: S('Gałąź|Branch', 4).map((t, i) => ({ t, k: i < 2 ? S('Szczegół|Detail', 2).map(t => ({ t, k: [] })) : [] })) });
    return {
      mind: () => D.make('mind', tree()), tree: () => D.make('tree', tree()),
      cause: () => D.make('cause', { cols: [{ h: L('Przyczyny|Causes'), items: S('Przyczyna|Cause', 3) }, { h: L('Wydarzenie|Event'), items: [L('Wydarzenie|Event')] }, { h: L('Skutki|Effects'), items: S('Skutek|Effect', 3) }] }),
      cycle: () => D.make('cycle', { title: L('Cykl|Cycle'), items: S('Etap|Stage', 4) }), venn: () => D.make('venn', { sets: ['A', 'B'], parts: { a: L('tylko A|only A'), b: L('tylko B|only B'), ab: L('wspólne|both') } }),
      kwl: () => D.make('table', { head: [L('Co już wiem?|What I know'), L('Co chcę wiedzieć?|What I want to know'), L('Czego się nauczyłem/-am?|What I learned')], rows: [['', '', '']], minH: 340 }),
      pros: () => D.make('table', { title: L('Teza do dyskusji|Statement to discuss'), head: ['✓ ' + L('Za|For'), '✗ ' + L('Przeciw|Against')], rows: [['', ''], ['', ''], ['', '']], minH: 60 }),
      compare: () => D.make('table', { head: [L('Cecha|Feature'), 'A', 'B'], rows: S('Cecha|Feature', 3).map(s => [s, '', '']), first: true }),
      steps: () => D.make('steps', { title: '', items: S('Etap|Step', 3).map(t => ({ t, d: '' })) })
    }[name]();
  };

  if (!KB.types || !KB.h) return;
  /* ================= przeglądarka ================= */
  const h = KB.h, btn = KB.btn, cache = new WeakMap(), inp = 'width:100%;min-height:var(--b);padding:6px 10px;border:1px solid var(--mu);border-radius:8px;background:var(--bg);color:var(--tx);font-size:1rem';
  const draw = (c, e, env) => {
    let A = cache.get(e); if (!A) cache.set(e, A = D.layout(e.type.slice(4), e.data)); const k = Math.min(Math.abs(e.w) / A.w, Math.abs(e.h) / A.h), base = c.globalAlpha, col = n => KB.color(n === 'ink' || !n ? e.color : n, env.dark), ink = col('ink'); c.scale(k, k); c.translate(-A.w / 2, -A.h / 2); c.lineJoin = 'round'; c.lineCap = 'round'; c.textBaseline = 'middle';
    const words = (t, x, y, w) => { c.font = KB.font(t); c.textAlign = t.al; const X = t.al === 'center' ? x + w / 2 : x; t.LS.forEach((s, i) => c.fillText(s, X, y + t.size * LH * (i + .5))); };
    const head = (a, b, lw) => { const g = 8 + lw * 2.6, q = Math.atan2(b[1] - a[1], b[0] - a[0]); c.beginPath(); c.moveTo(...b); c.lineTo(b[0] - g * Math.cos(q - .45), b[1] - g * Math.sin(q - .45)); c.lineTo(b[0] - g * Math.cos(q + .45), b[1] - g * Math.sin(q + .45)); c.closePath(); c.fill(); };
    const tint = (p, path) => { c.beginPath(); path(); if (p.tint) { c.globalAlpha = base * p.tint; c.fillStyle = col(p.c); c.fill(); c.globalAlpha = base; } c.strokeStyle = col(p.edge || p.c); c.lineWidth = p.lw; c.setLineDash(p.dash ? [9, 7] : []); c.stroke(); c.setLineDash([]); };
    for (const p of A.prims) {
      if (p.k === 'line') { const n = p.p.length, z = p.p[n - 1]; c.strokeStyle = c.fillStyle = col(p.c); c.lineWidth = p.lw; const cut = p.arrow ? 5 + p.lw * 1.5 : 0; c.beginPath(); c.moveTo(...p.p[0]); if (p.curve) { const [a, b] = p.p, m = (a[0] + b[0]) / 2, s = Math.sign(b[0] - a[0]); c.bezierCurveTo(m, a[1], m, b[1], b[0] - s * cut, b[1]); c.stroke(); if (p.arrow) head([b[0] - s * 10, b[1]], b, p.lw); } else { const y = p.p[n - 2], l = Math.hypot(z[0] - y[0], z[1] - y[1]) || 1; for (let i = 1; i < n - 1; i++) c.lineTo(...p.p[i]); if (l > cut) c.lineTo(z[0] - (z[0] - y[0]) / l * cut, z[1] - (z[1] - y[1]) / l * cut); c.stroke(); if (p.arrow) head(p.p[Math.max(0, n - 4)], z, p.lw); } }
      else if (p.k === 'circle') tint(p, () => c.arc(p.x, p.y, p.r, 0, 7));
      else if (p.k === 'text') { c.fillStyle = col(p.c); words(p, p.al === 'center' ? p.x - p.w / 2 : p.x, p.y, p.w); }
      else { tint(p, () => c.roundRect(p.x, p.y, p.w, p.h, p.r)); c.fillStyle = ink; for (const t of p.txt) words(t, p.x + (t.al === 'center' ? 0 : t.px || 0), t.top ? p.y + (t.py ?? 9) : p.y + (p.h - t.h) / 2, p.w); }
    }
  };
  for (const k of Object.keys(D.KINDS)) KB.types['dia.' + k] = {
    name: () => D.KINDS[k], draw, edit: (e, app) => D.edit(e, app),
    ...(k === 'steps' && { tap(e, app) { const d = D.clean(k, e.data); if (d.shown != null) app.replace(D.update(e, { ...e.data, shown: d.shown + 1 >= d.items.length ? null : d.shown + 1 })); } }),
    actions: (e, app) => { const set = data => app.replace(D.update(e, data)), d = k === 'steps' && D.clean(k, e.data), n = d && d.items.length; return [btn('pen', 'Edytuj diagram|Edit diagram', () => D.edit(e, app), { text: L('Edytuj|Edit') }), k === 'steps' && btn('next', 'Odsłoń następny etap|Reveal the next step', () => set({ ...e.data, shown: d.shown + 1 >= n ? null : d.shown + 1 }), { disabled: d.shown == null, text: L('Odsłoń|Reveal') }), k === 'steps' && btn(null, 'Zakryj wszystkie etapy|Hide all steps', () => set({ ...e.data, shown: 0 }), { text: L('Zakryj|Hide'), disabled: d.shown === 0 }), k === 'steps' && btn(null, 'Pokaż wszystkie etapy|Show all steps', () => set({ ...e.data, shown: null }), { text: L('Pokaż wszystko|Show all'), disabled: d.shown == null }), k === 'table' && btn('plus', 'Dodaj wiersz|Add row', () => { const t = D.clean(k, e.data); set({ ...e.data, rows: [...t.rows, t.head.map(() => '')] }); }, { text: true })].filter(Boolean); }
  };
  D.insert = (app, e) => { const F = KB.FRAME, [mx, my] = app.middle(); app.add(app.els.length ? { ...e, x: mx - e.w / 2, y: my - e.h / 2 } : { ...e, x: F.x + (F.w - e.w) / 2, y: F.y + Math.max(20, (F.h - e.h) / 2) }); app.fit(); };
  /* Przyciski pustych wzorów do szuflady. */
  D.buttons = (app, names, after) => names.map(n => h('button', { type: 'button', class: 'b txt', onclick: () => { D.insert(app, D.blank(n)); after && after(); } }, L(D.BLANKS[n])));

  /* ---------- okno edycji ---------- */
  /* KB.h ustawia napisy jako atrybuty, a textarea potrzebuje treści. */
  const area = ({ value, ...a }) => { const t = h('textarea', a); t.value = value || ''; return t; };
  const F = (label, val, on, rows, o = {}) => h('label', { style: `display:grid;gap:2px;flex:1 1 ${o.w || 180}px;min-width:0;font-size:.86rem;margin:6px 0` }, L(label), (rows ? area : a => h('input', a))({ value: val, rows: rows || null, 'aria-label': o.aria || null, style: inp + (rows ? ';resize:vertical;' : '') + (o.style || ''), oninput: e => on(e.target.value) })), lines = v => v.split('\n').map(s => s.trim()).filter(Boolean);
  D.edit = (e, app) => {
    const kind = e.type.slice(4), d = D.clean(kind, e.data), was = JSON.stringify(d), body = h('div', {}); let out = d, dl; const again = () => body.replaceChildren(...FORM[kind]().flat().filter(Boolean)), B = (i, t, f, o) => btn(i, t, () => { f(); again(); }, o);
    const tree = () => { let ta; const ind = dir => { const v = ta.value, a = v.lastIndexOf('\n', ta.selectionStart - 1) + 1; let b = v.indexOf('\n', ta.selectionEnd); if (b < 0) b = v.length; const n = v.slice(a, b).split('\n').map(s => dir > 0 ? '  ' + s : s.replace(/^( {1,2}|\t)/, '')).join('\n'); ta.setRangeText(n, a, b, 'preserve'); ta.focus(); out = D.parseTree(ta.value); }; ta = area({ value: D.treeText(d), rows: '12', spellcheck: 'false', style: inp + ';white-space:pre;overflow:auto;tab-size:2', 'aria-label': L('Struktura mapy|Map outline'), oninput: () => { out = D.parseTree(ta.value); } }); return [h('p', {}, L('Pierwszy wiersz to temat. Każdy następny to gałąź, a wcięcie (dwie spacje) tworzy podgałąź.|The first line is the topic. Each next line is a branch, and an indent (two spaces) makes a sub-branch.')), ta, h('div', { class: 'row' }, btn('next', 'Wcięcie: podgałąź|Indent: sub-branch', () => ind(1), { text: true, class: 'txt' }), btn('prev', 'Cofnij wcięcie|Outdent', () => ind(-1), { text: true, class: 'txt' }))]; };
    const FORM = {
      mind: tree, tree,
      cause: () => [h('p', {}, L('Każda pozycja w osobnym wierszu. Strzałki prowadzą od lewej do prawej.|One item per line. Arrows go from left to right.')), ...d.cols.map((c, i) => h('div', { style: 'border:1px solid var(--ln);border-radius:12px;padding:6px 10px;margin:8px 0' }, h('div', { class: 'row', style: 'align-items:flex-end;margin:0' }, F('Nagłówek kolumny|Column heading', c.h, v => { c.h = v; }), d.cols.length > 2 && B('trash', 'Usuń kolumnę|Delete column', () => d.cols.splice(i, 1))), F('Pozycje|Items', c.items.join('\n'), v => { c.items = lines(v); }, '4'))), d.cols.length < 6 && B('plus', 'Dodaj kolumnę|Add column', () => d.cols.push({ h: '', items: [] }), { text: true, class: 'txt' })],
      cycle: () => [F('Tytuł w środku|Title in the middle', d.title, v => { d.title = v; }), F('Etapy, każdy w osobnym wierszu (do 12)|Stages, one per line (up to 12)', d.items.join('\n'), v => { d.items = lines(v).slice(0, 12); }, '7')],
      venn: () => { const N = ['A', 'B', 'C'], P = d.sets.length > 2 ? ['a', 'b', 'c', 'ab', 'ac', 'bc', 'abc'] : ['a', 'b', 'ab']; return [KB.seg('Liczba zbiorów|Number of sets', { 2: '2 zbiory|2 sets', 3: '3 zbiory|3 sets' }, d.sets.length, v => { if (+v === 3 && d.sets.length < 3) d.sets.push('C'); else if (+v === 2) d.sets.length = 2; again(); }), h('div', { class: 'row' }, d.sets.map((s, i) => F(`Zbiór ${N[i]}|Set ${N[i]}`, s, v => { d.sets[i] = v; }))), h('div', { class: 'cols' }, P.map(k => { const s = [...k.toUpperCase()].join(' + '); return F(k.length === 1 ? `Tylko ${s}|Only ${s}` : `Wspólne: ${s}|Shared: ${s}`, d.parts[k], v => { d.parts[k] = v; }, '3'); }))]; },
      table: () => { const n = d.head.length, cell = (v, on, a, hd) => h('td', { style: 'padding:2px;vertical-align:top' }, area({ value: v, rows: hd ? '1' : '2', 'aria-label': a, style: inp + ';resize:vertical;min-width:130px' + (hd ? ';font-weight:700' : ''), oninput: x => on(x.target.value) })); return [F('Tytuł tabeli|Table title', d.title, v => { d.title = v; }), h('div', { style: 'overflow-x:auto' }, h('table', { style: 'width:100%;border-collapse:collapse' }, h('tr', {}, d.head.map((s, i) => cell(s, v => { d.head[i] = v; }, `${L('Nagłówek|Heading')} ${i + 1}`, true)), h('td')), d.rows.map((r, j) => h('tr', {}, r.map((s, i) => cell(s, v => { r[i] = v; }, `${L('Wiersz|Row')} ${j + 1}, ${L('kolumna|column')} ${i + 1}`)), h('td', {}, B('trash', 'Usuń wiersz|Delete row', () => d.rows.splice(j, 1))))), n > 1 && h('tr', {}, d.head.map((_, i) => h('td', { style: 'text-align:center' }, B('trash', 'Usuń kolumnę|Delete column', () => { d.head.splice(i, 1); d.rows.forEach(r => r.splice(i, 1)); })))))), h('div', { class: 'row' }, B('plus', 'Dodaj wiersz|Add row', () => d.rows.push(d.head.map(() => '')), { text: true, class: 'txt', disabled: d.rows.length >= 60 }), B('plus', 'Dodaj kolumnę|Add column', () => { d.head.push(''); d.rows.forEach(r => r.push('')); }, { text: true, class: 'txt', disabled: n >= 8 }))]; },
      steps: () => [F('Tytuł|Title', d.title, v => { d.title = v; }), ...d.items.map((s, i) => h('div', { style: 'border:1px solid var(--ln);border-radius:12px;padding:6px 10px;margin:8px 0' }, h('div', { class: 'row', style: 'align-items:flex-end;margin:0' }, F(`Etap ${i + 1}|Step ${i + 1}`, s.t, v => { s.t = v; }), B('trash', 'Usuń etap|Delete step', () => { d.items.splice(i, 1); if (d.shown != null) d.shown = Math.min(d.shown, d.items.length); })), F('Opis|Description', s.d, v => { s.d = v; }, '2'))), d.items.length < 24 && B('plus', 'Dodaj etap|Add step', () => d.items.push({ t: '', d: '' }), { text: true, class: 'txt' })]
    };
    again(); dl = KB.dialog(D.KINDS[kind], [body, h('div', { class: 'row end' }, h('button', { type: 'button', class: 'b txt main', onclick: () => dl.close() }, L('Gotowe|Done')))], { onclose: () => { if (JSON.stringify(out) !== was) app.replace(D.update(e, out)); } });
  };
})(typeof window !== 'undefined' ? window : globalThis);
