/* CappyBoard – jednostki miar i stałe fizyczne: czytanie zapisu, przeliczanie, wymiar w SI. Samodzielny moduł, działa w Node. © 2026 CappySoft.pl, licencja MIT
   Funkcje (KB.jed):
   parse('km/h') → { k, off, dim }        k – mnożnik do SI, off – przesunięcie (tylko °C i °F), dim – wykładniki [m, kg, s, A, K, mol, cd, rad]
   convert(72, 'km/h', 'm/s') → 20        rzuca JedError z polem code: unknown, syntax, ambiguous, dim, value, zero
   line(72, 'km/h', 'm/s') → '72 km/h = 20 m/s'
   same(a, b), dimText('N') → 'kg·m·s⁻²', show('yr') → 'rok'
   num(v, cyfry), parseNum(tekst), eng(0.45, 'A') → '450 mA'
   quantities(poziom), constants(poziom), constText(stała, { short })
   Źródła: stałe – CODATA 2022, https://physics.nist.gov/cuu/Constants/Table/allascii.txt (odczyt 22.12.2026);
   jednostki spoza SI – NIST SP 811 (2008), dodatek B, i broszura SI BIPM, wyd. 9. Cal, funt i ich pochodne są dokładne z definicji. */
(function (G) {
  'use strict';
  const KB = G.KB = G.KB || {}, J = KB.jed = {}, isPl = () => KB.lang !== 'en', T = s => { const i = s.indexOf('|'); return i < 0 ? s : isPl() ? s.slice(0, i) : s.slice(i + 1); };
  class JedError extends Error { constructor(code, what) { super(code); this.code = code; this.what = what || ''; } } J.JedError = JedError;

  /* ---------- liczby ---------- */
  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }, sup = J.sup = n => [...String(n)].map(c => SUP[c] || c).join('');
  const NB = '\u00a0', group = s => { let [a, b = ''] = s.split('.'); if (a.replace('-', '').length > 4) a = a.replace(/\B(?=(\d{3})+(?!\d))/g, NB); return (a + (b ? (isPl() ? ',' : '.') + b : '')).replace('-', '−'); };
  /* num(1234567.5) → „1 234 567,5”; bardzo duże i małe w notacji a·10ⁿ. */
  J.num = (v, dg = 8) => { if (!Number.isFinite(v)) return '–'; if (v === 0) return '0'; const r = Number(v.toPrecision(dg)), a = Math.abs(r); if (a >= 1e9 || a < 1e-4) { const [m, e] = r.toExponential().split('e'); return `${group(m)}·10${sup(+e)}`; } return group(a < 1e-6 ? r.toFixed(20).replace(/0+$/, '') : String(r)); };
  /* Liczba z przecinkiem lub kropką, spacjami i zapisem 3e8 albo 3·10^8; null, gdy to nie liczba. */
  J.parseNum = s => { s = String(s).trim().replace(/[−–]/g, '-').replace(/[\s\u00a0\u202f](?=\d{3}(\D|$))/g, '').replace(/\s*[·*×x]\s*10\s*\^?\s*([+-]?\d+)$/, 'e$1').replace(/\s*[·*×x]\s*10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/, (m, e) => 'e' + [...e].map(c => Object.keys(SUP).find(k => SUP[k] === c)).join('')); if (!/^[+-]?(\d+([.,]\d*)?|[.,]\d+)(e[+-]?\d+)?$/i.test(s)) return null; const v = Number(s.replace(',', '.')); return Number.isFinite(v) ? v : null; };
  const exact = (v, dg) => Math.abs(Number(v.toPrecision(dg)) - v) <= 1e-12 * Math.abs(v);

  /* ---------- jednostki ---------- */
  const DIM = ['m', 'kg', 's', 'A', 'K', 'mol', 'cd', 'rad'], O = [0, 0, 0, 0, 0, 0, 0, 0], d = (...a) => O.map((_, i) => a[i] || 0);
  /* symbol: [mnożnik do SI, wymiar, czy z przedrostkami, nazwa, zapis na ekranie, przesunięcie] */
  const LB = .45359237, IN = .0254, GN = 9.80665, LEN = d(1), MASS = d(0, 1), TIME = d(0, 0, 1), FORCE = d(1, 1, -2), PRES = d(-1, 1, -2), EN = d(2, 1, -2), POW = d(2, 1, -3), ANG = d(0, 0, 0, 0, 0, 0, 0, 1);
  const U = J.UNITS = {
    m: [1, LEN, 1, 'metr|metre'], in: [IN, LEN, 0, 'cal|inch'], ft: [12 * IN, LEN, 0, 'stopa|foot'], yd: [36 * IN, LEN, 0, 'jard|yard'], mi: [63360 * IN, LEN, 0, 'mila lądowa|mile'], nmi: [1852, LEN, 0, 'mila morska|nautical mile'], au: [149597870700, LEN, 0, 'jednostka astronomiczna|astronomical unit'], ly: [9460730472580800, LEN, 0, 'rok świetlny|light-year', 'rok św.|ly'],
    g: [1e-3, MASS, 1, 'gram|gram'], t: [1e3, MASS, 0, 'tona|tonne'], lb: [LB, MASS, 0, 'funt|pound'], oz: [LB / 16, MASS, 0, 'uncja|ounce'], u: [1.66053906892e-27, MASS, 0, 'atomowa jednostka masy|atomic mass unit'],
    s: [1, TIME, 1, 'sekunda|second'], min: [60, TIME, 0, 'minuta|minute'], h: [3600, TIME, 0, 'godzina|hour'], d: [86400, TIME, 0, 'doba|day', 'doba|d'], wk: [604800, TIME, 0, 'tydzień|week', 'tydz.|wk'], yr: [31557600, TIME, 0, 'rok juliański (365,25 doby)|Julian year (365.25 days)', 'rok|yr'],
    A: [1, d(0, 0, 0, 1), 1, 'amper|ampere'], K: [1, d(0, 0, 0, 0, 1), 1, 'kelwin|kelvin'], '°C': [1, d(0, 0, 0, 0, 1), 0, 'stopień Celsjusza|degree Celsius', null, 273.15], '°F': [5 / 9, d(0, 0, 0, 0, 1), 0, 'stopień Fahrenheita|degree Fahrenheit', null, 459.67 * 5 / 9], mol: [1, d(0, 0, 0, 0, 0, 1), 1, 'mol|mole'], cd: [1, d(0, 0, 0, 0, 0, 0, 1), 1, 'kandela|candela'],
    rad: [1, ANG, 1, 'radian|radian'], '°': [Math.PI / 180, ANG, 0, 'stopień|degree'], "'": [Math.PI / 10800, ANG, 0, 'minuta kątowa|arcminute', '′'], '"': [Math.PI / 648000, ANG, 0, 'sekunda kątowa|arcsecond', '″'], obr: [2 * Math.PI, ANG, 0, 'pełny obrót|turn', 'obr.|rev'],
    a: [100, d(2), 0, 'ar|are'], ha: [1e4, d(2), 0, 'hektar|hectare'], ac: [4046.8564224, d(2), 0, 'akr|acre'], l: [1e-3, d(3), 1, 'litr|litre'], L: [1e-3, d(3), 1, 'litr|litre'], bbl: [158.987294928e-3, d(3), 0, 'baryłka ropy|oil barrel'], kn: [1852 / 3600, d(1, 0, -1), 0, 'węzeł|knot', 'w.|kn'],
    Hz: [1, d(0, 0, -1), 1, 'herc|hertz'], N: [1, FORCE, 1, 'niuton|newton'], kgf: [GN, FORCE, 0, 'kilogram-siła|kilogram-force', 'kG|kgf'], lbf: [LB * GN, FORCE, 0, 'funt-siła|pound-force'],
    Pa: [1, PRES, 1, 'paskal|pascal'], bar: [1e5, PRES, 1, 'bar|bar'], atm: [101325, PRES, 0, 'atmosfera fizyczna|standard atmosphere'], mmHg: [133.322387415, PRES, 0, 'milimetr słupa rtęci|millimetre of mercury'], psi: [LB * GN / IN ** 2, PRES, 0, 'funt na cal kwadratowy|pound per square inch'],
    J: [1, EN, 1, 'dżul|joule'], cal: [4.184, EN, 1, 'kaloria (termochemiczna)|calorie (thermochemical)'], Wh: [3600, EN, 1, 'watogodzina|watt-hour'], eV: [1.602176634e-19, EN, 1, 'elektronowolt|electronvolt'], W: [1, POW, 1, 'wat|watt'], KM: [75 * GN, POW, 0, 'koń mechaniczny|metric horsepower', 'KM|PS'], hp: [550 * 12 * IN * LB * GN, POW, 0, 'koń parowy angielski|mechanical horsepower'],
    C: [1, d(0, 0, 1, 1), 1, 'kulomb|coulomb'], Ah: [3600, d(0, 0, 1, 1), 1, 'amperogodzina|ampere-hour'], V: [1, d(2, 1, -3, -1), 1, 'wolt|volt'], 'Ω': [1, d(2, 1, -3, -2), 1, 'om|ohm'], S: [1, d(-2, -1, 3, 2), 1, 'simens|siemens'], F: [1, d(-2, -1, 4, 2), 1, 'farad|farad'], Wb: [1, d(2, 1, -2, -1), 1, 'weber|weber'], T: [1, d(0, 1, -2, -1), 1, 'tesla|tesla'], H: [1, d(2, 1, -2, -2), 1, 'henr|henry'], G: [1e-4, d(0, 1, -2, -1), 0, 'gaus|gauss'],
    '%': [.01, O, 0, 'procent|percent']
  };
  const PRE = J.PREFIXES = { P: [15, 'peta'], T: [12, 'tera'], G: [9, 'giga'], M: [6, 'mega'], k: [3, 'kilo'], h: [2, 'hekto|hecto'], da: [1, 'deka|deca'], d: [-1, 'decy|deci'], c: [-2, 'centy|centi'], m: [-3, 'mili|milli'], 'µ': [-6, 'mikro|micro'], n: [-9, 'nano'], p: [-12, 'piko|pico'], f: [-15, 'femto'] };
  const own = (o, k) => Object.hasOwn(o, k), p10 = e => Number('1e' + e);
  /* Jeden symbol, najpierw dosłownie („min” to minuta, „ha” to hektar), potem z przedrostkiem. */
  const atom = s => { if (own(U, s)) return { k: U[s][0], off: U[s][5] || 0, dim: U[s][1] }; for (const p of ['da', ...Object.keys(PRE)]) if (s.startsWith(p) && s.length > p.length) { const r = s.slice(p.length); if (own(U, r) && U[r][2]) return { k: U[r][0] * p10(PRE[p][0]), off: 0, dim: U[r][1], pre: p, base: r }; } throw new JedError('unknown', s); };
  const cache = new Map();
  J.parse = src => {
    let s = String(src).trim(); if (cache.has(s)) return cache.get(s); const key = s; if (s.length > 80) throw new JedError('syntax');
    s = s.replace(/μ/g, 'µ').replace(/Ω|ohm(?![a-z])/g, 'Ω').replace(/′/g, "'").replace(/″/g, '"').replace(/[⋅∙*×]/g, '·').replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => '^' + [...m].map(c => Object.keys(SUP).find(k => SUP[k] === c)).join('')).replace(/[−–]/g, '-').replace(/\s*([·/()^])\s*/g, '$1').replace(/\s+/g, '·');
    const K = s.match(/\^-?\d+|[·/()]|°[CF]?|%|'|"|[\p{L}]+|1|./gu) || []; let i = 0; const mul = (a, b, q) => ({ k: a.k * b.k ** q, off: 0, dim: a.dim.map((v, j) => v + q * b.dim[j]) });
    const unit = () => { let r; if (K[i] === '(') { i++; r = seq(); if (K[i++] !== ')') throw new JedError('syntax'); } else if (K[i] === '1') { i++; r = { k: 1, off: 0, dim: O }; } else if (K[i] && /^[\p{L}°%'"]/u.test(K[i])) r = atom(K[i++]); else throw new JedError('syntax', K[i]); const m = /^\^(-?\d+)$/.exec(K[i] || ''); if (m) { i++; if (Math.abs(+m[1]) > 9) throw new JedError('syntax'); r = mul({ k: 1, dim: O }, r, +m[1]); } return r; };
    /* Zapis „J/kg·K” jest dwuznaczny; SI każe użyć nawiasu: J/(kg·K). */
    const seq = () => { let r = unit(), slash = false; while (K[i] === '·' || K[i] === '/') { if (slash) throw new JedError('ambiguous'); const q = K[i++] === '/' ? -1 : 1; slash = q < 0; r = mul(r, unit(), q); } return r; };
    if (!K.length) throw new JedError('syntax'); const r = seq(); if (i < K.length) throw new JedError('syntax', K[i]); if (cache.size > 500) cache.clear(); cache.set(key, r); return r;
  };
  J.same = (a, b) => { const x = J.parse(a).dim, y = J.parse(b).dim; return x.every((v, i) => v === y[i]); };
  J.convert = (v, from, to) => {
    if (typeof v !== 'number' || !Number.isFinite(v)) throw new JedError('value'); const a = J.parse(from), b = J.parse(to); if (!J.same(from, to)) throw new JedError('dim');
    if (String(from).trim() === String(to).trim()) return v; const temp = a.off || b.off || from === 'K' && to === 'K'; if (temp) { const K = v * a.k + a.off; if (K < -1e-9) throw new JedError('zero'); return Number(((K - b.off) / b.k).toPrecision(13)) || 0; } return Number((v * a.k / b.k).toPrecision(15)) || 0;
  };
  /* Zapis na ekranie: „µm”, „m²”, a dla symboli zależnych od języka „rok” i „yr”. */
  J.show = s => { s = String(s); return s.replace(/[\p{L}]+|°[CF]|'|"/gu, w => own(U, w) && U[w][4] ? T(U[w][4]) : w).replace(/\^(-?\d+)/g, (m, e) => sup(e)).replace(/-/g, '⁻'); };
  const JOIN = { '°': '', "'": '', '"': '' }; J.val = (v, u, dg) => J.num(v, dg) + (JOIN[u] ?? NB) + J.show(u);
  J.line = (v, from, to, dg = 7) => { const r = J.convert(v, from, to); return `${J.val(v, from, 12)} ${exact(r, dg) ? '=' : '≈'} ${J.val(r, to, dg)}`; };
  J.dimText = x => { const q = Array.isArray(x) ? x : J.parse(x).dim, order = [1, 0, 2, 3, 4, 5, 6, 7], s = order.filter(i => q[i]).map(i => DIM[i] + (q[i] === 1 ? '' : sup(q[i]))).join('·'); return s || '1'; };
  /* Nazwa jednostki do list: „kilometr” składa się z przedrostka i nazwy. */
  J.unitName = s => { try { if (own(U, s)) return T(U[s][3]); const a = atom(s); return a.pre ? T(PRE[a.pre][1]) + T(U[a.base][3]) : ''; } catch { return ''; } };
  /* 0.00045 A → „0,45 mA”: przedrostek co trzy rzędy, domyślnie trzy cyfry znaczące. */
  J.eng = (v, u, dg = 3) => { if (!Number.isFinite(v)) return '–'; if (Math.abs(v) < 1e-12) return `0${NB}${u}`; const r = Number(v.toPrecision(dg)), e = KB_clamp(Math.floor(Math.log10(Math.abs(r)) / 3 + 1e-9) * 3, -12, 9), p = { 9: 'G', 6: 'M', 3: 'k', 0: '', [-3]: 'm', [-6]: 'µ', [-9]: 'n', [-12]: 'p' }[e]; return `${J.num(Number((r / p10(e)).toPrecision(dg)), 12)}${NB}${p}${u}`; };
  const KB_clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- wielkości do list; poziom: 1 podstawówka, 2 średnia, 3 rozszerzony ---------- */
  const Q = J.QUANT = {
    len: ['Długość|Length', 1, 'mm cm dm m km in ft yd mi nmi', 'µm nm au ly'], mass: ['Masa|Mass', 1, 'mg g dag kg t oz lb', 'µg u'], time: ['Czas|Time', 1, 's min h d wk yr', 'ms µs ns'], temp: ['Temperatura|Temperature', 1, '°C K °F'], speed: ['Prędkość|Speed', 1, 'm/s km/h km/s mi/h kn', 'cm/s'],
    area: ['Pole powierzchni|Area', 1, 'mm² cm² dm² m² a ha km² ac'], vol: ['Objętość|Volume', 1, 'ml l hl mm³ cm³ dm³ m³', 'bbl'], angle: ['Kąt|Angle', 2, "° rad ' \" obr", 'mrad'], acc: ['Przyspieszenie|Acceleration', 2, 'm/s² cm/s² km/h²'], force: ['Siła|Force', 2, 'mN N kN MN kgf lbf'], dens: ['Gęstość|Density', 2, 'kg/m³ g/cm³ g/dm³ t/m³ kg/dm³'],
    pres: ['Ciśnienie|Pressure', 2, 'Pa hPa kPa MPa bar mbar atm mmHg psi'], en: ['Energia, praca, ciepło|Energy, work, heat', 2, 'J kJ MJ Wh kWh cal kcal', 'eV keV MeV'], pow: ['Moc|Power', 2, 'mW W kW MW KM hp'], freq: ['Częstotliwość|Frequency', 2, 'Hz kHz MHz GHz 1/min'], cur: ['Natężenie prądu|Electric current', 2, 'µA mA A kA'], volt: ['Napięcie|Voltage', 2, 'mV V kV MV'], res: ['Opór elektryczny|Resistance', 2, 'mΩ Ω kΩ MΩ'], chg: ['Ładunek|Electric charge', 2, 'C mC µC nC Ah mAh'],
    omega: ['Prędkość kątowa|Angular speed', 3, 'rad/s °/s obr/s obr/min'], cap: ['Pojemność|Capacitance', 3, 'pF nF µF mF F'], ind: ['Indukcyjność|Inductance', 3, 'µH mH H'], field: ['Indukcja magnetyczna|Magnetic field', 3, 'µT mT T G'], heat: ['Ciepło właściwe|Specific heat', 3, 'J/(kg·K) kJ/(kg·K) cal/(g·K)']
  }, lv = l => ({ basic: 1, mid: 2, adv: 3 })[l] || Number(l) || 3;
  J.quantities = level => Object.entries(Q).filter(q => q[1][1] <= lv(level)).map(([id, q]) => ({ id, name: q[0], units: (q[2] + (q[3] && lv(level) > 1 ? ' ' + q[3] : '')).split(' ') }));

  /* ---------- stałe: [id, symbol, nazwa, cyfry z tabeli CODATA, wykładnik, jednostka, niepewność (null = dokładna), poziom, uwagi] ---------- */
  /* „…” na końcu cyfr: wartość dokładna, w tabeli obcięta. */
  J.CONST = [
    ['c', 'c', 'Prędkość światła w próżni|Speed of light in vacuum', '299792458', 0, 'm/s', null, 1], ['gn', 'g', 'Przyspieszenie ziemskie (normalne)|Standard gravity', '9.80665', 0, 'm/s²', null, 1], ['atm', 'p₀', 'Ciśnienie normalne|Standard atmosphere', '101325', 0, 'Pa', null, 1],
    ['G', 'G', 'Stała grawitacji|Gravitational constant', '6.67430', -11, 'm³/(kg·s²)', '0.00015', 2], ['e', 'e', 'Ładunek elementarny|Elementary charge', '1.602176634', -19, 'C', null, 2], ['me', 'mₑ', 'Masa elektronu|Electron mass', '9.1093837139', -31, 'kg', '0.0000000028', 2], ['mp', 'm_p', 'Masa protonu|Proton mass', '1.67262192595', -27, 'kg', '0.00000000052', 2], ['mn', 'm_n', 'Masa neutronu|Neutron mass', '1.67492750056', -27, 'kg', '0.00000000085', 2], ['NA', 'N_A', 'Stała Avogadra|Avogadro constant', '6.02214076', 23, '1/mol', null, 2], ['R', 'R', 'Stała gazowa|Molar gas constant', '8.314462618…', 0, 'J/(mol·K)', null, 2], ['h', 'h', 'Stała Plancka|Planck constant', '6.62607015', -34, 'J·s', null, 2], ['eV', '1 eV', 'Elektronowolt|Electronvolt', '1.602176634', -19, 'J', null, 2],
    ['hbar', 'ħ', 'Zredukowana stała Plancka|Reduced Planck constant', '1.054571817…', -34, 'J·s', null, 3], ['k', 'k_B', 'Stała Boltzmanna|Boltzmann constant', '1.380649', -23, 'J/K', null, 3], ['u', 'u', 'Atomowa jednostka masy|Atomic mass constant', '1.66053906892', -27, 'kg', '0.00000000052', 3], ['F', 'F', 'Stała Faradaya|Faraday constant', '96485.33212…', 0, 'C/mol', null, 3], ['eps0', 'ε₀', 'Przenikalność elektryczna próżni|Vacuum electric permittivity', '8.8541878188', -12, 'F/m', '0.0000000014', 3], ['mu0', 'μ₀', 'Przenikalność magnetyczna próżni|Vacuum magnetic permeability', '1.25663706127', -6, 'H/m', '0.00000000020', 3], ['sigma', 'σ', 'Stała Stefana–Boltzmanna|Stefan–Boltzmann constant', '5.670374419…', -8, 'W/(m²·K^4)', null, 3], ['wien', 'b', 'Stała Wiena|Wien displacement constant', '2.897771955…', -3, 'm·K', null, 3], ['Rinf', 'R_∞', 'Stała Rydberga|Rydberg constant', '10973731.568157', 0, '1/m', '0.000012', 3], ['a0', 'a₀', 'Promień Bohra|Bohr radius', '5.29177210544', -11, 'm', '0.00000000082', 3], ['alpha', 'α', 'Stała struktury subtelnej|Fine-structure constant', '7.2973525643', -3, '1', '0.0000000011', 3], ['muB', 'μ_B', 'Magneton Bohra|Bohr magneton', '9.2740100657', -24, 'J/T', '0.0000000029', 3]
  ].map(([id, sym, name, digits, exp, unit, unc, level]) => ({ id, sym, name, digits, exp, unit, unc, level, value: Number(digits.replace('…', '') + 'e' + exp) }));
  J.constants = level => J.CONST.filter(c => c.level <= lv(level)); J.constant = id => J.CONST.find(c => c.id === id);
  const spaced = s => { const dot = s.endsWith('…'), [a, b = ''] = s.replace('…', '').split('.'); return a.replace(/\B(?=(\d{3})+(?!\d))/g, a.length > 4 ? NB : '') + (b ? (isPl() ? ',' : '.') + b.replace(/(\d{3})(?=\d)/g, '$1' + NB) : '') + (dot ? '…' : ''); };
  J.symText = s => s.replace(/_(\S)/g, (m, c) => ({ e: 'ₑ', p: 'ₚ', n: 'ₙ' })[c] || c);
  /* constText(stała, { short: true }) – trzy cyfry znaczące i znak ≈, bez short – wszystkie cyfry z tabeli. */
  J.constText = (c, o = {}) => { const eq = c.sym.startsWith('1 ') ? c.sym.replace(' ', NB) : J.symText(c.sym), unit = c.unit === '1' ? '' : NB + J.show(c.unit); let v, sg = '='; if (o.short) { const m = Number(c.digits.replace('…', '')), r = Number(m.toPrecision(c.id === 'atm' ? 4 : 3)); sg = r === m && !c.digits.endsWith('…') ? '=' : '≈'; if (Math.abs(r) >= 1e6) { const [q, e] = r.toExponential().split('e'); v = `${spaced(q)}·10${sup(+e + c.exp)}`; } else v = spaced(String(r)) + (c.exp ? `·10${sup(c.exp)}` : ''); } else v = spaced(c.digits) + (c.exp ? `·10${sup(c.exp)}` : ''); return `${eq} ${sg} ${v}${unit}`; };
  /* Ta sama treść jako LaTeX dla js/mod/wzory.js, z prawdziwymi indeksami dolnymi. */
  J.constTex = (c, o) => { const s = J.constText(c, o), i = s.search(/[=≈]/), body = s.slice(i + 1).trim().replace(/\u00a0/g, ' '), m = /^([−\d ,.…]+)(·10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+))?\s*(.*)$/.exec(body), ex = m[3] ? [...m[3]].map(q => Object.keys(SUP).find(k => SUP[k] === q)).join('') : ''; return `${c.sym.startsWith('1 ') ? '1\\ \\text{eV}' : c.sym.replace(/_(\S)/, '_{$1}').replace('ₑ', '_{e}').replace(/₀/, '_{0}')} ${s[i] === '=' ? '=' : '\\approx'} \\text{${m[1].trim()}}${ex ? `\\cdot 10^{${ex}}` : ''}${m[4] ? `\\ \\text{${m[4]}}` : ''}`; };
  J.uncText = c => c.unc == null ? T('wartość dokładna|exact value') : `± ${spaced(c.unc)}${c.exp ? `·10${sup(c.exp)}` : ''} ${J.show(c.unit)}`;
  const ERR = { unknown: 'Nie znam jednostki „%”.|Unknown unit “%”.', syntax: 'Nie rozumiem zapisu jednostki.|Cannot read this unit.', ambiguous: 'Zapis jest dwuznaczny. Użyj nawiasu, np. J/(kg·K).|This is ambiguous. Use brackets, e.g. J/(kg·K).', dim: 'Tych jednostek nie da się przeliczyć, bo mierzą różne wielkości.|These units measure different quantities and cannot be converted.', value: 'Wpisz liczbę.|Enter a number.', zero: 'Temperatura nie może być niższa od zera bezwzględnego.|Temperature cannot be below absolute zero.' };
  J.message = e => { if (!own(ERR, e.code)) return T('Coś się nie udało.|Something went wrong.'); return T(ERR[e.code]).replace('%', e.what); };
})(typeof window !== 'undefined' ? window : globalThis);
