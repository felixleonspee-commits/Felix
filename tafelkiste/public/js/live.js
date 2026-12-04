// Gerüst für Live-Werkzeuge: Raum anlegen, Code und QR zeigen, Zustand empfangen.
import { h, api, qrSvg, joinUrl, joinHost, toast, fullscreen, svg, serverAvailable, serverUrl, setServerUrl } from './lib.js';
import { icon } from './icons.js';

/** Bühne mit Vollbild-Knopf */
export function makeStage({ board = false, extraTools = [] } = {}) {
  const stage = h('section', { class: 'stage' + (board ? ' board' : ''), 'aria-live': 'polite' });
  const content = h('div', { class: 'stage-content', style: { flex: '1', display: 'flex', flexDirection: 'column' } });
  const fsBtn = h('button', { class: 'btn ghost icon', title: 'Vollbild', 'aria-label': 'Vollbild', onclick: () => fullscreen(stage) }, icon('full'));
  stage.append(h('div', { class: 'stage-tools no-print' }, extraTools, fsBtn), content);
  return { stage, content };
}

export function showBigQr(code) {
  const box = h('div', { class: 'qr-big', onclick: () => box.remove() },
    h('div', null,
      svg(qrSvg(joinUrl(code))),
      h('div', { class: 'code' }, code),
      h('p', { class: 'muted' }, `${joinHost()} → Code eingeben`)));
  document.body.append(box);
  const esc = (e) => { if (e.key === 'Escape') { box.remove(); removeEventListener('keydown', esc); } };
  addEventListener('keydown', esc);
}

/**
 * Live-Werkzeug aufbauen.
 * opts.type        Raumtyp auf dem Server
 * opts.setup(form) baut das Formular und liefert () => config | null
 * opts.render(state, stageContent, ctrl) zeichnet die Ergebnisse
 * opts.storageKey  sessionStorage-Schlüssel, damit ein Neuladen den Raum behält
 */
export function liveTool(root, opts) {
  const ssKey = 'tafelkiste:room:' + opts.type;
  let room = null; // {code, key}
  let unsub = null;
  let lastState = null;

  const side = h('div');
  const { stage, content } = makeStage({ board: opts.board });
  root.append(h('div', { class: 'tool-layout' }, side, stage));

  const ctrl = {
    get room() { return room; },
    admin: async (action, extra) => {
      try { await api.admin(room.code, room.key, action, extra); }
      catch (e) { toast(e.message); }
    },
    rerender: () => lastState && opts.render(lastState, content, ctrl),
  };

  function showSetup() {
    if (unsub) { unsub(); unsub = null; }
    room = null;
    sessionStorage.removeItem(ssKey);
    side.replaceChildren();
    const form = h('form', { class: 'panel stack', novalidate: true });
    const err = h('p', { class: 'err small', style: { color: 'var(--danger)' } });
    const read = opts.setup(form);
    const startBtn = h('button', { class: 'btn primary big', type: 'submit' }, icon('play'), 'Runde starten');
    form.append(err, startBtn);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      err.textContent = '';
      let cfg;
      try { cfg = read(); } catch (x) { err.textContent = x.message; return; }
      if (!cfg) return;
      startBtn.disabled = true;
      startBtn.lastChild.textContent = 'Wird gestartet …';
      try {
        const r = await api.create(opts.type, cfg);
        room = { code: r.code, key: r.key };
        sessionStorage.setItem(ssKey, JSON.stringify(room));
        showLive(r.room);
      } catch (x) {
        err.textContent = x.message;
        startBtn.disabled = false;
        startBtn.lastChild.textContent = 'Runde starten';
      }
    });
    side.append(form);
    // Ohne Server (reine HTML-Version) erklären statt scheitern
    serverAvailable().then((ok) => { if (!ok && side.contains(form)) side.prepend(noServerPanel(showSetup)); });
    content.replaceChildren(opts.intro ? opts.intro() : h('div', { class: 'waiting' },
      icon(opts.icon || 'kiste'), h('p', null, 'Runde einrichten und starten. Danach erscheint hier der Code für die Klasse.')));
    const first = form.querySelector('input,textarea');
    if (first) setTimeout(() => first.focus(), 50);
  }

  function showLive(initial) {
    side.replaceChildren();
    const qrBox = h('button', { class: 'qr', title: 'QR groß zeigen', 'aria-label': 'QR-Code groß zeigen', onclick: () => showBigQr(room.code) });
    qrBox.append(svg(qrSvg(joinUrl(room.code))));
    const count = h('b', null, '0');
    const status = h('span', { class: 'pill live' }, 'offen');
    const toggleBtn = h('button', { class: 'btn sm', type: 'button' });
    const join = h('div', { class: 'panel' },
      h('div', { class: 'join' }, qrBox,
        h('div', null,
          h('div', { class: 'muted small' }, 'Code für die Klasse'),
          h('div', { class: 'code' }, room.code.replace(/(\d{3})(\d{3})/, '$1 $2')),
          h('div', { class: 'url' }, `${joinHost()} → Code eingeben`))),
      h('div', { class: 'row', style: { marginTop: '16px' } },
        status, h('span', { class: 'stat-row' }, h('span', null, count, ' Beiträge'))),
      h('div', { class: 'row', style: { marginTop: '14px' } },
        h('button', { class: 'btn sm', type: 'button', onclick: () => showBigQr(room.code) }, icon('qr'), 'QR groß'),
        toggleBtn,
        h('button', { class: 'btn sm ghost', type: 'button', onclick: () => { if (confirm('Alle Beiträge löschen?')) ctrl.admin('reset'); } }, icon('trash'), 'Leeren'),
        h('button', { class: 'btn sm ghost', type: 'button', onclick: () => { if (confirm('Diese Runde beenden und neu einrichten?')) showSetup(); } }, icon('reset'), 'Neu')));
    side.append(join);
    if (opts.sidePanel) side.append(opts.sidePanel(ctrl));

    const onState = (st) => {
      lastState = st;
      count.textContent = st.entries.length;
      status.textContent = st.open ? 'offen' : 'geschlossen';
      status.classList.toggle('live', st.open);
      toggleBtn.replaceChildren(icon(st.open ? 'lock' : 'unlock'), st.open ? 'Schließen' : 'Wieder öffnen');
      toggleBtn.onclick = () => ctrl.admin(st.open ? 'close' : 'open');
      opts.render(st, content, ctrl);
    };
    if (initial) onState(initial);
    unsub = api.subscribe(room.code, onState);
  }

  // Raum aus dieser Sitzung wiederaufnehmen
  const saved = sessionStorage.getItem(ssKey);
  if (saved) {
    room = JSON.parse(saved);
    api.get(room.code).then(showLive).catch(showSetup);
  } else showSetup();

  return () => { if (unsub) unsub(); };
}

