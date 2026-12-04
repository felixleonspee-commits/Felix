// Einstieg: Routing per Hash, Startseite, Übersicht, Code-Eingabe, Schülersicht.
import { h, $, api, toast, serverAvailable } from './lib.js';
import { icon } from './icons.js';
import { TOOLS, CATEGORIES, LIVE_TYPES, loadTool } from './tools/index.js';

const main = $('#main');
const topbar = $('#topbar');
let cleanup = null;

const brand = () => h('a', { class: 'brand', href: '#/' }, icon('kiste'), 'Tafelkiste');

function setTop(kind, extra) {
  topbar.replaceChildren();
  if (kind === 'tool') {
    topbar.append(
      h('a', { class: 'btn ghost sm back', href: '#/kiste' }, icon('back'), h('span', null, 'Kiste')),
      h('span', { class: 'tool-title' }, extra),
      h('nav', null, h('a', { href: '#/code', class: 'hide-sm' }, 'Code eingeben')));
    return;
  }
  const here = location.hash;
  const link = (href, text, cls) => h('a', { href, class: cls, 'aria-current': here === href ? 'page' : null }, text);
  topbar.append(brand(), h('nav', null,
    link('#/kiste', 'Werkzeuge'),
    link('#/code', 'Code eingeben'),
    link('#/info', 'Datenschutz', 'hide-sm')));
}

