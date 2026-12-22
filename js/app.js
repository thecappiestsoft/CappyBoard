/* KapiBoard – obsługa tablicy: narzędzia, zaznaczanie, tła, strony, prezentacja. © 2026 CappySoft.pl, licencja MIT */
(function () {
  'use strict';
  const KB = window.KB, L = KB.L, h = KB.h, btn = KB.btn, $ = s => document.querySelector(s), root = document.documentElement;
  let APP, H, pi = 0, sel = new Set(), tool = 'pen', prevTool = null, W = 1, Ht = 1, dpr = 1, main, ov, mc, oc, stage, live = null, box = null, laser = [], editing = null, clip = null, penSeen = false, act = null, dirty = true, odirty = true, presenting = false, spaceHeld = false, saveT = 0, saving = null, thumbAt = 0, readOnlyStore = false;
  const views = new Map(), ptrs = new Map();
  const set = Object.assign({ color: 'ink', mark: 'yellow', size: 4, msize: 24, esize: 24, emode: 'obj', shape: 'rect', fill: false, tsize: 28, side: 'left', theme: 'auto', big: false, level: 'mid' }, KB.pref('settings') || {});
  const keep = () => KB.pref('settings', set);
  const doc = () => H.doc, page = () => H.doc.pages[pi], els = () => page().els, selected = () => els().filter(e => sel.has(e.id));
  const dark = () => KB.isDark(page().bg);
  const view = () => { let v = views.get(page().id); if (!v) views.set(page().id, v = fitView(KB.FRAME)); return v; };
  const toWorld = (x, y) => { const v = view(); return [x / v.z + v.x, y / v.z + v.y]; };
  const redraw = () => { dirty = odirty = true; };

  /* ---------- zmiany dokumentu ---------- */
  const withEls = list => KB.withPage(doc(), pi, { els: list });
  const mapSel = f => withEls(els().map(e => sel.has(e.id) ? f(e) : e));
  function commit(d) { if (!H.commit(d)) return; changed(); }
  function changed() { pi = Math.min(pi, doc().pages.length - 1); const ids = new Set(els().map(e => e.id)); for (const i of [...sel]) if (!ids.has(i)) sel.delete(i); redraw(); dockUI(); pagesUI(); topUI(); if (APP.onchange) APP.onchange(KB.app); scheduleSave(); }
  /* Element przedmiotowy wstawiany na środek widoku trafia w najbliższe wolne miejsce, a nie na inny element. */
  function place(e) {
    const b = KB.bounds(e), [mx, my] = toWorld(W / 2, Ht / 2), others = els().map(o => KB.pad(KB.bounds(o), 12)), free = (dx, dy) => !others.some(o => KB.overlap(o, { ...b, x: b.x + dx, y: b.y + dy }));
    if (!String(e.type).includes('.') || Math.hypot(b.x + b.w / 2 - mx, b.y + b.h / 2 - my) > 60 || free(0, 0)) return e;
    const [x0, y0] = toWorld(0, 0), [x1, y1] = toWorld(W, Ht), F = KB.FRAME, boxes = [[0, 0, F.w, F.h], [Math.min(x0, 0), Math.min(y0, 0), Math.max(x1, F.w), Math.max(y1, F.h)]]; let best = null, bd = 1e9;
    for (const [l, t, r, bt] of boxes) if (!best) for (let dx = -1600; dx <= 1600; dx += 20) for (let dy = -1000; dy <= 1000; dy += 20) { const d = Math.hypot(dx, dy); if (d < bd && b.x + dx >= l && b.y + dy >= t && b.x + b.w + dx <= r && b.y + b.h + dy <= bt && free(dx, dy)) { bd = d; best = [dx, dy]; } }
    if (!best) { const U = KB.union(els().map(KB.bounds)); best = [0, U.y + U.h + 40 - b.y]; }
    return { ...e, x: e.x + best[0], y: e.y + best[1] };
  }
  function add(list, o = {}) { list = [].concat(list); commit(withEls([...els(), ...list])); if (o.select !== false) { setTool('select'); sel = new Set(list.map(e => e.id)); redraw(); dockUI(); } }
  const undo = () => { finishEdit(); if (H.undo()) changed(); }, redo = () => { finishEdit(); if (H.redo()) changed(); };
  function removeSel() { const s = selected().filter(e => !e.locked); if (!s.length) return; const ids = new Set(s.map(e => e.id)); commit(withEls(els().filter(e => !ids.has(e.id)))); }
  const expand = ids => { const g = new Set(els().filter(e => ids.has(e.id) && e.group).map(e => e.group)); return new Set(els().filter(e => ids.has(e.id) || e.group && g.has(e.group)).map(e => e.id)); };
  function select(ids) { sel = expand(new Set(ids)); odirty = true; dockUI(); }
  const patch = o => commit(mapSel(e => { if (e.locked) return e; const n = { ...e, ...(typeof o === 'function' ? o(e) : o) }; return e.type === 'text' ? KB.fitText(n) : n; }));

  /* ---------- zapis ---------- */
  function status(s) { $('#status').textContent = L(s); }
  function scheduleSave() { status('Zapisywanie…|Saving…'); clearTimeout(saveT); saveT = setTimeout(save, 700); }
  async function save() {
    clearTimeout(saveT); if (saving) { await saving; } const d = H.base;
    saving = (async () => { try {
      let th = ''; if (Date.now() - thumbAt > 8000) { try { const p = d.pages[0], a = KB.pageArea(p); th = (await KB.snapshot(d, p, a, { scale: 320 / a.w })).toDataURL('image/jpeg', .7); thumbAt = Date.now(); } catch { th = ''; } }
      const stamped = { ...KB.withPreviews(d), updatedAt: new Date().toISOString() };
      if (!await KB.store.save(stamped, th, APP.id)) { const nd = { ...H.doc, id: KB.uid(), title: (d.title || L('Tablica|Board')) + L(' (kopia)| (copy)') }; H.reset(nd); await KB.store.save({ ...nd, updatedAt: stamped.updatedAt }, th, APP.id); KB.pref('last.' + APP.id, nd.id); topUI(); KB.toast('Ten projekt zmieniono w innej karcie. Twoja wersja jest zapisana jako kopia.|This project was changed in another tab. Your version is saved as a copy.', 7000); }
      KB.pref('last.' + APP.id, H.doc.id);
      if (H.base === d || H.past.length === 0) status('Zapisano w przeglądarce|Saved in this browser'); readOnlyStore = false;
    } catch (e) { console.error(e); status(e && e.name === 'QuotaExceededError' ? 'Brak miejsca w przeglądarce – zapisz do pliku|Browser storage is full – save to a file' : 'Przeglądarka nie zapisuje – zapisz do pliku|Browser cannot store data – save to a file'); if (!readOnlyStore) { readOnlyStore = true; KB.toast('Nie udało się zapisać w przeglądarce. Użyj „Zapisz do pliku”.|Could not save in the browser. Use “Save to file”.', 7000); } } })();
    await saving; saving = null;
  }
  async function flush() { finishEdit(); if (status && saveT) await save(); }
  function openDoc(d, saved) { finishEdit(); d = { ...d, pages: d.pages.map(p => ({ ...p, els: p.els.map(e => e.type === 'text' ? KB.fitText(e) : e) })) }; H.reset(d); pi = 0; sel.clear(); views.clear(); thumbAt = 0; KB.pref('last.' + APP.id, d.id); changed(); clearTimeout(saveT); if (saved) status('Zapisano w przeglądarce|Saved in this browser'); else save(); }
  const ERR = { json: 'To nie jest plik KapiBoard albo jest uszkodzony.|This is not a KapiBoard file, or it is damaged.', format: 'To nie jest plik KapiBoard.|This is not a KapiBoard file.', newer: 'Ten plik pochodzi z nowszej wersji KapiBoard. Odśwież aplikację.|This file comes from a newer KapiBoard. Refresh the app.', image: 'Nie udało się odczytać obrazu. Użyj PNG, JPEG, WebP lub SVG.|Could not read the image. Use PNG, JPEG, WebP or SVG.', big: 'Plik jest za duży (limit 40 MB).|The file is too large (40 MB limit).' };
  const fail = e => { console.error(e); KB.toast(ERR[e.code] || 'Coś się nie udało. Spróbuj ponownie.|Something went wrong. Please try again.', 6000); };
  async function openFile(f) { if (!f) return; try { if (f.size > 200e6) throw new KB.FileError('big'); let d = KB.parse(await f.text()); await flush(); /* ten sam projekt w przeglądarce zostaje, plik otwiera się obok */ const known = (await KB.store.list().catch(() => [])).some(m => m.id === d.id); if (known) d = { ...d, id: KB.uid() }; openDoc(d); KB.toast('Otwarto plik.|File opened.'); } catch (e) { fail(e); } }
  function saveFile() { finishEdit(); KB.download(new Blob([JSON.stringify(KB.pack({ ...KB.withPreviews(doc()), updatedAt: new Date().toISOString() }))], { type: 'application/json' }), KB.fileName(doc().title, '.kapiboard')); KB.toast('Zapisano plik .kapiboard.|Saved a .kapiboard file.'); }
  async function newDoc() { await flush(); openDoc(KB.newDoc()); }

  /* ---------- widok ---------- */
  function fitView(a) { const m = Math.min(W, Ht) < 500 ? 8 : 24, z = KB.clamp(Math.min((W - 2 * m) / a.w, (Ht - 2 * m) / a.h), .05, 4); return { x: a.x - (W / z - a.w) / 2, y: a.y - (Ht / z - a.h) / 2, z, auto: a }; }
  const setView = v => { views.set(page().id, v); redraw(); placeEdit(); zoomUI(); };
  const zoomAt = (x, y, k) => { const v = view(), z = KB.clamp(v.z * k, .05, 16), [wx, wy] = toWorld(x, y); setView({ x: wx - x / z, y: wy - y / z, z }); };
  const pan = (dx, dy) => { const v = view(); setView({ x: v.x - dx / v.z, y: v.y - dy / v.z, z: v.z }); };
  const fitAll = () => setView(fitView(KB.pageArea(page())));
  function resize() { const r = stage.getBoundingClientRect(); if (!r.width || !r.height) return; const old = view(), cx = old.x + W / old.z / 2, cy = old.y + Ht / old.z / 2, first = W === 1; W = r.width; Ht = r.height; zoomUI(); dpr = Math.min(window.devicePixelRatio || 1, 3); for (const c of [main, ov]) { c.width = Math.round(W * dpr); c.height = Math.round(Ht * dpr); } if (first) views.clear(); else if (old.auto) setView(fitView(old.auto)); else setView({ z: old.z, x: cx - W / old.z / 2, y: cy - Ht / old.z / 2 }); redraw(); }

  /* ---------- rysowanie klatki ---------- */
  function frame() {
    if (dirty) { dirty = false; KB.paint(mc, { doc: doc(), page: page(), view: view(), W, H: Ht, skip: editing && editing.id, k: dpr }); }
    if (odirty || laser.length) { odirty = false; overlay(); }
    requestAnimationFrame(frame);
  }
  const HANDLES = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
  function handles() {
    const s = selected(); if (!s.length || s.some(e => e.locked) || editing) return []; const v = view(), S = (x, y) => [(x - v.x) * v.z, (y - v.y) * v.z];
    if (s.length === 1 && KB.isLine(s[0])) { const e = s[0]; return [{ end: 0, p: S(e.x, e.y) }, { end: 1, p: S(e.x + e.w, e.y + e.h) }]; }
    const b = KB.selBox(s), cx = b.x + b.w / 2, cy = b.y + b.h / 2, one = s.length === 1 ? s[0] : null, side = one && (one.type === 'shape' || one.type === 'stroke' || one.type === 'image'), out = [], g = 7 / v.z;
    for (const [hx, hy] of HANDLES) { if (hx && hy || side || one && one.type === 'text' && hx && !hy) { if (!(hx && hy) && (hx ? b.h : b.w) * v.z < 40) continue; const [dx, dy] = KB.rot(hx * (b.w / 2 + g), hy * (b.h / 2 + g), b.rot); out.push({ hx, hy, p: S(cx + dx, cy + dy) }); } }
    const [rx, ry] = KB.rot(0, -b.h / 2 - 34 / v.z, b.rot); out.push({ rot: true, p: S(cx + rx, cy + ry) }); return out;
  }
  function overlay() {
    const c = oc, v = view(), D = dark(); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, Ht); const world = () => c.setTransform(dpr * v.z, 0, 0, dpr * v.z, -v.x * v.z * dpr, -v.y * v.z * dpr);
    if (live) { c.save(); world(); if (live.pts) { c.globalAlpha = live.hl ? .45 : 1; c.strokeStyle = c.fillStyle = KB.color(live.color, D); KB.paintStroke(c, live.pts, live.size); } else KB.paintEl(c, live, { doc: doc(), dark: D }); c.restore(); }
    const ac = D ? '#7fd6ff' : '#0a62c9'; c.strokeStyle = ac; c.lineWidth = 1.5; const s = selected();
    if (s.length && !editing) {
      if (s.length > 1) for (const e of s) { const b = KB.bounds(e); c.globalAlpha = .5; c.strokeRect((b.x - v.x) * v.z, (b.y - v.y) * v.z, b.w * v.z, b.h * v.z); c.globalAlpha = 1; }
      const lock = s.some(e => e.locked); if (!(s.length === 1 && KB.isLine(s[0]))) { const b = KB.selBox(s), g = 7; c.save(); c.translate((b.x + b.w / 2 - v.x) * v.z, (b.y + b.h / 2 - v.y) * v.z); c.rotate(b.rot); if (lock) c.setLineDash([3, 5]); c.strokeRect(-b.w * v.z / 2 - g, -b.h * v.z / 2 - g, b.w * v.z + 2 * g, b.h * v.z + 2 * g); c.restore(); }
      const r = set.big ? 10 : 7; for (const q of handles()) { c.beginPath(); c.arc(q.p[0], q.p[1], r, 0, 7); c.fillStyle = q.rot ? ac : '#fff'; c.fill(); c.lineWidth = 2; c.stroke(); }
    }
    if (box) { c.fillStyle = ac + '22'; c.fillRect(box.x, box.y, box.w, box.h); c.strokeRect(box.x, box.y, box.w, box.h); }
    if (tool === 'erase' && act && act.at) { c.beginPath(); c.arc(act.at[0], act.at[1], set.esize / 2, 0, 7); c.strokeStyle = D ? '#fff' : '#333'; c.stroke(); }
    if (laser.length) { const t = performance.now(); laser = laser.filter(p => t - p.t < 900); c.lineCap = 'round'; for (let i = 0; i < laser.length; i++) { const p = laser[i], q = laser[i - 1], a = 1 - (t - p.t) / 900; c.strokeStyle = c.fillStyle = `rgba(255,30,30,${a})`; if (q && q.k === p.k) { c.lineWidth = 6 * a + 1; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(p.x, p.y); c.stroke(); } if (i === laser.length - 1) { c.beginPath(); c.arc(p.x, p.y, 7, 0, 7); c.fill(); } } odirty = true; }
  }

  /* ---------- wskaźnik ---------- */
  const pos = e => { const r = ov.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const press = e => e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : .5;
  function down(e) {
    if (editing) { finishEdit(); if (tool === 'text') { e.preventDefault(); return; } }
    if (e.pointerType === 'pen') penSeen = true; const [x, y] = pos(e); try { ov.setPointerCapture(e.pointerId); } catch { /* zdarzenie testowe */ } ptrs.set(e.pointerId, { x, y, type: e.pointerType }); ov.focus({ preventScroll: true });
    const touches = [...ptrs.values()].filter(p => p.type === 'touch');
    if (e.pointerType === 'touch' && act && act.pen) return;
    if (touches.length === 2) { cancelAct(); const [a, b] = touches; act = { kind: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; return; }
    if (act) { if (e.pointerType === 'pen') cancelAct(); else return; }
    const [wx, wy] = toWorld(x, y); let t = tool; if (e.button === 1 || spaceHeld || e.pointerType === 'touch' && penSeen && !['select', 'text'].includes(tool)) t = 'hand'; else if (e.button === 5 || e.buttons & 32) t = 'erase'; else if (e.button === 2) t = 'hand';
    act = { id: e.pointerId, kind: t, pen: e.pointerType === 'pen', x0: x, y0: y, x, y, wx, wy, touch: e.pointerType === 'touch', moved: false, shift: e.shiftKey };
    if (t === 'pen' || t === 'mark') { sel.clear(); live = { pts: [wx, wy, t === 'mark' ? .5 : press(e)], color: t === 'mark' ? set.mark : set.color, size: t === 'mark' ? set.msize : set.size, hl: t === 'mark' }; odirty = true; }
    else if (t === 'erase') { act.at = [x, y]; erase(wx, wy, wx, wy); }
    else if (t === 'laser') { act.k = KB.uid(); laser.push({ x, y, t: performance.now(), k: act.k }); }
    else if (t === 'select') downSelect(e, x, y, wx, wy);
  }
  function downSelect(e, x, y, wx, wy) {
    const R = act.touch || act.pen ? 24 : 13, q = handles().map(q => ({ ...q, d: Math.hypot(q.p[0] - x, q.p[1] - y) })).filter(q => q.d < R).sort((a, b) => a.d - b.d)[0];
    act.base = els();
    if (q) { const s = selected(); act.h = q; act.kind = q.rot ? 'rotate' : q.end != null ? 'end' : 'resize'; act.from = KB.selBox(s); const b = act.from; act.c = [b.x + b.w / 2, b.y + b.h / 2]; act.a0 = Math.atan2(wy - act.c[1], wx - act.c[0]); return; }
    const tol = (act.touch ? 12 : 6) / view().z, hit = KB.pick(els().filter(o => !o.locked), wx, wy, tol) || KB.pick(els(), wx, wy, tol), b = selected().length > 1 || selected().length === 1 && !KB.isLine(selected()[0]) ? KB.pad(KB.union(selected().map(KB.bounds)), 6 / view().z) : null;
    if (e.shiftKey && hit) { const g = expand(new Set([hit.id])); const off = sel.has(hit.id); for (const i of g) off ? sel.delete(i) : sel.add(i); dockUI(); }
    else if (hit && !sel.has(hit.id)) { select([hit.id]); act.fresh = true; }
    else if (!hit && !(b && KB.overlap(b, { x: wx, y: wy, w: 0, h: 0 }))) { if (!e.shiftKey) sel.clear(); act.kind = 'marquee'; act.keep = new Set(sel); dockUI(); odirty = true; return; }
    act.kind = 'move'; act.hit = hit; odirty = true;
  }
  function move(e) {
    const p = ptrs.get(e.pointerId), [x, y] = pos(e); if (p) { p.x = x; p.y = y; }
    if (!act) { if (tool === 'select' && e.pointerType === 'mouse') hover(x, y); if (tool === 'laser' && e.pointerType !== 'touch') { laser.push({ x, y, t: performance.now(), k: 'h' }); } return; }
    if (act.kind === 'pinch') { const t = [...ptrs.values()].filter(p => p.type === 'touch'); if (t.length < 2) return; const d = Math.hypot(t[0].x - t[1].x, t[0].y - t[1].y), cx = (t[0].x + t[1].x) / 2, cy = (t[0].y + t[1].y) / 2; pan(cx - act.cx, cy - act.cy); if (act.d > 10 && d > 10) zoomAt(cx, cy, d / act.d); Object.assign(act, { d, cx, cy }); return; }
    if (e.pointerId !== act.id) return; if (!act.moved && Math.hypot(x - act.x0, y - act.y0) > (act.touch ? 6 : 3)) act.moved = true;
    const [wx, wy] = toWorld(x, y), dx = wx - act.wx, dy = wy - act.wy;
    switch (act.kind) {
      case 'hand': pan(x - act.x, y - act.y); break;
      case 'pen': case 'mark': { const ev = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const q of ev.length ? ev : [e]) { const [a, b] = toWorld(...pos(q)), n = live.pts.length; if (e.shiftKey) { live.pts.length = 3; live.pts.push(...snap45(live.pts[0], live.pts[1], a, b), .5); } else if (Math.hypot(a - live.pts[n - 3], b - live.pts[n - 2]) * view().z >= 1) live.pts.push(a, b, act.kind === 'mark' ? .5 : press(q)); } odirty = true; break; }
      case 'erase': { const [a, b] = toWorld(act.x, act.y); act.at = [x, y]; erase(a, b, wx, wy); odirty = true; break; }
      case 'laser': laser.push({ x, y, t: performance.now(), k: act.k }); break;
      case 'shape': live = act.moved ? shapeFrom(act.wx, act.wy, wx, wy, e.shiftKey) : null; odirty = true; break;
      case 'marquee': box = { x: Math.min(x, act.x0), y: Math.min(y, act.y0), w: Math.abs(x - act.x0), h: Math.abs(y - act.y0) }; if (act.moved) { const [ax, ay] = toWorld(box.x, box.y), r = { x: ax, y: ay, w: box.w / view().z, h: box.h / view().z }; sel = expand(new Set([...act.keep, ...els().filter(o => !o.locked && KB.overlap(KB.bounds(o), r)).map(o => o.id)])); } odirty = true; break;
      case 'move': if (!act.moved) break; { let mx = dx, my = dy; if (e.shiftKey) Math.abs(dx) > Math.abs(dy) ? my = 0 : mx = 0; H.live(withEls(act.base.map(o => sel.has(o.id) && !o.locked ? KB.move(o, mx, my) : o))); redraw(); } break;
      case 'resize': { const one = sel.size === 1 && act.base.find(o => sel.has(o.id)), q = act.h, corner = q.hx && q.hy, lockA = corner && (!one || one.type !== 'shape' || e.shiftKey), b = KB.resizeBox(act.from, q.hx, q.hy, wx, wy, lockA, 4), a0 = { ...act.from }; H.live(withEls(act.base.map(o => { if (!sel.has(o.id)) return o; let n = KB.applyBox(o, a0, b); if (o.type === 'text') n = KB.fitText(n); return n; }))); redraw(); break; }
      case 'rotate': { let a = Math.atan2(wy - act.c[1], wx - act.c[0]) - act.a0; const b0 = act.from.rot; let t = b0 + a; const st = Math.PI / 12, near = Math.round(t / st) * st; if (e.shiftKey || Math.abs(t - near) < .04) t = near; a = t - b0; H.live(withEls(act.base.map(o => sel.has(o.id) ? KB.rotateAround(o, ...act.c, a) : o))); redraw(); break; }
      case 'end': H.live(withEls(act.base.map(o => { if (!sel.has(o.id)) return o; let X = wx, Y = wy; const ax = act.h.end ? o.x : o.x + o.w, ay = act.h.end ? o.y : o.y + o.h; if (e.shiftKey) [X, Y] = snap45(ax, ay, X, Y); return act.h.end ? { ...o, w: X - o.x, h: Y - o.y } : { ...o, x: X, y: Y, w: ax - X, h: ay - Y }; }))); redraw(); break;
    }
    act.x = x; act.y = y;
  }
  function up(e) {
    ptrs.delete(e.pointerId); if (!act) return; if (act.kind === 'pinch') { if (![...ptrs.values()].some(p => p.type === 'touch')) act = null; return; } if (e.pointerId !== act.id) return; const a = act; act = null; box = null; odirty = true;
    if (a.kind === 'pen' || a.kind === 'mark') { const s = live; live = null; if (!s) return; const pts = KB.simplify(s.pts, .35 / view().z), o = { color: s.color, size: s.size }; if (s.hl) o.hl = true; const el = KB.makeStroke(pts, o); commit(withEls(s.hl ? [...els(), el] : [...els(), el])); }
    else if (a.kind === 'hand' && !a.moved) { const t = KB.pick(els(), a.wx, a.wy, 4), T = t && KB.typeOf(t); if (T && T.tap) T.tap(t, KB.app, a.wx, a.wy); }
    else if (a.kind === 'erase') commit();
    else if (a.kind === 'shape') { const s = live; live = null; if (s) add(s, { select: false }); else { const [wx, wy] = [a.wx, a.wy]; add(shapeFrom(wx - 80, wy - 60, wx + 80, wy + 60), { select: false }); } }
    else if (a.kind === 'text') { const hit = KB.pick(els().filter(o => o.type === 'text' && !o.locked), a.wx, a.wy, 4); hit ? editText(hit) : newText(a.wx, a.wy); }
    else if (['move', 'resize', 'rotate', 'end'].includes(a.kind)) { commit(); const s = selected(); if (a.kind === 'move' && !a.moved && !a.fresh && s.length === 1 && a.hit) openEl(s[0]); }
    dockUI();
  }
  const openEl = e => { if (e.locked) return; if (e.type === 'text') editText(e); else { const T = KB.typeOf(e); if (T.edit) T.edit(e, KB.app); } };
  function cancelAct() { if (act && ['move', 'resize', 'rotate', 'end', 'erase'].includes(act.kind)) H.cancel(); act = null; live = null; box = null; redraw(); }
  function hover(x, y) { const q = handles().find(q => Math.hypot(q.p[0] - x, q.p[1] - y) < 13), [wx, wy] = toWorld(x, y); ov.style.cursor = q ? q.rot ? 'grab' : q.end != null ? 'move' : ['nwse-resize', 'ns-resize', 'nesw-resize', 'ew-resize'][(HANDLES.findIndex(k => k[0] === q.hx && k[1] === q.hy) + Math.round((KB.selBox(selected()).rot || 0) / (Math.PI / 4)) + 80) % 4] : KB.pick(els(), wx, wy, 6 / view().z) ? 'move' : 'default'; }
  const snap45 = (ax, ay, x, y) => { const d = Math.hypot(x - ax, y - ay), a = Math.round(Math.atan2(y - ay, x - ax) / (Math.PI / 12)) * Math.PI / 12; return [ax + d * Math.cos(a), ay + d * Math.sin(a)]; };
  function shapeFrom(ax, ay, x, y, shift) { const k = set.shape, o = { id: live && live.id || KB.uid(), type: 'shape', kind: k, color: set.color, size: set.size }; if (k === 'line' || k === 'arrow') { if (shift) [x, y] = snap45(ax, ay, x, y); return { ...o, x: ax, y: ay, w: x - ax, h: y - ay }; } let w = x - ax, hh = y - ay; if (shift) { const m = Math.max(Math.abs(w), Math.abs(hh)); w = m * (Math.sign(w) || 1); hh = m * (Math.sign(hh) || 1); } if (set.fill) o.fill = true; return { ...o, x: Math.min(ax, ax + w), y: Math.min(ay, ay + hh), w: Math.abs(w), h: Math.abs(hh) }; }
  /* Gumka usuwa kreski i figury; teksty, obrazy i elementy przedmiotowe zostają. */
  function erase(ax, ay, bx, by) {
    const r = set.esize / 2 / view().z, n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / r)); let list = els(), ch = false;
    for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n, out = []; for (const e of list) { if (e.locked || e.type !== 'stroke' && e.type !== 'shape') { out.push(e); continue; } if (set.emode === 'part' && e.type === 'stroke') { const q = KB.eraseAt(e, x, y, r); if (q) { ch = true; out.push(...q); } else out.push(e); } else if (KB.hit(e, x, y, r) === 2) ch = true; else out.push(e); } list = out; }
    if (ch) { H.live(withEls(list)); redraw(); }
  }

  /* ---------- tekst ---------- */
  function newText(x, y) { editText({ id: KB.uid(), type: 'text', x, y: y - set.tsize * KB.LH / 2, w: set.tsize, h: set.tsize * KB.LH, text: '', size: set.tsize, color: set.color }, true); }
  function editText(e, fresh) {
    finishEdit(); sel = fresh ? new Set() : new Set([e.id]); const t = h('textarea', { id: 'edit', spellcheck: 'false', 'aria-label': L('Tekst na tablicy|Text on the board') }); t.value = e.text; editing = { id: e.id, e, t, fresh }; stage.append(t);
    t.addEventListener('input', () => { editing.e = KB.fitText({ ...editing.e, text: t.value }); placeEdit(); }); t.addEventListener('keydown', k => { k.stopPropagation(); if (k.key === 'Escape' || k.key === 'Enter' && (k.ctrlKey || k.metaKey)) { k.preventDefault(); finishEdit(); ov.focus(); } }); t.addEventListener('blur', () => setTimeout(() => { if (editing && editing.t === t && document.activeElement !== t && !document.activeElement?.closest?.('.dock')) finishEdit(); }, 0));
    placeEdit(); redraw(); dockUI(); t.focus(); if (!fresh) t.select();
  }
  function placeEdit() { if (!editing) return; const { e, t } = editing, v = view(); Object.assign(t.style, { left: (e.x - v.x) * v.z + 'px', top: (e.y - v.y) * v.z + 'px', width: (e.w + (e.wrap ? 0 : e.size * .4)) * v.z + 'px', height: e.h * v.z + 2 + 'px', font: KB.font(e, v.z), lineHeight: KB.LH, color: KB.color(e.color, dark()), textAlign: e.align || 'left', whiteSpace: e.wrap ? 'pre-wrap' : 'pre', transform: e.rot ? `rotate(${e.rot}rad)` : '' }); }
  function finishEdit() { if (!editing) return; const { e, t, fresh } = editing; editing = null; t.remove(); const txt = e.text.replace(/\s+$/, ''); if (!txt) { if (!fresh) commit(withEls(els().filter(o => o.id !== e.id))); } else { const n = KB.fitText({ ...e, text: txt }); if (fresh) commit(withEls([...els(), n])); else if (JSON.stringify(els().find(o => o.id === e.id)) !== JSON.stringify(n)) commit(withEls(els().map(o => o.id === e.id ? n : o))); } redraw(); dockUI(); }

  /* ---------- obrazy i schowek ---------- */
  const middle = () => toWorld(W / 2, Ht / 2);
  const addAsset = src => { const id = KB.uid(); H.doc = { ...doc(), assets: { ...doc().assets, [id]: src } }; return id; };
  async function addImage(f, at) { if (!f) return; try { const im = await KB.readImage(f), v = view(), k = Math.min(1, W * .6 / v.z / im.w, Ht * .6 / v.z / im.h), [x, y] = at || middle(), id = addAsset(im.src); add({ id: KB.uid(), type: 'image', asset: id, x: x - im.w * k / 2, y: y - im.h * k / 2, w: im.w * k, h: im.h * k }); } catch (e) { fail(e); } }
  const isBoard = f => /\.(kapiboard|json)$/i.test(f.name);
  const drop = async (files, at) => { for (const f of files) isBoard(f) ? await openFile(f) : await addImage(f, at); };
  function copy(ev, cut) { const s = selected(); if (!s.length) return; ev.preventDefault(); const ids = JSON.stringify(s), assets = {}; for (const k in doc().assets) if (ids.includes(k)) assets[k] = doc().assets[k]; clip = { els: s, assets, n: 0, key: KB.uid() }; ev.clipboardData.setData('text/plain', s.every(e => e.type === 'text') ? s.map(e => e.text).join('\n') : ''); try { ev.clipboardData.setData('application/x-kapiboard', JSON.stringify({ els: s, assets, key: clip.key })); } catch { /* zostaje schowek wewnętrzny */ } if (cut) removeSel(); }
  function paste(ev) {
    ev.preventDefault(); const cd = ev.clipboardData, files = [...cd.files].filter(f => f.type.startsWith('image/')); let raw = cd.getData('application/x-kapiboard'); const text = cd.getData('text/plain');
    if (raw) { try { const o = JSON.parse(raw); if (!clip || clip.key !== o.key) { const d = KB.parse(JSON.stringify({ format: 'KapiBoard', formatVersion: 1, assets: o.assets, pages: [{ els: o.els }] })); clip = { els: d.pages[0].els, assets: d.assets, n: 0, key: o.key }; } pasteClip(); return; } catch { /* zwykły tekst niżej */ } }
    if (files.length) { files.forEach(f => addImage(f)); return; }
    if (text.trim()) { const [x, y] = middle(), e = KB.fitText({ id: KB.uid(), type: 'text', x: x - 200, y: y - 40, w: 400, h: 40, text: text.slice(0, 20000).replace(/\r/g, ''), size: set.tsize, color: set.color }); add(e.w > 900 ? KB.fitText({ ...e, w: 900, wrap: true }) : e); } else if (clip) pasteClip();
  }
  function pasteClip() { const d = 24 * ++clip.n; H.doc = { ...doc(), assets: { ...clip.assets, ...doc().assets } }; let n = KB.cloneEls(clip.els, d, d); const v = view(), b = KB.union(n.map(KB.bounds)); if (!KB.overlap(b, { x: v.x, y: v.y, w: W / v.z, h: Ht / v.z })) { const [x, y] = middle(); n = n.map(e => KB.move(e, x - b.x - b.w / 2, y - b.y - b.h / 2)); } add(n); }
  const duplicate = () => { const s = selected(); if (s.length) add(KB.cloneEls(s, 24, 24)); };
  const groupSel = () => { const g = KB.uid(); commit(mapSel(e => ({ ...e, group: g }))); }, ungroup = () => commit(mapSel(e => { const { group, ...o } = e; return o; }));
  const lockSel = on => { commit(mapSel(e => { const { locked, ...o } = e; return on ? { ...o, locked: true } : o; })); };

  /* ---------- narzędzia ---------- */
  function setTool(t, sh) { finishEdit(); if (sh) set.shape = sh; if (t !== 'select') sel.clear(); tool = t; keep(); odirty = true; ov.style.cursor = { select: 'default', hand: 'grab', text: 'text', laser: 'none', erase: 'cell' }[t] || 'crosshair'; toolsUI(); dockUI(); }
  const TOOLS = [['select', 'Zaznacz|Select', 'V'], ['hand', 'Przesuwaj tablicę|Pan', 'H'], ['pen', 'Pisak|Pen', 'P'], ['mark', 'Zakreślacz|Highlighter', 'M'], ['erase', 'Gumka|Eraser', 'E'], ['text', 'Tekst|Text', 'T'], ['shape', 'Figury i linie|Shapes and lines', 'R'], ['laser', 'Wskaźnik|Laser pointer', 'K']];
  function toolsUI() { const t = $('.tools'); if (!t) return; t.replaceChildren(...TOOLS.map(([k, n, key]) => btn(k, n, () => setTool(k), { key, on: tool === k })), btn('image', 'Wstaw obraz|Insert image', async () => addImage(await KB.pickFile('image/png,image/jpeg,image/webp,image/gif,image/svg+xml')))); }
  const swatches = (map, val, fn, any) => { const d = dark(), on = c => fn(c); return h('div', { class: 'row', role: 'radiogroup', 'aria-label': L('Kolor|Colour'), style: 'margin:0;flex-wrap:nowrap;gap:0' }, Object.entries(map).map(([k, c]) => { const x = c[d ? 1 : 0]; return h('button', { type: 'button', class: 'sw', role: 'radio', 'aria-checked': String(k === val), title: L(c[2]), 'aria-label': L(c[2]), style: `background:${x};--ck:${KB.lum(x) > .35 ? '#000' : '#fff'}`, onclick: () => on(k) }); }), any && h('label', { class: 'sw any', title: L('Własny kolor|Custom colour'), 'aria-checked': String(!map[val]), style: map[val] ? null : `background:${val}` }, h('input', { type: 'color', value: map[val] ? '#1746a2' : val, 'aria-label': L('Własny kolor|Custom colour'), onchange: e => on(e.target.value) }))); };
  const sizes = (list, val, fn) => h('div', { class: 'row', role: 'radiogroup', 'aria-label': L('Grubość|Thickness'), style: 'margin:0;flex-wrap:nowrap;gap:0' }, list.map(s => h('button', { type: 'button', class: 'b', role: 'radio', 'aria-checked': String(Math.abs(s - val) < .5), title: s + ' px', 'aria-label': `${L('Grubość|Thickness')} ${s}`, onclick: () => fn(s) }, h('span', { class: 'dot', style: `width:${Math.min(26, 3 + s * .8)}px;height:${Math.min(26, 3 + s * .8)}px` }))));
  const PEN = () => set.big ? [4, 7, 12, 20] : [2, 4, 7, 12], SHAPES = ['line', 'arrow', 'rect', 'ellipse', 'triangle', 'diamond', 'star'], up1 = (k, v) => { set[k] = v; keep(); dockUI(); };
  const tsize = (val, fn) => [btn('minus', 'Mniejszy tekst|Smaller text', () => fn(Math.max(8, Math.round(val / 1.2)))), h('span', { class: 'n' }, String(Math.round(val))), btn('plus', 'Większy tekst|Larger text', () => fn(Math.min(400, Math.round(val * 1.2))))];
  /* Dolny pasek: opcje narzędzia albo działania na zaznaczeniu. */
  function dockUI() {
    const d = $('.dock'); if (!d) return; const hr = () => h('hr'), k = [];
    if (presenting) { const n = doc().pages.length; k.push(btn('prev', 'Poprzednia strona|Previous page', () => goPage(pi - 1), { disabled: pi === 0 }), h('span', { class: 'n' }, `${pi + 1}/${n}`), btn('next', 'Następna strona|Next page', () => goPage(pi + 1), { disabled: pi === n - 1 }), hr(), ...['hand', 'pen', 'mark', 'laser', 'erase'].map(t => btn(t, TOOLS.find(q => q[0] === t)[1], () => setTool(t), { on: tool === t })), btn('undo', 'Cofnij|Undo', undo), hr(), btn('cover', 'Zasłona|Screen cover', toggleCover, { on: !!$('.cover') }), btn('timer', 'Minutnik|Timer', toggleTimer, { on: !!$('.timer') }), btn('exit', 'Zakończ prezentację|End presentation', endPresent)); d.replaceChildren(...k); return; }
    const s = editing ? [editing.e] : selected();
    if (s.length) {
      const locked = s.some(e => e.locked); if (locked) { d.replaceChildren(h('span', { class: 'n' }, L('Zablokowane|Locked')), btn('unlock', 'Odblokuj|Unlock', () => lockSel(false), { text: true })); return; }
      const col = s.find(e => e.color), lined = s.filter(e => e.type === 'stroke' || e.type === 'shape'), txt = s.every(e => e.type === 'text') ? s : [], P = o => { if (editing) { editing.e = KB.fitText({ ...editing.e, ...o }); placeEdit(); editing.t.focus(); dockUI(); } else patch(o); };
      if (col) k.push(swatches(col.hl ? KB.MARKS : KB.INKS, col.color, c => { if (!editing) { if (!col.hl) set.color = c; keep(); } P(editing ? { color: c } : e => e.color ? { color: c } : {}); }, !col.hl), hr());
      if (lined.length === s.length && !s.some(e => e.hl)) k.push(sizes(PEN(), s[0].size, v => P({ size: v })), hr());
      if (s.some(e => e.type === 'shape' && !KB.isLine(e))) k.push(btn('fill', 'Wypełnienie|Fill', () => { const on = !s[0].fill; P({ fill: on }); }, { on: !!s[0].fill }));
      if (txt.length) k.push(...tsize(txt[0].size, v => P({ size: v })), btn('bold', 'Pogrubienie|Bold', () => P({ bold: !txt[0].bold }), { on: !!txt[0].bold }), btn('italic', 'Kursywa|Italic', () => P({ italic: !txt[0].italic }), { on: !!txt[0].italic }), ...['left', 'center', 'right'].map(a => btn(a, { left: 'Do lewej|Align left', center: 'Do środka|Centre', right: 'Do prawej|Align right' }[a], () => P({ align: a }), { on: (txt[0].align || 'left') === a })), hr());
      if (!editing) { if (s.length === 1 && KB.typeOf(s[0]).actions) k.push(...KB.typeOf(s[0]).actions(s[0], KB.app), hr()); const g = s[0].group && s.every(e => e.group === s[0].group); k.push(btn('copy', 'Duplikuj|Duplicate', duplicate, { key: 'Ctrl+D' }), s.length > 1 && btn('group', g ? 'Rozgrupuj|Ungroup' : 'Grupuj|Group', g ? ungroup : groupSel, { on: g }), btn('front', 'Na wierzch|Bring to front', () => commit(withEls(KB.reorder(els(), sel, 1)))), btn('back', 'Pod spód|Send to back', () => commit(withEls(KB.reorder(els(), sel, -1)))), btn('lock', 'Zablokuj|Lock', () => lockSel(true)), btn('trash', 'Usuń|Delete', removeSel, { key: 'Delete' })); }
    } else if (tool === 'pen') k.push(swatches(KB.INKS, set.color, c => up1('color', c), true), hr(), sizes(PEN(), set.size, v => up1('size', v)));
    else if (tool === 'mark') k.push(swatches(KB.MARKS, set.mark, c => up1('mark', c)), hr(), sizes([16, 24, 36], set.msize, v => up1('msize', v)));
    else if (tool === 'erase') k.push(KB.seg('Rodzaj gumki|Eraser type', { obj: 'Cała kreska|Whole stroke', part: 'Fragment|Part' }, set.emode, v => up1('emode', v)), hr(), sizes([12, 24, 48], set.esize, v => up1('esize', v)));
    else if (tool === 'text') k.push(swatches(KB.INKS, set.color, c => up1('color', c), true), hr(), ...tsize(set.tsize, v => up1('tsize', v)));
    else if (tool === 'shape') k.push(...SHAPES.map(q => btn(q, KB.types.shape.name({ kind: q }), () => { up1('shape', q); }, { on: set.shape === q, key: { line: 'L', arrow: 'A', rect: 'R', ellipse: 'O' }[q] })), btn('fill', 'Wypełnienie|Fill', () => up1('fill', !set.fill), { on: set.fill }), hr(), swatches(KB.INKS, set.color, c => up1('color', c), true), hr(), sizes(PEN(), set.size, v => up1('size', v)));
    const f = document.activeElement && d.contains(document.activeElement) ? [...d.querySelectorAll('button,input')].indexOf(document.activeElement) : -1; d.replaceChildren(...k.filter(Boolean)); if (f >= 0) { const b = d.querySelectorAll('button,input')[f]; b && b.focus({ preventScroll: true }); }
  }

  /* ---------- górny pasek, strony ---------- */
  function topUI() {
    const t = $('.top'); if (!t) return; const ti = $('.title'); if (ti && document.activeElement === ti) { t.querySelector('[data-u]').disabled = !H.past.length; t.querySelector('[data-r]').disabled = !H.future.length; return; }
    const u = btn('undo', 'Cofnij|Undo', undo, { key: 'Ctrl+Z', disabled: !H.past.length }), r = btn('redo', 'Ponów|Redo', redo, { key: 'Ctrl+Shift+Z', disabled: !H.future.length }); u.dataset.u = r.dataset.r = '1';
    const fi = [...t.querySelectorAll('button,input,select')].indexOf(document.activeElement);
    t.replaceChildren(h('img', { class: 'logo', src: APP.icon || $('link[rel=icon]').href, alt: L(APP.name) }), h('input', { class: 'title', value: doc().title, placeholder: L('Nazwa tablicy|Board name'), 'aria-label': L('Nazwa tablicy|Board name'), maxlength: '120', onchange: e => { commit({ ...doc(), title: e.target.value.trim() }); }, onkeydown: e => { if (e.key === 'Enter') { e.target.blur(); ov.focus(); } } }), u, r, h('span', { class: 'sp' }), ...[
      btn('bg', 'Tło tablicy|Board background', bgDialog, { text: true, class: 'wide' }), APP.levels && levelSelect(), btn('timer', 'Minutnik|Timer', toggleTimer, { on: !!$('.timer') }), btn('cover', 'Zasłona|Screen cover', toggleCover, { on: !!$('.cover') }), btn('present', 'Prezentuj|Present', present, { key: 'F5' }),
      h('button', { type: 'button', class: 'b', title: L('Switch to English|Przełącz na polski'), 'aria-label': L('Switch to English|Przełącz na polski'), onclick: () => setLang(KB.lang === 'pl' ? 'en' : 'pl') }, h('b', {}, KB.lang === 'pl' ? 'EN' : 'PL')), themeBtn(), btn('menu', 'Menu|Menu', menu)].filter(Boolean));
    if (fi >= 0) t.querySelectorAll('button,input,select')[fi]?.focus({ preventScroll: true });
  }
  const LEVELS = { basic: 'Podstawówka|Primary', mid: 'Klasy 7–8 i średnia|Secondary', adv: 'Średnia i studia|Advanced' };
  const levelSelect = () => h('select', { class: 'b txt', 'aria-label': L('Poziom|Level'), title: L('Poziom zmienia tylko widoczne narzędzia|The level only changes which tools are shown'), onchange: e => { set.level = e.target.value; keep(); drawerUI(); } }, Object.entries(LEVELS).map(([k, t]) => h('option', { value: k, selected: k === set.level }, L(t))));
  const isDarkUI = () => set.theme === 'dark' || set.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches;
  const themeBtn = () => { const d = isDarkUI(), t = L(d ? 'Tryb jasny|Light mode' : 'Tryb ciemny|Dark mode'); return h('button', { type: 'button', class: 'b', title: t, 'aria-label': t, onclick: () => { set.theme = d ? 'light' : 'dark'; keep(); applyLook(); topUI(); } }, h('span', { 'aria-hidden': 'true', style: 'font-size:1.3em' }, d ? '☀' : '☾')); };
  function setLang(l) { finishEdit(); KB.lang = l; KB.pref('lang', l); build(); }
  function applyLook() { root.dataset.theme = isDarkUI() ? 'dark' : 'light'; root.classList.toggle('big', set.big); root.style.setProperty('--ac', isDarkUI() ? APP.accentDark : APP.accent); root.lang = KB.lang; $('#app').classList.toggle('right', set.side === 'right'); document.querySelector('meta[name=theme-color]').content = APP.accent; }
  function goPage(i) { if (i < 0 || i >= doc().pages.length || i === pi) return; finishEdit(); pi = i; sel.clear(); if (presenting) views.set(page().id, fitView(KB.pageArea(page()))); redraw(); dockUI(); pagesUI(); ov.style.background = ''; }
  function addPage() { finishEdit(); const p = KB.newPage({ ...page().bg }), a = doc().pages.slice(); a.splice(pi + 1, 0, p); commit({ ...doc(), pages: a }); goPage(pi + 1); }
  function zoomUI() { const z = $('#zoom'); if (z) z.textContent = Math.round(view().z * 100) + '%'; }
  function pagesUI() { const p = $('.pages'); if (!p) return; const n = doc().pages.length; p.replaceChildren(btn('prev', 'Poprzednia strona|Previous page', () => goPage(pi - 1), { disabled: pi === 0 }), h('span', { class: 'n' }, `${L('Strona|Page')} ${pi + 1} ${L('z|of')} ${n}`), btn('next', 'Następna strona|Next page', () => goPage(pi + 1), { disabled: pi === n - 1 }), btn('plus', 'Dodaj stronę|Add page', addPage), btn('pages', 'Wszystkie strony|All pages', pagesDialog), h('span', { class: 'sp' }), btn('minus', 'Pomniejsz|Zoom out', () => zoomAt(W / 2, Ht / 2, 1 / 1.25), { class: 'opt' }), h('span', { class: 'n opt', id: 'zoom' }), btn('plus', 'Powiększ|Zoom in', () => zoomAt(W / 2, Ht / 2, 1.25), { class: 'opt' }), btn('fit', 'Pokaż całość|Fit to screen', fitAll, { key: 'F' })); zoomUI(); }
  function drawerUI() { const old = $('.drawer'); if (old) old.remove(); if (!APP.drawer) return; const mini = APP.fold && (set.mini ?? innerWidth <= 640), t = L(mini ? 'Rozwiń narzędzia|Expand tools' : 'Zwiń narzędzia|Collapse tools'); $('#app').append(h('aside', { class: 'drawer' + (mini ? ' mini' : ''), 'aria-label': L(APP.name) }, APP.fold && h('button', { type: 'button', class: 'b fold', title: t, 'aria-label': t, 'aria-expanded': String(!mini), onclick: () => { set.mini = !mini; keep(); drawerUI(); $('.fold').focus(); } }, h('span', {}, L(APP.short || APP.name)), KB.icon(mini ? 'prev' : 'next')), !mini && APP.drawer(KB.app))); }

  /* ---------- okna ---------- */
  function pagesDialog() {
    const box = h('div', { class: 'tiles' }), d = KB.dialog('Strony|Pages', box), fill = () => { box.replaceChildren(...doc().pages.map((p, i) => { const im = h('img', { alt: '' }); const a = KB.pageArea(p); KB.snapshot(doc(), p, a, { scale: 260 / a.w }).then(c => { im.src = c.toDataURL('image/jpeg', .8); }); return h('div', { class: 'card' }, h('button', { type: 'button', class: 'tile', 'aria-checked': String(i === pi), onclick: () => { goPage(i); d.close(); } }, im, `${L('Strona|Page')} ${i + 1}`), h('div', { class: 'row', style: 'margin:4px 0;gap:0;justify-content:center;flex-wrap:nowrap' }, btn('prev', 'Przesuń wcześniej|Move earlier', () => mv(i, i - 1), { disabled: !i }), btn('next', 'Przesuń dalej|Move later', () => mv(i, i + 1), { disabled: i === doc().pages.length - 1 }), btn('trash', 'Usuń stronę|Delete page', () => { const cur = page().id; commit({ ...doc(), pages: doc().pages.filter((_, k) => k !== i) }); pi = Math.max(0, doc().pages.findIndex(q => q.id === cur)); changed(); fill(); KB.toast('Usunięto stronę. Możesz to cofnąć.|Page deleted. You can undo this.'); }, { disabled: doc().pages.length === 1 }))); })); };
    const mv = (i, j) => { const a = doc().pages.slice(), cur = page().id; a.splice(j, 0, a.splice(i, 1)[0]); commit({ ...doc(), pages: a }); pi = doc().pages.findIndex(p => p.id === cur); changed(); fill(); }; fill();
  }
  function bgDialog() {
    finishEdit(); const body = h('div'), d = KB.dialog('Tło tablicy|Board background', body); let all = false;
    const put = (bg, quiet) => { const pages = doc().pages.map((p, i) => all || i === pi ? { ...p, bg } : p); quiet ? H.live({ ...doc(), pages }) : commit({ ...doc(), pages }); redraw(); }, cur = () => page().bg;
    const custom = o => ({ ...(cur().type === 'custom' ? cur() : { type: 'custom', color: KB.bgInfo(cur()).color, pattern: 'none', fit: 'cover', anchor: 'board', opacity: 1, shade: 0, scale: 1 }), ...o });
    const tile = k => { const c = h('canvas', { width: 320, height: 180 }); c.getContext('2d').scale(2, 2); KB.paintBg(c.getContext('2d'), doc(), { type: k }, k === 'axes' ? { x: 480, y: 270, z: .5 } : { x: 70, y: 0, z: .55 }, 160, 90); return h('button', { type: 'button', class: 'tile', role: 'radio', 'aria-checked': String(cur().type === k), onclick: () => { put({ type: k }); draw(); } }, c, L(KB.BGS[k][0])); };
    const pick = async () => { const f = await KB.pickFile('image/png,image/jpeg,image/webp,image/svg+xml'); if (f) useImg(f); }, useImg = async f => { try { const im = await KB.readImage(f), bg = custom({ asset: addAsset(im.src), imgLum: im.lum }), D = KB.isDark(bg); /* kolor wokół obrazu ma pasować do tych samych pisaków */ if (KB.isDark({ type: 'custom', color: bg.color }) !== D) bg.color = D ? '#202428' : '#fdfdfb'; put(bg); await KB.image(doc(), bg.asset).ready; redraw(); draw(); } catch (e) { fail(e); } };
    /* Suwaki pokazują zmianę od razu, a do historii trafia jeden krok po puszczeniu. */
    const sl = (label, a, b, st, key, def, show) => { const s = KB.slider(label, a, b, st, cur()[key] ?? def, v => put(custom({ [key]: v }), true), show); s.querySelector('input').addEventListener('change', () => { commit(); warn(); }); return s; };
    const note = h('div'), warn = () => { const c = cur(), l = [KB.bgLum(c)], D = dark(); if (c.asset && c.fit !== 'tile' && c.type === 'custom') l.push(KB.lum(c.color)); const bad = c.type === 'custom' && Object.values(KB.INKS).some(k => l.some(v => KB.contrast(v, k[D ? 1 : 0]) < 4.5)); note.replaceChildren(...bad ? [h('div', { class: 'note' }, h('p', { style: 'margin:0 0 8px' }, L('Na tym tle część pisaków będzie słabo widoczna.|Some pens will be hard to see on this background.')), h('button', { type: 'button', class: 'b txt', onclick: () => { const c = cur(); if (c.asset) put(custom({ shade: KB.clamp((c.shade || 0) + (D ? -.35 : .35), -.9, .9) })); else put(custom({ color: mix(c.color, D ? '#000000' : '#ffffff', .5) })); draw(); } }, L(D ? 'Przyciemnij tło|Darken background' : 'Rozjaśnij tło|Lighten background')))] : []); };
    const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
    const draw = () => {
      const c = cur(), on = c.type === 'custom', top = d.scrollTop;
      body.replaceChildren(h('div', {}, h('label', { class: 'row' }, h('input', { type: 'checkbox', checked: all, onchange: e => { all = e.target.checked; if (all) put({ ...cur() }); } }), L('Ustaw na wszystkich stronach|Apply to all pages')), h('div', { class: 'tiles', role: 'radiogroup', 'aria-label': L('Gotowe tła|Ready backgrounds') }, KB.BG_MAIN.map(tile)),
        h('h3', {}, L('Własne|Custom')), h('div', { class: 'row' }, h('label', { class: 'b txt' }, L('Kolor|Colour'), h('input', { type: 'color', value: on ? c.color : KB.bgInfo(c).color, style: 'width:44px;height:30px;border:0;background:none', oninput: e => put(custom({ color: e.target.value }), true), onchange: e => { put(custom({ color: e.target.value })); draw(); } })), h('button', { type: 'button', class: 'b txt', onclick: pick }, KB.icon('image'), L(on && c.asset ? 'Zmień obraz|Change image' : 'Wgraj obraz|Upload image')), on && c.asset && h('button', { type: 'button', class: 'b txt', onclick: () => { const { asset, imgLum, ...o } = c; put(o); draw(); } }, KB.icon('trash'), L('Usuń obraz|Remove image'))), h('p', { style: 'color:var(--mu);margin:4px 0' }, L('PNG, JPEG, WebP lub SVG. Obraz można też przeciągnąć tutaj.|PNG, JPEG, WebP or SVG. You can also drop an image here.')), note,
        on && [h('h3', {}, L('Wzór na tle|Pattern')), KB.seg('Wzór na tle|Pattern', { none: 'Bez wzoru|None', grid: 'Kratka|Squares', lines: 'Linie|Lines', dots: 'Kropki|Dots' }, c.pattern, v => { put(custom({ pattern: v })); })],
        on && c.asset && [h('h3', {}, L('Umieszczenie obrazu|Image placement')), KB.seg('Umieszczenie|Placement', KB.FITS, c.fit, v => { put(custom({ fit: v })); draw(); }), h('h3', {}, L('Obraz trzyma się|Image sticks to')), KB.seg('Obraz trzyma się|Image sticks to', { board: 'Tablicy (przesuwa się z rysunkami)|Board (moves with drawings)', screen: 'Ekranu (stoi w miejscu)|Screen (stays in place)' }, c.anchor, v => put(custom({ anchor: v }))), c.fit === 'tile' && sl('Wielkość kafelka|Tile size', .1, 3, .05, 'scale', 1, v => Math.round(v * 100) + '%'), sl('Krycie|Opacity', .1, 1, .05, 'opacity', 1, v => Math.round(v * 100) + '%'), sl('Ciemniej / jaśniej|Darker / lighter', -.9, .9, .05, 'shade', 0, v => (v > 0 ? '+' : '') + Math.round(v * 100))],
        h('details', { open: KB.BG_MORE.includes(c.type) }, h('summary', { style: 'cursor:pointer;padding:12px 0;font-weight:600' }, L('Więcej teł|More backgrounds')), h('div', { class: 'tiles', role: 'radiogroup' }, KB.BG_MORE.map(tile))))); warn(); d.scrollTop = top;
    };
    d.addEventListener('dragover', e => e.preventDefault()); d.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); const f = e.dataTransfer.files[0]; if (f) useImg(f); }); d.addEventListener('close', () => { commit(); dockUI(); }); draw();
  }
  /* Pozostałe tablice serii. W wersji jednoplikowej nie ma sąsiednich folderów, więc listy nie pokazujemy. */
  const SERIES = [['board', '', 'KapiBoard'], ['matematyka', 'matematyka/', 'Matematyka|Math'], ['fizyka', 'fizyka/', 'Fizyka|Physics'], ['chemia', 'chemia/', 'Chemia|Chemistry'], ['biologia', 'biologia/', 'Biologia|Biology'], ['geografia', 'geografia/', 'Geografia|Geography'], ['historia', 'historia/', 'Historia|History'], ['informatyka', 'informatyka/', 'Informatyka|Computing'], ['jezyki', 'jezyki/', 'Języki|Languages'], ['ekonomia', 'ekonomia/', 'Ekonomia|Economics']];
  function series() {
    if (!$('link[rel=manifest]') || !/^https?:$/.test(location.protocol)) return ''; const up = APP.id === 'board' ? './' : '../';
    return h('div', { class: 'series' }, h('h3', {}, L('Tablice KapiBoard|KapiBoard boards')), h('div', { class: 'tiles' }, SERIES.map(([id, dir, n]) => h('a', { class: 'tile', href: up + dir, 'aria-current': id === APP.id ? 'page' : null, onclick: async e => { if (id === APP.id) { e.preventDefault(); return; } e.preventDefault(); await flush(); location.href = up + dir; } }, h('img', { src: up + dir + 'icon.svg', alt: '' }), L(n)))));
  }
  function menu() {
    const d = KB.dialog('Menu|Menu', []), go = (icon, t, f) => h('button', { type: 'button', class: 'b', onclick: () => { d.close(); f(); } }, KB.icon(icon), L(t));
    d.querySelector('.body').append(h('div', { class: 'cols' }, h('div', { class: 'menu' }, h('h3', {}, L('Plik|File')), go('plus', 'Nowa tablica|New board', newDoc), go('pages', 'Moje tablice|My boards', listDialog), go('front', 'Otwórz plik|Open file', async () => openFile(await KB.pickFile('.kapiboard,.json'))), go('back', 'Zapisz do pliku|Save to file', saveFile), go('image', 'Eksport PNG|Export PNG', () => exportDialog('png')), go('copy', 'Drukuj lub zapisz PDF|Print or save PDF', () => exportDialog('pdf'))),
      h('div', {}, h('h3', {}, L('Ustawienia|Settings')), h('label', { class: 'row' }, h('input', { type: 'checkbox', checked: set.big, onchange: e => { set.big = e.target.checked; if (set.big) { set.size = Math.max(set.size, 7); set.tsize = Math.max(set.tsize, 40); } else { set.size = 4; set.tsize = 28; } keep(); applyLook(); dockUI(); } }), L('Tryb tablicy szkolnej (duże przyciski)|Classroom mode (large buttons)')), h('p', {}, L('Wygląd|Theme')), KB.seg('Wygląd|Theme', { auto: 'Jak w systemie|System', light: 'Jasny|Light', dark: 'Ciemny|Dark' }, set.theme, v => { set.theme = v; keep(); applyLook(); topUI(); }), h('p', {}, L('Pasek narzędzi|Toolbar')), KB.seg('Pasek narzędzi|Toolbar', { left: 'Po lewej|Left', right: 'Po prawej|Right' }, set.side, v => { set.side = v; keep(); applyLook(); }), h('p', {}, L('Język|Language')), KB.seg('Język|Language', { pl: 'Polski', en: 'English' }, KB.lang, v => { d.close(); setLang(v); }),
        h('div', { class: 'menu', style: 'margin-top:14px' }, go('select', 'Lista elementów|List of elements', elementsDialog), go('text', 'Pomoc i skróty|Help and shortcuts', help)))), series());
  }
  function elementsDialog() { const s = els(), d = KB.dialog('Elementy na stronie|Elements on this page', s.length ? h('div', { class: 'menu' }, s.map((e, i) => h('button', { type: 'button', class: 'b', onclick: () => { d.close(); setTool('select'); select([e.id]); const b = KB.bounds(e), v = view(); if (!KB.overlap(b, { x: v.x, y: v.y, w: W / v.z, h: Ht / v.z })) setView({ z: v.z, x: b.x + b.w / 2 - W / v.z / 2, y: b.y + b.h / 2 - Ht / v.z / 2 }); ov.focus(); } }, `${i + 1}. ${L(KB.typeOf(e).name(e))}`))) : h('p', {}, L('Strona jest pusta.|This page is empty.'))); }
  async function listDialog() {
    await flush(); const box = h('div', { class: 'tiles' }), d = KB.dialog('Moje tablice|My boards', [h('p', {}, L('Zapisane tylko w tej przeglądarce. Ważne prace zapisz też do pliku.|Stored only in this browser. Save important work to a file too.')), box]);
    const fill = async () => { let l; try { l = await KB.store.list(); } catch { l = []; } box.replaceChildren(...l.map(m => h('div', { class: 'card' }, h('button', { type: 'button', class: 'tile', 'aria-checked': String(m.id === doc().id), onclick: async () => { try { const x = await KB.store.load(m.id); if (x) openDoc(KB.parse(JSON.stringify(x)), true); d.close(); } catch (e) { fail(e); } } }, m.thumb ? h('img', { src: m.thumb, alt: '' }) : h('canvas'), h('b', {}, m.title || L('Bez nazwy|Untitled')), new Date(m.updatedAt).toLocaleString(KB.lang)), m.id !== doc().id && btn('trash', 'Usuń|Delete', async () => { if (await KB.ask('Usunąć tablicę?|Delete this board?', 'Tej operacji nie można cofnąć.|This cannot be undone.', 'Usuń|Delete', true)) { await KB.store.remove(m.id); fill(); } })))); if (!l.length) box.replaceChildren(L('Brak zapisanych tablic.|No saved boards.')); }; fill();
  }
  function exportDialog(kind) {
    finishEdit(); const pdf = kind === 'pdf', o = { area: pdf ? 'all' : sel.size ? 'sel' : 'page', bg: true, land: true }, n = doc().pages.length, s = selected(), d = KB.dialog(pdf ? 'Drukuj lub zapisz PDF|Print or save PDF' : 'Eksport PNG|Export PNG', []);
    const ch = (t, k) => h('label', { class: 'row' }, h('input', { type: 'checkbox', checked: o[k], onchange: e => { o[k] = e.target.checked; } }), L(t)), areas = pdf ? { all: `Wszystkie strony (${n})|All pages (${n})`, page: 'Ta strona|This page' } : { page: 'Cała strona|Whole page', view: 'To, co widać|Current view', ...s.length ? { sel: 'Zaznaczenie|Selection' } : {} };
    d.querySelector('.body').append(KB.seg('Zakres|Range', areas, o.area, v => { o.area = v; }), ch('Z tłem|With background', 'bg'), pdf && h('div', {}, KB.seg('Orientacja|Orientation', { land: 'Poziomo|Landscape', port: 'Pionowo|Portrait' }, 'land', v => { o.land = v === 'land'; }), h('p', {}, L('W oknie drukowania wybierz „Zapisz jako PDF”, aby dostać plik.|In the print window choose “Save as PDF” to get a file.'))) || '', h('div', { class: 'row end' }, h('button', { type: 'button', class: 'b txt main', onclick: async () => { d.close(); try { pdf ? await print(o) : await png(o); } catch (e) { fail(e); } } }, L(pdf ? 'Dalej|Continue' : 'Pobierz|Download'))));
    /* Bez tła biały pisak zamienia się w czarny, żeby było go widać na papierze. */
    const png = async o => { const v = view(), a = o.area === 'view' ? { x: v.x, y: v.y, w: W / v.z, h: Ht / v.z } : o.area === 'sel' ? KB.pad(KB.union(s.map(KB.paintBounds)), 8) : KB.pageArea(page()), c = await KB.snapshot(doc(), page(), a, { bg: o.bg, els: o.area === 'sel' ? s : null }), b = await new Promise(r => c.toBlob(r, 'image/png')); if (!b) throw Error('png'); KB.download(b, KB.fileName(doc().title, '.png')); };
    const print = async o => { let p = $('#print'); if (!p) document.body.append(p = h('div', { id: 'print' })); p.replaceChildren(h('style', {}, `@page{size:A4 ${o.land ? 'landscape' : 'portrait'};margin:8mm}`)); for (const q of o.area === 'all' ? doc().pages : [page()]) { const c = await KB.snapshot(doc(), q, KB.pageArea(q), { bg: o.bg }), im = h('img', { alt: '', src: c.toDataURL('image/png') }); p.append(im); await im.decode(); } window.print(); };
  }
  function help() {
    const K = [['V', 'Zaznaczanie|Select'], ['H', 'Przesuwanie tablicy|Pan'], ['P', 'Pisak|Pen'], ['M', 'Zakreślacz|Highlighter'], ['E', 'Gumka|Eraser'], ['T', 'Tekst|Text'], ['R', 'Prostokąt|Rectangle'], ['O', 'Elipsa|Ellipse'], ['L', 'Linia|Line'], ['A', 'Strzałka|Arrow'], ['K', 'Wskaźnik|Laser'], ['Ctrl+Z', 'Cofnij|Undo'], ['Ctrl+Shift+Z', 'Ponów|Redo'], ['Ctrl+C, X, V', 'Kopiuj, wytnij, wklej|Copy, cut, paste'], ['Ctrl+D', 'Duplikuj|Duplicate'], ['Ctrl+G', 'Grupuj|Group'], ['Ctrl+Shift+G', 'Rozgrupuj|Ungroup'], ['Ctrl+A', 'Zaznacz wszystko|Select all'], ['Delete', 'Usuń|Delete'], ['Ctrl+S', 'Zapisz do pliku|Save to file'], ['Ctrl+O', 'Otwórz plik|Open file'], ['Spacja|Space', 'Przytrzymaj i przesuwaj tablicę|Hold to pan'], ['F', 'Pokaż całość|Fit to screen'], ['+ −', 'Powiększ, pomniejsz|Zoom'], ['PageUp, PageDown', 'Zmiana strony|Change page'], ['Strzałki|Arrows', 'Przesuń zaznaczenie|Move selection'], ['Enter', 'Wstaw figurę lub tekst na środku|Insert a shape or text in the middle'], ['Shift', 'Proste linie i równe boki|Straight lines, equal sides'], ['F5', 'Prezentacja|Present'], ['Esc', 'Anuluj|Cancel']];
    KB.dialog('Pomoc i skróty|Help and shortcuts', [h('p', {}, L('Rysuj myszą, palcem lub rysikiem. Dwa palce albo kółko myszy przesuwają tablicę, a Ctrl z kółkiem ją powiększa. Po użyciu rysika palec już nie rysuje, tylko przesuwa.|Draw with a mouse, finger or stylus. Two fingers or the mouse wheel move the board, Ctrl with the wheel zooms. Once you use a stylus, a finger pans instead of drawing.')), h('p', {}, L('Gumka usuwa kreski i figury. Tekst i obrazy zostają, żeby nie zmazać treści zadania. Usuniesz je po zaznaczeniu.|The eraser removes strokes and shapes. Text and images stay, so the exercise is not wiped out. Select them to delete.')), h('p', {}, L('Tablica zapisuje się sama w tej przeglądarce. Nic nie trafia na serwer.|The board saves itself in this browser. Nothing is sent to a server.')), h('div', { class: 'cols' }, [K.slice(0, 15), K.slice(15)].map(k => h('table', { class: 'keys' }, k.map(([a, b]) => h('tr', {}, h('td', {}, h('kbd', {}, L(a))), h('td', {}, L(b))))))), h('p', { style: 'color:var(--mu)' }, `${L(APP.name)} ${KB.VERSION} · MIT · © 2026 `, h('a', { href: 'https://cappysoft.pl', target: '_blank', rel: 'noopener' }, 'CappySoft.pl'))]);
  }

  /* ---------- prezentacja, minutnik, zasłona ---------- */
  async function present() { finishEdit(); sel.clear(); presenting = true; document.body.classList.add('present'); const live = els().some(e => { const T = KB.typeOf(e); return T && T.tap && !(e.type === 'dia.steps' && e.data.shown == null); }); if (live) setTool('hand'); else if (!['pen', 'mark', 'laser', 'hand', 'erase'].includes(tool)) setTool('laser'); dockUI(); try { await document.documentElement.requestFullscreen(); } catch { /* bez pełnego ekranu też działa */ } setTimeout(() => { resize(); views.set(page().id, fitView(KB.pageArea(page()))); redraw(); }, 80); }
  function endPresent() { if (!presenting) return; presenting = false; document.body.classList.remove('present'); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); setTool('select'); topUI(); setTimeout(() => { resize(); fitAll(); }, 80); }
  function toggleCover() {
    const c0 = $('.cover'); if (c0) { c0.remove(); topUI(); dockUI(); return; } const r = { l: 0, t: 0, r: 0, b: 0 }, c = h('div', { class: 'cover' }), put = () => { c.style.inset = `${r.t}px ${r.r}px ${r.b}px ${r.l}px`; };
    const lim = (k, v) => { const vert = k === 't' || k === 'b', other = { t: 'b', b: 't', l: 'r', r: 'l' }[k]; r[k] = KB.clamp(v, 0, Math.max(0, (vert ? Ht : W) - r[other] - 110)); put(); };
    for (const [cl, k, n] of [['s', 'b', 'Odsłoń od dołu|Reveal from the bottom'], ['n', 't', 'Odsłoń od góry|Reveal from the top'], ['e', 'r', 'Odsłoń od prawej|Reveal from the right'], ['w', 'l', 'Odsłoń od lewej|Reveal from the left']]) { const b = h('button', { type: 'button', class: cl, title: L(n), 'aria-label': L(n) }, { s: '▲', n: '▼', e: '◀', w: '▶' }[cl]); let st = null; b.addEventListener('pointerdown', e => { st = { x: e.clientX, y: e.clientY, v: r[k] }; try { b.setPointerCapture(e.pointerId); } catch { /* test */ } }); b.addEventListener('pointermove', e => { if (st) lim(k, st.v + { t: e.clientY - st.y, b: st.y - e.clientY, l: e.clientX - st.x, r: st.x - e.clientX }[k]); }); b.addEventListener('pointerup', () => { st = null; }); b.addEventListener('keydown', e => { const m = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (m) { e.preventDefault(); e.stopPropagation(); lim(k, r[k] + m * 40 * (k === 't' || k === 'r' ? -1 : 1)); } }); c.append(b); }
    c.append(h('button', { type: 'button', class: 'x', onclick: toggleCover }, L('Odsłoń wszystko|Reveal all'))); put(); stage.insertBefore(c, $('.dock')); topUI(); dockUI();
  }
  let tm = null;
  function toggleTimer() {
    const o = $('.timer'); if (o) { o.remove(); clearInterval(tm.i); tm = null; topUI(); dockUI(); return; }
    tm = { left: 300e3, total: 300e3, run: false, up: false, end: 0, sound: true }; const t = h('div', { class: 't', role: 'timer' }), row = h('div', { class: 'row' }), row2 = h('div', { class: 'row' }), box = h('div', { class: 'timer' }, t, row, row2), now = () => tm.run ? tm.up ? Date.now() - tm.end : tm.end - Date.now() : tm.left;
    const show = () => { const s = tm.up ? Math.floor(now() / 1000) : Math.max(0, Math.ceil(now() / 1000)); t.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, setM = ms => { Object.assign(tm, { left: ms, total: ms, run: false, up: ms === 0 }); box.classList.remove('end'); ui(); };
    const run = () => { if (tm.run) { tm.left = now(); tm.run = false; } else { if (!tm.up && tm.left <= 0) tm.left = tm.total; tm.run = true; tm.end = tm.up ? Date.now() - tm.left : Date.now() + tm.left; box.classList.remove('end'); } ui(); };
    const ui = () => { show(); row.replaceChildren(btn(tm.run ? 'pause' : 'play', tm.run ? 'Pauza|Pause' : 'Start|Start', run), btn('reset', 'Od nowa|Reset', () => setM(tm.total)), !tm.up && h('button', { type: 'button', class: 'b', title: L('Dodaj minutę|Add a minute'), onclick: () => { if (tm.run) tm.end += 60e3; else tm.left += 60e3; if (box.classList.contains('end')) { box.classList.remove('end'); } show(); } }, '+1'), h('button', { type: 'button', class: 'b', 'aria-pressed': String(tm.sound), title: L('Dźwięk na koniec|Sound at the end'), 'aria-label': L('Dźwięk na koniec|Sound at the end'), onclick: () => { tm.sound = !tm.sound; ui(); } }, '♪'), btn('close', 'Zamknij minutnik|Close timer', toggleTimer)); row2.replaceChildren(...tm.run ? [] : [1, 3, 5, 10, 15].map(m => h('button', { type: 'button', class: 'b', title: `${m} min`, onclick: () => setM(m * 60e3) }, m + '′')), ...tm.run ? [] : [btn('timer', 'Stoper|Stopwatch', () => setM(0), { on: tm.up })]); };
    tm.i = setInterval(() => { if (!tm.run) return; show(); if (!tm.up && now() <= 0) { tm.run = false; tm.left = 0; box.classList.add('end'); ui(); if (tm.sound) beep(); } }, 200);
    let st = null; t.addEventListener('pointerdown', e => { const r = box.getBoundingClientRect(), s = stage.getBoundingClientRect(); st = { dx: e.clientX - r.left + s.left, dy: e.clientY - r.top + s.top }; try { t.setPointerCapture(e.pointerId); } catch { /* test */ } }); t.addEventListener('pointermove', e => { if (st) { box.style.right = 'auto'; box.style.left = KB.clamp(e.clientX - st.dx, 0, W - box.offsetWidth) + 'px'; box.style.top = KB.clamp(e.clientY - st.dy, 0, Ht - box.offsetHeight) + 'px'; } }); t.addEventListener('pointerup', () => { st = null; });
    ui(); stage.append(box); topUI(); dockUI();
  }
  function beep() { try { const a = new AudioContext(); [0, .35, .7].forEach(t => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = 660; g.gain.setValueAtTime(.25, a.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + t + .3); o.connect(g).connect(a.destination); o.start(a.currentTime + t); o.stop(a.currentTime + t + .32); }); setTimeout(() => a.close(), 1500); } catch { /* bez dźwięku */ } }

  /* ---------- klawiatura ---------- */
  function key(e) {
    if (document.querySelector('dialog[open]')) return; const inField = e.target.closest && e.target.closest('input,textarea,select'), m = e.ctrlKey || e.metaKey, k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (m && k === 's') { e.preventDefault(); saveFile(); return; } if (m && k === 'o') { e.preventDefault(); KB.pickFile('.kapiboard,.json').then(openFile); return; } if (k === 'F5' && !m && !e.shiftKey) { e.preventDefault(); presenting ? endPresent() : present(); return; } if (inField) return;
    if (m) { if (e.altKey) return; const f = { z: e.shiftKey ? redo : undo, y: redo, d: duplicate, g: e.shiftKey ? ungroup : () => sel.size > 1 && groupSel(), a: () => { setTool('select'); select(els().filter(o => !o.locked).map(o => o.id)); } }[k]; if (f) { e.preventDefault(); f(); } return; }
    if (e.altKey) return; const onBtn = e.target.closest && e.target.closest('button'), T = { v: 'select', h: 'hand', p: 'pen', m: 'mark', e: 'erase', t: 'text', k: 'laser' }, S = { r: 'rect', o: 'ellipse', l: 'line', a: 'arrow' };
    if (T[k]) { setTool(T[k]); return; } if (S[k]) { setTool('shape', S[k]); return; }
    if (k === ' ' && !onBtn) { e.preventDefault(); if (!spaceHeld) { spaceHeld = true; ov.style.cursor = 'grab'; } }
    else if (k === 'f') fitAll(); else if (k === '+' || k === '=') zoomAt(W / 2, Ht / 2, 1.25); else if (k === '-') zoomAt(W / 2, Ht / 2, .8);
    else if (k === 'PageDown') { e.preventDefault(); goPage(pi + 1); } else if (k === 'PageUp') { e.preventDefault(); goPage(pi - 1); } else if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); removeSel(); }
    else if (k === 'Escape') { if (act) cancelAct(); else if (sel.size) { sel.clear(); odirty = true; dockUI(); } else if (presenting) endPresent(); else setTool('select'); }
    else if (/^Arrow/.test(k) && !onBtn) { e.preventDefault(); const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k], q = e.shiftKey ? 20 : 2; if (sel.size) commit(mapSel(o => o.locked ? o : KB.move(o, d[0] * q, d[1] * q))); else if (presenting) goPage(pi + (d[0] || d[1])); else pan(-d[0] * 60, -d[1] * 60); }
    else if (k === 'Enter' && e.target === ov) { e.preventDefault(); const [x, y] = middle(); if (sel.size === 1) openEl(selected()[0]); else if (tool === 'text') newText(x - 100, y); else if (tool === 'shape') add(shapeFrom(x - 80, y - 60, x + 80, y + 60)); }
  }

  /* ---------- start ---------- */
  function build() {
    document.title = `${L(APP.name)} – ${L(APP.tagline || 'prosta tablica do lekcji|a simple board for lessons')}`; applyLook(); const app = $('#app'), t0 = $('.timer'), c0 = $('.cover'); if (c0) c0.remove(); if (t0) toggleTimer();
    if (!main) { main = h('canvas', { 'aria-hidden': 'true' }); ov = h('canvas', { id: 'ov', tabindex: '0', role: 'application' }); mc = main.getContext('2d'); oc = ov.getContext('2d'); stage = h('main', { class: 'stage' }, main, ov, h('div', { class: 'dock', role: 'toolbar' }), h('div', { id: 'toast', role: 'status' })); app.append(h('header', { class: 'top' }), h('nav', { class: 'tools' }), stage, h('nav', { class: 'pages' })); }
    ov.setAttribute('aria-label', L('Tablica. Naciśnij F5, aby prezentować, lub otwórz Menu, aby zobaczyć listę elementów i skróty.|Board. Press F5 to present, or open the Menu for a list of elements and shortcuts.')); $('.tools').setAttribute('aria-label', L('Narzędzia|Tools')); $('.dock').setAttribute('aria-label', L('Opcje narzędzia|Tool options')); $('.pages').setAttribute('aria-label', L('Strony i widok|Pages and view')); topUI(); toolsUI(); dockUI(); pagesUI(); drawerUI(); status('Gotowe|Ready'); redraw();
  }
  KB.start = async cfg => {
    APP = Object.assign({ id: 'board', name: 'KapiBoard', accent: '#1f5c45', accentDark: '#7fd6b0' }, cfg); const fresh = KB.newDoc; KB.newDoc = t => { const d = fresh(t); if (APP.id !== 'board') d.modules = ['core', APP.id]; return d; }; H = new KB.History(KB.newDoc());
    KB.app = { get doc() { return doc(); }, get page() { return page(); }, get els() { return els(); }, get selected() { return selected(); }, get level() { return set.level; }, get tool() { return tool; }, get dark() { return dark(); }, get color() { return set.color; }, get size() { return set.size; }, get tsize() { return set.tsize; }, settings: set, keep, add: (l, o) => { l = [].concat(l); return add(l.length === 1 ? [place(l[0])] : l, o); }, select, commit, patch, setTool, redraw, middle, shut: () => { if (APP.fold && innerWidth <= 640 && !set.mini) { set.mini = true; keep(); drawerUI(); } }, refresh: () => { drawerUI(); dockUI(); }, dock: dockUI, addAsset, addPage, remove: ids => { const s = new Set([].concat(ids)); commit(withEls(els().filter(e => !s.has(e.id)))); }, setBg: bg => commit(KB.withPage(doc(), pi, { bg })), live: f => { H.live(withEls(els().map(f))); redraw(); }, replace: e => commit(withEls(els().map(o => o.id === e.id ? e : o))), view, fit: fitAll, status, goPage, save, openDoc, newDoc, swatches };
    build(); KB.onImage = redraw; new ResizeObserver(resize).observe(stage); resize();
    ov.addEventListener('pointerdown', down); ov.addEventListener('pointermove', move); ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); if (act && (act.id === e.pointerId || act.kind === 'pinch')) cancelAct(); }); ov.addEventListener('contextmenu', e => e.preventDefault()); ov.addEventListener('dblclick', e => { if (tool !== 'select' || editing) return; const [x, y] = toWorld(...pos(e)); if (!KB.pick(els(), x, y, 6 / view().z)) newText(x, y); });
    ov.addEventListener('wheel', e => { e.preventDefault(); const u = e.deltaMode === 1 ? 32 : 1; if (e.ctrlKey || e.metaKey) zoomAt(...pos(e), Math.exp(-KB.clamp(e.deltaY * u, -120, 120) / 300)); else e.shiftKey && !e.deltaX ? pan(-e.deltaY * u, 0) : pan(-e.deltaX * u, -e.deltaY * u); }, { passive: false });
    stage.addEventListener('dragover', e => { e.preventDefault(); stage.classList.add('drop'); }); stage.addEventListener('dragleave', () => stage.classList.remove('drop')); stage.addEventListener('drop', e => { e.preventDefault(); stage.classList.remove('drop'); if (e.dataTransfer.files.length) drop([...e.dataTransfer.files], toWorld(...pos(e))); else if (APP.ondrop) APP.ondrop(e, toWorld(...pos(e)), KB.app); });
    const field = e => e.target.closest && e.target.closest('input,textarea,dialog'); document.addEventListener('copy', e => field(e) || copy(e)); document.addEventListener('cut', e => field(e) || copy(e, true)); document.addEventListener('paste', e => field(e) || paste(e));
    document.addEventListener('keydown', key); document.addEventListener('keyup', e => { if (e.key === ' ' && spaceHeld) { spaceHeld = false; ov.style.cursor = tool === 'hand' ? 'grab' : tool === 'select' ? 'default' : 'crosshair'; } }); window.addEventListener('blur', () => { spaceHeld = false; });
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && presenting) endPresent(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { finishEdit(); if ($('#status').textContent === L('Zapisywanie…|Saving…')) save(); } }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { applyLook(); topUI(); });
    ov.style.cursor = 'crosshair'; requestAnimationFrame(frame);
    try { const id = KB.pref('last.' + APP.id), x = id && await KB.store.load(id); if (x && H.past.length === 0 && !els().length) openDoc(KB.parse(JSON.stringify(x)), true); } catch (e) { console.warn(e); }
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && $('link[rel=manifest]')) navigator.serviceWorker.register(APP.sw || 'sw.js').then(() => navigator.serviceWorker.ready).then(() => caches.open('kapiboard-1')).then(c => c.addAll([location.pathname, ...new Set(performance.getEntriesByType('resource').map(r => r.name.split('?')[0]).filter(u => u.startsWith(location.origin) && /\.(js|css|svg|webmanifest)$/.test(u)))])).catch(() => {});
  };
})();
