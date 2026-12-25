/* CappyBoard – dźwięk: nagranie mikrofonem, plik audio, odtwarzanie na tablicy. © 2026 CappySoft.pl, licencja MIT

   Silnik trzyma w assets tylko obrazy, więc dźwięk jest w polu elementu jako „data:audio/…;base64,…”.
   KB.snd.MAX_S, MAX_B              limit nagrania w sekundach i pliku w bajtach
   KB.snd.valid(s)                  czy to zapisany dźwięk
   KB.snd.control(get, set)         przyciski Nagraj / Wczytaj / Odsłuchaj / Usuń; set({ src, len }) albo set(null)
   KB.snd.toggle(id, src, app)      start i pauza; state(id) → { on, t }; seek(id, sekundy); stop()
   KB.snd.make(src, sekundy, tytuł) element 'snd.clip' z przyciskiem i paskiem do przewijania */
(function (G) {
  'use strict';
  const KB = G.KB, S = KB.snd = { MAX_S: 60, MAX_B: 1.5e6 }, L = s => { const i = s.indexOf('|'); return i < 0 ? s : KB.lang === 'en' ? s.slice(i + 1) : s.slice(0, i); };
  S.valid = s => typeof s === 'string' && /^data:audio\/[a-z0-9.+-]{1,40}(;[^;,]{1,80})*;base64,[a-z0-9+/]/i.test(s.slice(0, 300));
  S.time = s => { s = Math.max(0, Math.round(isFinite(s) ? s : 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  /* AAC w MP4 odtwarza każda przeglądarka, WebM i Ogg nie wszędzie, dlatego są dopiero dalej. */
  S.TYPES = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4', 'audio/webm'];
  if (!KB.types) return;
  const h = KB.h, toURL = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });

  /* ---------- odtwarzanie: jeden dźwięk naraz ---------- */
  let au = null, who = null, app = null, raf = 0, note = null; const spots = new Map();
  const tick = () => { if (!au) return; app?.redraw(); if (!au.paused) raf = requestAnimationFrame(tick); }, tell = () => { app?.redraw(); note && note(); };
  S.stop = () => { cancelAnimationFrame(raf); if (au) { spots.delete(who); const a = au; au = who = null; a.pause(); tell(); } };
  S.state = id => who === id && au ? { on: !au.paused, t: au.currentTime } : { on: false, t: spots.get(id) || 0 };
  S.toggle = (id, src, a, cb) => {
    if (who === id && au) { au.paused ? au.play().then(tick).catch(bad) : au.pause(); tell(); return; }
    if (!S.valid(src)) return; const at = spots.get(id) || 0; if (au) { spots.set(who, au.currentTime); au.pause(); note && note(); } app = a || null; note = cb || null; who = id; const me = au = new Audio(src); if (at) me.currentTime = at;
    me.onended = () => { if (au === me) S.stop(); }; me.onpause = tell; me.onerror = () => { if (au === me) bad(); }; me.play().then(tick).catch(bad); tell();
  };
  const bad = e => { if (e && e.name === 'AbortError') return; S.stop(); KB.toast('Ta przeglądarka nie umie odtworzyć tego nagrania.|This browser cannot play this recording.'); };
  S.seek = (id, t) => { if (who === id && au) au.currentTime = t; else spots.set(id, t); KB.app?.redraw(); };

  /* ---------- nagrywanie i wczytywanie ---------- */
  S.control = (get, set) => {
    const box = h('div', { class: 'row', style: 'margin:0', role: 'group', 'aria-label': L('Nagranie|Recording') }), id = 'ctl' + KB.uid(); let rec = null, stream = null, t0 = 0, timer = 0, wait = false;
    const free = () => { clearInterval(timer); if (stream) stream.getTracks().forEach(t => t.stop()); stream = rec = null; }, B = (icon, t, f, o = {}) => KB.btn(icon, t, f, { text: true, class: 'txt ' + (o.class || ''), disabled: o.disabled });
    const start = async () => {
      if (rec || wait) return; if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { KB.toast('Ta przeglądarka nie pozwala nagrywać. Wczytaj plik z dźwiękiem.|This browser cannot record. Upload an audio file instead.', 6000); return; } S.stop(); wait = true; ui();
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { wait = false; ui(); KB.toast(e.name === 'NotFoundError' ? 'Nie znaleziono mikrofonu.|No microphone found.' : 'Brak zgody na mikrofon. Możesz ją włączyć w ustawieniach strony w przeglądarce.|No microphone permission. You can allow it in the site settings of your browser.', 6000); return; }
      wait = false; if (!box.isConnected) { free(); return; }
      try { const type = S.TYPES.find(t => MediaRecorder.isTypeSupported(t)), parts = [], r = rec = new MediaRecorder(stream, { ...type ? { mimeType: type } : {}, audioBitsPerSecond: 32000 }); r.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
        r.onstop = async () => { const len = Math.min(S.MAX_S, (Date.now() - t0) / 1000), gone = !box.isConnected; free(); if (gone) return; const b = new Blob(parts, { type: (r.mimeType || type || 'audio/webm').replace(/^video/, 'audio') }); if (!b.size || len < .3) { ui(); KB.toast('Nagranie jest puste. Spróbuj jeszcze raz.|The recording is empty. Try again.'); return; } set({ src: await toURL(b), len: Math.round(len * 10) / 10 }); ui(); };
        r.start(); t0 = Date.now(); timer = setInterval(() => { if (!box.isConnected) { if (rec && rec.state !== 'inactive') rec.stop(); free(); return; } const s = (Date.now() - t0) / 1000, o = box.querySelector('output'); if (o) o.textContent = `${S.time(s)} / ${S.time(S.MAX_S)}`; if (s >= S.MAX_S && rec && rec.state !== 'inactive') rec.stop(); }, 200); ui();
      } catch (e) { console.error(e); free(); ui(); KB.toast('Nie udało się nagrać dźwięku.|Could not record sound.'); }
    };
    const load = async () => { const f = await KB.pickFile('audio/*'); if (!f) return; if (!/^audio\//.test(f.type)) { KB.toast('To nie jest plik z dźwiękiem.|This is not an audio file.'); return; } if (f.size > S.MAX_B) { KB.toast(`Plik jest za duży. Limit to ${S.MAX_B / 1e6} MB, czyli około minuty.|The file is too large. The limit is ${S.MAX_B / 1e6} MB, about one minute.`.replace(/(\d)\.(\d)/, KB.lang === 'en' ? '$1.$2' : '$1,$2'), 6000); return; } const src = await toURL(f), a = new Audio(); const len = await new Promise(ok => { a.onloadedmetadata = () => ok(isFinite(a.duration) ? a.duration : 0); a.onerror = () => ok(-1); a.src = src; }); if (len < 0) { KB.toast('Ta przeglądarka nie umie odtworzyć tego pliku.|This browser cannot play this file.'); return; } set({ src, len: Math.round(len * 10) / 10 }); ui(); };
    const ui = () => { const v = get(), has = v && S.valid(v.src), st = S.state(id); box.replaceChildren(...(rec ? [B('close', 'Zatrzymaj|Stop', () => rec && rec.state !== 'inactive' && rec.stop(), { class: 'danger' }), h('output', { style: 'font-variant-numeric:tabular-nums;font-weight:600' }, `0:00 / ${S.time(S.MAX_S)}`)] : [has && B(st.on ? 'pause' : 'play', st.on ? 'Pauza|Pause' : 'Odsłuchaj|Listen', () => S.toggle(id, get().src, null, ui)), B('mic', has ? 'Nagraj ponownie|Record again' : 'Nagraj głos|Record voice', start, { disabled: wait }), B('sound', 'Wczytaj plik|Upload file', load), has && B('trash', 'Usuń nagranie|Delete recording', () => { if (who === id) S.stop(); set(null); ui(); })]).filter(Boolean)); };
    KB.icons.mic = 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6'; KB.icons.sound = 'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11'; ui(); return box;
  };

  /* ---------- element ---------- */
  const W = 420, H = 96, str = v => typeof v === 'string' ? v.slice(0, 120) : '', len = e => typeof e.len === 'number' && e.len > 0 ? Math.min(e.len, 3600) : 0;
  S.icon = (c, x, y, r, on, ink, paper) => { c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = ink; c.fill(); c.fillStyle = paper; const s = r * .42; if (on) { c.fillRect(x - s * .9, y - s, s * .65, s * 2); c.fillRect(x + s * .25, y - s, s * .65, s * 2); } else { c.beginPath(); c.moveTo(x - s * .7, y - s * 1.1); c.lineTo(x + s * 1.15, y); c.lineTo(x - s * .7, y + s * 1.1); c.fill(); } c.restore(); };
  S.make = (src, l, title) => ({ id: KB.uid(), type: 'snd.clip', color: 'ink', x: 0, y: 0, w: W, h: H, snd: src, len: l || 0, title: title || '' });
  const press = (e, a, x, y) => { const [cx, cy] = KB.center(e), [dx, dy] = KB.rot(x - cx, y - cy, -(e.rot || 0)), k = Math.min(e.w / W, e.h / H) || 1, px = dx / k + W / 2, py = dy / k + H / 2; if (px > 96 && py > 48 && len(e)) S.seek(e.id, KB.clamp((px - 100) / (W - 190), 0, .999) * len(e)); else S.toggle(e.id, e.snd, a); };
  KB.types['snd.clip'] = {
    name: e => { const t = str(e.title).replace(/\|/g, '¦'); return `Nagranie ${t}|Recording ${t}`; },
    draw(c, e, env) {
      const k = Math.min(Math.abs(e.w) / W, Math.abs(e.h) / H); if (!k) return; const ink = KB.color(e.color, env.dark), paper = env.dark ? '#111417' : '#ffffff', st = S.state(e.id), n = len(e), p = n ? KB.clamp(st.t / n, 0, 1) : 0; c.scale(k, k); c.translate(-W / 2, -H / 2);
      c.beginPath(); c.roundRect(1, 1, W - 2, H - 2, 48); c.fillStyle = env.dark ? 'rgba(16,20,24,.6)' : 'rgba(255,255,255,.88)'; c.fill(); c.strokeStyle = ink; c.lineWidth = 2; c.stroke(); S.icon(c, 48, 48, 34, st.on, ink, paper);
      c.fillStyle = ink; c.textBaseline = 'middle'; c.textAlign = 'left'; let t = str(e.title) || L('Nagranie|Recording'), f = 24; c.font = KB.font({ size: f, bold: true }); if (c.measureText(t).width > W - 130) { while (t.length > 1 && c.measureText(t + '…').width > W - 130) t = t.slice(0, -1); t += '…'; } c.fillText(t, 100, 32);
      c.lineCap = 'round'; c.lineWidth = 8; c.globalAlpha = .25; c.beginPath(); c.moveTo(104, 66); c.lineTo(W - 90, 66); c.stroke(); c.globalAlpha = 1; if (p) { c.beginPath(); c.moveTo(104, 66); c.lineTo(104 + p * (W - 194), 66); c.stroke(); } c.font = KB.font({ size: 20 }); c.textAlign = 'right'; c.fillText(S.time(st.on || p ? st.t : n), W - 24, 66);
    },
    tap: press, edit(e, a) { const p = KB.cw?.pointer(a); p ? press(e, a, ...p) : S.toggle(e.id, e.snd, a); },
    actions: (e, a) => [KB.btn('play', 'Odtwórz lub zatrzymaj|Play or pause', () => S.toggle(e.id, e.snd, a), { text: L('Odtwórz|Play') }), KB.btn('reset', 'Od początku|From the start', () => { S.seek(e.id, 0); }), KB.btn('pen', 'Zmień nagranie lub tytuł|Change the recording or title', () => S.dialog(a, e), { text: L('Edytuj|Edit') })]
  };
  S.dialog = (a, e) => {
    const st = { v: e && S.valid(e.snd) ? { src: e.snd, len: e.len } : null, t: e ? str(e.title) : '' }, ok = h('button', { type: 'button', class: 'b txt main', disabled: !st.v, onclick: () => { S.stop(); d.close(); if (e) { const o = a.els.find(x => x.id === e.id); if (o) a.replace({ ...o, snd: st.v.src, len: st.v.len, title: st.t }); } else { const n = S.make(st.v.src, st.v.len, st.t); KB.cw ? KB.cw.place(a, n) : a.add({ ...n, x: a.middle()[0] - W / 2, y: a.middle()[1] - H / 2 }); } } }, L(e ? 'Zapisz zmiany|Save changes' : 'Wstaw na tablicę|Put on the board'));
    const d = KB.dialog('Nagranie|Recording', [h('label', { style: 'display:grid;gap:3px;margin-bottom:12px' }, L('Tytuł|Title'), h('input', { value: st.t, maxlength: '120', style: 'min-height:var(--b);padding:6px 10px;border:1px solid var(--mu);border-radius:10px;background:var(--bg);color:var(--tx)', oninput: x => { st.t = x.target.value; } })), S.control(() => st.v, v => { st.v = v; ok.disabled = !v; }), h('p', { style: 'color:var(--mu)' }, L('Mikrofon włącza się dopiero po kliknięciu „Nagraj głos”. Nagranie zostaje w projekcie i nie jest nigdzie wysyłane.|The microphone turns on only when you click “Record voice”. The recording stays in the project and is not sent anywhere.')), h('div', { class: 'row end' }, ok)], { class: 'small', onclose: () => S.stop() });
  };
})(typeof window !== 'undefined' ? window : globalThis);
