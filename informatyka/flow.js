/* CappyBoard Informatyka – schemat blokowy: prosty język, układ łączników, sprawdzanie i przejście krok po kroku.
   Działa w przeglądarce i w Node (testy). Tekst bloków nigdy nie trafia do eval: czyta go własny parser. © 2026 CappySoft.pl, licencja MIT */
(function (G) {
  'use strict';
  const KB = G.KB, F = {}, has = Object.hasOwn;
  F.MAX_STEPS = 500; F.MAX_BLOCKS = 60; F.MAX_TEXT = 300; const MAX_STR = 200, MAX_VARS = 30, MAX_OUT = 200;
  class FlowError extends Error { constructor(code, arg) { super(code); this.code = code; this.arg = arg == null ? '' : String(arg).slice(0, 60); } } F.Error = FlowError;
  const fail = (code, arg) => { throw new FlowError(code, arg); };

  /* ---------- język: wyrażenia i proste instrukcje ---------- */
  const WORD = { mod: '%', div: '//', oraz: '&&', and: '&&', lub: '||', or: '||', nie: '!', not: '!' }, SAME = { '==': '=', '<>': '!=', '≠': '!=', '≤': '<=', '≥': '>=', '**': '^', '·': '*', '×': '*', '÷': '/', ':=': '←', '−': '-' };
  const LIT = { prawda: true, true: true, 'fałsz': false, falsz: false, false: false };
  const READ = new Set(['wczytaj', 'czytaj', 'podaj', 'read', 'input']), WRITE = new Set(['wypisz', 'pisz', 'wyświetl', 'print', 'write', 'output']);
  const LEX = /\s+|(\d+(?:\.\d+)?)|"([^"]*)"|'([^']*)'|[„“]([^”“]*)[”“]|([\p{L}_][\p{L}\p{N}_]*)|(:=|←|<=|>=|==|!=|<>|\*\*|\/\/|&&|\|\||[-+*/]=|\+\+(?=\s*(?:$|;))|--(?=\s*(?:$|;))|[-+*/%^=<>≤≥≠()!,;·×÷−])/uy;
  F.lex = src => {
    const out = []; LEX.lastIndex = 0; src = String(src); let i = 0;
    while (i < src.length) { LEX.lastIndex = i; const m = LEX.exec(src); if (!m) fail('char', src[i]); i = LEX.lastIndex; if (m[1] != null) out.push({ t: 'num', v: +m[1], s: m[1] }); else if (m[5] != null) { const w = m[5].toLowerCase(); out.push(has(WORD, w) ? { t: 'op', v: WORD[w], s: m[5] } : has(LIT, w) ? { t: 'lit', v: LIT[w], s: m[5] } : { t: 'id', v: m[5], s: m[5] }); } else if (m[6] != null) out.push({ t: 'op', v: SAME[m[6]] || m[6], s: m[6] }); else if (!/^\s/.test(m[0])) out.push({ t: 'str', v: m[2] ?? m[3] ?? m[4], s: m[0] }); }
    return out;
  };
  const FN = { abs: [1, Math.abs], sqrt: [1, x => x < 0 ? fail('sqrt') : Math.sqrt(x)], pierwiastek: [1, x => x < 0 ? fail('sqrt') : Math.sqrt(x)], int: [1, Math.trunc], floor: [1, Math.floor], round: [1, Math.round], min: [2, Math.min], max: [2, Math.max] };
  const parser = T => {
    let i = 0; const op = (...v) => i < T.length && T[i].t === 'op' && v.includes(T[i].v) ? T[i++].v : null, need = v => op(v) || fail('need', v);
    const left = (next, ...ops) => () => { let a = next(), o; while ((o = op(...ops))) a = [o, a, next()]; return a; };
    const atom = () => { const k = T[i++]; if (!k) fail('end'); if (k.t === 'num' || k.t === 'str' || k.t === 'lit') return ['val', k.v]; if (k.t === 'id') { if (!op('(')) return ['var', k.v]; const f = k.v.toLowerCase(), a = []; if (!has(FN, f)) fail('fn', k.v); do a.push(or()); while (op(',')); need(')'); if (a.length !== FN[f][0]) fail('args', k.v); return ['fn', f, a]; } if (k.v === '(') { const a = or(); need(')'); return a; } fail('token', k.s); };
    const pow = () => { const a = atom(); return op('^') ? ['^', a, unary()] : a; }, unary = () => op('-') ? ['neg', unary()] : op('+') ? unary() : pow();
    const mul = left(unary, '*', '/', '%', '//'), add = left(mul, '+', '-'), cmp = () => { const a = add(), o = op('=', '!=', '<', '>', '<=', '>='); if (!o) return a; const r = [o, a, add()]; if (i < T.length && T[i].t === 'op' && ['=', '!=', '<', '>', '<=', '>='].includes(T[i].v)) fail('chain'); return r; };
    const not = () => op('!') ? ['!', not()] : cmp(), and = left(not, '&&'), or = left(and, '||'); return { or, op, more: () => i < T.length, peek: () => T[i] };
  };
  F.parseExpr = src => { const T = typeof src === 'string' ? F.lex(src) : src; if (!T.length) fail('empty'); const p = parser(T), a = p.or(); if (p.more()) fail('token', p.peek().s); return a; };
  const num = v => { if (typeof v !== 'number') fail('type', F.show(v)); return v; }, ok = v => { if (Number.isNaN(v)) fail('nan'); if (Math.abs(v) > Number.MAX_SAFE_INTEGER) fail('big'); return v === 0 ? 0 : v; }, bool = v => { if (typeof v !== 'boolean') fail('bool', F.show(v)); return v; };
  /* Liczby pokazujemy tak, jak Python i JavaScript: 0.1 + 0.2 to 0.30000000000000004. */
  F.show = (v, lang) => typeof v === 'boolean' ? (lang || KB.lang) === 'en' ? v ? 'TRUE' : 'FALSE' : v ? 'PRAWDA' : 'FAŁSZ' : String(v);
  F.evaluate = (a, V) => {
    const ev = a => {
      switch (a[0]) {
        case 'val': return a[1]; case 'var': return a[1] in V ? V[a[1]] : fail('var', a[1]); case 'neg': return ok(-num(ev(a[1]))); case '!': return !bool(ev(a[1]));
        case '&&': return bool(ev(a[1])) && bool(ev(a[2])); case '||': return bool(ev(a[1])) || bool(ev(a[2])); case 'fn': return ok(FN[a[1]][1](...a[2].map(q => num(ev(q)))));
      }
      const x = ev(a[1]), y = ev(a[2]); if (a[0] === '=') return x === y; if (a[0] === '!=') return x !== y;
      if (a[0] === '+' && (typeof x === 'string' || typeof y === 'string')) return (F.show(x) + F.show(y)).slice(0, MAX_STR);
      if ('< > <= >='.split(' ').includes(a[0])) { if (typeof x !== typeof y || typeof x === 'boolean') fail('type', F.show(typeof x === 'number' ? y : x)); return a[0] === '<' ? x < y : a[0] === '>' ? x > y : a[0] === '<=' ? x <= y : x >= y; }
      num(x); num(y);
      switch (a[0]) { case '+': return ok(x + y); case '-': return ok(x - y); case '*': return ok(x * y); case '^': return ok(x ** y); case '/': return y === 0 ? fail('zero') : ok(x / y);
        /* reszta i dzielenie całkowite jak w matematyce i w Pythonie: (-7) mod 2 = 1 */
        case '//': return y === 0 ? fail('zero') : ok(Math.floor(x / y)); case '%': return y === 0 ? fail('zero') : ok(x - y * Math.floor(x / y)); } fail('token', a[0]);
    }; return ev(a);
  };
  const lines = t => String(t).split('\n').map(s => s.trim()).filter(Boolean);
  /* Blok: instrukcje, warunek, pytanie do klasy („Czy pada?”) albo sam opis. */
  F.parseBlock = b => {
    const t = String(b.t || '').trim();
    try {
      if (b.k === 'if') {
        const s = t.replace(/\s*\?$/, ''); if (!s) fail('empty'); const code = /[=<>≤≥≠]/.test(s); let T, a; try { T = F.lex(s); a = F.parseExpr(T); } catch (e) { if (code) throw e; return { kind: 'ask' }; }
        return !code && T.every(q => q.t === 'id') ? { kind: 'ask', maybe: a, T } : { kind: 'cond', a, T };
      }
      if (!['op', 'io', 'doc'].includes(b.k)) return { kind: 'text' };
      const st = []; let plain = 0;
      for (const ln of lines(t)) {
        let T; const first = (/^[\p{L}_]+/u.exec(ln) || [''])[0].toLowerCase(), key = READ.has(first) || WRITE.has(first), as = /=|←|(?:\+\+|--)\s*(?:;|$)/.test(ln); if (!key && !as) { plain++; continue; } T = F.lex(ln);
        const parts = [[]]; for (const q of T) q.t === 'op' && q.v === ';' ? parts.push([]) : parts[parts.length - 1].push(q);
        for (const P of parts.filter(p => p.length)) {
          const w = P[0].t === 'id' ? P[0].v.toLowerCase() : '', nx = P[1];
          if (READ.has(w) && nx && (nx.t === 'id' || nx.v === '(')) { const g = [[]]; for (const q of P.slice(1)) { if (q.v === ',' && q.t === 'op') g.push([]); else if (q.t === 'id') g[g.length - 1].push(q.v); else if (!(q.t === 'op' && (q.v === '(' || q.v === ')'))) fail('token', q.s); } /* „podaj liczbę n” czyta n */ st.push({ c: 'read', names: g.map(x => x.length ? x[x.length - 1] : fail('name')) }); continue; }
          if (WRITE.has(w) && nx && !(nx.t === 'op' && ['=', '←'].includes(nx.v))) { const g = [[]]; let dep = 0; for (const q of P.slice(1)) { if (q.t === 'op') dep += q.v === '(' ? 1 : q.v === ')' ? -1 : 0; if (q.t === 'op' && q.v === ',' && !dep) g.push([]); else g[g.length - 1].push(q); } if (P[1].v === '(' && g.length === 1) { let d = 0, k = -1; for (let i = 1; i < P.length; i++) { if (P[i].t === 'op') d += P[i].v === '(' ? 1 : P[i].v === ')' ? -1 : 0; if (!d) { k = i; break; } } if (k === P.length - 1) { const inner = P.slice(2, -1); g.length = 0; g.push([]); d = 0; for (const q of inner) { if (q.t === 'op') d += q.v === '(' ? 1 : q.v === ')' ? -1 : 0; if (q.t === 'op' && q.v === ',' && !d) g.push([]); else g[g.length - 1].push(q); } } } st.push({ c: 'write', a: g.map(F.parseExpr) }); continue; }
          if (P[0].t !== 'id') fail('name', P[0].s); if (!nx) fail('token', P[0].s); const name = P[0].v;
          if (nx.v === '++' || nx.v === '--') { st.push({ c: 'set', name, a: [nx.v[0], ['var', name], ['val', 1]] }); continue; }
          if (nx.t === 'op' && /^[-+*/]=$/.test(nx.v)) { st.push({ c: 'set', name, a: [nx.v[0], ['var', name], F.parseExpr(P.slice(2))] }); continue; }
          if (nx.t !== 'op' || nx.v !== '=' && nx.v !== '←') fail('token', nx.s); st.push({ c: 'set', name, a: F.parseExpr(P.slice(2)) });
        }
      }
      return st.length ? { kind: 'code', st } : { kind: 'text' };
    } catch (e) { if (!e.code) throw e; return { kind: 'bad', err: { code: e.code, arg: e.arg } }; }
  };
  /* Warunek z podstawionymi wartościami: „n mod 2 = 0” dla n = 7 to „7 mod 2 = 0”. */
  const filled = (T, V) => T.map(q => q.t === 'id' && q.v in V ? typeof V[q.v] === 'string' ? `"${V[q.v]}"` : F.show(V[q.v]) : q.s).join(' ').replace(/\( /g, '(').replace(/ \)/g, ')');

  /* ---------- dane schematu ---------- */
  /* { b: [{ id, k, x, y, t }], l: [{ a, b, s, p, q }] } – x, y to środek bloku, s: yes/no przy warunku, p i q: strony wyjścia i wejścia. */
  F.KINDS = { start: 'Początek|Start', end: 'Koniec|End', op: 'Operacja|Process', if: 'Warunek|Decision', io: 'Wejście i wyjście|Input and output', sub: 'Podprogram|Subroutine', doc: 'Dokument|Document', dot: 'Łącznik|Connector', note: 'Komentarz|Comment' };
  const SIDES = ['n', 'e', 's', 'w'], cache = new WeakMap(), raw = v => v && typeof v === 'object' ? v : {};
  F.clean = data => {
    data = raw(data); if (cache.has(data)) return cache.get(data); const ids = new Set(), b = [], l = [], n = v => typeof v === 'number' && isFinite(v) ? KB.clamp(v, -8000, 8000) : 0;
    for (const q of (Array.isArray(data.b) ? data.b : []).slice(0, F.MAX_BLOCKS)) { if (!q || typeof q !== 'object' || !has(F.KINDS, q.k)) continue; const id = String(q.id ?? '').slice(0, 40); if (!id || ids.has(id)) continue; ids.add(id); b.push({ id, k: q.k, x: n(q.x), y: n(q.y), t: typeof q.t === 'string' ? q.t.slice(0, F.MAX_TEXT) : '' }); }
    const K = new Map(b.map(q => [q.id, q])), used = new Set();
    for (const q of (Array.isArray(data.l) ? data.l : []).slice(0, 200)) { if (!q || typeof q !== 'object') continue; const A = K.get(String(q.a)), B = K.get(String(q.b)); if (!F.canLink(A, B)) continue; const s = A.k === 'if' ? q.s === 'no' ? 'no' : 'yes' : '', key = A.id + '\n' + s; if (used.has(key)) continue; used.add(key); const o = { a: A.id, b: B.id, s }; o.p = SIDES.includes(q.p) ? q.p : s === 'no' ? 'e' : 's'; if (SIDES.includes(q.q)) o.q = q.q; l.push(o); }
    const r = { b, l }; cache.set(data, r); return r;
  };
  F.canLink = (A, B) => !!(A && B && A !== B && A.id !== B.id && A.k !== 'end' && A.k !== 'note' && B.k !== 'start' && B.k !== 'note');
  /* Nowe połączenie. Zwraca dane albo null, gdy warunek ma już oba wyjścia. */
  F.link = (d, a, b, o = {}) => {
    const A = d.b.find(q => q.id === a), B = d.b.find(q => q.id === b); if (!F.canLink(A, B)) return null; let s = ''; const mine = d.l.filter(q => q.a === a);
    if (A.k === 'if') { const same = o.p && mine.find(q => q.p === o.p); s = o.s || (same ? same.s : !mine.some(q => q.s === 'yes') ? 'yes' : !mine.some(q => q.s === 'no') ? 'no' : null); if (!s) return null; }
    const free = SIDES.filter(q => !mine.some(m => m.p === q && m.s !== s)), p = o.p || (s === 'no' ? ['e', 'w', 's'] : ['s', 'w', 'e']).find(q => free.includes(q)) || 's', n = { a, b, s, p }; if (o.q) n.q = o.q; return { ...d, l: [...d.l.filter(q => !(q.a === a && q.s === s)), n] };
  };
  F.newId = d => { let i = 1; while (d.b.some(q => q.id === 'b' + i)) i++; return 'b' + i; };

  /* ---------- układ ---------- */
  F.TS = 22; const LH = 1.27;
  F.label = b => b.t.trim() ? b.t : b.k === 'start' ? 'START' : b.k === 'end' ? KB.lang === 'en' ? 'END' : 'STOP' : '';
  F.size = b => {
    const t = F.label(b), f = { size: F.TS, bold: b.k === 'start' || b.k === 'end' }, LS = KB.layout({ text: t || ' ', ...f }, b.k === 'if' ? 200 : b.k === 'dot' ? 60 : 260), tw = Math.max(...LS.map(s => KB.measure(s, f))), th = LS.length * F.TS * LH, up = (v, m) => Math.ceil(Math.max(v, m) / 20) * 20; let w, h;
    if (b.k === 'if') { w = up(tw * 1.5 + 40, 180); h = up(th / (1 - tw / w) + 12, 100); } else if (b.k === 'dot') w = h = up(Math.hypot(tw, th) + 8, 60); else { w = up(tw + (b.k === 'io' ? 70 : b.k === 'sub' ? 60 : 40), 140); h = up(th + (b.k === 'doc' ? 38 : 26), 60); }
    return { ...b, w, h, LS, th };
  };
  const DIR = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
  F.port = (r, s) => [r.x + DIR[s][0] * (r.w / 2 - (r.k === 'io' ? 10 : 0)), r.y + DIR[s][1] * (r.h / 2 - (r.k === 'doc' && s === 's' ? 5 : 0))];
  const cross = (a, b, r, m) => { const x0 = r.x - r.w / 2 - m, x1 = r.x + r.w / 2 + m, y0 = r.y - r.h / 2 - m, y1 = r.y + r.h / 2 + m; return Math.max(a[0], b[0]) > x0 && Math.min(a[0], b[0]) < x1 && Math.max(a[1], b[1]) > y0 && Math.min(a[1], b[1]) < y1; };
  const tidy = P => { const o = []; for (const p of P) { const n = o.length; if (n && Math.abs(o[n - 1][0] - p[0]) < .01 && Math.abs(o[n - 1][1] - p[1]) < .01) continue; if (n > 1) { const [a, b] = [o[n - 2], o[n - 1]]; if (a[0] === b[0] && b[0] === p[0] && (b[1] - a[1]) * (p[1] - b[1]) > 0 || a[1] === b[1] && b[1] === p[1] && (b[0] - a[0]) * (p[0] - b[0]) > 0) o.pop(); } o.push(p); } return o; };
  /* Wybiera najtańszą drogę po liniach poziomych i pionowych: bez przecinania bloków, z małą liczbą zakrętów. */
  function route(A, pa, B, pb, R, used) {
    const ST = 30, a = F.port(A, pa), b = F.port(B, pb), a1 = [a[0] + DIR[pa][0] * ST, a[1] + DIR[pa][1] * ST], b1 = [b[0] + DIR[pb][0] * ST, b[1] + DIR[pb][1] * ST]; let best = null, bc = 1 / 0;
    const go = mid => { const P = tidy([a, a1, ...mid, b1, b]); let c = 40 * (P.length - 2), hit = 0; for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i]; c += Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]); for (const r of R) if (cross(p, q, r, r === A || r === B ? -3 : 8)) hit++; for (const [u, v] of used) if (p[0] === q[0] && u[0] === v[0] && Math.abs(p[0] - u[0]) < 8) c += 2 * Math.max(0, Math.min(Math.max(p[1], q[1]), Math.max(u[1], v[1])) - Math.max(Math.min(p[1], q[1]), Math.min(u[1], v[1]))); else if (p[1] === q[1] && u[1] === v[1] && Math.abs(p[1] - u[1]) < 8) c += 2 * Math.max(0, Math.min(Math.max(p[0], q[0]), Math.max(u[0], v[0])) - Math.max(Math.min(p[0], q[0]), Math.min(u[0], v[0]))); } c += hit * 1e5; if (c < bc) { bc = c; best = P; } };
    const X = new Set([a1[0], b1[0], (a1[0] + b1[0]) / 2]), Y = new Set([a1[1], b1[1], (a1[1] + b1[1]) / 2]); for (const r of R) { X.add(r.x - r.w / 2 - 34).add(r.x + r.w / 2 + 34); Y.add(r.y - r.h / 2 - 30).add(r.y + r.h / 2 + 30); }
    for (const x of X) go([[x, a1[1]], [x, b1[1]]]); for (const y of Y) go([[a1[0], y], [b1[0], y]]);
    if (bc >= 1e5) for (const x of X) for (const y of Y) { go([[a1[0], y], [x, y], [x, b1[1]]]); go([[x, a1[1]], [x, y], [b1[0], y]]); }
    return { P: best, c: bc };
  }
  /* TAK i NIE stają po tej stronie linii, w którą linia nie skręca. */
  const label = (p, x, y, t) => p === 's' || p === 'n' ? { x: t && t[0] > x ? x - 9 : x + 9, y: y + (p === 's' ? 16 : -16), al: t && t[0] > x ? 'right' : 'left' } : { x: x + (p === 'e' ? 6 : -6), y: t && t[1] < y ? y + 16 : y - 15, al: p === 'e' ? 'left' : 'right' };
  F.layout = data => {
    const d = F.clean(data), R = d.b.map(F.size), K = new Map(R.map(r => [r.id, r])), used = [], L = d.l.map(l => {
      const A = K.get(l.a), B = K.get(l.b); let z = null; for (const q of l.q ? [l.q] : ['n', 'w', 'e', 's']) { const r = route(A, l.p, B, q, R, used), c = r.c + (q === 'n' ? 0 : q === 's' ? 60 : 15); if (!z || c < z.c) z = { P: r.P, c, q }; }
      for (let i = 1; i < z.P.length; i++) used.push([z.P[i - 1], z.P[i]]); const [x, y] = z.P[0]; return { ...l, P: z.P, side: z.q, lab: l.s ? label(l.p, x, y, z.P[2]) : null };
    });
    const box = R.map(r => ({ x: r.x - r.w / 2, y: r.y - r.h / 2, w: r.w, h: r.h })); for (const l of L) { for (const p of l.P) box.push({ x: p[0], y: p[1], w: 0, h: 0 }); if (l.lab) box.push({ x: l.lab.x - (l.lab.al === 'right' ? 46 : 0), y: l.lab.y - 12, w: 46, h: 24 }); }
    return { R, L, K, box: KB.pad(KB.union(box) || { x: 0, y: 0, w: 200, h: 100 }, 10) };
  };

  /* ---------- sprawdzanie ---------- */
  const jump = (d, b) => b.k === 'dot' && b.t.trim() ? d.b.find(q => q !== b && q.k === 'dot' && q.t.trim() === b.t.trim() && d.l.some(l => l.a === q.id)) : null;
  /* Lista uwag: { code, id }. Pusta lista to schemat gotowy do przejścia. */
  F.check = data => {
    const d = F.clean(data), out = [], S = d.b.filter(q => q.k === 'start'), put = (code, b, err) => out.push({ code, id: b ? b.id : null, ...err && { err } });
    if (!S.length) put('nostart'); if (S.length > 1) S.slice(1).forEach(b => put('manystart', b)); if (!d.b.some(q => q.k === 'end')) put('noend');
    const seen = new Set(), st = S.slice(0, 1); while (st.length) { const b = st.pop(); if (!b || seen.has(b.id)) continue; seen.add(b.id); const o = d.l.filter(l => l.a === b.id); for (const l of o) st.push(d.b.find(q => q.id === l.b)); if (!o.length) st.push(jump(d, b)); }
    for (const b of d.b) {
      if (b.k === 'note') continue; const i = d.l.some(l => l.b === b.id) || b.k === 'dot' && d.b.some(q => jump(d, q) === b), o = d.l.filter(l => l.a === b.id), out0 = o.length > 0 || b.k === 'end' || jump(d, b);
      if (!i && !o.length && b.k !== 'start') put('alone', b); else { if (!i && b.k !== 'start') put('noin', b); else if (!seen.has(b.id) && b.k !== 'start' && S.length) put('unreach', b); if (b.k === 'if') { if (!o.some(l => l.s === 'yes')) put('noyes', b); if (!o.some(l => l.s === 'no')) put('nono', b); } else if (!out0) put('noout', b); }
      const p = F.parseBlock(b); if (p.kind === 'bad') put('syntax', b, p.err);
    } return out;
  };

  /* ---------- przejście ---------- */
  /* Wartość wpisana przez użytkownika: liczba (także z przecinkiem) albo tekst. */
  F.input = s => { s = String(s).trim().slice(0, MAX_STR); const n = s.replace(',', '.').replace('−', '-'); return /^-?\d+(\.\d+)?$/.test(n) && Math.abs(+n) <= Number.MAX_SAFE_INTEGER ? +n : s; };
  /* Liczy wszystkie stany od początku, więc krok wstecz to po prostu poprzedni stan.
     Stan: { at, via, vars, out, note, wait?, err?, end? }. Czeka (wait), gdy zabrakło wartości z inputs albo odpowiedzi z choices. */
  F.run = (data, inputs = [], choices = [], limit = F.MAX_STEPS) => {
    const d = F.clean(data), S = []; let cur = d.b.find(q => q.k === 'start'), via = -1, V = Object.create(null), out = [], ni = 0, nc = 0; if (!cur) return [{ at: null, via, vars: V, out, note: null, err: { code: 'nostart' } }];
    const P = new Map(d.b.map(b => [b.id, F.parseBlock(b)]));
    for (; ;) {
      const p = P.get(cur.id); let note = { c: 'text' }, res = null; const push = o => S.push({ at: cur.id, via, vars: V, out, note, ...o });
      if (S.length >= limit) { push({ note: null, err: { code: 'limit', arg: String(limit) } }); return S; }
      try {
        if (p.kind === 'bad') fail(p.err.code, p.err.arg);
        if (p.kind === 'code') {
          const need = p.st.filter(s => s.c === 'read').flatMap(s => s.names); if (inputs.length - ni < need.length) { push({ note: null, wait: { input: need } }); return S; }
          const W = Object.assign(Object.create(null), V), ch = [], io = []; let o = out; for (const s of p.st) { if (s.c === 'write') { const t = s.a.map(a => F.show(F.evaluate(a, W))).join(' ').slice(0, MAX_STR); o = [...o, t].slice(-MAX_OUT); io.push(t); } else for (const [n, f] of s.c === 'set' ? [[s.name, () => F.evaluate(s.a, W)]] : s.names.map(n => [n, () => inputs[ni++]])) { W[n] = f(); if (!ch.includes(n)) ch.push(n); } }
          if (Object.keys(W).length > MAX_VARS) fail('vars'); V = W; out = o; note = { c: 'code', set: ch, out: io };
        } else if (p.kind === 'cond') { res = bool(F.evaluate(p.a, V)); note = { c: 'cond', text: filled(p.T, V), res }; }
        else if (p.kind === 'ask') { const v = p.maybe && p.maybe[1] in V && typeof V[p.maybe[1]] === 'boolean'; if (v) { res = V[p.maybe[1]]; note = { c: 'cond', text: filled(p.T, V), res }; } else { if (nc >= choices.length) { push({ note: null, wait: { ask: cur.t.trim() } }); return S; } res = !!choices[nc++]; note = { c: 'ask', res }; } }
      } catch (e) { if (!e.code) throw e; push({ note: null, err: { code: e.code, arg: e.arg } }); return S; }
      if (cur.k === 'end') { push({ end: true }); return S; } push({});
      const i = d.l.findIndex(l => l.a === cur.id && (cur.k !== 'if' || l.s === (res ? 'yes' : 'no'))); if (i < 0) { const j = jump(d, cur); if (j) { cur = j; via = -1; continue; } S[S.length - 1] = { ...S[S.length - 1], err: { code: 'stuck' } }; return S; } via = i; cur = d.b.find(q => q.id === d.l[i].b);
    }
  };

  /* ---------- gotowe schematy ---------- */
  const B = (id, k, x, y, t = '') => ({ id, k, x, y, t }), J = (a, b, p, q, s) => ({ a, b, p, ...q && { q }, ...s && { s } });
  F.TEMPLATES = { rain: 'Czy pada deszcz?|Is it raining?', even: 'Parzysta czy nie?|Even or odd?', bigger: 'Większa z dwóch liczb|Larger of two numbers', sum: 'Suma od 1 do n|Sum from 1 to n', fact: 'Silnia|Factorial', gcd: 'NWD (algorytm Euklidesa)|GCD (Euclidean algorithm)', prime: 'Czy liczba jest pierwsza?|Is the number prime?' };
  F.template = (name, lang = KB.lang) => {
    const T = s => s.split('|')[lang === 'en' ? 1 : 0], R = T('wczytaj|read'), W = T('wypisz|print');
    return ({
      empty: () => ({ b: [B('s', 'start', 0, 0), B('e', 'end', 0, 260)], l: [] }),
      rain: () => ({ b: [B('s', 'start', 0, 0), B('c', 'if', 0, 130, T('Czy pada deszcz?|Is it raining?')), B('y', 'op', -200, 270, T('Weź parasol|Take an umbrella')), B('n', 'op', 200, 270, T('Zostaw parasol w domu|Leave the umbrella at home')), B('g', 'op', 0, 390, T('Wyjdź z domu|Go outside')), B('e', 'end', 0, 500)], l: [J('s', 'c', 's', 'n'), J('c', 'y', 'w', 'n', 'yes'), J('c', 'n', 'e', 'n', 'no'), J('y', 'g', 's', 'w'), J('n', 'g', 's', 'e'), J('g', 'e', 's', 'n')] }),
      even: () => ({ b: [B('s', 'start', 0, 0), B('r', 'io', 0, 110, `${R} n`), B('c', 'if', 0, 240, 'n mod 2 = 0'), B('y', 'io', -210, 380, `${W} "${T('parzysta|even')}"`), B('n', 'io', 210, 380, `${W} "${T('nieparzysta|odd')}"`), B('e', 'end', 0, 500)], l: [J('s', 'r', 's', 'n'), J('r', 'c', 's', 'n'), J('c', 'y', 'w', 'n', 'yes'), J('c', 'n', 'e', 'n', 'no'), J('y', 'e', 's', 'w'), J('n', 'e', 's', 'e')] }),
      bigger: () => ({ b: [B('s', 'start', 0, 0), B('r', 'io', 0, 110, `${R} a, b`), B('c', 'if', 0, 240, 'a > b'), B('y', 'io', -190, 380, `${W} a`), B('n', 'io', 190, 380, `${W} b`), B('e', 'end', 0, 500)], l: [J('s', 'r', 's', 'n'), J('r', 'c', 's', 'n'), J('c', 'y', 'w', 'n', 'yes'), J('c', 'n', 'e', 'n', 'no'), J('y', 'e', 's', 'w'), J('n', 'e', 's', 'e')] }),
      sum: () => { const v = T('suma|total'); return { b: [B('s', 'start', 0, 0), B('r', 'io', 0, 110, `${R} n`), B('i', 'op', 0, 240, `${v} = 0\ni = 1`), B('c', 'if', 0, 380, 'i <= n'), B('o', 'op', 0, 530, `${v} = ${v} + i\ni = i + 1`), B('w', 'io', 270, 380, `${W} ${v}`), B('e', 'end', 270, 530)], l: [J('s', 'r', 's', 'n'), J('r', 'i', 's', 'n'), J('i', 'c', 's', 'n'), J('c', 'o', 's', 'n', 'yes'), J('o', 'c', 'w', 'w'), J('c', 'w', 'e', 'w', 'no'), J('w', 'e', 's', 'n')] }; },
      fact: () => { const v = T('silnia|result'); return { b: [B('s', 'start', 0, 0), B('r', 'io', 0, 110, `${R} n`), B('i', 'op', 0, 240, `${v} = 1\ni = 2`), B('c', 'if', 0, 380, 'i <= n'), B('o', 'op', 0, 530, `${v} = ${v} * i\ni = i + 1`), B('w', 'io', 270, 380, `${W} ${v}`), B('e', 'end', 270, 530)], l: [J('s', 'r', 's', 'n'), J('r', 'i', 's', 'n'), J('i', 'c', 's', 'n'), J('c', 'o', 's', 'n', 'yes'), J('o', 'c', 'w', 'w'), J('c', 'w', 'e', 'w', 'no'), J('w', 'e', 's', 'n')] }; },
      gcd: () => ({ b: [B('s', 'start', 0, 0), B('r', 'io', 0, 110, `${R} a, b`), B('c', 'if', 0, 240, 'b ≠ 0'), B('o', 'op', 0, 410, 'r = a mod b\na = b\nb = r'), B('w', 'io', 270, 240, `${W} a`), B('e', 'end', 270, 390)], l: [J('s', 'r', 's', 'n'), J('r', 'c', 's', 'n'), J('c', 'o', 's', 'n', 'yes'), J('o', 'c', 'w', 'w'), J('c', 'w', 'e', 'w', 'no'), J('w', 'e', 's', 'n')] }),
      prime: () => ({ b: [B('s', 'start', 0, 0), B('r', 'io', 0, 100, `${R} n`), B('z', 'if', 0, 230, 'n < 2'), B('i', 'op', 0, 370, 'd = 2'), B('c', 'if', 0, 500, 'd * d <= n'), B('m', 'if', 0, 660, 'n mod d = 0'), B('o', 'op', -280, 660, 'd = d + 1'), B('y', 'io', 600, 500, `${W} "${T('pierwsza|prime')}"`), B('n', 'io', 320, 660, `${W} "${T('nie jest pierwsza|not prime')}"`), B('e', 'end', 600, 800)], l: [J('s', 'r', 's', 'n'), J('r', 'z', 's', 'n'), J('z', 'n', 'e', 'n', 'yes'), J('z', 'i', 's', 'n', 'no'), J('i', 'c', 's', 'n'), J('c', 'm', 's', 'n', 'yes'), J('c', 'y', 'e', 'w', 'no'), J('m', 'n', 'e', 'w', 'yes'), J('m', 'o', 'w', 'e', 'no'), J('o', 'c', 'n', 'w'), J('y', 'e', 's', 'n'), J('n', 'e', 's', 'w')] })
    })[name]();
  };
  G.KapiFlow = F; if (typeof module !== 'undefined' && module.exports) module.exports = F;
})(typeof window !== 'undefined' ? window : globalThis);
