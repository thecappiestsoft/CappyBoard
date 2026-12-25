/* CappyBoard Biologia – obliczenia: krzyżówki (kwadrat Punnetta) i sieć pokarmowa. Działa też w Node (testy). © 2026 CappySoft.pl, licencja MIT */
(function (G) {
  'use strict';
  const B = G.KapiBio = {}, arr = v => Array.isArray(v) ? v : [], obj = v => v && typeof v === 'object' ? v : {}, str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';

  /* ================= genetyka ================= */
  /* Cecha: { l: 'A' (wielka litera = allel dominujący), n: nazwa, inc: dominacja niezupełna, D, H, R: fenotypy, cD, cH, cR: kolory }. */
  const HEX = /^#[0-9a-f]{6}$/i;
  B.cleanCross = data => {
    const d = obj(data), used = new Set(), traits = arr(d.traits).slice(0, 2).map((t, i) => { t = obj(t); let l = str(t.l, 1).toUpperCase(); if (!/^[A-Z]$/.test(l) || used.has(l)) l = ['A', 'B', 'D'].find(q => !used.has(q)); used.add(l); const c = (v, z) => HEX.test(v) ? v : z; return { l, n: str(t.n, 60), inc: !!t.inc, D: str(t.D, 40), H: str(t.H, 40), R: str(t.R, 40), cD: c(t.cD, '#8e44ad'), cH: c(t.cH, '#f08cb4'), cR: c(t.cR, '#ffffff') }; });
    if (!traits.length) traits.push({ l: 'A', n: '', inc: false, D: '', H: '', R: '', cD: '#8e44ad', cH: '#f08cb4', cR: '#ffffff' });
    /* genotyp rodzica to liczba alleli dominujących w każdej cesze: 2, 1 albo 0 */
    const par = v => traits.map((_, i) => { const q = arr(v)[i]; return q === 0 || q === 1 || q === 2 ? q : 1; }), p1 = par(d.p1), p2 = par(d.p2), keys = B.keys(traits.length), open = arr(d.open).filter(k => keys.includes(k));
    return { traits, p1, p2, open: [...new Set(open)] };
  };
  B.keys = n => ['g1', 'g2', ...Array.from({ length: 4 ** n }, (_, i) => 'c' + i), 'r'];
  const pair = (l, n) => n === 2 ? l + l : n === 1 ? l + l.toLowerCase() : (l + l).toLowerCase();
  B.geno = (traits, v) => traits.map((t, i) => pair(t.l, v[i])).join('');
  /* Gamety w kolejności AB, Ab, aB, ab; każda jako lista 1 (allel dominujący) lub 0. */
  B.gametes = v => v.reduce((o, n) => o.flatMap(g => [[...g, n > 0 ? 1 : 0], [...g, n > 1 ? 1 : 0]]), [[]]);
  B.gamete = (traits, g) => g.map((q, i) => q ? traits[i].l : traits[i].l.toLowerCase()).join('');
  B.pheno = (t, n) => n === 2 ? 'D' : n === 0 ? 'R' : t.inc ? 'H' : 'D';
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  B.cross = d => {
    const cols = B.gametes(d.p1), rows = B.gametes(d.p2), cells = [], G1 = new Map(), F = new Map(), add = (m, k, v) => { const q = m.get(k); if (q) q.n++; else m.set(k, { ...v, n: 1 }); };
    for (const r of rows) for (const c of cols) { const v = c.map((q, i) => q + r[i]), ph = d.traits.map((t, i) => B.pheno(t, v[i])); cells.push({ v, g: B.geno(d.traits, v), ph }); add(G1, v.join(''), { v, g: B.geno(d.traits, v) }); add(F, ph.join(''), { ph }); }
    /* kolejność: od największej liczby alleli dominujących */
    const rank = s => [...s].map(q => ({ D: 0, H: 1, R: 2 })[q]).join(''), geno = [...G1].sort((a, b) => a[0] < b[0] ? 1 : -1).map(q => q[1]), pheno = [...F].sort((a, b) => rank(a[0]) < rank(b[0]) ? -1 : 1).map(q => q[1]), N = cells.length;
    for (const l of [geno, pheno]) { const k = l.reduce((a, q) => gcd(a, q.n), 0); for (const q of l) { q.r = q.n / k; q.pc = q.n / N * 100; } } return { cols, rows, cells, geno, pheno, N };
  };

  /* ================= sieć pokarmowa ================= */
  /* Strzałka [a, b] prowadzi od zjadanego do zjadającego, czyli w kierunku przepływu energii i materii.
     Role: p producent, c konsument, d destruent. Pokarm („eats”) wymienia typowe, a nie wszystkie zależności. */
  B.SPECIES = {
    trawa: ['trawa|grass', '🌱', 'p', '', 'laka'], zboze: ['zboże|cereal', '🌾', 'p', '', 'laka'], koniczyna: ['koniczyna|clover', '☘️', 'p', '', 'laka'],
    konik: ['konik polny|grasshopper', '🦗', 'c', 'trawa zboze', 'laka'], mysz: ['mysz polna|field mouse', '🐁', 'c', 'zboze trawa koniczyna', 'laka'], zajac: ['zając|hare', '🐇', 'c', 'trawa koniczyna zboze', 'laka'], mszyca: ['mszyca|aphid', '', 'c', 'zboze koniczyna', 'laka'], biedronka: ['biedronka|ladybird', '🐞', 'c', 'mszyca', 'laka'], jaszczurka: ['jaszczurka|lizard', '🦎', 'c', 'konik', 'laka'], zaba: ['żaba|frog', '🐸', 'c', 'konik', 'laka jezioro'], bocian: ['bocian|stork', '', 'c', 'zaba jaszczurka mysz konik', 'laka'], lis: ['lis|fox', '🦊', 'c', 'mysz zajac', 'laka las'], myszolow: ['myszołów|buzzard', '🦅', 'c', 'mysz jaszczurka', 'laka'],
    dab: ['dąb|oak', '🌳', 'p', '', 'las'], swierk: ['świerk|spruce', '🌲', 'p', '', 'las'], runo: ['rośliny runa|forest floor plants', '🌿', 'p', '', 'las'],
    gasienica: ['gąsienica|caterpillar', '🐛', 'c', 'dab', 'las'], wiewiorka: ['wiewiórka|squirrel', '🐿️', 'c', 'swierk dab', 'las'], sarna: ['sarna|roe deer', '🦌', 'c', 'runo', 'las'], dzik: ['dzik|wild boar', '🐗', 'c', 'dab runo', 'las'], sikora: ['sikora|tit', '🐦', 'c', 'gasienica', 'las'], kuna: ['kuna|marten', '', 'c', 'wiewiorka sikora', 'las'], krogulec: ['krogulec|sparrowhawk', '', 'c', 'sikora', 'las'], wilk: ['wilk|wolf', '🐺', 'c', 'sarna dzik', 'las'],
    glony: ['glony|algae', '', 'p', '', 'jezioro'], wodne: ['rośliny wodne|water plants', '🌿', 'p', '', 'jezioro'], rozwielitka: ['rozwielitka|water flea', '', 'c', 'glony', 'jezioro'], slimak: ['ślimak wodny|water snail', '🐌', 'c', 'glony wodne', 'jezioro'], kaczka: ['kaczka|duck', '🦆', 'c', 'wodne slimak', 'jezioro'], ploc: ['płoć|roach (fish)', '🐟', 'c', 'rozwielitka wodne slimak', 'jezioro'], okon: ['okoń|perch', '🐟', 'c', 'ploc rozwielitka', 'jezioro'], szczupak: ['szczupak|pike', '🐟', 'c', 'ploc okon', 'jezioro'], czapla: ['czapla|heron', '', 'c', 'ploc zaba okon', 'jezioro'], wydra: ['wydra|otter', '🦦', 'c', 'ploc okon', 'jezioro'],
    grzyby: ['grzyby|fungi', '🍄', 'd', '', 'laka las'], bakterie: ['bakterie|bacteria', '🦠', 'd', '', 'laka las jezioro']
  };
  B.eats = (b, a) => { const q = B.SPECIES[b], z = B.SPECIES[a]; return !!q && !!z && (q[2] === 'd' ? z[2] !== 'd' : q[3].split(' ').includes(a)); };
  B.cleanWeb = data => {
    const d = obj(data), ids = new Set(), nodes = arr(d.nodes).slice(0, 24).map(v => { v = obj(v); const id = str(v.id, 40), S = Object.hasOwn(B.SPECIES, v.k) ? B.SPECIES[v.k] : null; if (!id || ids.has(id)) return null; ids.add(id); return { id, k: S ? v.k : '', t: S ? S[0] : str(v.t, 40), ic: S ? S[1] : '', role: S ? S[2] : ['p', 'c', 'd'].includes(v.role) ? v.role : 'c', x: Number.isFinite(v.x) ? Math.max(-4000, Math.min(4000, v.x)) : null, y: Number.isFinite(v.y) ? Math.max(-4000, Math.min(4000, v.y)) : null, out: !!v.out }; }).filter(Boolean), seen = new Set();
    const links = arr(d.links).slice(0, 120).map(l => [str(arr(l)[0], 40), str(arr(l)[1], 40)]).filter(([a, b]) => { const k = a + '>' + b; if (a === b || !ids.has(a) || !ids.has(b) || seen.has(k)) return false; seen.add(k); return true; });
    return { nodes, links, fx: !!d.fx, chk: !!d.chk };
  };
  /* Poziom w sieci: najdłuższa droga od producenta (pętle są pomijane). */
  B.levels = w => { const L = {}, go = (id, path) => { if (path.includes(id)) return 0; if (L[id] !== undefined) return L[id]; const n = w.nodes.find(q => q.id === id), f = w.links.filter(l => l[1] === id).map(l => l[0]); const v = n.role === 'd' ? -1 : f.length ? 1 + Math.max(...f.map(q => Math.max(0, go(q, [...path, id])))) : n.role === 'p' ? 0 : 1; if (!path.length) L[id] = v; return v; }; for (const n of w.nodes) go(n.id, []); return L; };
  /* Czym się żywi: p producent, h roślinożerca, m mięsożerca, o wszystkożerca, c nieznane, d destruent. */
  B.diet = (w, id) => { const n = w.nodes.find(q => q.id === id); if (n.role !== 'c') return n.role; const f = w.links.filter(l => l[1] === id).map(l => w.nodes.find(q => q.id === l[0]).role); return !f.length ? 'c' : f.every(r => r === 'p') ? 'h' : f.every(r => r !== 'p') ? 'm' : 'o'; };
  /* Skutki usunięcia: gone – usunięty, starve – stracił cały pokarm, less – mniej pokarmu, more – mniej zjadających, mixed – jedno i drugie. */
  B.effects = w => {
    const st = {}, food = {}; for (const n of w.nodes) { st[n.id] = n.out ? 'gone' : ''; food[n.id] = w.links.filter(l => l[1] === n.id).map(l => l[0]); } const lost = id => st[id] === 'gone' || st[id] === 'starve';
    for (let again = true; again;) { again = false; for (const n of w.nodes) if (n.role === 'c' && !lost(n.id) && food[n.id].length && food[n.id].every(lost)) { st[n.id] = 'starve'; again = true; } }
    for (const n of w.nodes) { if (lost(n.id) || n.role === 'd') continue; const a = food[n.id].some(lost), b = w.links.some(l => l[0] === n.id && lost(l[1]) && w.nodes.find(q => q.id === l[1]).role !== 'd'); st[n.id] = a && b ? 'mixed' : a ? 'less' : b ? 'more' : ''; } return st;
  };
  /* Porównanie strzałek z typowym pokarmem znanych gatunków. */
  B.check = w => { const k = id => w.nodes.find(n => n.id === id).k, bad = w.links.filter(([a, b]) => k(a) && k(b) && !B.eats(k(b), k(a))), good = w.links.filter(([a, b]) => k(a) && k(b) && B.eats(k(b), k(a))).length; let miss = 0; for (const a of w.nodes) for (const b of w.nodes) if (a.k && b.k && b.role !== 'd' && B.eats(b.k, a.k) && !w.links.some(l => l[0] === a.id && l[1] === b.id)) miss++; return { bad, good, miss }; };
  B.autoLinks = w => { const o = w.links.slice(); for (const a of w.nodes) for (const b of w.nodes) if (a.k && b.k && b.role !== 'd' && B.eats(b.k, a.k) && !o.some(l => l[0] === a.id && l[1] === b.id)) o.push([a.id, b.id]); return o; };
  /* Rozstawienie: łańcuch w jednym rzędzie, sieć piętrami od producentów na dole. */
  B.NODE = { w: 178, h: 78 };
  B.arrange = w => { const L = B.levels(w), deg = (id, i) => w.links.filter(l => l[i] === id).length, chain = w.links.length === w.nodes.length - 1 && w.nodes.length > 1 && w.nodes.every(n => deg(n.id, 0) < 2 && deg(n.id, 1) < 2), P = {}; if (chain) { [...w.nodes].sort((a, b) => L[a.id] - L[b.id]).forEach((n, i) => { P[n.id] = [i * 238, 0]; }); return P; } const max = Math.max(0, ...Object.values(L)), rows = {}, done = []; for (const n of w.nodes) { const v = L[n.id] < 0 ? -1 : L[n.id]; (rows[v] = rows[v] || []).push(n.id); }
    for (let v = -1; v <= max; v++) { const r = rows[v] || []; /* kolejność według średniego położenia pokarmu, żeby strzałki mniej się krzyżowały */ if (v > 0) { const m = id => { const f = w.links.filter(l => l[1] === id && P[l[0]]).map(l => P[l[0]][0]); return f.length ? f.reduce((a, b) => a + b, 0) / f.length : 0; }; r.sort((a, b) => m(a) - m(b)); } const y = -Math.max(0, v) * 158 + (v < 0 ? 128 : 0), s = Math.min(270, Math.max(210, 1060 / Math.max(1, r.length)));
      /* rząd przesuwa się i zmienia kolejność tak, żeby strzałki nie biegły pod bloczkami i mało się krzyżowały */
      const lay = (o, d) => { const q = {}; o.forEach((id, i) => { q[id] = [(i - (o.length - 1) / 2) * s + d, y]; }); return q; }, all = w.links.filter(l => r.includes(l[1]) && P[l[0]]), cost = q => { const Z = { ...P, ...q }, seg = [...done, ...all].map(l => [Z[l[0]], Z[l[1]], l]); let k = 0; for (const [a, b, l] of seg) for (const id in Z) if (!l.includes(id)) for (let t = 1; t < 24; t++) { const x = a[0] + (b[0] - a[0]) * t / 24, yy = a[1] + (b[1] - a[1]) * t / 24; if (Math.abs(x - Z[id][0]) < B.NODE.w / 2 + 6 && Math.abs(yy - Z[id][1]) < B.NODE.h / 2 + 6) { k += 10; break; } } for (let m = 0; m < seg.length; m++) for (let n = m + 1; n < seg.length; n++) { const [a, b, l] = seg[m], [c, d, q2] = seg[n]; if (l[0] === q2[0] || l[1] === q2[1] || l[0] === q2[1] || l[1] === q2[0]) continue; const f = (p, u, z) => (u[0] - p[0]) * (z[1] - p[1]) - (u[1] - p[1]) * (z[0] - p[0]); if (f(a, b, c) * f(a, b, d) < 0 && f(c, d, a) * f(c, d, b) < 0) k++; } return k; };
      let best = null; const orders = [r, ...r.flatMap((_, i) => r.slice(i + 1).map((_, j) => { const o = r.slice(); [o[i], o[i + j + 1]] = [o[i + j + 1], o[i]]; return o; }))]; if (v > 0) for (const o of orders) for (let d = -240; d <= 240; d += 40) { const q = lay(o, d), k = cost(q) + Math.abs(d) / 400; if (!best || k < best.k) best = { k, q }; } Object.assign(P, best ? best.q : lay(r, 0)); done.push(...all); } return P; };
})(typeof window !== 'undefined' ? window : globalThis);