/** Kleines Listenfeld: jede Zeile ein Eintrag */
export function optionsField(label, values, { min = 2, max = 8, placeholder = 'Antwort' } = {}) {
  const wrap = h('div', { class: 'field' }, h('span', { class: 'label' }, label));
  const list = h('div', { class: 'list-edit' });
  const addBtn = h('button', { class: 'btn sm ghost', type: 'button', onclick: () => { add(''); refresh(); list.lastChild.querySelector('input').focus(); } }, icon('plus'), 'Weitere');
  function add(v) {
    const inp = h('input', { class: 'input', value: v, placeholder, maxlength: 80 });
    const row = h('div', { class: 'item' }, inp,
      h('button', { class: 'btn icon ghost', type: 'button', 'aria-label': 'Entfernen', onclick: () => { row.remove(); refresh(); } }, icon('x')));
    list.append(row);
  }
  function refresh() {
    const n = list.children.length;
    addBtn.disabled = n >= max;
    [...list.children].forEach((r) => { r.lastChild.disabled = n <= min; });
  }
  (values.length ? values : Array(min).fill('')).forEach(add);
  refresh();
  wrap.append(list, addBtn);
  return { el: wrap, values: () => [...list.querySelectorAll('input')].map((i) => i.value.trim()).filter(Boolean) };
}

/**
 * Grundgerüst der Schülersicht.
 * Zeigt Titel und Hinweis, wenn die Runde geschlossen ist, und schickt Beiträge ab.
 */
export function studentBase(root, room, code, title) {
  const banner = h('div', { class: 'pill', style: { display: 'none', marginBottom: '14px' } }, 'Die Runde ist gerade geschlossen');
  const body = h('div');
  root.append(h('p', { class: 'muted small' }, title), banner, body);
  const setOpen = (open) => { banner.style.display = open ? 'none' : 'inline-flex'; };
  setOpen(room.open);
  const listeners = [];
  const unsub = api.subscribe(code, (st) => { setOpen(st.open); listeners.forEach((f) => f(st)); });
  return {
    body,
    onState: (f) => listeners.push(f),
    async submit(data, btn) {
      if (btn) btn.disabled = true;
      try { await api.submit(code, data); return true; }
      catch (e) { toast(e.message); return false; }
      finally { if (btn) btn.disabled = false; }
    },
    done(text, againLabel, again) {
      body.replaceChildren(h('div', { class: 'done' },
        h('div', { class: 'tick' }, icon('check')),
        h('h1', null, 'Angekommen'),
        h('p', { class: 'muted' }, text),
        again ? h('button', { class: 'btn', style: { marginTop: '22px' }, onclick: again }, againLabel) : null));
    },
    cleanup: unsub,
  };
}

/** Hinweis für die reine HTML-Version: Mitmach-Runden brauchen den Tafelkiste-Server. */
export function noServerPanel(retry) {
  const inp = h('input', { class: 'input', type: 'url', value: serverUrl(), placeholder: 'https://tafelkiste.meine-schule.de', 'aria-label': 'Server-Adresse' });
  const msg = h('p', { class: 'small', style: { color: 'var(--danger)' } });
  const btn = h('button', { class: 'btn sm', type: 'submit' }, 'Verbinden');
  return h('div', { class: 'panel stack', style: { borderColor: 'var(--ochre)', background: 'var(--ochre-soft)' } },
    h('h2', null, 'Dafür braucht es einen Server'),
    h('p', { class: 'small' }, 'Diese Seite läuft als reine HTML-Version. Glücksrad, Timer, Rätsel und die anderen Werkzeuge ohne Code funktionieren so. Damit die Klasse per Code mitmachen kann, muss irgendwo der Tafelkiste-Server laufen, zum Beispiel auf einem Schulrechner.'),
    h('form', { class: 'stack', onsubmit: async (e) => {
      e.preventDefault();
      setServerUrl(inp.value);
      btn.disabled = true; msg.textContent = '';
      if (await serverAvailable()) { toast('Server verbunden.'); retry(); }
      else { msg.textContent = inp.value.trim() ? 'Unter dieser Adresse antwortet kein Tafelkiste-Server.' : 'Bitte eine Adresse eingeben.'; btn.disabled = false; }
    } },
    h('div', { class: 'field' }, h('span', { class: 'label' }, 'Server-Adresse (falls vorhanden)'), inp), msg, btn));
}