// --- Startseite ------------------------------------------------------------
function landing() {
  setTop();
  const tiles = [
    ['umfrage', 'a float', 2, 2], ['timer', '', 1, 1], ['gluecksrad', 'o', 1, 1], ['wortwolke', '', 2, 1],
    ['kreuzwort', 'b', 1, 2], ['note'], ['paar', 'o float', 2, 1], ['winkel', '', 1, 1], ['escape', 'a', 1, 1], ['bruch', 'b float', 1, 1],
  ];
  let i = 0;
  const kiste = h('div', { class: 'kiste', 'aria-hidden': 'true' }, tiles.map(([name, cls, c, r]) => {
    const s = { '--i': i++ };
    if (name === 'note') return h('div', { class: 'tile note', style: s }, h('b', null, `${TOOLS.length} Werkzeuge`), h('span', null, 'Alle laufen im Browser, auch auf dem iPad.'));
    s.gridColumn = `span ${c}`; s.gridRow = `span ${r}`;
    return h('div', { class: `tile ${cls}`, style: s }, icon(name));
  }));

  const zig = [
    ['01', 'Ein Bildschirm reicht', 'Du öffnest das Werkzeug am Board. Die Klasse scannt den QR-Code oder tippt sechs Ziffern ein und ist dabei.'],
    ['02', 'In einer Minute startklar', 'Frage tippen, Antworten eintragen, starten. Vorlagen und leere Folien brauchst du dafür keine.'],
    ['03', 'Nichts zu verwalten', 'Niemand legt ein Konto an. Namenslisten und Einstellungen bleiben in deinem Browser, Live-Runden verfallen nach acht Stunden.'],
    ['04', 'Gebaut für den Schulalltag', 'Große Schrift für die letzte Reihe, Vollbild auf Knopfdruck, Druckversionen mit Lösung.'],
  ];

  const faq = [
    ['Was kostet die Tafelkiste?', 'Nichts. Es gibt kein Abo und keine Bezahlversion.'],
    ['Brauchen Schülerinnen und Schüler ein Konto?', 'Nein. Sie geben den Code ein oder scannen den QR-Code. Ihr Name wird nirgends abgefragt.'],
    ['Wo landen die Antworten der Klasse?', 'Im Arbeitsspeicher des Servers, auf dem die Tafelkiste läuft. Nach acht Stunden ohne Aktivität löscht der Server die Runde. Es gibt keine Datenbank, kein Tracking und keine Werbung.'],
    ['Was speichert mein Browser?', 'Deine Eingaben, etwa die Namen fürs Glücksrad oder den Sitzplan, damit sie beim nächsten Mal noch da sind. Sie verlassen dein Gerät nicht.'],
    ['Klappt das auf dem iPad?', 'Ja. Alles lässt sich mit dem Finger bedienen und passt sich an Hoch- und Querformat an.'],
    ['Kann unsere Schule das selbst betreiben?', 'Ja. Der Server ist eine einzelne Datei für Node.js ohne weitere Pakete. Ein Befehl startet ihn.'],
  ];

  main.replaceChildren(
    h('div', { class: 'wrap' },
      h('section', { class: 'hero' },
        h('div', null,
          h('span', { class: 'pill' }, 'Kostenlos und ohne Anmeldung'),
          h('h1', { style: { marginTop: '18px' } }, 'Die Kiste für deine ', h('em', null, 'nächste Stunde'), '.'),
          h('p', { class: 'lead' }, 'Umfrage, Wortwolke, Timer, Glücksrad, Rätsel zum Ausdrucken und Spiele für die ganze Klasse. Du öffnest ein Werkzeug, zeigst den Code, und alle machen mit.'),
          h('div', { class: 'row' },
            h('a', { class: 'btn primary big', href: '#/kiste' }, 'Kiste öffnen', icon('arrow')),
            h('a', { class: 'btn big', href: '#/code' }, 'Ich habe einen Code')),
          h('ul', { class: 'facts' },
            h('li', null, 'Kein Konto für die Klasse'),
            h('li', null, 'Kein Tracking'),
            h('li', null, 'Selbst betreibbar'))),
        kiste),

      h('section', { class: 'section' },
        h('div', { class: 'section-head' },
          h('h2', null, 'So läuft eine Runde'),
          h('p', null, 'Am Beispiel Umfrage. Wortwolke, Standpunkt, Zeitstrahl und die anderen Mitmach-Werkzeuge funktionieren genauso.')),
        h('div', { class: 'steps' },
          h('div', null, h('span', { class: 'muted small mono', style: { color: 'inherit', opacity: '.6' } }, 'An der Tafel'), h('div', { class: 'codeshow' }, '482 917'), h('h3', null, 'Code zeigen'), h('p', null, 'Nach dem Start steht der Code groß auf dem Board, daneben ein QR-Code.')),
          h('div', null, icon('qr'), h('h3', null, 'Klasse tritt bei'), h('p', null, 'Handy oder iPad scannt den Code. Wer keine Kamera hat, tippt die Ziffern ein.')),
          h('div', null, icon('umfrage'), h('h3', null, 'Ergebnis wächst live'), h('p', null, 'Jede Stimme erscheint sofort. Du schließt die Runde, wenn alle durch sind.')))),

      h('section', { class: 'section' },
        h('div', { class: 'section-head' },
          h('h2', null, 'Weniger Vorbereitung, mehr Stunde'),
          h('p', null, 'Die Werkzeuge nehmen dir Kleinkram ab, damit die Zeit in den Unterricht geht.')),
        h('div', { class: 'zig' }, zig.map(([n, t, p]) => h('div', { class: 'item' }, h('span', { class: 'num' }, n), h('h3', null, t), h('p', null, p))))),

      h('section', { class: 'section' },
        h('div', { class: 'section-head' },
          h('h2', null, 'Was drin ist'),
          h('p', null, `${TOOLS.length} Werkzeuge in fünf Fächern. Eine Auswahl:`)),
        toolGrid(TOOLS.filter((t) => ['umfrage', 'wortwolke', 'gluecksrad', 'timer', 'bruch', 'kreuzwort', 'sitzplan', 'escape'].includes(t.id))),
        h('div', { class: 'row', style: { marginTop: '26px' } }, h('a', { class: 'btn dark', href: '#/kiste' }, 'Alle Werkzeuge', icon('arrow')))),

      h('section', { class: 'section faq' },
        h('div', null, h('h2', { style: { fontSize: 'clamp(30px,3.6vw,46px)', letterSpacing: '-0.035em' } }, 'Fragen, die oft kommen')),
        h('div', null, faq.map(([q, a]) => h('details', null, h('summary', null, q), h('p', null, a))))),

      h('footer', { class: 'footer' },
        h('span', null, 'Tafelkiste. Werkzeuge für den Unterricht.'),
        h('span', null, h('a', { href: '#/info' }, 'Datenschutz und Betrieb')))));
}

function toolGrid(list) {
  if (!list.length) return h('div', { class: 'empty' }, 'Kein Werkzeug passt zu deiner Suche.');
  return h('div', { class: 'tools' }, list.map((t, i) =>
    h('a', { class: 'tool-card', href: `#/w/${t.id}`, 'data-live': t.live ? '' : null, style: { '--i': i } },
      h('div', { class: 'ic' }, icon(t.icon || t.id)),
      h('div', null,
        h('h3', null, t.name, t.live ? h('span', { class: 'tag' }, 'mit Code') : null),
        h('p', null, t.desc)))));
}

