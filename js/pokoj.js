/* CappyBoard – pokój: wspólna tablica z kodem, linkiem i QR (na module js/kapi-room.js). © 2026 CappySoft.pl, licencja MIT

   Uczniowie nigdy nie dostają projektu, tylko jego rzut: strony i elementy, które nauczyciel ma teraz odsłonięte.
   – zwykłe elementy (kreska, figura, tekst, obraz) idą jako dane, ale tylko pola z listy FIELDS,
   – elementy przedmiotowe idą jako obraz tego, co widać; ich dane (np. poprawne odpowiedzi) zostają u nauczyciela,
   – element pod zasłoną nie jest wysyłany, a zasłonięty częściowo idzie jako obraz z wyciętym fragmentem.
   Wspólny dokument: e:<strona>:<element> – element, a:<zasób> – obraz, p:<strona>:<element> – obraz elementu przedmiotowego. */
(function (G) {
  'use strict';
  const KB = G.KB = G.KB || {}, R = KB.share = {};

  /* ---------- część bez przeglądarki (testy: tools/test-pokoj.js) ---------- */
  const ID = /^[\w-]{1,80}$/, HEX = /^#[0-9a-f]{6}$/i, KINDS = ['rect', 'ellipse', 'triangle', 'diamond', 'star', 'line', 'arrow'];
  const POS = ['x', 'y', 'w', 'h', 'rot', 'opacity', 'alt'], FIELDS = R.FIELDS = { stroke: [...POS, 'color', 'size', 'hl', 'bw', 'bh', 'pts'], shape: [...POS, 'kind', 'color', 'size', 'fill'], text: [...POS, 'text', 'color', 'size', 'bold', 'italic', 'align', 'wrap'], image: [...POS, 'asset'], pic: [...POS, 'asset'] };
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), r2 = v => Math.round(v * 100) / 100, NUM = { x: 1e7, y: 1e7, w: 1e7, h: 1e7, bw: 1e7, bh: 1e7, rot: 1e3 };
  /** nazwa bezpieczna w kluczu; nietypowe nazwy z cudzych plików zamienia na skrót */
  R.kid = id => { if (ID.test(id)) return id; let a = 5381, b = 52711; for (const c of String(id)) { a = (a * 33 ^ c.codePointAt(0)) >>> 0; b = (b * 31 + c.codePointAt(0)) >>> 0; } return 'h-' + a.toString(36) + b.toString(36); };
  /** same pola z listy, zawsze w tej samej kolejności; null, gdy element jest błędny */
  R.clean = e => {
    if (!e || typeof e !== 'object' || typeof e.type !== 'string' || !has(FIELDS, e.type)) return null; const o = { type: e.type };
    for (const k of FIELDS[e.type]) {
      let v = has(e, k) ? e[k] : undefined; if (v === undefined || v === null || v === false) continue;
      if (NUM[k]) { if (typeof v !== 'number' || !isFinite(v) || Math.abs(v) > NUM[k]) return null; v = k === 'rot' ? Math.round(v * 1e4) / 1e4 : r2(v); if (!v && k === 'rot') continue; }
      else if (k === 'opacity') { if (typeof v !== 'number' || !(v >= 0 && v <= 1)) return null; v = r2(v); }
      else if (k === 'size') { if (typeof v !== 'number' || !(v >= .2 && v <= 2000)) return null; v = r2(v); }
      else if (k === 'color') { if (typeof v !== 'string' || !(HEX.test(v) || has(KB.INKS, v) || has(KB.MARKS, v))) v = 'ink'; }
      else if (k === 'kind') { if (!KINDS.includes(v)) v = 'rect'; }
      else if (k === 'align') { if (!['left', 'center', 'right'].includes(v)) continue; }
      else if (k === 'text') { if (typeof v !== 'string') return null; v = v.slice(0, 50000); }
      else if (k === 'alt') { if (typeof v !== 'string' || !v) continue; v = v.slice(0, 500); }
      else if (k === 'asset') { if (typeof v !== 'string') return null; }
      else if (k === 'pts') { if (!Array.isArray(v) || v.length < 3 || v.length % 3 || !v.every(n => typeof n === 'number' && Math.abs(n) <= 1e7)) return null; v = v.map(r2); }
      else v = true;
      o[k] = v;
    }
    for (const k of ['x', 'y', 'w', 'h']) if (!has(o, k)) o[k] = 0; if (o.type === 'stroke' && !o.pts || o.type === 'text' && !has(o, 'text') || o.type !== 'image' && o.type !== 'pic' && !o.size) return null; return o;
  };
  /** kolejność elementów: zostawia jak najwięcej dotychczasowych numerów, a nowe daje między nimi */
  R.order = (keys, Z) => {
    const z = keys.map(k => Z.get(k)), n = keys.length; let ok = true; for (let i = 0; i < n && ok; i++) ok = typeof z[i] === 'number' && (!i || z[i] > z[i - 1]); if (ok) return;
    const tail = [], prev = new Array(n).fill(-1), keep = new Uint8Array(n); for (let i = 0; i < n; i++) { if (typeof z[i] !== 'number') continue; let a = 0, b = tail.length; while (a < b) { const m = (a + b) >> 1; z[tail[m]] < z[i] ? a = m + 1 : b = m; } if (a) prev[i] = tail[a - 1]; tail[a] = i; } for (let i = tail.length ? tail[tail.length - 1] : -1; i >= 0; i = prev[i]) keep[i] = 1;
    for (let i = 0; i < n;) { if (keep[i]) { i++; continue; } let j = i; while (j < n && !keep[j]) j++; const lo = i ? z[i - 1] : null, hi = j < n ? z[j] : null, c = j - i, st = lo != null && hi != null ? (hi - lo) / (c + 1) : 1, from = lo != null ? lo : hi != null ? hi - c - 1 : 0; if (st < 1e-9) { keys.forEach((k, q) => Z.set(k, q + 1)); return; } for (let q = 0; q < c; q++) Z.set(keys[i + q], z[i + q] = from + st * (q + 1)); i = j; }
  };
  /** czy uczeń może wprowadzić zmianę: true albo powód odmowy. x: { by, protect, pages, cover, hidden(klucz), count } */
  R.allow = (ch, x) => {
    const m = /^e:([\w-]{1,80}):([\w-]{1,80})$/.exec(ch.key || ''); if (!m || !x.pages.has(m[1]) || ch.type !== 'set' && ch.type !== 'delete') return 'invalid'; const o = ch.old, core = t => t === 'stroke' || t === 'shape' || t === 'text';
    if (o) { if (!core(o.type) || o.locked) return 'locked'; if (o.by !== x.by && x.protect) return 'mine'; if (ch.type === 'delete') return true; } else if (ch.type === 'delete') return true; else if (x.hidden(ch.key)) return 'invalid';
    const v = ch.value, c = R.clean(v); if (!c || !core(c.type) || o && c.type !== o.type || typeof v.z !== 'number' || !isFinite(v.z) || v.locked || (v.by || '') !== (o ? o.by || '' : x.by)) return 'invalid';
    if (c.pts && c.pts.length > 15000 || c.text && c.text.length > 5000 || Math.max(Math.abs(c.x), Math.abs(c.y), Math.abs(c.w), Math.abs(c.h)) > 1e5) return 'limit'; if (!o && x.count >= 500) return 'limit';
    if (x.cover && KB.overlap(KB.paintBounds(c), x.cover)) return 'cover'; return true;
  };
  /** nanosi cudze zmiany na listę elementów; ch: id → element albo null; ord(e) daje numer w kolejności */
  R.merge = (els, ch, ord) => {
    const left = new Map(ch); let hit = false, out = []; for (const e of els) { if (!ch.has(e.id)) { out.push(e); continue; } left.delete(e.id); const n = ch.get(e.id); if (n !== e) hit = true; if (n) out.push(n); }
    for (const n of left.values()) if (n) { out.push(n); hit = true; } if (!hit) return els; if (ord) { const z = out.map(ord); if (z.some((v, i) => i && v < z[i - 1])) out = out.map((e, i) => [e, z[i], i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(q => q[0]); } return out;
  };
  /** kreska rysowana na żywo, zmieszczona w limicie ulotnej wiadomości */
  R.ink = (l, page) => { let eps = .5, pts, s; do { pts = KB.simplify(l.pts, eps).map((v, i) => i % 3 === 2 ? r2(v) : Math.round(v * 10) / 10); s = JSON.stringify(pts); eps *= 2; } while (s.length > 3300 && eps < 1e5); return { i: l.id, p: page, c: l.color, s: r2(l.size), h: l.hl ? 1 : 0, pts }; };
  R.inkOk = d => { if (!d || !ID.test(d.i) || !ID.test(d.p)) return null; const c = R.clean({ type: 'stroke', color: d.c, size: d.s, pts: d.pts }); return c && c.pts.length <= 3000 ? { i: d.i, p: d.p, c: c.color, s: c.size, h: d.h ? 1 : 0, pts: c.pts } : null; };
  const ptsBox = (p, s) => { let a = 1 / 0, b = 1 / 0, c = -1 / 0, d = -1 / 0; for (let i = 0; i < p.length; i += 3) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); } return KB.pad({ x: a, y: b, w: c - a, h: d - b }, s); };
  if (typeof document === 'undefined') return;

  /* ---------- część w przeglądarce ---------- */
  const { L, h, btn } = KB, K = G.CappyRoom, PUBLIC = 'https://app.cappysoft.pl/CappyBoard/', SELF = document.currentScript && document.currentScript.src, WHY = { mine: 'Możesz zmieniać tylko własne rysunki.|You can only change your own drawings.', locked: 'Tego elementu nie można zmienić.|This element cannot be changed.', cover: 'To miejsce jest teraz zasłonięte.|This area is covered right now.', limit: 'Za dużo rysunków naraz.|Too many drawings at once.' };
  let A = null, room = null, host = null, guest = null, shown = null;
  const inks = new Map(); let inkT = 0;
  const sweep = () => { clearTimeout(inkT); inkT = 0; const now = Date.now(); let ch = false; for (const [k, i] of inks) if (now - i.t > 2500) { inks.delete(k); ch = true; } if (ch) A.overlay(); if (inks.size) inkT = setTimeout(sweep, 700); };
  const inkIn = d => { d.t = Date.now(); inks.set(d.i, d); A.overlay(); if (!inkT) inkT = setTimeout(sweep, 700); };
  const drawInks = (c, page, dark) => { const p = R.kid(page.id); for (const i of inks.values()) if (i.p === p) { c.save(); c.globalAlpha = i.h ? .45 : 1; c.strokeStyle = c.fillStyle = KB.color(i.c, dark); KB.paintStroke(c, i.pts, i.s); c.restore(); } };
  const limiter = ms => { let at = 0, t = 0, f = null; return g => { f = g; if (t) return; const w = Math.max(0, at + ms - Date.now()); t = setTimeout(() => { t = 0; at = Date.now(); f(); }, w); }; };
  const options = () => {
    const web = /^https?:$/.test(location.protocol) && SELF, lab = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), q = new URLSearchParams(location.search), o = { app: 'kapiboard', lang: KB.lang, joinUrl: web ? new URL('../', SELF).href : PUBLIC, nicks: 'generated', role: 'view', saveDoc: false, casts: 'host' };
    if (lab && q.has('broker')) { o.brokers = ['ws://127.0.0.1:' + (+q.get('broker') || 18883)]; o.joinUrl += '?broker=' + +q.get('broker'); } if (lab && q.has('local')) { o.local = true; o.joinUrl += '?local'; } return o;
  };

  /* ---- obrazy: zawsze przekodowane, więc bez ukrytych danych pliku ---- */
  const encode = (cv, alpha) => { const s = cv.toDataURL('image/webp', .86); return s.startsWith('data:image/webp') ? s : cv.toDataURL(alpha ? 'image/png' : 'image/jpeg', .86); };
  const canvas = (w, hh) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(hh)); return c; };

  /* ================= nauczyciel ================= */
  function hostStart(r) {
    room = r; const opt = Object.assign({ all: false, protect: true }, r.hostData || {}), pub = new Map(), Z = new Map(), pics = new Map(), enc = new Map(), inq = new Set(); let timer = 0, due = 0, vol = 0, volDone = 0, volAt = 0, last = '', cov = null, pages = new Map(), count = r.online;
    const schedule = ms => { const t = Date.now() + ms; if (timer && due <= t) return; clearTimeout(timer); due = t; timer = setTimeout(() => { timer = 0; try { sync(); } catch (e) { console.error('CappyBoard:', e); } }, ms); };
    const find = (pid, eid) => { const p = A.doc.pages.find(q => R.kid(q.id) === pid); return [p, p && p.els.find(e => R.kid(e.id) === eid)]; };
    r.setEditGuard((who, ch) => { const [, p, e] = String(ch.key).split(':'), own = ch.type === 'set' && !ch.old ? r.doc.entries().filter(([k, v]) => v && v.by === who.id).length : 0; return R.allow(ch, { by: who.id, protect: opt.protect, pages, cover: A.cover(), count: own, hidden: () => !!find(p, e)[1] }); });
    /* zmiany uczniów: wchodzą do projektu i do całej historii, więc „Cofnij” nauczyciela ich nie rusza */
    function take() {
      if (!inq.size) return; const by = new Map(), of = p => { const pid = R.kid(p.id); return e => { const z = Z.get(`e:${pid}:${R.kid(e.id)}`); return z == null ? 1 / 0 : z; }; }; for (const p of A.doc.pages) if (pages.has(R.kid(p.id))) R.order(p.els.map(e => `e:${R.kid(p.id)}:${R.kid(e.id)}`), Z);
      for (const key of inq) { const [, pid, eid] = key.split(':'), v = r.doc.get(key), [p, cur] = find(pid, eid), was = pub.get(key); if (!p) continue; if (cur && was && was.e !== cur) { was.json = ''; continue; } inks.delete(eid);
        if (!by.has(p.id)) by.set(p.id, new Map()); if (!v) { if (cur) by.get(p.id).set(cur.id, null); pub.delete(key); Z.delete(key); continue; }
        const c = R.clean(v), n = { ...cur || {} }; for (const f of FIELDS[c.type]) delete n[f]; Object.assign(n, c, { id: cur ? cur.id : eid }); if (v.by) n.by = v.by; by.get(p.id).set(n.id, n); Z.set(key, v.z); pub.set(key, { e: n, json: JSON.stringify(v) }); }
      inq.clear(); A.rebase(p => { const ch = by.get(p.id); if (!ch) return p; const els = R.merge(p.els, ch, of(p)); return els === p.els ? p : { ...p, els }; });
    }
    function asset(id) {
      const src = A.doc.assets[id]; if (!src) return ''; let x = enc.get(id); if (x && x.src === src) return x.out; x = { src, out: '' }; enc.set(id, x);
      const im = KB.image(A.doc, id); im.ready.then(() => { if (!im.naturalWidth) return; const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), cv = canvas(im.naturalWidth * k, im.naturalHeight * k); try { cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); x.out = encode(cv, !/^data:image\/jpe?g/i.test(src)); } catch (e) { console.warn(e); } schedule(0); }); return '';
    }
    /* obraz elementu tak, jak go teraz widać; dx, dy – przesunięcie obrazu względem elementu */
    function picture(key, e, dark, cover, now) {
      const b = KB.pad(KB.bounds(e), 24), sig = JSON.stringify([{ ...e, x: 0, y: 0, by: 0 }, dark, KB.lang, cover && [cover.x - e.x, cover.y - e.y, cover.w, cover.h].map(Math.round)]); let q = pics.get(key);
      if (q && (q.sig === sig && q.vol === vol || q.sig === sig && now < volAt || now < q.next)) { if (q.sig !== sig || q.vol !== vol) schedule(Math.max(30, (q.sig === sig ? volAt : q.next) - now)); return q; }
      const t0 = performance.now(), s = Math.min(2, 1600 / Math.max(b.w, b.h)), cv = canvas(b.w * s, b.h * s), c = cv.getContext('2d'); c.setTransform(s, 0, 0, s, -b.x * s, -b.y * s); KB.paintEl(c, e, { doc: A.doc, dark }); if (cover) c.clearRect(cover.x, cover.y, cover.w, cover.h); let src = ''; try { src = encode(cv, true); } catch (err) { console.warn(err); }
      const ms = performance.now() - t0; pics.set(key, q = { sig, vol, src, next: now + Math.max(400, ms * 8), dx: b.x - e.x, dy: b.y - e.y, w: b.w, h: b.h }); return q;
    }
    function background(bg, pid, cover, ops, used) {
      const o = { type: bg.type }; if (bg.type !== 'custom') { if (bg.cell) o.cell = bg.cell; return o; } for (const k of ['color', 'pattern', 'cell', 'fit', 'anchor', 'opacity', 'shade', 'scale', 'imgLum']) if (bg[k] != null) o[k] = bg[k]; if (!bg.asset) return o;
      if (!cover) { const k = 'a:' + R.kid(bg.asset), s = asset(bg.asset); if (s) { ops[k] = s; used.add(k); } o.asset = k; return o; }
      const F = KB.FRAME, cv = canvas(F.w, F.h), c = cv.getContext('2d'), k = `p:${pid}:bg`; KB.paintBg(c, A.doc, { ...bg, pattern: 'none' }, { x: F.x, y: F.y, z: 1 }, F.w, F.h); c.fillStyle = KB.bgInfo(bg).color; c.fillRect(cover.x - F.x, cover.y - F.y, cover.w, cover.h); ops[k] = encode(cv, false); used.add(k);
      return { type: 'custom', color: o.color, pattern: o.pattern, cell: o.cell, fit: 'stretch', opacity: 1, imgLum: KB.bgLum(bg), asset: k };
    }
    function sync() {
      if (r !== room) return; take(); const d = A.doc, now = Date.now(); cov = A.cover(); const list = opt.all && !cov ? d.pages : [A.page], ops = {}, els = {}, used = new Set(), slow = vol !== volDone && now >= volAt, t0 = performance.now(); pages = new Map(list.map(p => [R.kid(p.id), p.id]));
      const st = { v: 1, title: d.title || '', cur: R.kid(A.page.id), box: Object.fromEntries(Object.entries(A.box).slice(0, 4).map(([k, v]) => [k, Math.round(v * 10) / 10])), cover: cov, protect: opt.protect, pages: [] };
      for (const p of list) {
        const pid = R.kid(p.id), dark = KB.isDark(p.bg), keys = p.els.map(e => `e:${pid}:${R.kid(e.id)}`); st.pages.push({ id: pid, name: p.name || '', bg: background(p.bg, pid, cov, ops, used) }); R.order(keys, Z);
        p.els.forEach((e, i) => {
          const key = keys[i], z = Z.get(key), under = cov && KB.overlap(KB.paintBounds(e), cov); if (under && KB.inside(KB.paintBounds(e), cov)) return; const core = KB.CORE.has(e.type); let v, was = pub.get(key);
          if (core && !under) { if (was && was.e === e && was.z === z && was.json) { used.add(key); if (was.a) { used.add(was.a); const s = asset(e.asset); if (s) ops[was.a] = s; } return; } v = R.clean(e); if (!v) return; }
          else { const q = picture(key, e, dark, under ? cov : null, now), k = 'p' + key.slice(1); if (!q.src) return; ops[k] = q.src; used.add(k); v = { type: 'pic', x: Math.round((e.x + q.dx) * 10) / 10, y: Math.round((e.y + q.dy) * 10) / 10, w: q.w, h: q.h, asset: k }; /* pod zasłoną opisu nie wysyłamy, bo zdradzałby treść; bez opisu idzie sam rodzaj elementu */ if (!under) v.alt = String(e.alt || KB.L(KB.typeOf(e).name(e)).split(':')[0]).slice(0, 500); }
          let a = ''; if (v.type === 'image') { a = 'a:' + R.kid(v.asset); const s = asset(v.asset); if (s) ops[a] = s; used.add(a); v.asset = a; }
          v.z = z; if (e.by) v.by = e.by; if (e.locked || v.type === 'pic') v.locked = true; const json = JSON.stringify(v); used.add(key); if (!was || was.json !== json) els[key] = v; pub.set(key, { e, z, json, a });
        });
      }
      if (slow) { volDone = vol; volAt = now + Math.max(900, (performance.now() - t0) * 8); }
      /* najpierw obrazy, potem elementy, które ich używają; na końcu sprzątanie tego, czego już nie widać */
      const up = {}; for (const k in ops) if (r.doc.get(k) !== ops[k]) up[k] = ops[k]; Object.assign(up, els); for (const [k] of r.doc.entries()) if (!used.has(k)) { up[k] = null; pub.delete(k); if (k[0] === 'p') pics.delete('e' + k.slice(1)); }
      if (Object.keys(up).length) { try { r.doc.update(up); } catch (e) { console.warn(e); } } const s = JSON.stringify(st); if (s !== last) { last = s; r.setState(st); }
    }
    r.on('doc', e => { if (e.by === 'host' || e.local) return; for (const c of e.changes) if (c.key) inq.add(c.key); schedule(60); });
    r.on('cast', m => { if (m.person && m.person.role !== 'edit' || m.type !== 'ink') return; const d = R.inkOk(m.data), c = A.cover(); if (!d || !pages.has(d.p) || c && KB.overlap(ptsBox(d.pts, d.s), c)) return; inkIn({ ...d }); r.cast('ink.' + m.from, d); });
    const top = () => { if (count !== r.online) { count = r.online; A.topUI(); } }; r.on('people', top);
    r.on('status', s => { if (['ended', 'replaced', 'left', 'kicked'].includes(s)) stop(s); else { A.topUI(); if (s === 'reconnecting') KB.toast('Brak połączenia. Tablica działa dalej, a pokój wróci sam.|No connection. The board still works and the room will come back.'); } });
    function stop(s) { clearTimeout(timer); if (room !== r) return; room = host = null; KB.sync = null; inks.clear(); A.overlay(); A.topUI(); if (shown) shown.close(); KB.toast(s === 'replaced' ? 'Ten pokój jest teraz prowadzony w innej karcie.|This room is now hosted in another tab.' : 'Zakończono udostępnianie.|Sharing has ended.', 6000); }
    const ink = limiter(70), beam = limiter(60);
    KB.sync = { touch: v => { if (v) vol++; schedule(90); }, draw: drawInks, ink: (l, p) => ink(() => { const c = A.cover(), d = R.ink(l, R.kid(p)); if (!(c && KB.overlap(ptsBox(d.pts, d.s), c))) r.cast('ink', d); }), laser: (x, y) => beam(() => r.cast('laser', { x: r2(x), y: r2(y), p: R.kid(A.page.id) })) };
    host = {
      opt, set(k, v) { opt[k] = v; r.setHostData(opt); schedule(0); }, everyone(on) { for (const p of r.people) r.setRole(p.id, null); r.setDefaultRole(on ? 'edit' : 'view'); },
      wipe() { const all = opt.all ? A.doc.pages.map(p => p.id) : [A.page.id], n = A.doc.pages.reduce((s, p) => s + (all.includes(p.id) ? p.els.filter(e => e.by).length : 0), 0); if (n) A.commit({ ...A.doc, pages: A.doc.pages.map(p => all.includes(p.id) ? { ...p, els: p.els.filter(e => !e.by) } : p) }); KB.toast(n ? 'Usunięto rysunki uczniów. Możesz to cofnąć.|Student drawings removed. You can undo this.' : 'Na tej stronie nie ma rysunków uczniów.|There are no student drawings on this page.'); }
    };
    r.setHostData(opt); schedule(0); A.topUI();
  }

  /* ================= uczeń ================= */
  function guestStart(r) {
    room = r; const assets = {}, known = new Map(), zOf = new WeakMap(); let st = r.state, sig = '', follow = true, can = r.me.role === 'edit', timer = 0, later = 0, over = '', got = 0, refusedAt = 0; const ord = e => zOf.has(e) ? zOf.get(e) : 1 / 0;
    guest = { room: r }; const mine = v => v.by && v.by === r.id, K0 = pid => { let m = known.get(pid); if (!m) known.set(pid, m = new Map()); return m; };
    function put(k) { /* nowy obraz wchodzi dopiero po wczytaniu, więc poprzedni nie mruga */
      const s = r.doc.get(k); if (typeof s !== 'string' || !KB.IMG_RE.test(s) || assets[k] === s) return; const old = assets[k]; if (!old) { assets[k] = s; KB.image({ assets }, k); return; }
      KB.image({ assets: { n: s } }, 'n').ready.then(() => { if (r.doc.get(k) !== s) { KB.dropImage(s); return; } assets[k] = s; KB.dropImage(old); A.redraw(); }); }
    function el(pid, eid, v) { const c = R.clean(v); if (!c) return null; const e = { ...c, id: eid }; if (v.by) e.by = v.by; if (c.type === 'pic') e.type = 'image'; if (v.locked || e.type === 'image' || !can || st.protect && !mine(v)) e.locked = true; zOf.set(e, v.z); return e; }
    const layout = () => JSON.stringify([st.pages.map(p => [p.id, p.name]), st.cur]), background = p => { const b = { ...p.bg }; if (b.type !== 'custom' && !has(KB.BGS, b.type)) b.type = 'white'; return b; };
    function build() {
      known.clear(); inks.clear(); for (const [k] of r.doc.entries()) if (k[0] !== 'e') put(k); const by = new Map(st.pages.map(p => [p.id, []]));
      for (const [k, v] of r.doc.entries()) { if (k[0] !== 'e') continue; const [, pid, eid] = k.split(':'); if (!by.has(pid)) continue; const e = el(pid, eid, v); if (!e) continue; by.get(pid).push(e); K0(pid).set(eid, e); }
      const d = KB.newDoc(st.title); d.id = 'pokoj'; d.assets = assets; d.pages = st.pages.map(p => ({ id: p.id, name: p.name, bg: background(p), els: by.get(p.id).sort((a, b) => ord(a) - ord(b)) })); sig = layout(); A.reset(d); aim();
    }
    function pull(keys) {
      const by = new Map(); for (const k of keys) { if (k[0] !== 'e') { if (r.doc.has(k)) put(k); else if (assets[k]) { KB.dropImage(assets[k]); delete assets[k]; } continue; } const [, pid, eid] = k.split(':'), v = r.doc.get(k), e = v && el(pid, eid, v), m = K0(pid); inks.delete(eid); if (e) m.set(eid, e); else m.delete(eid); if (!by.has(pid)) by.set(pid, new Map()); by.get(pid).set(eid, e || null); }
      if (by.size) A.rebase(p => { const ch = by.get(p.id); if (!ch) return p; const els = R.merge(p.els, ch, ord); return els === p.els ? p : { ...p, els }; }); else A.redraw();
    }
    /* własne zmiany: różnica między tablicą na ekranie a tym, co ostatnio było wspólne */
    function push() {
      clearTimeout(timer); timer = 0; if (!can || over) return; const ops = {}; let n = 0, top = 0;
      for (const p of A.doc.pages) { const m = K0(p.id), seen = new Set(); for (const e of m.values()) top = Math.max(top, ord(e));
        for (const e of p.els) { seen.add(e.id); if (m.get(e.id) === e) continue; const key = `e:${p.id}:${e.id}`, old = r.doc.get(key), v = R.clean(e); if (!v) continue; v.z = old ? old.z : zOf.has(e) ? ord(e) : Math.floor(++top); const by = old ? old.by : r.id; if (by) v.by = by; zOf.set(e, v.z); m.set(e.id, e); ops[key] = v; n++; }
        for (const id of m.keys()) if (!seen.has(id)) { m.delete(id); ops[`e:${p.id}:${id}`] = null; n++; } }
      if (n && r.doc.update(ops) === false) build();
    }
    function aim() { clearTimeout(later); later = 0; if (!follow || !st.box) return; if (A.busy) { later = setTimeout(aim, 400); return; } const i = st.pages.findIndex(p => p.id === st.cur); if (i >= 0 && i !== A.index) A.goPage(i, true); A.showBox(st.box); }
    r.on('doc', e => { if (e.local) return; push(); if (e.initial || e.changes.some(c => c.clear)) build(); else pull(e.changes.map(c => c.key).filter(Boolean)); });
    r.on('state', () => { if (!r.state) return; const old = st; st = r.state; if (layout() !== sig) { push(); build(); return; } if (old.protect !== st.protect) { push(); pull([...r.doc.entries()].map(q => q[0])); }
      if (JSON.stringify(old.pages) !== JSON.stringify(st.pages)) { const bg = new Map(st.pages.map(p => [p.id, background(p)])); A.rebase(p => bg.has(p.id) ? { ...p, bg: bg.get(p.id) } : p); } if (old.title !== st.title) A.topUI(); if (JSON.stringify(old.cover) !== JSON.stringify(st.cover)) A.redraw(); aim(); });
    r.on('me', () => { const now = r.me.role === 'edit'; if (now === can) return; can = now; A.setGuest({ can }); build(); KB.toast(can ? 'Możesz teraz rysować na tablicy.|You can draw on the board now.' : 'Teraz tylko oglądasz tablicę.|You can only watch the board now.'); });
    r.on('refused', e => { if (Date.now() - refusedAt < 1500) return; refusedAt = Date.now(); KB.toast(WHY[e.detail] || K.errorText(e, KB.lang)); });
    r.on('progress', p => { const now = Date.now(); if (p.parts > 8 && (now - got > 400 || p.part >= p.parts)) { got = now; KB.toast(p.part < p.parts ? L('Pobieram tablicę: |Loading the board: ') + Math.round(100 * p.part / p.parts) + '%' : 'Tablica pobrana.|Board loaded.', 1500); } });
    r.on('cast', m => { const d = m.data; if (m.type === 'laser' && d && isFinite(d.x) && isFinite(d.y) && d.p === A.page.id) A.point(d.x, d.y); else if (/^ink/.test(m.type)) { if (m.type === 'ink.' + r.id) return; const i = R.inkOk(d); if (i && !r.doc.has(`e:${i.p}:${i.i}`)) inkIn(i); } });
    r.on('status', s => { if (['ended', 'kicked', 'replaced', 'left'].includes(s)) end(s); A.topUI(); });
    function end(s) { over = s; if (can) { can = false; A.setGuest({ can: false }); } if (s === 'left') return; const d = KB.dialog('Pokój|Room', [h('p', {}, K.errorText(s, KB.lang)), h('p', {}, L('Możesz jeszcze obejrzeć tablicę albo wrócić do swojej.|You can still look at the board or go back to your own.')), h('div', { class: 'row end' }, h('button', { type: 'button', class: 'b txt', onclick: () => d.close() }, L('Obejrzyj|Keep looking')), h('button', { type: 'button', class: 'b txt main', onclick: home }, L('Wróć do swojej tablicy|Back to my board')))], { class: 'small' }); }
    const home = () => { try { r.leave(); } catch { /* już zamknięty */ } setTimeout(() => location.replace(location.pathname + location.search), 250); }, ink = limiter(70);
    KB.sync = {
      touch: () => { if (!timer && can) timer = setTimeout(push, 100); }, title: () => st.title, moved: () => { if (follow) { follow = false; clearTimeout(later); A.topUI(); } }, draw: drawInks, ink: (l, p) => { if (can) ink(() => r.cast('ink', R.ink(l, p))); },
      under(c, v, k) { const q = st.cover; if (!q || over) return; c.setTransform(k * v.z, 0, 0, k * v.z, -v.x * v.z * k, -v.y * v.z * k); c.fillStyle = '#2b3036'; c.fillRect(q.x, q.y, q.w, q.h); c.setTransform(1, 0, 0, 1, 0, 0); },
      bar: () => [h('span', { class: 'live' + (r.status === 'connected' ? '' : ' off'), role: 'status' }, L(over ? 'Pokój zamknięty|Room closed' : r.status !== 'connected' ? 'Łączę ponownie…|Reconnecting…' : can ? 'Rysujesz|Drawing' : 'Oglądasz|Watching')), !follow && !over && btn('eye', 'Podążaj za nauczycielem|Follow the teacher', () => { follow = true; aim(); A.topUI(); }, { text: L('Podążaj|Follow') }), btn('exit', 'Opuść pokój|Leave the room', async () => { if (over || await KB.ask('Opuścić pokój?|Leave the room?', 'Wrócisz do swojej tablicy. Możesz dołączyć ponownie tym samym kodem.|You will go back to your own board. You can join again with the same code.', 'Opuść|Leave')) home(); })].filter(Boolean)
    };
    try { if (/kr=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); } catch { /* plik z dysku */ }
    A.setGuest({ can }); if (st && st.pages) build(); else { st = { pages: [{ id: 'x', name: '', bg: { type: 'white' } }], cur: 'x', title: '', protect: true }; build(); }
  }

  /* ================= okna ================= */
  const slot = () => h('div', { class: 'kr' }), joinForm = (el, d) => K.ui.join(el, options(), { lang: KB.lang, nick: false, onJoin: async r => { d.close(); await A.flush(); guestStart(r); } });
  async function create(b, err) { b.disabled = true; b.textContent = L('Otwieram pokój…|Opening the room…'); try { const r = await K.create(options()); const old = shown; shown = null; if (old) old.close(); hostStart(r); dialog(); } catch (e) { b.disabled = false; b.textContent = L('Udostępnij tę tablicę|Share this board'); err.textContent = K.errorText(e, KB.lang); } }
  function dialog() {
    if (guest || shown) return; const off = [], box = h('div'), d = shown = KB.dialog('Wspólna tablica|Shared board', box, { onclose: () => { off.forEach(f => f()); if (shown === d) shown = null; } });
    if (!host) { const err = h('p', { class: 'bad', role: 'alert' }), b = h('button', { type: 'button', class: 'b txt main', onclick: () => create(b, err) }, L('Udostępnij tę tablicę|Share this board')), j = slot(); box.append(h('p', {}, L('Uczniowie dołączą kodem, linkiem albo kodem QR i zobaczą Twoją tablicę na swoich urządzeniach. Domyślnie tylko oglądają.|Students join with a code, a link or a QR code and see your board on their devices. By default they only watch.')), h('div', { class: 'row' }, b), err, h('h3', {}, L('Dołącz do cudzej tablicy|Join someone else’s board')), j); joinForm(j, d); b.focus(); return; }
    const p = slot(), u = slot(), chk = (t, on, f) => h('label', { class: 'row' }, h('input', { type: 'checkbox', checked: on, onchange: e => f(e.target.checked) }), L(t)), a = K.ui.host(p, room, { lang: KB.lang }), b = K.ui.people(u, room, { lang: KB.lang, roles: true }); off.push(() => a.destroy(), () => b.destroy());
    box.append(p, h('h3', {}, L('Co mogą uczniowie|What students can do')), chk('Wszyscy mogą rysować|Everyone can draw', room.defaultRole === 'edit', v => host.everyone(v)), chk('Każdy zmienia tylko własne rysunki (materiały nauczyciela są zablokowane)|Everyone changes only their own drawings (the teacher’s materials are locked)', host.opt.protect, v => host.set('protect', v)),
      h('h3', {}, L('Co widzą uczniowie|What students see')), KB.seg('Co widzą uczniowie|What students see', { cur: 'Tylko bieżącą stronę|Only the current page', all: 'Wszystkie strony|All pages' }, host.opt.all ? 'all' : 'cur', v => host.set('all', v === 'all')),
      h('p', { class: 'note' }, L('To, co jest pod zasłoną, na innych stronach i w nieodkrytych odpowiedziach, nie trafia na urządzenia uczniów. Przykrycie innym elementem nie wystarczy: użyj zasłony.|Whatever is under the screen cover, on other pages or in unrevealed answers never reaches students’ devices. Covering it with another element is not enough: use the screen cover.')),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'b txt', onclick: () => host.wipe() }, L('Usuń rysunki uczniów|Remove student drawings'))), h('details', {}, h('summary', {}, L('Osoby i uprawnienia|People and permissions')), u));
  }
  /* Powrót po odświeżeniu; przy braku sieci próbuje dalej, a tablica w tym czasie działa. */
  async function resume(which, tries) {
    try { const r = await K[which](options()); if (!r) return false; if (room) { r.leave ? r.leave() : 0; return true; } if (which === 'resumeHost') hostStart(r); else { await A.flush(); guestStart(r); } return true; }
    catch (e) { if (['blocked', 'offline', 'timeout'].includes(e.code) && tries < 40) { if (!tries) KB.toast('Nie ma połączenia z pokojem. Próbuję dalej.|Cannot reach the room. Still trying.', 5000); setTimeout(() => { if (!room) resume(which, tries + 1); }, 6000); return true; } if (which === 'resumeJoin') KB.toast(K.errorText(e, KB.lang), 6000); return false; }
  }
  KB.room = {
    ready: () => !!K && !K.support(), dialog, get room() { return room; }, get host() { return host; }, get guest() { return guest; },
    button: () => !KB.room.ready() ? null : btn('share', host ? 'Pokój otwarty|Room open' : 'Udostępnij lub dołącz|Share or join', dialog, { on: !!host, text: host ? String(room.online) : null }),
    async start() {
      A = KB.app; if (!KB.room.ready()) return; const link = K.parseJoin(location.hash);
      if (link) { document.body.classList.add('uczen'); /* uczeń nie widzi prośby o wsparcie */ let me = null; try { me = JSON.parse(sessionStorage.getItem('kapiroom.me.kapiboard')); } catch { /* brak pamięci */ } if (me && me.code === link.code && await resume('resumeJoin', 0)) return; if (guest) return; const j = slot(), d = KB.dialog('Dołącz do tablicy|Join the board', j, { class: 'small' }); joinForm(j, d); return; }
      if (!await resume('resumeJoin', 0)) await resume('resumeHost', 0);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
