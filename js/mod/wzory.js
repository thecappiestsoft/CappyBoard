/* CappyBoard – wzory matematyczne w zapisie LaTeX: czytanie, układ na płótnie, okno edycji. Samodzielny moduł; czytanie i układ działają też w Node. © 2026 CappySoft.pl, licencja MIT */
(function (G) {
  'use strict';
  const KB = G.KB = G.KB || {}, WZ = KB.wzory = {}, MAXLEN = 4000, MAXDEEP = 40;

  /* ---------- symbole ---------- */
  const SYM = {}, put = (k, s) => s.trim().split(/\s+/).forEach(p => { const i = p.indexOf('='); SYM[p.slice(0, i)] = [p.slice(i + 1), k]; });
  put('it', 'alpha=α beta=β gamma=γ delta=δ epsilon=ε varepsilon=ε zeta=ζ eta=η theta=θ vartheta=ϑ iota=ι kappa=κ lambda=λ mu=μ nu=ν xi=ξ omicron=ο pi=π rho=ρ sigma=σ varsigma=ς tau=τ upsilon=υ phi=φ varphi=φ chi=χ psi=ψ omega=ω');
  put('ord', 'Gamma=Γ Delta=Δ Theta=Θ Lambda=Λ Xi=Ξ Pi=Π Sigma=Σ Upsilon=Υ Phi=Φ Psi=Ψ Omega=Ω infty=∞ partial=∂ nabla=∇ emptyset=∅ varnothing=∅ forall=∀ exists=∃ nexists=∄ neg=¬ lnot=¬ angle=∠ measuredangle=∡ triangle=△ degree=° circ=° hbar=ℏ ell=ℓ Re=ℜ Im=ℑ ldots=… dots=… cdots=⋯ vdots=⋮ ddots=⋱ prime=′ square=□ checkmark=✓ bullet=• pln=zł euro=€');
  put('bin', 'pm=± mp=∓ times=× cdot=· div=÷ ast=∗ star=⋆ cup=∪ cap=∩ setminus=∖ land=∧ wedge=∧ lor=∨ vee=∨ oplus=⊕ otimes=⊗ colon=:');
  put('rel', 'le=≤ leq=≤ leqslant=≤ ge=≥ geq=≥ geqslant=≥ ne=≠ neq=≠ approx=≈ equiv=≡ sim=∼ simeq=≃ cong=≅ propto=∝ ll=≪ gg=≫ in=∈ notin=∉ ni=∋ subset=⊂ subseteq=⊆ supset=⊃ supseteq=⊇ nsubseteq=⊈ parallel=∥ nparallel=∦ perp=⊥ mid=∣ nmid=∤ to=→ rightarrow=→ leftarrow=← leftrightarrow=↔ Rightarrow=⇒ implies=⇒ Leftarrow=⇐ Leftrightarrow=⇔ iff=⇔ longrightarrow=⟶ mapsto=↦ uparrow=↑ downarrow=↓ nearrow=↗ searrow=↘ rightleftharpoons=⇌ vdash=⊢ models=⊨');
  put('big', 'sum=∑ prod=∏ coprod=∐ bigcup=⋃ bigcap=⋂ int=∫ iint=∬ iiint=∭ oint=∮');
  /* Nazwy funkcji pismem prostym: polskie (tg, ctg, NWD) i angielskie (tan, cot, gcd). */
  const FN = new Set('sin cos tan cot sec csc tg ctg arcsin arccos arctan arccot arctg arcctg sinh cosh tanh coth tgh ctgh log ln lg exp det dim ker rank arg sgn gcd lcm NWD NWW Re Im'.split(' ')), FNLIM = new Set(['lim', 'max', 'min', 'sup', 'inf']);
  delete SYM.Re; delete SYM.Im;
  const DEL = { '(': '(', ')': ')', '[': '[', ']': ']', '|': '|', '.': '', '/': '/', '<': '⟨', '>': '⟩', '\\{': '{', '\\}': '}', '\\|': '‖', '\\langle': '⟨', '\\rangle': '⟩', '\\lfloor': '⌊', '\\rfloor': '⌋', '\\lceil': '⌈', '\\rceil': '⌉', '\\vert': '|', '\\Vert': '‖', '\\lvert': '|', '\\rvert': '|', '\\lbrace': '{', '\\rbrace': '}' };
  const OPEN = new Set(['(', '[', '{', '⟨', '⌊', '⌈']), CLOSE = new Set([')', ']', '}', '⟩', '⌋', '⌉']);
  const SPACE = { ',': .17, ':': .22, ';': .28, '!': -.17, ' ': .28, quad: 1, qquad: 2, enspace: .5, thinspace: .17 };
  const ACC = new Set(['vec', 'overrightarrow', 'overline', 'bar', 'underline', 'hat', 'widehat', 'tilde', 'dot', 'ddot', 'overarc', 'cancel']);
  const BB = { R: 'ℝ', N: 'ℕ', Z: 'ℤ', Q: 'ℚ', C: 'ℂ', P: 'ℙ' }, ENV = { matrix: ['', ''], pmatrix: ['(', ')'], bmatrix: ['[', ']'], Bmatrix: ['{', '}'], vmatrix: ['|', '|'], Vmatrix: ['‖', '‖'], cases: ['{', ''], aligned: ['', ''], align: ['', ''], array: ['', ''] };

  /* ---------- czytanie zapisu ---------- */
  /* parse(tex) → { ast, errors: [{ code, at, what }] }. Nigdy nie rzuca wyjątku: błędny zapis daje tyle, ile się da. */
  WZ.parse = src => {
    const s = String(src ?? '').slice(0, MAXLEN), errors = []; let p = 0, deep = 0;
    const err = (code, at, what) => { if (errors.length < 20) errors.push({ code, at, what: what || '' }); }, row = b => b.length === 1 ? b[0] : { t: 'row', b };
    const ws = () => { const q = p; while (p < s.length && /\s/.test(s[p])) p++; return p > q; };
    const cmdAt = () => { const m = /^\\([a-zA-Z]+|[^])/.exec(s.slice(p, p + 40)); return m ? m[1] : ''; };
    const stopHere = () => { if (s[p] === '&') return true; if (s[p] !== '\\') return false; const c = cmdAt(); return c === '\\' || c === 'right' || c === 'end'; };
    function list(until) { const out = []; if (++deep > MAXDEEP) { err('deep', p); p = s.length; deep--; return out; } for (;;) { const sp = ws(); if (p >= s.length || until && s[p] === until || stopHere()) break; if (s[p] === '}') { err('brace', p); p++; continue; } const n = atom(sp); if (n) out.push(...n); } deep--; return pair(out); }
    /* Zwykłe nawiasy dostają wysokość zawartości, jak \left( … \right). */
    function pair(L) { const o = [], st = []; for (const n of L) { const b = n.t === 'scr' ? n.b : n; if (b && b.t === 'sym' && b.k === 'open') { st.push(o.length); o.push(n); } else if (b && b.t === 'sym' && b.k === 'close' && st.length) { const i = st.pop(), l = o[i], f = l.t === 'sym' ? { t: 'fence', l: l.c, r: b.c, b: o.splice(i).slice(1) } : null; if (!f) { o.push(n); continue; } o.push(n.t === 'scr' ? { ...n, b: f } : f); } else o.push(n); } return o; }
    function group() { const at = p++; const b = list('}'); if (s[p] === '}') p++; else err('open', at); if (!b.length) return { t: 'hole' }; if (b.length === 1 && b[0].t === 'sym' && b[0].k === 'punct') return { ...b[0], k: 'ord' }; return b.length === 1 && b[0].t !== 'sym' ? b[0] : { t: 'row', b }; }
    function raw() { ws(); if (s[p] !== '{') { const c = s[p] || ''; p++; return c; } let d = 0, q = p; for (; q < s.length; q++) { if (s[q] === '{') d++; else if (s[q] === '}' && !--d) break; } const r = s.slice(p + 1, q); if (q >= s.length) err('open', p); p = Math.min(s.length, q + 1); return r; }
    function arg(name, at) { ws(); if (p >= s.length || s[p] === '}' || stopHere() || s[p] === '^' || s[p] === '_') { err('arg', at, name); return { t: 'hole' }; } if (s[p] === '{') return group(); if (/\d/.test(s[p])) return { t: 'num', c: s[p++] }; const n = one(false); return n && n.length ? row(n) : { t: 'hole' }; }
    function delim(at) { ws(); let k = s[p]; if (k === '\\') { k = '\\' + cmdAt(); } if (k === undefined || !Object.hasOwn(DEL, k)) { err('delim', at); return ''; } p += k.length; return DEL[k]; }
    function command(sp) {
      const at = p, c = cmdAt(); p += 1 + c.length; if (!c) { return null; }
      if (Object.hasOwn(SPACE, c)) return { t: 'sp', w: SPACE[c] };
      if ('{}'.includes(c)) return { t: 'sym', c, k: c === '{' ? 'open' : 'close' }; if (c === '|') return { t: 'sym', c: '‖', k: 'ord' }; if ('%$#_&'.includes(c)) return { t: 'sym', c, k: 'ord' };
      if (Object.hasOwn(SYM, c)) { const [ch, k] = SYM[c]; return k === 'big' ? { t: 'big', c: ch, lim: !/[∫∬∭∮]/.test(ch) } : { t: 'sym', c: ch, k }; }
      if (FN.has(c)) return { t: 'fn', c }; if (FNLIM.has(c)) return { t: 'fn', c, lim: true };
      if (Object.hasOwn(DEL, '\\' + c)) { const ch = DEL['\\' + c]; return { t: 'sym', c: ch, k: /^l(vert|brace)/.test(c) || OPEN.has(ch) ? 'open' : /^r(vert|brace)/.test(c) || CLOSE.has(ch) ? 'close' : 'ord' }; }
      if (/^[dt]?frac$/.test(c)) { const n = arg(c, at), d = arg(c, at); return { t: 'frac', n, d, s: c[0] === 'f' ? '' : c[0] }; }
      if (c === 'binom') { const n = arg(c, at), d = arg(c, at); return { t: 'fence', l: '(', r: ')', b: [{ t: 'frac', n, d, bare: true }] }; }
      if (c === 'sqrt') { ws(); let i = null; if (s[p] === '[') { p++; const L = list(']'); if (s[p] === ']') p++; else err('open', at); i = row(L); } return { t: 'sqrt', i, b: arg(c, at) }; }
      if (ACC.has(c)) return { t: 'acc', k: c === 'bar' ? 'overline' : c, b: arg(c, at) };
      if (/^(text|textrm|mathrm|operatorname|textbf|textit)$/.test(c)) return { t: 'text', c: raw(), f: c === 'textbf' ? 'bf' : c === 'textit' ? 'it' : 'rm' };
      if (c === 'mathbf' || c === 'boldsymbol') return { t: 'text', c: raw(), f: 'bf' }; if (c === 'mathbb') { const r = raw(); return { t: 'text', c: [...r].map(x => BB[x] || x).join(''), f: 'rm' }; }
      if (c === 'textcolor') { const k = raw().trim(); return { t: 'col', c: k, b: arg(c, at) }; }
      if (c === 'limits' || c === 'nolimits' || c === 'displaystyle') return null;
      if (c === 'left') { const l = delim(at), b = list(); let r = ''; if (s[p] === '\\' && cmdAt() === 'right') { p += 6; r = delim(p); } else err('right', at); return { t: 'fence', l, r, b }; }
      if (c === 'begin') { const k = raw().replace('*', ''); if (!Object.hasOwn(ENV, k)) err('cmd', at, 'begin{' + k + '}'); if (k === 'array') { ws(); if (s[p] === '{') raw(); } const rows = grid(); if (s[p] === '\\' && cmdAt() === 'end') { p += 4; raw(); } else err('end', at, k); const [l, r] = ENV[k] || ['', ''], g = { t: 'grid', rows, k: /^align/.test(k) ? 'eq' : k === 'cases' ? 'left' : 'mid' }; return l || r ? { t: 'fence', l, r, b: [g] } : g; }
      err('cmd', at, '\\' + c); return { t: 'text', c: '\\' + c, f: 'rm' };
    }
    function grid() { const rows = [[]]; for (;;) { rows[rows.length - 1].push({ t: 'row', b: list() }); if (s[p] === '&') p++; else if (s[p] === '\\' && cmdAt() === '\\') { p += 2; rows.push([]); } else if (s[p] === '\\' && cmdAt() === 'right' && !deep) { err('left', p); p += 6; delim(p); } else break; if (rows.length > 60) break; } if (rows.length > 1) { const l = rows[rows.length - 1]; if (l.length === 1 && !l[0].b.length) rows.pop(); } return rows; }
    /* Jeden składnik bez indeksów. Przecinek między cyframi bez odstępu jest dziesiętny: 3,14; lista to „1, 2, 3”. */
    function one() {
      const c = s[p], at = p; if (c === '{') return [group()]; if (c === '\\') { const n = command(); return n ? [n] : []; }
      let m = /^\d+(,\d+){2,}/.exec(s.slice(p, p + 400)); if (m) { p += m[0].length; return m[0].split(',').flatMap((x, i) => i ? [{ t: 'sym', c: ',', k: 'punct' }, { t: 'num', c: x }] : [{ t: 'num', c: x }]); }
      m = /^\d+([.,]\d+)?/.exec(s.slice(p, p + 400)); if (m) { p += m[0].length; return [{ t: 'num', c: m[0] }]; }
      const ch = String.fromCodePoint(s.codePointAt(p)); p += ch.length; if (ch === '-' || ch === '−') return [{ t: 'sym', c: '−', k: 'bin' }]; if (ch === '*') return [{ t: 'sym', c: '·', k: 'bin' }]; if ('+±×·÷∪∩∧∨:'.includes(ch)) return [{ t: 'sym', c: ch, k: 'bin' }];
      if ('=<>≤≥≠≈≡∈∉⊂⊆→⇒⇔⊥∥'.includes(ch)) return [{ t: 'sym', c: ch, k: 'rel' }]; if (ch === '(' || ch === '[') return [{ t: 'sym', c: ch, k: 'open' }]; if (ch === ')' || ch === ']') return [{ t: 'sym', c: ch, k: 'close' }]; if (ch === ',' || ch === ';') return [{ t: 'sym', c: ch, k: 'punct' }];
      if (ch === '~') return [{ t: 'sp', w: .28 }]; if (ch === '^' || ch === '_') { p = at; return [{ t: 'row', b: [] }]; } if (ch === "'") { p = at; return [{ t: 'row', b: [] }]; }
      return [{ t: 'sym', c: ch, k: /[a-zα-ωϑ]/i.test(ch) ? 'it' : 'ord' }];
    }
    function atom() {
      const L = one(); if (!L.length) return L; let b = L[L.length - 1], u = null, l = null, pr = '';
      for (;;) { const q = p; ws(); const c = s[p]; if (c === '^') { const at = p++; if (u) err('twice', at, '^'); u = arg('^', at); } else if (c === '_') { const at = p++; if (l) err('twice', at, '_'); l = arg('_', at); } else if (c === "'") { while (s[p] === "'") { pr += '′'; p++; } } else { p = q; break; } }
      if (pr) { const n = { t: 'sym', c: pr, k: 'ord' }; u = u ? { t: 'row', b: [n, u] } : n; }
      if (u || l) L[L.length - 1] = { t: 'scr', b, u, l }; return L;
    }
    let rows = grid(); while (p < s.length) { err('end', p); p += 4; raw(); if (p >= s.length) break; rows = [...rows, ...grid()]; }
    const ast = rows.length === 1 && rows[0].length === 1 ? rows[0][0] : { t: 'grid', rows, k: rows.some(r => r.length > 1) ? 'eq' : 'left', top: true }; return { ast, errors };
  };

  /* ---------- układ ---------- */
  const RM = '"Cambria Math", Cambria, "STIX Two Math", "STIX Two Text", "Latin Modern Math", "Times New Roman", "Noto Serif", serif', IT = 'Cambria, "STIX Two Text", "Times New Roman", "Noto Serif", serif';
  const FONT = { rm: z => `${z}px ${RM}`, it: z => `italic ${z}px ${IT}`, bf: z => `700 ${z}px ${IT}` };
  let mc = null; const mem = new Map();
  /* Wymiary napisu dla pisma o wysokości 1. Bez płótna (Node) szacowane. */
  function metric(s, f) { const k = f + s; let m = mem.get(k); if (m) return m; if (mc === null) mc = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : false; if (mc) { mc.font = FONT[f](100); const q = mc.measureText(s); m = { w: Math.max(q.width, q.actualBoundingBoxRight) / 100, a: q.actualBoundingBoxAscent / 100, d: q.actualBoundingBoxDescent / 100 }; } else m = { w: .5 * s.length, a: .68, d: .02 }; if (mem.size > 3000) mem.clear(); mem.set(k, m); return m; }
  const AX = .26, RULE = .05, box = (w, a, d, p) => ({ w, a, d, p }), NIL = box(0, 0, 0, () => {});
  const glyph = (s, f, z) => { const m = metric(s, f); return box(m.w * z, m.a * z, m.d * z, (c, x, y) => { c.font = FONT[f](z); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); }); };
  const hbox = L => { let w = 0, a = 0, d = 0; const at = L.map(b => { const x = w; w += b.w; if (b.p !== NIL.p) { a = Math.max(a, b.a); d = Math.max(d, b.d); } return x; }); return box(w, a, d, (c, x, y, env) => L.forEach((b, i) => b.p(c, x + at[i], y, env))); };
  const line = (c, w, ...pts) => { c.lineWidth = w; c.lineCap = 'butt'; c.lineJoin = 'miter'; c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); };
  const sub = st => ({ b: st.b, z: st.b * (st.l ? .52 : .7), D: false, l: st.l + 1 });
  /* Nawias o połowie wysokości H wokół osi wzoru. */
  function fence(ch, H, z) {
    if (!ch) return box(.06 * z, 0, 0, () => {}); const ax = AX * z, t = .065 * z; if (H < .62 * z && !'|‖'.includes(ch)) { const g = glyph(ch, 'rm', z), mid = (g.a - g.d) / 2 - ax; return box(g.w, g.a - mid, g.d + mid, (c, x, y, e) => g.p(c, x, y + mid, e)); }
    const w = ('|' === ch ? .28 : ch === '‖' ? .42 : ch === '/' ? .5 : .4) * z; return box(w, H + ax, H - ax, (c, x, y) => {
      const m = y - ax, T = m - H, B = m + H, L = x + .1 * z, R = x + w - .06 * z;
      if (ch === '(' || ch === ')') { const f = ch === '(' ? v => v : v => 2 * x + w - v, k = x - .02 * z, q = H * .55; c.beginPath(); c.moveTo(f(R), T); c.bezierCurveTo(f(k), T + q, f(k), B - q, f(R), B); c.bezierCurveTo(f(k + t * 1.6), B - q, f(k + t * 1.6), T + q, f(R), T); c.fill(); c.lineWidth = t * .35; c.stroke(); }
      else if ('[⌊⌈'.includes(ch)) line(c, t, ...ch !== '⌊' ? [[R, T]] : [], [L, T], [L, B], ...ch !== '⌈' ? [[R, B]] : []); else if (']⌋⌉'.includes(ch)) { const a = x + .06 * z, b = x + w - .1 * z; line(c, t, ...ch !== '⌋' ? [[a, T]] : [], [b, T], [b, B], ...ch !== '⌉' ? [[a, B]] : []); }
      else if (ch === '{' || ch === '}') { const f = ch === '{' ? v => v : v => 2 * x + w - v, s = x + w * .52, q = Math.min(H * .45, .3 * z); c.lineWidth = t; c.lineCap = 'butt'; c.beginPath(); c.moveTo(f(R), T); c.quadraticCurveTo(f(s), T, f(s), T + q); c.lineTo(f(s), m - q); c.quadraticCurveTo(f(s), m, f(x + .03 * z), m); c.quadraticCurveTo(f(s), m, f(s), m + q); c.lineTo(f(s), B - q); c.quadraticCurveTo(f(s), B, f(R), B); c.stroke(); }
      else if (ch === '⟨') line(c, t, [R, T], [L, m], [R, B]); else if (ch === '⟩') line(c, t, [x + .06 * z, T], [x + w - .1 * z, m], [x + .06 * z, B]); else if (ch === '/') line(c, t, [R, T], [x, B]); else if (ch === '‖') { line(c, t, [x + .13 * z, T], [x + .13 * z, B]); line(c, t, [x + .29 * z, T], [x + .29 * z, B]); } else line(c, t, [x + w / 2, T], [x + w / 2, B]);
    });
  }
  const kind = n => !n ? '' : n.t === 'sym' ? n.k === 'it' ? 'ord' : n.k : n.t === 'scr' ? kind(n.b) : n.t === 'big' || n.t === 'fn' ? 'op' : n.t === 'sp' ? 'sp' : n.t === 'fence' ? 'in' : n.t === 'col' ? kind(n.b) : 'ord';
  function rowBox(b, st) {
    const out = []; let prev = ''; for (let i = 0; i < b.length; i++) { const n = b[i]; let k = kind(n); if (k === 'bin') { const nx = kind(b[i + 1]); if (['', 'bin', 'rel', 'open', 'punct', 'op'].includes(prev) || !nx || nx === 'rel' || nx === 'close' || nx === 'punct') k = 'ord'; }
      let g = 0; if (prev && prev !== 'sp' && k !== 'sp') { if (prev === 'rel' !== (k === 'rel')) g = st.l ? .1 : .28; else if (prev === 'bin' || k === 'bin') g = st.l ? .06 : .22; else if (prev === 'punct') g = st.l ? .1 : .2; else if (prev === 'op' && !(k === 'in' || k === 'open' || k === 'punct' || k === 'close') || k === 'op' && prev !== 'open' && prev !== 'punct') g = .17; if (k === 'punct' || k === 'close' || prev === 'open') g = 0; }
      if (g) out.push({ ...NIL, w: g * st.z }); out.push(lay(n, st)); prev = k; } return hbox(out);
  }
  const shift = (b, dy) => box(b.w, b.a - dy, b.d + dy, (c, x, y, e) => b.p(c, x, y + dy, e));
  function lay(n, st) {
    const z = st.z, ax = AX * z, th = Math.max(RULE * z, .035 * st.b);
    switch (n.t) {
      case 'row': return rowBox(n.b, st);
      case 'num': return glyph(n.c, 'rm', z);
      case 'sym': /* minus jako kreska, żeby nie znikał w małych indeksach */ if (n.c === '−') { const t = Math.max(.062 * z, .045 * st.b); return box(.64 * z, ax + t / 2, 0, (c, x, y) => line(c, t, [x + .06 * z, y - ax], [x + .58 * z, y - ax])); } return glyph(n.c, n.k === 'it' ? 'it' : 'rm', z);
      case 'text': return n.c ? glyph(n.c, n.f, z) : NIL;
      case 'fn': return glyph(n.c, 'rm', z);
      case 'sp': return { ...NIL, w: n.w * z };
      case 'hole': return box(.62 * z, .66 * z, .06 * z, (c, x, y, e) => { c.save(); c.globalAlpha *= .6; c.lineWidth = Math.max(1, .035 * z); c.setLineDash([.1 * z, .08 * z]); c.strokeRect(x + .08 * z, y - .6 * z, .46 * z, .6 * z); c.restore(); });
      case 'col': { const b = lay(n.b, st); return box(b.w, b.a, b.d, (c, x, y, e) => { c.save(); if (e && e.color) c.fillStyle = c.strokeStyle = e.color(n.c); b.p(c, x, y, e); c.restore(); }); }
      case 'big': { const int = '∫∬∭∮'.includes(n.c), g = glyph(n.c, 'rm', z * (st.D ? int ? 1.75 : 1.5 : int ? 1.25 : 1.1)), mid = (g.a - g.d) / 2 - ax; return shift(g, mid); }
      case 'frac': {
        const s2 = n.s === 'd' ? { ...st, D: true } : st, q = s2.D && n.s !== 't' ? { ...st, D: false } : sub(st), N = lay(n.n, q), D = lay(n.d, q), pad = .09 * z, w = Math.max(N.w, D.w) + 2 * pad, gap = (s2.D ? .17 : .11) * z, a = ax + th / 2 + gap + N.d, d = -ax + th / 2 + gap + D.a;
        return box(w + .08 * z, a + N.a, d + D.d, (c, x, y, e) => { x += .04 * z; N.p(c, x + (w - N.w) / 2, y - a, e); D.p(c, x + (w - D.w) / 2, y + d, e); if (!n.bare) line(c, th, [x, y - ax], [x + w, y - ax]); });
      }
      case 'sqrt': {
        const b = lay(n.b, st), gap = .13 * z, a = Math.max(b.a, .5 * z) + gap, d = Math.max(b.d, .06 * z) + .02 * z, sw = .55 * z, i = n.i ? lay(n.i, { b: st.b, z: st.z * .6, D: false, l: 2 }) : null, lead = i ? Math.max(0, i.w - .2 * z) : 0, H = a + d, iy = d - Math.max(H * .55, .5 * z);
        return box(lead + sw + b.w + .1 * z, Math.max(a + th, i ? i.a + i.d - iy + .04 * z : 0), d, (c, x, y, e) => { if (i) i.p(c, x + lead + .2 * z - i.w, y + iy - i.d - .03 * z, e); const X = x + lead; line(c, th, [X + .03 * z, y + d - H * .42], [X + .14 * z, y + d - H * .5]); line(c, th * 1.8, [X + .13 * z, y + d - H * .5], [X + .3 * z, y + d - th]); line(c, th, [X + .29 * z, y + d], [X + sw - .02 * z, y - a], [X + sw + b.w + .08 * z, y - a]); b.p(c, X + sw, y, e); });
      }
      case 'fence': { const b = rowBox(n.b, st), H = Math.max(b.a - ax, b.d + ax, .3 * z) + .04 * z, l = fence(n.l, H, z), r = fence(n.r, H, z); return hbox([l, b, r]); }
      case 'scr': {
        const B = n.b, q = sub(st), b = lay(B, st), u = n.u && lay(n.u, q), l = n.l && lay(n.l, q);
        if (B.lim && st.D) { const w = Math.max(b.w, u ? u.w : 0, l ? l.w : 0), g = .1 * z, a = b.a + (u ? g + u.d : 0), d = b.d + (l ? g + l.a : 0); return box(w, u ? a + u.a : b.a, l ? d + l.d : b.d, (c, x, y, e) => { b.p(c, x + (w - b.w) / 2, y, e); if (u) u.p(c, x + (w - u.w) / 2, y - a, e); if (l) l.p(c, x + (w - l.w) / 2, y + d, e); }); }
        const single = B.t === 'sym' || B.t === 'num'; let U = u ? Math.max(single ? .38 * z : b.a - .3 * z, .38 * z, u.d + .28 * z) : 0, V = l ? Math.max(single ? .16 * z : b.d + .06 * z, .16 * z, l.a - .36 * z) : 0; if (u && l) { V = Math.max(V, .22 * z); const gap = U - u.d + V - l.a; if (gap < .16 * z) { const k = .16 * z - gap; U += k / 2; V += k / 2; } }
        const int = B.t === 'big' && !B.lim, off = .04 * z, xl = int ? -.18 * z : 0; return box(b.w + off + Math.max(u ? u.w : 0, l ? l.w + xl : 0) + .03 * z, Math.max(b.a, u ? U + u.a : 0), Math.max(b.d, l ? V + l.d : 0), (c, x, y, e) => { b.p(c, x, y, e); if (u) u.p(c, x + b.w + off, y - U, e); if (l) l.p(c, x + b.w + off + xl, y + V, e); });
      }
      case 'acc': {
        const b = lay(n.b, st), k = n.k; if (k === 'underline') return box(b.w, b.a, b.d + .14 * z, (c, x, y, e) => { b.p(c, x, y, e); line(c, th, [x, y + b.d + .1 * z], [x + b.w, y + b.d + .1 * z]); });
        if (k === 'cancel') return box(b.w, b.a, b.d, (c, x, y, e) => { b.p(c, x, y, e); line(c, th * 1.3, [x - .04 * z, y + b.d + .04 * z], [x + b.w + .04 * z, y - b.a - .04 * z]); });
        const top = b.a + .1 * z, w = Math.max(b.w, .34 * z), o = (w - b.w) / 2, hh = k === 'overline' ? .05 : .2; return box(w, top + hh * z, b.d, (c, x, y, e) => { b.p(c, x + o, y, e); const Y = y - top, m = x + w / 2, r = x + w; c.save();
          if (k === 'overline') line(c, th, [x, Y], [r, Y]); else if (k === 'vec' || k === 'overrightarrow') { const s = .09 * z; line(c, th, [x, Y - s * .5], [r, Y - s * .5]); line(c, th, [r - s * 1.3, Y - s * 1.5], [r, Y - s * .5], [r - s * 1.3, Y + s * .5]); }
          else if (k === 'hat' || k === 'widehat') { const q = k === 'hat' ? Math.min(w / 2, .2 * z) : w / 2; line(c, th, [m - q, Y], [m, Y - .14 * z], [m + q, Y]); } else if (k === 'overarc') { c.lineWidth = th; c.beginPath(); c.moveTo(x, Y); c.quadraticCurveTo(m, Y - .28 * z, r, Y); c.stroke(); }
          else if (k === 'tilde') { c.lineWidth = th; c.beginPath(); c.moveTo(m - .17 * z, Y - .02 * z); c.bezierCurveTo(m - .08 * z, Y - .17 * z, m + .08 * z, Y + .06 * z, m + .17 * z, Y - .1 * z); c.stroke(); } else for (const dx of k === 'ddot' ? [-.1, .1] : [0]) { c.beginPath(); c.arc(m + dx * z, Y - .05 * z, .055 * z, 0, 7); c.fill(); } c.restore(); });
      }
      case 'grid': {
        const q = n.top || n.k === 'eq' ? st : { ...st, D: false }, R = n.rows.map(r => r.map(x => lay(x, q))), cols = Math.max(...R.map(r => r.length)), W = Array.from({ length: cols }, (_, i) => Math.max(0, ...R.map(r => r[i] ? r[i].w : 0))), gapY = (n.top ? .42 : .26) * z, eq = n.k === 'eq', gx = i => !i ? 0 : eq ? i % 2 ? .28 * z : z : n.k === 'left' ? .7 * z : .62 * z;
        let H = 0; const ys = R.map((r, i) => { const a = Math.max(.6 * z, ...r.map(b => b.a)), d = Math.max(.14 * z, ...r.map(b => b.d)); if (i) H += gapY; const y = H + a; H += a + d; return y; }), xs = []; let w = 0; W.forEach((v, i) => { w += gx(i); xs.push(w); w += v; });
        const a = H / 2 + ax; return box(w, a, H - a, (c, x, y, e) => R.forEach((r, j) => r.forEach((b, i) => { const f = eq ? i % 2 ? 0 : 1 : n.k === 'left' ? 0 : .5; b.p(c, x + xs[i] + (W[i] - b.w) * f, y - a + ys[j], e); })));
      }
    } return NIL;
  }
  const cache = new Map();
  /* box(tex, size) → { w, a, d, p, errors }: szerokość, wysokość nad i pod linią pisma, funkcja rysująca. */
  WZ.box = (tex, size) => { const k = size + '|' + tex; let b = cache.get(k); if (!b) { const { ast, errors } = WZ.parse(tex); b = { ...lay(ast, { b: size, z: size, D: true, l: 0 }), errors }; if (cache.size > 400) cache.clear(); cache.set(k, b); } return b; };
  WZ.size = (tex, size) => { const b = WZ.box(tex, size); return { w: b.w, h: b.a + b.d, a: b.a, d: b.d }; };
  /* Rysuje wzór: (x, y) to lewy koniec linii pisma. o: { color: '#rrggbb', dark, align: 'left'|'center'|'right', middle: true – y to środek }. */
  WZ.draw = (c, tex, x, y, size, o = {}) => { const b = WZ.box(tex, size); c.save(); c.setLineDash([]); c.fillStyle = c.strokeStyle = o.color || (o.dark ? '#ffffff' : '#1a1a1a'); if (o.align === 'center') x -= b.w / 2; else if (o.align === 'right') x -= b.w; if (o.middle) y += (b.a - b.d) / 2; b.p(c, x, y, { color: k => KB.color ? KB.color(k, o.dark) : o.color }); c.restore(); return b; };

  /* ---------- element tablicy ---------- */
  const Z = 100, PAD = .08, natural = tex => { const b = WZ.box(tex, Z); return { w: Math.max(b.w, 20) + 2 * PAD * Z, h: Math.max(b.a + b.d, 40) + 2 * PAD * Z, b }; }, texOf = e => typeof e.tex === 'string' ? e.tex : '';
  /* element(tex, x, y, size, color): x, y to środek; size to wysokość pisma w px tablicy. */
  WZ.element = (tex, x, y, size = 40, color = 'ink') => { const n = natural(tex), k = size / Z; return { id: KB.uid(), type: 'math.formula', tex, color, x: x - n.w * k / 2, y: y - n.h * k / 2, w: n.w * k, h: n.h * k }; };
  WZ.sizeOf = e => { const n = natural(texOf(e)); return Z * Math.min(e.w / n.w, e.h / n.h); };
  WZ.withTex = (e, tex) => { const k = WZ.sizeOf(e) / Z || .4, n = natural(tex), w = n.w * k, h = n.h * k, [cx, cy] = KB.center(e); return e.rot ? { ...e, tex, w, h, x: cx - w / 2, y: cy - h / 2 } : { ...e, tex, w, h, y: cy - h / 2 }; };
  if (typeof document === 'undefined' || !KB.types) return;
  const { L, h, btn } = KB;
  KB.types['math.formula'] = {
    name: e => { const t = texOf(e).replace(/\|/g, '∣').slice(0, 60); return `Wzór: ${t}|Formula: ${t}`; },
    draw(c, e, env) { const tex = texOf(e), n = natural(tex), k = Math.min(Math.abs(e.w) / n.w, Math.abs(e.h) / n.h); if (!(k > 0)) return; c.scale(k, k); WZ.draw(c, tex, 0, 0, Z, { color: KB.color(e.color, env.dark), dark: env.dark, align: 'center', middle: true }); },
    edit(e, app) { WZ.dialog({ tex: texOf(e), level: app.level, onsave: t => { const cur = app.els.find(o => o.id === e.id); if (cur && t !== cur.tex) app.replace(WZ.withTex(cur, t)); } }); },
    actions(e, app) { const sz = k => () => { const [x, y] = KB.center(e); app.replace({ ...e, w: e.w * k, h: e.h * k, x: x - e.w * k / 2, y: y - e.h * k / 2 }); }; return [btn(null, 'Edytuj wzór|Edit formula', () => KB.types['math.formula'].edit(e, app), { text: true, class: 'txt' }), btn('minus', 'Mniejszy wzór|Smaller formula', sz(1 / 1.2)), btn('plus', 'Większy wzór|Larger formula', sz(1.2)), btn(null, 'Kopiuj zapis LaTeX|Copy as LaTeX', async () => { try { await navigator.clipboard.writeText(texOf(e)); KB.toast('Skopiowano zapis LaTeX.|LaTeX copied.'); } catch { KB.toast('Przeglądarka nie pozwoliła skopiować. Otwórz edycję i skopiuj zapis stamtąd.|The browser blocked copying. Open the editor and copy the source from there.', 6000); } }, { text: 'TeX' })]; }
  };

  /* ---------- okno edycji ---------- */
  /* [zapis, nazwa, poziom, podgląd]; poziom: 1 – podstawówka, 2 – klasy 7–8 i średnia, 3 – średnia i studia. {} to miejsce do wpisania. */
  const PAL = [
    ['Podstawowe|Basic', [['\\frac{}{}', 'Ułamek|Fraction', 1], ['^{}', 'Potęga|Power', 1, 'x^{{}}'], ['_{}', 'Indeks dolny|Subscript', 2, 'x_{{}}'], ['\\sqrt{}', 'Pierwiastek|Square root', 1], ['\\sqrt[]{}', 'Pierwiastek dowolnego stopnia|Nth root', 2, '\\sqrt[n]{{}}'], ['\\cdot ', 'Razy (kropka)|Times (dot)', 1], [':', 'Podzielić|Divided by (colon)', 1], ['\\times ', 'Razy (krzyżyk)|Times (cross)', 1], ['\\div ', 'Podzielić (÷)|Divided by (÷)', 1], ['\\pm ', 'Plus minus|Plus minus', 2], ['\\left({}\\right)', 'Nawias|Brackets', 1, '({})'], ['\\left|{}\\right|', 'Wartość bezwzględna|Absolute value', 2, '|{}|'], ['\\degree ', 'Stopień|Degree', 1, '{}\\degree'], ['\\pi ', 'Pi|Pi', 1], ['\\text{}', 'Zwykły tekst|Plain text', 1, '\\text{abc}'], ['\\cancel{}', 'Skreślenie|Strike out', 1, '\\cancel{12}'], ['\\\\ ', 'Nowy wiersz|New line', 1, '\\text{↵}']]],
    ['Porównania|Relations', [['=', 'Równa się|Equals', 1], ['\\ne ', 'Różne|Not equal', 1], ['<', 'Mniejsze|Less than', 1], ['>', 'Większe|Greater than', 1], ['\\le ', 'Mniejsze lub równe|Less or equal', 1], ['\\ge ', 'Większe lub równe|Greater or equal', 1], ['\\approx ', 'W przybliżeniu|Approximately', 1], ['\\equiv ', 'Przystaje|Equivalent', 3], ['\\sim ', 'Podobne|Similar', 2], ['\\Rightarrow ', 'Wynika|Implies', 2], ['\\Leftrightarrow ', 'Wtedy i tylko wtedy|If and only if', 2], ['\\to ', 'Strzałka|Arrow', 2]]],
    ['Geometria|Geometry', [['\\angle ', 'Kąt|Angle', 1], ['\\triangle ', 'Trójkąt|Triangle', 1], ['\\perp ', 'Prostopadłe|Perpendicular', 1], ['\\parallel ', 'Równoległe|Parallel', 1], ['\\overline{}', 'Odcinek|Segment', 2], ['\\vec{}', 'Wektor|Vector', 2, '\\vec{a}'], ['\\overrightarrow{}', 'Wektor z dwóch punktów|Vector from two points', 2, '\\overrightarrow{AB}'], ['\\overarc{}', 'Łuk|Arc', 2, '\\overarc{AB}'], ['\\alpha ', 'Alfa|Alpha', 1], ['\\beta ', 'Beta|Beta', 1], ['\\gamma ', 'Gamma|Gamma', 1]]],
    ['Funkcje|Functions', [['\\sin ', 'Sinus|Sine', 2], ['\\cos ', 'Cosinus|Cosine', 2], ['\\tg |\\tan ', 'Tangens|Tangent', 2], ['\\ctg |\\cot ', 'Cotangens|Cotangent', 2], ['\\log_{}', 'Logarytm o podstawie|Logarithm to a base', 2, '\\log_{a}'], ['\\ln ', 'Logarytm naturalny|Natural logarithm', 3], ['\\arcsin ', 'Arcus sinus|Inverse sine', 3], ['\\arccos ', 'Arcus cosinus|Inverse cosine', 3], ['\\arctg |\\arctan ', 'Arcus tangens|Inverse tangent', 3], ['e^{}', 'Funkcja wykładnicza|Exponential', 3, 'e^{x}'], ['\\begin{cases}{}\\\\{}\\end{cases}', 'Układ lub funkcja przedziałami|System or piecewise', 2, '\\begin{cases}a\\\\b\\end{cases}']]],
    ['Zbiory i logika|Sets and logic', [['\\in ', 'Należy|Element of', 2], ['\\notin ', 'Nie należy|Not an element', 2], ['\\subset ', 'Zawiera się|Subset', 2], ['\\cup ', 'Suma zbiorów|Union', 2], ['\\cap ', 'Iloczyn zbiorów|Intersection', 2], ['\\setminus ', 'Różnica zbiorów|Set difference', 2], ['\\emptyset ', 'Zbiór pusty|Empty set', 2], ['\\mathbb{R}', 'Liczby rzeczywiste|Real numbers', 2], ['\\mathbb{N}', 'Liczby naturalne|Natural numbers', 2], ['\\mathbb{Z}', 'Liczby całkowite|Integers', 2], ['\\mathbb{Q}', 'Liczby wymierne|Rational numbers', 2], ['\\mathbb{C}', 'Liczby zespolone|Complex numbers', 3], ['\\infty ', 'Nieskończoność|Infinity', 2], ['\\land ', 'I (koniunkcja)|And', 3], ['\\lor ', 'Lub (alternatywa)|Or', 3], ['\\neg ', 'Nieprawda, że|Not', 3], ['\\forall ', 'Dla każdego|For all', 3], ['\\exists ', 'Istnieje|There exists', 3]]],
    ['Analiza|Calculus', [['\\sum_{}^{}', 'Suma|Sum', 3], ['\\prod_{}^{}', 'Iloczyn|Product', 3], ['\\int_{}^{}', 'Całka oznaczona|Definite integral', 3], ['\\int ', 'Całka|Integral', 3], ['\\lim_{}', 'Granica|Limit', 3], ['\\frac{d}{dx}', 'Pochodna|Derivative', 3], ["'", 'Prim (pochodna)|Prime (derivative)', 3, "f'"], ['\\partial ', 'Pochodna cząstkowa|Partial', 3], ['\\Delta ', 'Delta|Delta', 2], ['\\binom{}{}', 'Symbol Newtona|Binomial', 3], ['\\begin{pmatrix}{}&{}\\\\{}&{}\\end{pmatrix}', 'Macierz 2 na 2|2 by 2 matrix', 3, '\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}'], ['\\begin{vmatrix}{}&{}\\\\{}&{}\\end{vmatrix}', 'Wyznacznik 2 na 2|2 by 2 determinant', 3, '\\begin{vmatrix}a&b\\\\c&d\\end{vmatrix}']]],
    ['Greckie|Greek', 'alpha beta gamma delta varepsilon eta theta lambda mu nu xi rho sigma tau varphi chi psi omega Gamma Delta Theta Lambda Sigma Phi Psi Omega'.split(' ').map(k => ['\\' + k + ' ', k + '|' + k, 2])]
  ];
  const MSG = { cmd: 'Nieznane polecenie: |Unknown command: ', open: 'Brakuje zamykającego nawiasu.|A closing bracket is missing.', brace: 'Zbędny znak }.|An extra } sign.', arg: 'Brakuje treści po: |Something is missing after: ', right: 'Do \\left brakuje \\right.|\\left has no matching \\right.', left: 'Do \\right brakuje \\left.|\\right has no matching \\left.', delim: 'Po \\left i \\right musi być nawias.|\\left and \\right need a bracket.', end: 'Niesparowane \\begin i \\end.|\\begin and \\end do not match.', twice: 'Dwa razy ten sam indeks: |Repeated script: ', deep: 'Wzór jest zbyt zagnieżdżony.|The formula is nested too deeply.' };
  WZ.message = e => L(MSG[e.code] || e.code) + (['cmd', 'arg', 'twice'].includes(e.code) ? e.what : '');
  document.head.append(h('style', {}, '.wz-pre{display:grid;place-items:center;min-height:120px;max-height:34vh;overflow:auto;border:1px solid var(--ln);border-radius:12px;background:var(--bg);padding:10px}.wz-pre canvas{max-width:none}.wz-in{width:100%;min-height:76px;font:1.05rem/1.4 Consolas,"Cascadia Mono",Menlo,monospace;color:inherit;background:var(--bg);border:1px solid var(--mu);border-radius:10px;padding:10px;resize:vertical}.wz-err{min-height:1.5em;margin:4px 0;color:var(--tx)}.wz-err:not(:empty)::before{content:"⚠ "}.wz-tabs{display:flex;gap:6px;overflow-x:auto;padding:4px 0;scrollbar-width:thin}.wz-keys{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0;min-height:104px;align-content:start}.wz-keys .b{border-color:var(--ln);min-width:52px;height:auto;min-height:52px;padding:4px}'));
  /* Mały obrazek wzoru w kolorze interfejsu, do przycisków i podglądów. */
  WZ.canvas = (tex, size, color) => { const b = WZ.box(tex, size), k = Math.min(window.devicePixelRatio || 1, 3) * 1, w = Math.ceil(b.w + 6), hh = Math.ceil(b.a + b.d + 6), cv = h('canvas', { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(hh * k)), 'aria-hidden': 'true' }); cv.style.cssText = `width:${w}px;height:${hh}px;flex:none`; const c = cv.getContext('2d'), col = color || getComputedStyle(document.body).color; c.scale(k, k); WZ.draw(c, tex, 3, 3 + b.a, size, { color: col, dark: document.documentElement.dataset.theme === 'dark' }); return cv; };
  WZ.button = (tex, label, fn, size = 24) => h('button', { type: 'button', class: 'b', title: L(label), 'aria-label': L(label), onclick: fn }, WZ.canvas(tex, size));
  /* dialog({ tex, level, onsave(tex), title, yes }) – okno z podglądem i przyciskami. */
  WZ.dialog = (o = {}) => {
    const lv = { basic: 1, mid: 2, adv: 3 }[o.level] || 3, pre = h('div', { class: 'wz-pre', role: 'img' }), er = h('div', { class: 'wz-err', role: 'status', 'aria-live': 'polite' }), ta = h('textarea', { class: 'wz-in', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', maxlength: String(MAXLEN), 'aria-label': L('Zapis wzoru|Formula source') }), keys = h('div', { class: 'wz-keys' }), ok = h('button', { type: 'button', class: 'b txt main', onclick: () => save() }, L(o.yes || (o.tex ? 'Zapisz|Save' : 'Wstaw|Insert')));
    ta.value = o.tex || ''; const show = () => { const t = ta.value.trim(); ok.disabled = !t; pre.setAttribute('aria-label', L('Podgląd wzoru: |Formula preview: ') + t); pre.replaceChildren(t ? WZ.canvas(t, 38) : h('span', { style: 'color:var(--mu)' }, L('Tu pojawi się podgląd.|The preview appears here.'))); const e = t ? WZ.box(t, 38).errors : []; er.textContent = e.length ? WZ.message(e[0]) : ''; };
    /* Wstawia zapis w miejscu kursora; zaznaczony fragment trafia do pierwszego pustego miejsca. */
    const slot = (t, from) => { const m = /\{\}|\[\]/g; m.lastIndex = from; const r = m.exec(t); return r ? r.index + 1 : -1; };
    const insert = snip => { const a = ta.selectionStart, b = ta.selectionEnd, v = ta.value, picked = v.slice(a, b); let s = snip; const i = slot(s, 0); if (picked && i >= 0) s = s.slice(0, i) + picked + s.slice(i); ta.setRangeText(s, a, b, 'end'); if (i >= 0) { const q = picked ? slot(ta.value, a + i + picked.length) : a + i; if (q >= 0 && q <= a + s.length) ta.setSelectionRange(q, q); } ta.focus(); show(); };
    const tabs = h('div', { class: 'wz-tabs', role: 'tablist' }), groups = PAL.map(([n, l]) => [n, l.filter(k => k[2] <= lv)]).filter(g => g[1].length), open = g => { [...tabs.children].forEach((b, i) => b.setAttribute('aria-selected', String(groups[i] === g)) || b.setAttribute('aria-pressed', String(groups[i] === g))); keys.replaceChildren(...g[1].map(([t, n, , p]) => { const s = L(t.startsWith('\\left|') ? t.replace(/\|/g, '\u0001') : t).replace(/\u0001/g, '|'); return WZ.button(p || s.trim(), n, () => insert(s)); })); };
    tabs.append(...groups.map(g => h('button', { type: 'button', class: 'b txt', role: 'tab', onclick: () => open(g) }, L(g[0]))));
    const save = () => { const t = ta.value.trim(); if (!t) return; d.close(); o.onsave && o.onsave(t); };
    ta.addEventListener('input', show); ta.addEventListener('keydown', e => { if (e.key === 'Tab' && !e.shiftKey) { const q = slot(ta.value, ta.selectionEnd); if (q >= 0 && q !== ta.selectionStart) { e.preventDefault(); ta.setSelectionRange(q, q); } } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); save(); } });
    const d = KB.dialog(o.title || 'Wzór|Formula', [pre, er, tabs, keys, h('label', {}, h('span', {}, L('Zapis wzoru (LaTeX)|Formula source (LaTeX)')), ta), h('p', { style: 'color:var(--mu);margin:6px 0' }, L('Tab przechodzi do następnego pustego miejsca { }. Ułamek: \\frac{1}{2}, potęga: x^2, liczba dziesiętna: 3,14, lista: 1, 2, 3 (ze spacją).|Tab jumps to the next empty { }. Fraction: \\frac{1}{2}, power: x^2, decimal: 3.14, list: 1, 2, 3.')), h('div', { class: 'row end' }, h('button', { type: 'button', class: 'b txt', onclick: () => d.close() }, L('Anuluj|Cancel')), ok)]); open(groups[0]); show(); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); return d;
  };
  /* Otwiera pusty edytor i wstawia gotowy wzór na środek widoku. */
  WZ.insert = (app, tex) => { const [x, y] = app.middle(); app.add(WZ.element(tex, x, y, Math.max(40, app.tsize * 1.3), app.color)); };
  WZ.create = app => WZ.dialog({ level: app.level, onsave: t => WZ.insert(app, t) });
})(typeof window !== 'undefined' ? window : globalThis);
