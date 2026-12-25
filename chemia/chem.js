/* CappyBoard Chemia – wzory, równania, bilansowanie i obliczenia. Działa w przeglądarce i w Node. © 2026 CappySoft.pl, licencja MIT */
(function (G) {
  'use strict';
  const E = G.KapiPierwiastki || require('./pierwiastki.js'), C = G.KapiChem = {};
  class ChemError extends Error { constructor(code, arg) { super(code + (arg ? ': ' + arg : '')); this.code = code; this.arg = arg || ''; } }
  C.ChemError = ChemError; const bad = (code, arg) => { throw new ChemError(code, arg); };
  C.MAX = 400;

  /* ---------- zapis ---------- */
  const SUB = '₀₁₂₃₄₅₆₇₈₉', SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', toSub = s => String(s).replace(/\d/g, d => SUB[d]), toSup = s => String(s).replace(/\d/g, d => SUP[d]).replace(/\+/g, '⁺').replace(/[-−]/g, '⁻'); C.sup = toSup; C.sub = toSub;
  /* Znaki Unicode zamieniane na prosty zapis: H₂O → H2O, SO₄²⁻ → SO4^2-. */
  C.norm = s => String(s == null ? '' : s).slice(0, C.MAX).replace(/[₀-₉]/g, c => SUB.indexOf(c)).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g, m => '^' + [...m].map(c => c === '⁺' ? '+' : c === '⁻' ? '-' : SUP.indexOf(c)).join('')).replace(/[−–—]/g, '-').replace(/[•∙⋅*]/g, '·').replace(/\s+/g, ' ').trim();

  /* Dzieli równanie na strony i cząsteczki. Nigdy nie zgłasza błędu.
     Plus jest ładunkiem, gdy stoi zaraz po wzorze, a po nim jest koniec, kolejny plus, strzałka albo (aq). */
  const ARROW = /^(<=>|<->|⇌|⇄|↔|->|=>|→|=)/, STATE = /^\((?:s|l|g|aq|c)\)/;
  C.split = src => {
    const s = C.norm(src), sides = [[]], arrows = []; let cur = ''; const push = () => { sides[sides.length - 1].push(cur.trim()); cur = ''; };
    for (let i = 0; i < s.length;) {
      const rest = s.slice(i); let m = ARROW.exec(rest), len = m ? m[0].length : 0; if (!m && /^-->/.test(rest) && (!cur || / $/.test(cur))) { m = ['->']; len = 3; }
      if (m) { push(); arrows.push(/^(<|⇌|⇄|↔)/.test(m[0]) ? '⇌' : '→'); sides.push([]); i += len; continue; }
      if (s[i] === '+') { const after = s.slice(i + 1).trimStart(), glued = cur && !/ $/.test(cur); if (glued && (/\^\d*$/.test(cur) || !after || after[0] === '+' || ARROW.test(after) || /^-->/.test(after) || /^[↑↓]/.test(after) || STATE.test(after))) cur += '+'; else push(); i++; continue; }
      cur += s[i++];
    }
    push(); return { sides, arrows };
  };

  /* Jedna cząsteczka lub jon: współczynnik, liczba atomów, ładunek i kawałki do narysowania. */
  C.species = src => {
    let s = C.norm(src); if (!s) bad('empty'); let num = 1, den = 1, coef = false, m = /^(\d{1,6})(?:\s*\/\s*(\d{1,6}))?\s*(?=\D)/.exec(s);
    if (m) { num = +m[1]; den = m[2] ? +m[2] : 1; if (!num || !den) bad('zero'); coef = true; s = s.slice(m[0].length); }
    let mark = '', state = ''; for (;;) { if ((m = /\s*([↑↓])$/.exec(s))) mark = m[1]; else if ((m = /\s*\((s|l|g|aq|c)\)$/.exec(s))) state = m[1]; else break; s = s.slice(0, m.index); }
    if (/^e(\^?-)?$/.test(s)) return { coef, num, den, counts: {}, charge: -1, mark, state, electron: true, runs: [{ t: 'e' }, { t: '−', sup: true }], core: 'e^-' };
    let charge = 0, body = s;
    if ((m = /\^\{?(\d*)([+-])\}?$/.exec(s)) || (m = /\^\{?([+-])(\d+)\}?$/.exec(s))) { const sg = /[+-]/.test(m[1]) ? m[1] : m[2], n = /[+-]/.test(m[1]) ? m[2] : m[1]; charge = (sg === '+' ? 1 : -1) * (n ? +n : 1); body = s.slice(0, m.index); }
    else if ((m = /(\d*)([+-])$/.exec(s))) {
      /* Bez daszka: Fe3+ i SO42- mają ładunek w ostatniej cyfrze, a w NH4+ cyfra to indeks. */
      const d = m[1], head = s.slice(0, m.index); let n = ''; if (d && (d.length > 1 || /^[A-Z][a-z]?$/.test(head) || /\]$/.test(head))) n = d.slice(-1); body = head + d.slice(0, d.length - n.length); charge = (m[2] === '+' ? 1 : -1) * (n ? +n : 1); if (n === '0') bad('zero');
    }
    body = body.trim().replace(/\s*·\s*/g, '·').replace(/([A-Za-z0-9)\]])\.(?=[0-9A-Z(\[])/g, '$1·'); if (!body) bad('empty'); if (charge && Math.abs(charge) > 20) bad('syntax', src);
    const counts = Object.create(null), runs = []; let i = 0, len = 0; const numAt = () => { const q = /^\d+/.exec(body.slice(i)); if (!q) return 1; if (q[0].length > 5) bad('big'); i += q[0].length; const n = +q[0]; if (!n) bad('zero'); runs.push({ t: q[0], sub: true }); return n; };
    const seq = (close, depth) => {
      const out = Object.create(null); let any = false; if (depth > 8) bad('syntax', body);
      while (i < body.length) {
        const c = body[i]; if (c === close) { if (!any) bad('syntax', body); return out; } if (c === '·' && !close) return any ? out : bad('syntax', body);
        let part; const pair = { '(': ')', '[': ']', '{': '}' }[c];
        if (pair) { runs.push({ t: c }); i++; part = seq(pair, depth + 1); if (body[i] !== pair) bad('bracket', body); runs.push({ t: pair }); i++; }
        else { const q = /^[A-Z][a-z]?/.exec(body.slice(i)); if (!q) bad(/[)\]}]/.test(c) ? 'bracket' : /[a-z]/.test(c) ? 'case' : 'syntax', /[a-z]/.test(c) ? body.slice(i, i + 2) : c); if (!E.by[q[0]]) bad('elem', q[0]); i += q[0].length; part = { [q[0]]: 1 }; const l = runs[runs.length - 1]; if (l && !l.sub && !l.sup && /[A-Za-z(\[{]$/.test(l.t)) l.t += q[0]; else runs.push({ t: q[0] }); }
        const n = numAt(); any = true; for (const k in part) { out[k] = (out[k] || 0) + part[k] * n; if (out[k] > 1e6) bad('big'); }
      }
      if (close) bad('bracket', body); return out;
    };
    while (i < body.length) {
      let k = 1; const q = /^\d{1,4}/.exec(body.slice(i)); if (len && q) { k = +q[0]; if (!k) bad('zero'); runs.push({ t: q[0] }); i += q[0].length; }
      const part = seq('', 0); for (const x in part) counts[x] = (counts[x] || 0) + part[x] * k; len++;
      if (body[i] === '·') { i++; if (i >= body.length) bad('syntax', body); runs.push({ t: '·' }); }
    }
    if (charge) runs.push({ t: (Math.abs(charge) > 1 ? Math.abs(charge) : '') + (charge > 0 ? '+' : '−'), sup: true });
    return { coef, num, den, counts, charge, mark, state, runs, core: body + (charge ? '^' + (Math.abs(charge) > 1 ? Math.abs(charge) : '') + (charge > 0 ? '+' : '-') : '') };
  };
  /* Do rysowania: gdy wzoru nie da się odczytać, cyfry po literach i tak są indeksami. */
  C.runs = (src, noCoef) => { try { const p = C.species(src), r = p.runs.slice(); if (p.coef && !noCoef) r.unshift({ t: p.den > 1 ? `${p.num}/${p.den}` : String(p.num), coef: true }); if (p.state) r.push({ t: `(${p.state})`, small: true }); if (p.mark) r.push({ t: p.mark }); return r; } catch { const out = [], re = /(\^)([0-9+-]+)|([A-Za-z)\]])(\d+)|([^])/g; let m; const put = t => { const l = out[out.length - 1]; l && !l.sub && !l.sup ? l.t += t : out.push({ t }); }, s = C.norm(src); while ((m = re.exec(s))) { if (m[1]) out.push({ t: m[2].replace(/-/g, '−'), sup: true }); else if (m[3]) { put(m[3]); out.push({ t: m[4], sub: true }); } else put(m[5]); } return out; } };
  /* Cały wzór lub równanie jako kawałki; strzałka to { arrow }. */
  C.tokens = src => { const { sides, arrows } = C.split(src), out = []; sides.forEach((side, i) => { if (i) out.push({ arrow: arrows[i - 1] }); side.forEach((s, k) => { if (k) out.push({ t: '+', op: true }); if (s) out.push(...C.runs(s)); }); }); return out; };
  C.uni = src => C.tokens(src).map(r => r.arrow ? ` ${r.arrow} ` : r.op ? ' + ' : r.sub ? toSub(r.t) : r.sup ? toSup(r.t) : r.coef ? r.t + ' ' : r.t).join('').trim();
  /* Sprawdza wzór albo równanie; zwraca błąd lub null. */
  C.check = src => { try { const { sides, arrows } = C.split(src); if (arrows.length > 6) bad('arrow'); for (const side of sides) for (const s of side) C.species(s); return null; } catch (e) { return e; } };

  /* ---------- ułamki dokładne ---------- */
  const abs = a => a < 0n ? -a : a, gcd = (a, b) => { a = abs(a); b = abs(b); while (b) [a, b] = [b, a % b]; return a; };
  const fr = (n, d = 1n) => { if (d < 0n) { n = -n; d = -d; } const g = gcd(n, d) || 1n; return [n / g, d / g]; }, mul = (a, b) => fr(a[0] * b[0], a[1] * b[1]), sub = (a, b) => fr(a[0] * b[1] - b[0] * a[1], a[1] * b[1]), div = (a, b) => fr(a[0] * b[1], a[1] * b[0]);
  C.gcd = l => Number(l.reduce((a, b) => gcd(a, BigInt(b)), 0n));

  /* ---------- równania ---------- */
  C.equation = src => {
    const { sides, arrows } = C.split(src); if (arrows.length !== 1) bad('arrow'); if (sides.some(s => s.some(x => !x))) bad('empty'); const list = []; sides.forEach((side, k) => side.forEach(s => list.push({ ...C.species(s), side: k ? 1 : -1, src: s }))); if (list.length > 16) bad('big');
    const els = []; for (const s of list) for (const k in s.counts) if (!els.includes(k)) els.push(k); return { list, els, arrow: arrows[0], charged: list.some(s => s.charge) };
  };
  /* Dokładne bilansowanie: jądro macierzy (pierwiastki i ładunek) metodą Gaussa na ułamkach. */
  C.balance = eq => {
    const n = eq.list.length, rows = eq.els.map(k => eq.list.map(s => fr(BigInt((s.counts[k] || 0) * s.side)))); if (eq.charged) rows.push(eq.list.map(s => fr(BigInt(s.charge * s.side))));
    const piv = []; let r = 0; for (let c = 0; c < n && r < rows.length; c++) { const p = rows.findIndex((q, i) => i >= r && q[c][0] !== 0n); if (p < 0) continue; [rows[r], rows[p]] = [rows[p], rows[r]]; const v = rows[r][c]; rows[r] = rows[r].map(x => div(x, v)); rows.forEach((q, i) => { if (i !== r && q[c][0] !== 0n) { const f = q[c]; rows[i] = q.map((x, j) => sub(x, mul(f, rows[r][j]))); } }); piv.push(c); r++; }
    const free = []; for (let c = 0; c < n; c++) if (!piv.includes(c)) free.push(c); if (!free.length) return { status: 'none' }; if (free.length > 1) return { status: 'many', dim: free.length };
    const x = Array.from({ length: n }, () => fr(0n)); x[free[0]] = fr(1n); piv.forEach((c, i) => { const v = rows[i][free[0]]; x[c] = fr(-v[0], v[1]); });
    const l = x.reduce((a, f) => a / gcd(a, f[1]) * f[1], 1n); let v = x.map(f => f[0] * (l / f[1])); const g = v.reduce(gcd, 0n); v = v.map(k => k / g); if (v.every(k => k < 0n)) v = v.map(k => -k); if (v.some(k => k <= 0n)) return { status: 'none' }; if (v.some(k => k > 999999n)) bad('big'); return { status: 'ok', coefs: v.map(Number) };
  };
  /* Licznik atomów i ładunku dla podanych współczynników. */
  C.count = (eq, k) => { const sum = (f, side) => eq.list.reduce((a, s, i) => s.side === side ? a + f(s) * (k[i] || 0) : a, 0), rows = eq.els.map(el => ({ el, l: sum(s => s.counts[el] || 0, -1), r: sum(s => s.counts[el] || 0, 1) })); if (eq.charged) rows.push({ el: '', charge: true, l: sum(s => s.charge, -1), r: sum(s => s.charge, 1) }); for (const q of rows) q.ok = Math.abs(q.l - q.r) < 1e-9; return rows; };
  C.state = (eq, k) => { if (!C.count(eq, k).every(r => r.ok) || k.some(x => !(x > 0))) return { ok: false }; const g = k.every(Number.isInteger) ? C.gcd(k) : 0; return { ok: true, min: g === 1, div: g }; };
  C.start = eq => { const k = eq.list.map(s => s.num / s.den); return k.every(x => Number.isInteger(x) && x <= 999) ? k : k.map(() => 1); };
  C.write = (eq, k) => { const side = d => eq.list.map((s, i) => [s, k[i]]).filter(q => q[0].side === d).map(([s, n]) => (n === 1 ? '' : n + ' ') + s.core + (s.state ? `(${s.state})` : '') + s.mark).join(' + '); return `${side(-1)} ${eq.arrow} ${side(1)}`; };
  /* Wskazówki: 1 – co się nie zgadza, 2 – od czego zacząć, dalej – kolejne współczynniki. */
  C.hint = (eq, k, n) => {
    const st = C.state(eq, k); if (st.ok) return st.min ? { kind: 'done' } : { kind: 'divide', by: st.div }; const rows = C.count(eq, k), res = C.balance(eq); if (res.status === 'none') return { kind: 'none' };
    if (n > 2 && res.status === 'ok') { const wrong = res.coefs.map((c, i) => i).filter(i => k[i] !== res.coefs[i]), i = wrong[0]; return { kind: 'coef', i, value: res.coefs[i] }; }
    if (n === 2) { const inOne = r => !r.charge && [-1, 1].every(d => eq.list.filter(s => s.side === d && s.counts[r.el]).length === 1), rank = r => (inOne(r) ? 0 : 10) + (r.el === 'O' ? 3 : r.el === 'H' ? 2 : 0) + (r.charge ? 20 : 0), b = rows.filter(r => !r.ok).sort((a, b) => rank(a) - rank(b))[0]; if (b) return { kind: 'start', el: b.el, charge: !!b.charge, one: inOne(b), l: b.l, r: b.r }; }
    return { kind: 'diff', rows: rows.filter(r => !r.ok), many: res.status === 'many' };
  };

  /* ---------- liczby ---------- */
  C.num = s => { if (typeof s === 'number') return s; const m = /^\s*(\d+(?:[.,]\d+)?|[.,]\d+)\s*(?:(?:e|[·*x]\s*10\^?)\s*([+-]?\d{1,3}))?\s*$/i.exec(String(s == null ? '' : s).replace(/−/g, '-')); if (!m) return NaN; return parseFloat(m[1].replace(',', '.') + (m[2] ? 'e' + m[2] : '')); };
  const dot = (s, lang) => lang === 'en' ? String(s) : String(s).replace('.', ',');
  const shown = x => Number(x.toPrecision(4));
  C.fmt = (x, lang) => { if (!isFinite(x)) return '?'; if (!x) return '0'; const a = Math.abs(x); if (a >= 1e6 || a < 1e-3) { const [m, e] = shown(x).toExponential().split('e'); return `${dot(m, lang)}·10${toSup(+e)}`; } return dot(shown(x), lang); };
  /* „=” gdy wartość jest dokładna, „≈” gdy zaokrąglona. */
  const eqv = (x, lang) => (Math.abs(x - shown(x)) <= 1e-9 * Math.abs(x) ? '= ' : '≈ ') + C.fmt(x, lang), exact = (x, lang) => { const a = Math.abs(x); return a >= 1e6 || a < 1e-3 ? C.fmt(x, lang) : dot(Number(x.toPrecision(12)), lang); };
  const need = (v, name) => { const x = C.num(v); if (!(x > 0) || x > 1e30) bad('value', name); return x; };

  /* ---------- kalkulatory: wynik { value, unit, lines: { pl, en } } ---------- */
  C.VM = 22.4; C.NA = 6.022e23;
  const both = f => ({ pl: f('pl', (a) => a), en: f('en', (a, b) => b) });
  /* Masa molowa. Opcja school: masy całkowite, chlor 35,5. */
  C.molar = (src, o = {}) => {
    const { sides, arrows } = C.split(src); if (arrows.length || sides[0].length !== 1) bad('single'); const p = C.species(sides[0][0]); if (p.electron) bad('single'); let sum = 0, dec = o.school ? 1 : 3, approx = false; const parts = [];
    for (const k in p.counts) { const e = E.by[k], s = o.school ? (k === 'Cl' ? '35.5' : String(Math.round(e.m))) : e.radio ? String(e.m) : e.mass; if (!o.school) dec = Math.min(dec, (s.split('.')[1] || '').length); if (e.radio) approx = true; sum += Math.round(+s * 1e4) * p.counts[k]; parts.push({ sym: k, n: p.counts[k], s, sub: +s * p.counts[k] }); }
    const M = Number((sum / 1e4).toFixed(dec)), name = C.uni(p.core), mt = lang => o.school ? dot(M, lang) : dot(M.toFixed(dec), lang), isRound = Math.abs(sum / 1e4 - M) > 1e-9;
    const lines = both((g, t) => [t(`Masa molowa ${name}`, `Molar mass of ${name}`), ...parts.map(q => `${q.sym}: ${q.n} · ${dot(q.s, g)} = ${dot(Number(q.sub.toFixed(4)), g)} g/mol`), `M = ${parts.map(q => dot(Number(q.sub.toFixed(4)), g)).join(' + ')} ${isRound ? '≈' : '='} ${mt(g)} g/mol`, ...(approx && !o.school ? [t('Pierwiastek bez trwałych izotopów: użyto liczby masowej.', 'Element without stable isotopes: the mass number was used.')] : [])]);
    return { value: M, text: mt, unit: 'g/mol', name, parts, approx, lines };
  };
  const head = (g, t, M) => `M(${M.name}) = ${M.text(g)} g/mol`;
  C.moles = o => {
    const M = C.molar(o.src, o), k = o.known, v = need(o.value, k); if (!'mnVN'.includes(k) || k.length !== 1) bad('value'); const n = k === 'm' ? v / M.value : k === 'V' ? v / C.VM : k === 'N' ? v / C.NA : v, r = { n, m: n * M.value, V: n * C.VM, N: n * C.NA };
    const lines = both((g, t) => { const f = x => exact(x, g), e = x => eqv(x, g), nS = C.fmt(n, g), out = [t('Dane: ', 'Given: ') + `${k} = ${f(v)} ${{ m: 'g', n: 'mol', V: 'dm³', N: t('cząsteczek', 'particles') }[k]}`, head(g, t, M)];
      if (k === 'm') out.push(`n = m / M = ${f(v)} / ${M.text(g)} ${e(n)} mol`); if (k === 'V') out.push(`n = V / 22${g === 'en' ? '.' : ','}4 = ${f(v)} / ${f(C.VM)} ${e(n)} mol`); if (k === 'N') out.push(`n = N / Nₐ = ${f(v)} / ${f(C.NA)} ${e(n)} mol`);
      if (k !== 'm') out.push(`m = n · M = ${nS} · ${M.text(g)} ${e(r.m)} g`); if (k !== 'N') out.push(`N = n · Nₐ = ${nS} · ${f(C.NA)} ${e(r.N)}`);
      if (o.gas) out.push((k === 'V' ? '' : `V = n · ${f(C.VM)} ${e(r.V)} dm³ `) + t('(gaz, 0°C i 1013 hPa)', '(gas, 0°C and 1013 hPa)')); return out; });
    return { ...r, M, lines };
  };
  /* Stężenie procentowe: find = c | ms | mr. */
  C.percent = o => {
    let { find } = o, c, ms, mr; if (find === 'c') { ms = need(o.ms, 'ms'); mr = need(o.mr, 'mr'); if (ms > mr) bad('solute'); c = ms / mr * 100; } else { c = need(o.c, 'c'); if (c > 100) bad('percent'); if (find === 'ms') { mr = need(o.mr, 'mr'); ms = c * mr / 100; } else if (find === 'mr') { ms = need(o.ms, 'ms'); mr = ms * 100 / c; } else bad('value'); }
    const w = mr - ms, lines = both((g, t) => { const f = x => exact(x, g), e = x => eqv(x, g), S = t('mₛ', 'mₛ'), R = t('mᵣ', 'm'), P = t('Cₚ', 'w%'), a = { c: `${P} = ${f(c)}%`, ms: `${S} = ${f(ms)} g`, mr: `${R} = ${f(mr)} g` };
      return [t('Dane: ', 'Given: ') + Object.keys(a).filter(q => q !== find).map(q => a[q]).join(', '), t(`${S} – masa substancji, ${R} – masa roztworu`, `${S} – mass of solute, ${R} – mass of solution`), find === 'c' ? `${P} = ${S} / ${R} · 100% = ${f(ms)} / ${f(mr)} · 100% ${e(c)}%` : find === 'ms' ? `${S} = ${P} · ${R} / 100% = ${f(c)} · ${f(mr)} / 100 ${e(ms)} g` : `${R} = ${S} · 100% / ${P} = ${f(ms)} · 100 / ${f(c)} ${e(mr)} g`, t('Masa rozpuszczalnika: ', 'Mass of solvent: ') + `${C.fmt(mr, g)} − ${C.fmt(ms, g)} ${e(w)} g`]; });
    return { c, ms, mr, water: w, value: { c, ms, mr }[find], unit: find === 'c' ? '%' : 'g', lines };
  };
  /* Stężenie molowe: find = c | m | V; objętość w dm³ albo cm³ (unit). */
  C.conc = o => {
    const M = C.molar(o.src, o), cm = o.unit === 'cm³', { find } = o; let c, m, V, raw; if (find !== 'V') { raw = need(o.V, 'V'); V = cm ? raw / 1000 : raw; } if (find !== 'c') c = need(o.c, 'c'); if (find !== 'm') m = need(o.m, 'm'); let n;
    if (find === 'c') { n = m / M.value; c = n / V; } else if (find === 'm') { n = c * V; m = n * M.value; } else if (find === 'V') { n = m / M.value; V = n / c; } else bad('value');
    const lines = both((g, t) => { const f = x => exact(x, g), e = x => eqv(x, g), F = x => C.fmt(x, g), K = t('Cₘ', 'c'), a = { c: `${K} = ${f(c)} mol/dm³`, m: `m = ${f(m)} g`, V: `V = ${f(raw || 0)} ${cm ? 'cm³' : 'dm³'}` }, out = [t('Dane: ', 'Given: ') + Object.keys(a).filter(q => q !== find).map(q => a[q]).join(', '), head(g, t, M)]; if (find !== 'V' && cm) out.push(`V = ${f(raw)} cm³ = ${f(V)} dm³`);
      if (find === 'm') out.push(`n = ${K} · V = ${f(c)} · ${f(V)} ${e(n)} mol`, `m = n · M = ${F(n)} · ${M.text(g)} ${e(m)} g`); else { out.push(`n = m / M = ${f(m)} / ${M.text(g)} ${e(n)} mol`); out.push(find === 'c' ? `${K} = n / V = ${F(n)} / ${f(V)} ${e(c)} mol/dm³` : `V = n / ${K} = ${F(n)} / ${f(c)} ${e(V)} dm³`); if (find === 'V') out.push(`V ${e(V * 1000)} cm³`); } return out; });
    return { c, m, V, n, M, value: { c, m, V }[find], unit: { c: 'mol/dm³', m: 'g', V: 'dm³' }[find], lines };
  };
  /* Przeliczanie stężenia procentowego na molowe i odwrotnie; gęstość w g/cm³. */
  C.convert = o => {
    const M = C.molar(o.src, o), d = need(o.d, 'd'), v = need(o.value, 'c'), toM = o.find === 'm'; if (toM && v > 100) bad('percent'); const x = toM ? 10 * v * d / M.value : v * M.value / (10 * d); if (!toM && x > 100) bad('percent');
    const lines = both((g, t) => { const f = q => exact(q, g), P = t('Cₚ', 'w%'), K = t('Cₘ', 'c'); return [t('Dane: ', 'Given: ') + (toM ? `${P} = ${f(v)}%` : `${K} = ${f(v)} mol/dm³`) + `, d = ${f(d)} g/cm³`, head(g, t, M), toM ? t('1 dm³ roztworu waży 1000 · d gramów', '1 dm³ of solution has a mass of 1000 · d grams') : t('W 1 dm³ roztworu jest Cₘ · M gramów substancji', '1 dm³ of solution contains c · M grams of solute'), toM ? `${K} = ${P} · d · 1000 / (100 · M) = ${f(v)} · ${f(d)} · 10 / ${M.text(g)} ${eqv(x, g)} mol/dm³` : `${P} = ${K} · M · 100% / (1000 · d) = ${f(v)} · ${M.text(g)} / (10 · ${f(d)}) ${eqv(x, g)}%`]; }); return { value: x, unit: toM ? 'mol/dm³' : '%', M, lines };
  };
  /* Rozcieńczanie: c1·V1 = c2·V2. find = V1 (ile roztworu wziąć) albo c2 (stężenie po dolaniu). */
  C.dilute = o => {
    const c1 = need(o.c1, 'c1'), V2 = need(o.V2, 'V2'); let V1, c2; if (o.find === 'V1') { c2 = need(o.c2, 'c2'); V1 = c2 * V2 / c1; if (c2 > c1) bad('dilute'); } else { V1 = need(o.V1, 'V1'); c2 = c1 * V1 / V2; if (V1 > V2) bad('dilute'); }
    const lines = both((g, t) => { const f = x => exact(x, g), e = x => eqv(x, g), F = x => C.fmt(x, g), V = o.find === 'V1'; return [t('Dane: ', 'Given: ') + `c₁ = ${f(c1)} mol/dm³, ` + (V ? `c₂ = ${f(c2)} mol/dm³, V₂ = ${f(V2)} cm³` : `V₁ = ${f(V1)} cm³, V₂ = ${f(V2)} cm³`), t('Liczba moli się nie zmienia: c₁ · V₁ = c₂ · V₂', 'The number of moles stays the same: c₁ · V₁ = c₂ · V₂'), V ? `V₁ = c₂ · V₂ / c₁ = ${f(c2)} · ${f(V2)} / ${f(c1)} ${e(V1)} cm³` : `c₂ = c₁ · V₁ / V₂ = ${f(c1)} · ${f(V1)} / ${f(V2)} ${e(c2)} mol/dm³`, t(`Dopełnij wodą do ${F(V2)} cm³ (około ${F(V2 - V1)} cm³ wody)`, `Add water up to ${F(V2)} cm³ (about ${F(V2 - V1)} cm³ of water)`)]; });
    return { V1, c2, value: o.find === 'V1' ? V1 : c2, unit: o.find === 'V1' ? 'cm³' : 'mol/dm³', lines };
  };

  /* ---------- pierwiastki ---------- */
  const CORE = { He: 2, Ne: 10, Ar: 18, Kr: 36, Xe: 54, Rn: 86 }; C.CORE = CORE;
  /* Konfiguracja jako lista [powłoka, podpowłoka, elektrony], z rozwiniętym rdzeniem gazu szlachetnego. */
  C.orbitals = conf => { const out = []; for (const w of conf.split(' ')) { const m = /^\[(\w+)\]$/.exec(w); if (m) out.push(...C.orbitals(E.by[m[1]].conf)); else { const q = /^(\d)([spdf])(\d+)$/.exec(w); out.push([+q[1], q[2], +q[3]]); } } return out; };
  C.shells = e => { const s = []; for (const [n, , k] of C.orbitals(e.conf)) s[n - 1] = (s[n - 1] || 0) + k; return Array.from(s, v => v || 0); };
  C.confUni = conf => conf.replace(/([spdf])(\d+)/g, (_, a, n) => a + toSup(n));
  C.block = e => e.z >= 57 && e.z <= 70 || e.z >= 89 && e.z <= 102 ? 'f' : e.group <= 2 && e.group || e.z === 2 ? 's' : e.group >= 13 ? 'p' : 'd';
  C.kind = e => e.cls === 'unknown' ? 'unknown' : e.cls === 'metalloid' ? 'metalloid' : ['nonmetal', 'halogen', 'noble'].includes(e.cls) ? 'nonmetal' : 'metal';
  C.massText = (e, lang) => e.radio ? e.mass : dot(e.mass, lang);
  C.oxText = e => e.ox.map(v => v > 0 ? '+' + v : v < 0 ? '−' + -v : '0').join(', ');
  const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');
  /* Najpierw dokładny symbol lub liczba, potem początek nazwy, na końcu środek nazwy. */
  C.search = q => { q = String(q).trim(); if (!q) return []; if (/^\d+$/.test(q)) return E.list.filter(e => String(e.z) === q); const f = fold(q), r = e => fold(e.sym) === f ? 0 : fold(e.pl).startsWith(f) || fold(e.en).startsWith(f) ? 1 : fold(e.sym).startsWith(f) ? 2 : f.length > 2 && (fold(e.pl).includes(f) || fold(e.en).includes(f)) ? 3 : 9; return E.list.map(e => [r(e), e]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1].z - b[1].z).map(x => x[1]); };
  C.EXAMPLES = ['H2 + O2 -> H2O', 'Mg + HCl -> MgCl2 + H2', 'Fe + O2 -> Fe2O3', 'Al + H2SO4 -> Al2(SO4)3 + H2', 'C3H8 + O2 -> CO2 + H2O', 'KMnO4 + HCl -> KCl + MnCl2 + Cl2 + H2O', 'MnO4^- + Fe^2+ + H^+ -> Mn^2+ + Fe^3+ + H2O', 'Cu + HNO3 -> Cu(NO3)2 + NO + H2O'];
  if (typeof module !== 'undefined' && module.exports) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