// --- Übersicht ---------------------------------------------------------------
function dashboard() {
  setTop();
  let cat = sessionStorage.getItem('tafelkiste:cat') || 'alle';
  let q = '';
  const body = h('div');
  const input = h('input', { class: 'input', type: 'search', placeholder: 'Werkzeug suchen', 'aria-label': 'Werkzeug suchen', oninput: (e) => { q = e.target.value.toLowerCase(); draw(); } });
  const cats = h('div', { class: 'cats', role: 'group', 'aria-label': 'Fächer' });

  function draw() {
    cats.replaceChildren(...[{ id: 'alle', name: 'Alle' }, ...CATEGORIES].map((c) =>
      h('button', { 'aria-pressed': String(cat === c.id), onclick: () => { cat = c.id; sessionStorage.setItem('tafelkiste:cat', cat); draw(); } }, c.name)));
    const match = (t) => !q || (t.name + ' ' + t.desc).toLowerCase().includes(q);
    body.replaceChildren();
    if (q) { body.append(toolGrid(TOOLS.filter(match))); return; }
    for (const c of CATEGORIES) {
      if (cat !== 'alle' && cat !== c.id) continue;
      const list = TOOLS.filter((t) => t.cat === c.id);
      const note = c.id === 'live' && noServer ? h('p', { class: 'pill', style: { marginBottom: '14px', background: 'var(--ochre-soft)' } }, 'In dieser HTML-Version ohne Server nicht nutzbar. Details im Werkzeug.') : null;
      body.append(h('section', { class: 'cat-block' }, h('h2', null, c.name), h('p', null, c.desc), note, toolGrid(list)));
    }
  }
  let noServer = false;
  draw();
  serverAvailable().then((ok) => { if (!ok) { noServer = true; draw(); } });
  main.replaceChildren(h('div', { class: 'wrap' },
    h('div', { class: 'dash-head' },
      h('div', null, h('h1', null, 'Werkzeuge'), h('p', null, 'Antippen und loslegen. Werkzeuge mit Code brauchen eine Verbindung zum Server.')),
      h('div', { class: 'search' }, icon('search'), input)),
    cats, body));
}

// --- Werkzeug öffnen -------------------------------------------------------
async function openTool(id) {
  const meta = TOOLS.find((t) => t.id === id);
  if (!meta) return notFound();
  setTop('tool', meta.name);
  document.title = `${meta.name} · Tafelkiste`;
  const root = h('div', { class: 'wrap tool-page' });
  main.replaceChildren(h('div', { class: 'wrap tool-page' }, h('div', { class: 'tool-layout' },
    h('div', { class: 'panel' }, h('div', { class: 'skeleton', style: { height: '220px' } })),
    h('div', { class: 'skeleton', style: { height: '520px', borderRadius: 'var(--radius-lg)' } }))));
  try {
    const tool = await loadTool(id);
    main.replaceChildren(root);
    cleanup = tool.mount(root, meta) || null;
  } catch (e) {
    console.error(e);
    main.replaceChildren(h('div', { class: 'wrap tool-page' }, h('div', { class: 'empty' }, 'Das Werkzeug ließ sich nicht laden. Seite neu laden hilft meistens.')));
  }
}

// --- Code eingeben ----------------------------------------------------------
function codePage() {
  setTop();
  const err = h('p', { class: 'err', style: { color: 'var(--danger)', minHeight: '1.5em' } });
  const inp = h('input', { class: 'input code-input', inputmode: 'numeric', autocomplete: 'off', maxlength: 7, placeholder: '000000', 'aria-label': 'Code', oninput: (e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6); err.textContent = ''; } });
  const btn = h('button', { class: 'btn primary big', type: 'submit', style: { width: '100%' } }, 'Mitmachen', icon('arrow'));
  const form = h('form', { class: 'stack', style: { marginTop: '26px' }, onsubmit: async (e) => {
    e.preventDefault();
    const code = inp.value;
    if (code.length !== 6) { err.textContent = 'Der Code hat sechs Ziffern.'; return; }
    btn.disabled = true;
    try { await api.get(code); location.hash = `#/c/${code}`; }
    catch (x) { err.textContent = x.message; btn.disabled = false; inp.select(); }
  } }, inp, err, btn);
  main.replaceChildren(h('div', { class: 'code-entry' },
    h('h1', null, 'Code eingeben'),
    h('p', { class: 'muted', style: { marginTop: '8px' } }, 'Die sechs Ziffern stehen an der Tafel.'),
    form));
  setTimeout(() => inp.focus(), 50);
}

