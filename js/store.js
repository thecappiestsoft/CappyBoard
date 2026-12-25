/* CappyBoard – zapis w przeglądarce (IndexedDB) i pliki. © 2026 CappySoft.pl, licencja MIT */
(function () {
  'use strict';
  const KB = window.KB; let dbp = null; const known = new Map();
  const wrap = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const db = () => dbp || (dbp = new Promise((ok, no) => { const r = indexedDB.open('kapiboard', 1); r.onupgradeneeded = () => { r.result.createObjectStore('docs', { keyPath: 'id' }); r.result.createObjectStore('meta', { keyPath: 'id' }); }; r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error); }).catch(e => { dbp = null; throw e; }));
  const done = t => new Promise((ok, no) => { t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); });
  KB.store = {
    /* Zapis zgłasza konflikt, gdy ten sam projekt zmieniono w innej karcie – wtedy aplikacja robi kopię. */
    async save(doc, thumb, app) {
      const d = await db(), t = d.transaction(['docs', 'meta'], 'readwrite'), end = done(t), meta = t.objectStore('meta'), old = await wrap(meta.get(doc.id));
      if (old && old.rev !== known.get(doc.id)) { t.abort(); await end.catch(() => {}); return false; }
      const rev = KB.uid(); t.objectStore('docs').put(KB.pack(doc)); meta.put({ id: doc.id, title: doc.title, updatedAt: doc.updatedAt, thumb: thumb || old?.thumb || '', app, rev }); await end; known.set(doc.id, rev); return true;
    },
    async load(id) { const d = await db(), t = d.transaction(['docs', 'meta']), a = wrap(t.objectStore('docs').get(id)), m = wrap(t.objectStore('meta').get(id)), doc = await a, me = await m; if (!doc) return null; known.set(id, me?.rev); return doc; },
    async list() { const d = await db(); return (await wrap(d.transaction('meta').objectStore('meta').getAll())).sort((a, b) => a.updatedAt < b.updatedAt ? 1 : -1); },
    async remove(id) { const d = await db(), t = d.transaction(['docs', 'meta'], 'readwrite'), e = done(t); t.objectStore('docs').delete(id); t.objectStore('meta').delete(id); await e; known.delete(id); }
  };
  KB.pref = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('kapiboard.' + k)); localStorage.setItem('kapiboard.' + k, JSON.stringify(v)); } catch { return null; } };
  KB.download = (blob, name) => { const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); };
  const url = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
  /* Obraz z pliku: duże zmniejsza do 2560 px, SVG zamienia na piksele (bez skryptów i odnośników). */
  KB.readImage = async file => {
    if (!/^image\/(png|jpeg|webp|gif|svg\+xml)$/.test(file.type)) throw new KB.FileError('image'); if (file.size > 40e6) throw new KB.FileError('big');
    const src = await url(file), im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = () => no(new KB.FileError('image')); im.src = src; });
    const svg = file.type === 'image/svg+xml'; let w = im.naturalWidth || 800, h = im.naturalHeight || 600; const k = svg ? Math.min(4, 2048 / Math.max(w, h)) : Math.min(1, 2560 / Math.max(w, h)), keep = !svg && k === 1 && file.size < 2e6;
    const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k)); const c = cv.getContext('2d'); c.drawImage(im, 0, 0, cv.width, cv.height);
    const s = document.createElement('canvas'); s.width = s.height = 24; const q = s.getContext('2d', { willReadFrequently: true }); q.fillStyle = '#fff'; q.fillRect(0, 0, 24, 24); q.drawImage(cv, 0, 0, 24, 24); const d = q.getImageData(0, 0, 24, 24).data; let l = 0; for (let i = 0; i < d.length; i += 4) l += KB.lum('#' + [d[i], d[i + 1], d[i + 2]].map(v => v.toString(16).padStart(2, '0')).join(''));
    return { src: keep ? src : cv.toDataURL(file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', .9), w: keep ? w : cv.width, h: keep ? h : cv.height, lum: l / 576 };
  };
})();
