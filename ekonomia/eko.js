/* CappyBoard Ekonomia – obliczenia: popyt i podaż, odsetki, próg rentowności. Działa w Node. © 2026 CappySoft.pl, licencja MIT */
/* Podatek od odsetek w Polsce: 19%, art. 30a ust. 1 pkt 3 ustawy o PIT. Stawka jest opcją, domyślnie wyłączoną. */
(function (G) {
  'use strict';
  const KB = G.KB, E = KB.eko = {}, pl = () => KB.lang !== 'en', L = s => { const i = s.indexOf('|'); return i < 0 ? s : pl() ? s.slice(0, i) : s.slice(i + 1); }, SH = KB.sheet, NB = '\u00a0';
  const cl = v => Number(v.toPrecision(12)) || 0; E.TAX = .19; E.CUR = 'zł';
  const num = (v, d = 1 / 0) => { const r = cl(d < 20 ? SH.round(v, d) : v), s = String(r).split('.'); if (s[0].replace('-', '').length > 4) s[0] = s[0].replace(/\B(?=(\d{3})+$)/g, pl() ? NB : ','); return s.join(pl() ? ',' : '.').replace('-', '−'); }, money = v => SH.fmt(v, { d: 2, u: E.CUR }), near = (v, d) => Math.abs(SH.round(v, d) - v) > 1e-9 * Math.max(1, Math.abs(v)) ? '≈' : '=';
  Object.assign(E, { num, money });

  /* ---------- popyt i podaż: Qd = a − b·P, Qs = c + d·P ---------- */
  E.LIM = { a: [40, 150, 5], b: [8, 25, 1], c: [-40, 60, 5], d: [8, 25, 1], price: [0, 12, .5] };
  E.demand = (p, P) => Math.max(0, p.a - p.b * P); E.supply = (p, P) => Math.max(0, p.c + p.d * P);
  /* Punkt równowagi { P, Q } albo null, gdy krzywe nie przecinają się przy dodatniej cenie i ilości. */
  E.balance = p => { const s = p.b + p.d; if (!(s > 0)) return null; const P = (p.a - p.c) / s, Q = p.a - p.b * P; return P > 1e-9 && Q > 1e-9 ? { P: cl(P), Q: cl(Q) } : null; };
  /* Przy cenie P: ile chcą kupić, ile sprzedać i różnica; gap > 0 to niedobór, gap < 0 to nadwyżka. */
  E.atPrice = (p, P) => { const d = cl(E.demand(p, P)), s = cl(E.supply(p, P)); return { d, s, gap: cl(d - s) }; };
  E.line = (a, b, name) => `${name}: Q = ${num(a)} ${b < 0 ? '−' : '+'} ${num(Math.abs(b))}P`;

  /* ---------- próg rentowności ---------- */
  /* F – koszty stałe, v – koszt jednej sztuki, p – cena. q: dokładnie, n: w całych sztukach. */
  E.breakEven = ({ F, v, p }) => { const m = cl(p - v); if (!(m > 0)) return null; const q = cl(F / m); return { m, q, n: SH.round(q, 0, true) }; };

  /* ---------- odsetki ---------- */
  const sup = n => String(n).replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]), CAP = E.CAP = { 1: 'raz w roku|yearly', 2: 'co pół roku|twice a year', 4: 'co kwartał|quarterly', 12: 'co miesiąc|monthly' }, UNIT = E.UNIT = { y: 'lata|years', m: 'miesiące|months', d: 'dni|days' };
  const years = E.years = n => { const w = n === 1 ? 'rok|year' : !Number.isInteger(n) ? 'roku|years' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'lata|years' : 'lat|years'; return `${num(n)} ${L(w)}`; };
  const good = (v, a, b) => typeof v === 'number' && v > a && v <= b;
  /* o: { kind: 'simple' | 'compound', K, r (procent rocznie), t, unit, m, tax } → { interest, net, total, steps() } albo { err }. */
  E.interest = o => {
    const { K, r, t } = o; if (!good(K, 0, 1e9)) return { err: 'Kwota musi być większa od 0 i nie większa niż miliard.|The amount must be above 0 and at most one billion.' }; if (!good(r, 0, 1000)) return { err: 'Oprocentowanie musi być większe od 0%.|The interest rate must be above 0%.' }; if (!good(t, 0, 40000)) return { err: 'Czas musi być większy od zera.|The time must be above zero.' };
    const R = cl(r / 100), g = v => SH.round(v, 2), given = (time, more) => L('Dane: |Given: ') + `K = ${money(K)}, p = ${num(r)}% ${L('rocznie|a year')}, ${time}${more || ''}`;
    if (o.kind !== 'compound') {
      const D = { y: 1, m: 12, d: 365 }[o.unit] || 1, y = t / D, raw = K * R * y; if (!(raw < 1e12)) return { err: 'Wynik jest zbyt duży.|The result is too large.' }; const I = g(raw), tax = o.tax ? g(I * E.TAX) : 0, time = D === 1 ? `t = ${years(t)}` : `t = ${num(t)}/${D} ${L('roku|of a year')}`;
      return { interest: I, tax, net: cl(I - tax), total: g(K + I - tax), steps: () => [given(time), L('Wzór: odsetki = K · p · t|Formula: interest = K · p · t'), `${L('Odsetki|Interest')} = ${num(K)} · ${num(R)} · ${D === 1 ? num(t) : num(t) + '/' + D} ${near(raw, 2)} ${money(I)}`, ...(o.tax ? [`${L('Podatek|Tax')} 19%: ${num(I)} · 0${pl() ? ',' : '.'}19 ${near(I * E.TAX, 2)} ${money(tax)}`, `${L('Odsetki po podatku|Interest after tax')}: ${num(I)} − ${num(tax)} = ${money(I - tax)}`] : []), `${L('Razem|Total')}: ${num(K)} + ${num(cl(I - tax))} ${near(K + I - tax, 2)} ${money(K + I - tax)}`] };
    }
    const m = CAP[o.m] ? +o.m : 1; if (!Number.isInteger(t) || t > 100) return { err: 'Przy procencie składanym podaj całe lata, od 1 do 100.|For compound interest enter whole years, from 1 to 100.' }; const N = m * t, q = o.tax ? cl(R * (1 - E.TAX)) : R, raw = K * (1 + q / m) ** N; if (!(raw < 1e12)) return { err: 'Wynik jest zbyt duży.|The result is too large.' }; const T = g(raw), s = g(K * R * t * (o.tax ? 1 - E.TAX : 1));
    return { interest: cl(T - K), net: cl(T - K), total: T, periods: N, rate: q, simple: s, steps: () => [given(`n = ${years(t)}`, m > 1 ? `, ${L('kapitalizacja|compounded')} ${L(CAP[m])} (m = ${m})` : ''), ...(o.tax ? [`${L('Podatek 19% od każdych odsetek|19% tax on every interest payment')}: p = ${num(r)}% · 0${pl() ? ',' : '.'}81 = ${num(q * 100)}%`] : []), L('Wzór: |Formula: ') + (m > 1 ? 'Kₙ = K · (1 + p/m)ᵐⁿ' : 'Kₙ = K · (1 + p)ⁿ'), ...(m > 1 ? [`${L('Liczba okresów|Number of periods')}: m · n = ${m} · ${t} = ${N}`] : []), `Kₙ = ${num(K)} · (1 + ${num(q)}${m > 1 ? '/' + m : ''})${sup(N)} ${near(raw, 2)} ${money(T)}`, `${L('Odsetki razem|Total interest')}: ${num(T)} − ${num(K)} ${near(T - K, 2)} ${money(T - K)}`, `${L('Dla porównania procent prosty|For comparison, simple interest')}: ${money(s)}`] };
  };
  /* Tabela rok po roku jako arkusz z formułami. */
  E.yearTable = o => { const m = CAP[o.m] ? +o.m : 1, q = o.tax ? cl(o.r * (1 - E.TAX)) : o.r, n = Math.min(40, o.t), f = { d: 2, u: E.CUR }, rows = [[L('Rok|Year'), L('Na początku|At the start'), L('Odsetki|Interest'), L('Na końcu|At the end')]]; for (let i = 1; i <= n; i++) { const r = i + 1; rows.push([i, { v: i === 1 ? o.K : `=D${r - 1}`, f }, { v: m > 1 ? `=B${r}*((1+${cl(q)}%/${m})^${m}-1)` : `=B${r}*${cl(q)}%`, f }, { v: `=B${r}+C${r}`, f }]); } return { title: L('Procent składany rok po roku|Compound interest year by year'), head: true, cells: rows, view: 'both', chart: { kind: 'line', lab: 0, vals: [3], r0: 1, r1: n } }; };
})(typeof window !== 'undefined' ? window : globalThis);