// --- Schülersicht ------------------------------------------------------------
async function studentPage(code) {
  topbar.replaceChildren(brand(), h('nav', null, h('span', { class: 'pill mono' }, code)));
  const root = h('div', { class: 'student' }, h('div', { class: 'skeleton', style: { height: '40px', width: '60%' } }), h('div', { class: 'skeleton', style: { height: '200px', marginTop: '20px' } }));
  main.replaceChildren(root);
  let room;
  try { room = await api.get(code); }
  catch (e) {
    root.replaceChildren(h('div', { class: 'done' }, h('h1', null, 'Code nicht gefunden'), h('p', { class: 'muted' }, e.message), h('a', { class: 'btn', href: '#/code', style: { marginTop: '20px' } }, 'Anderen Code eingeben')));
    return;
  }
  const meta = LIVE_TYPES[room.type];
  const tool = await loadTool(meta.id);
  document.title = `${meta.name} · Tafelkiste`;
  root.replaceChildren();
  cleanup = tool.student(root, room, code) || null;
}

function infoPage() {
  setTop();
  main.replaceChildren(h('div', { class: 'wrap', style: { maxWidth: '760px', padding: '48px 24px 80px' } },
    h('h1', { style: { fontSize: '44px', letterSpacing: '-0.04em' } }, 'Datenschutz und Betrieb'),
    h('div', { class: 'stack', style: { marginTop: '24px', color: 'var(--ink-2)' } },
      h('p', null, 'Die Tafelkiste sammelt keine Nutzungsdaten. Es gibt keine Cookies, keine Analysewerkzeuge und keine Schriften oder Skripte von fremden Servern.'),
      h('h2', { style: { fontSize: '22px', color: 'var(--ink)', marginTop: '14px' } }, 'Mitmach-Runden'),
      h('p', null, 'Startest du eine Runde, legt der Server einen Raum mit Code an. Die Beiträge der Klasse liegen nur im Arbeitsspeicher. Nach acht Stunden ohne Aktivität und bei jedem Neustart des Servers sind sie weg. Damit niemand doppelt abstimmt, merkt sich jedes Gerät eine zufällige Kennung in seinem Browser. Namen fragt die Tafelkiste nicht ab.'),
      h('h2', { style: { fontSize: '22px', color: 'var(--ink)', marginTop: '14px' } }, 'Werkzeuge ohne Code'),
      h('p', null, 'Glücksrad, Sitzplan, Rätsel und die anderen Werkzeuge laufen komplett in deinem Browser. Eingaben speichert der Browser lokal, damit sie beim nächsten Öffnen noch da sind. Das Mikrofon für Lautstärke und Flüsterwiese wird nur auf deinem Gerät ausgewertet und nie aufgenommen.'),
      h('h2', { style: { fontSize: '22px', color: 'var(--ink)', marginTop: '14px' } }, 'Selbst betreiben'),
      h('p', null, 'Du brauchst Node.js ab Version 18. Im Ordner der Tafelkiste startet ', h('code', { class: 'mono' }, 'node server.js'), ' den Server auf Port 8080. Für das Mikrofon und den Betrieb im Schulnetz sollte die Seite über HTTPS erreichbar sein, zum Beispiel hinter einem Reverse Proxy.'))));
}

function notFound() {
  setTop();
  main.replaceChildren(h('div', { class: 'wrap', style: { padding: '80px 24px' } }, h('div', { class: 'empty' }, h('p', null, 'Diese Seite gibt es nicht.'), h('a', { class: 'btn', href: '#/', style: { marginTop: '16px' } }, 'Zur Startseite'))));
}

// --- Router ----------------------------------------------------------------
function route() {
  if (typeof cleanup === 'function') { try { cleanup(); } catch { /* ignorieren */ } }
  cleanup = null;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  document.title = 'Tafelkiste';
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  window.scrollTo(0, 0);
  switch (parts[0]) {
    case '': return landing();
    case 'kiste': return dashboard();
    case 'w': return openTool(parts[1]);
    case 'code': return codePage();
    case 'c': return studentPage(parts[1]);
    case 'info': return infoPage();
    default: return notFound();
  }
}
addEventListener('hashchange', route);
addEventListener('unhandledrejection', (e) => { console.error(e.reason); toast('Etwas ist schiefgegangen.'); });
route();
