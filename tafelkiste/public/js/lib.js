// Gemeinsame Helfer für alle Werkzeuge.
import qrcode from '../vendor/qrcode.mjs';

// UTF-8 statt Latin-1, damit Umlaute im QR-Code stimmen.
qrcode.stringToBytes = (s) => Array.from(new TextEncoder().encode(s));

// append/replaceChildren sollen Listen glätten und null/false überspringen,
// damit bedingte Kinder wie in h() funktionieren.
for (const proto of [Element.prototype, DocumentFragment.prototype]) {
  for (const m of ['append', 'prepend', 'replaceChildren']) {
    const orig = proto[m];
    proto[m] = function (...args) { return orig.apply(this, args.flat(Infinity).filter((x) => x != null && x !== false)); };
  }
}

/** DOM bauen: h('div', {class: 'x', onclick}, 'Text', kind) */
export function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  let val;
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === false || v == null) continue;
      if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'value') val = v;
      else if (k in el && typeof v !== 'string' && k !== 'list') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
  }
  append(el, children);
  if (val !== undefined) el.value = val;
  return el;
}
function append(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

/** SVG aus Zeichenkette */
export function svg(markup) {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstElementChild;
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** localStorage mit Präfix; Fehler (z. B. privater Modus) werden geschluckt. */
export function store(key, fallback) {
  const k = 'tafelkiste:' + key;
  return {
    get() {
      try { const v = localStorage.getItem(k); return v == null ? structuredClone(fallback) : JSON.parse(v); }
      catch { return structuredClone(fallback); }
    },
    set(v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* egal */ } },
  };
}

export function clientId() {
  const s = store('client', null);
  let id = s.get();
  if (!id) { id = crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2); s.set(id); }
  return id;
}

export const rand = (n) => Math.floor(Math.random() * n);
export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const lines = (text) => String(text || '').split('\n').map((s) => s.trim()).filter(Boolean);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function toast(msg, ms = 2600) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), ms);
}

export function download(filename, content, type = 'text/plain') {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const a = h('a', { href: URL.createObjectURL(blob), download: filename });
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/** @font-face-Regeln der Seite mit absoluten Adressen, fürs Druckfenster */
function fontFaces() {
  let css = '';
  for (const sheet of document.styleSheets) {
    let rules;
    try { rules = sheet.cssRules; } catch { continue; }
    for (const r of rules) {
      if (r.constructor.name !== 'CSSFontFaceRule') continue;
      css += r.cssText.replace(/url\(["']?([^"')]+)["']?\)/g, (m, u) => (u.startsWith('data:') ? m : `url("${new URL(u, sheet.href || document.baseURI).href}")`)) + '\n';
    }
  }
  return css;
}

/** Druckfenster mit eigenem HTML öffnen */
export function printHtml(title, bodyHtml, extraCss = '') {
  const w = window.open('', '_blank');
  if (!w) { toast('Bitte Pop-ups für den Druck erlauben.'); return; }
  w.document.write(`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>${esc(title)}</title>
  <style>
    ${fontFaces()}
    body { font-family: Outfit, system-ui, sans-serif; color: #111; margin: 18mm; }
    h1 { font-size: 22pt; margin: 0 0 4pt; } .sub { color: #555; margin: 0 0 14pt; }
    .page-break { break-before: page; }
    .name { display: flex; gap: 20pt; margin-bottom: 14pt; } .name span { flex: 1; border-bottom: 1px solid #999; padding-bottom: 2pt; color: #555; }
    ${extraCss}
  </style></head><body>${bodyHtml}<script>document.fonts.ready.then(()=>setTimeout(()=>print(),200));<\/script></body></html>`);
  w.document.close();
}

/** QR-Code als SVG-Zeichenkette */
export function qrSvg(text, { margin = 2, dark = '#1d2320' } = {}) {
  const q = qrcode(0, 'M');
  q.addData(text);
  q.make();
  const n = q.getModuleCount();
  const size = n + margin * 2;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + margin} ${r + margin}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="${dark}"/></svg>`;
}

// --- Server für Mitmach-Werkzeuge -------------------------------------------
// Standard: derselbe Server, der die Seite ausliefert. Läuft die Seite als reine
// HTML-Datei (GitHub Pages, Doppelklick), kann man eine Server-Adresse hinterlegen.
const serverStore = store('server', '');
export function serverUrl() {
  const meta = document.querySelector('meta[name="tafelkiste-server"]')?.content || '';
  return (serverStore.get() || meta || '').trim().replace(/\/+$/, '');
}
export function setServerUrl(url) { serverStore.set(String(url || '').trim()); serverCheck = null; }
let serverCheck = null;
/** Prüft einmal, ob ein Tafelkiste-Server erreichbar ist. */
export function serverAvailable() {
  if (!serverCheck) {
    if (location.protocol === 'file:' && !serverUrl()) return (serverCheck = Promise.resolve(false));
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 3000);
    serverCheck = fetch(serverUrl() + '/api/health', { signal: ctl.signal, cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null)).then((j) => !!(j && j.tafelkiste)).catch(() => false)
      .finally(() => clearTimeout(t));
  }
  return serverCheck;
}

/** Link für die Klasse. Mit externem Server zeigt er auf den Server, der die App selbst ausliefert. */
export function joinUrl(code) {
  const base = serverUrl() || location.href.split('#')[0];
  return `${base.replace(/\/+$/, '')}/#/c/${code}`;
}
export function joinHost() { try { return new URL(joinUrl('0')).host; } catch { return location.host; } }

export function fullscreen(el) {
  if (document.fullscreenElement) document.exitFullscreen();
  else if (el.requestFullscreen) el.requestFullscreen().catch(() => toast('Vollbild geht hier nicht.'));
  else toast('Vollbild geht in diesem Browser nicht.');
}

// --- Server-API --------------------------------------------------------------
async function call(method, url, body) {
  let res;
  try {
    res = await fetch(serverUrl() + url, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error('Keine Verbindung zum Server.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Etwas ist schiefgegangen.');
  return data;
}
export const api = {
  create: (type, config) => call('POST', '/api/rooms', { type, config }),
  get: (code) => call('GET', `/api/rooms/${encodeURIComponent(code)}`),
  submit: (code, data) => call('POST', `/api/rooms/${encodeURIComponent(code)}/submit`, { clientId: clientId(), data }),
  admin: (code, key, action, extra = {}) => call('POST', `/api/rooms/${encodeURIComponent(code)}/admin`, { key, action, ...extra }),
  subscribe(code, onState, onError) {
    const es = new EventSource(serverUrl() + `/api/rooms/${encodeURIComponent(code)}/events`);
    es.onmessage = (e) => { try { onState(JSON.parse(e.data)); } catch { /* ignorieren */ } };
    es.onerror = () => onError && onError();
    return () => es.close();
  },
};

/** Sekunden als m:ss */
export function mmss(sec) {
  sec = Math.max(0, Math.ceil(sec));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Kurzer Ton über WebAudio, ohne Dateien */
let actx;
export function beep({ freq = 660, dur = 0.18, times = 1, gap = 0.12, type = 'sine', vol = 0.25 } = {}) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    let t = actx.currentTime;
    for (let i = 0; i < times; i++) {
      const o = actx.createOscillator();
      const g = actx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(actx.destination);
      o.start(t); o.stop(t + dur + 0.02);
      t += dur + gap;
    }
  } catch { /* kein Audio */ }
}

/** Mikrofonpegel 0..100, ruft cb laufend auf. Gibt Stopp-Funktion zurück. */
export async function micLevel(cb) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const src = ctx.createMediaStreamSource(stream);
  const an = ctx.createAnalyser();
  an.fftSize = 1024;
  src.connect(an);
  const buf = new Float32Array(an.fftSize);
  let raf;
  const loop = () => {
    an.getFloatTimeDomainData(buf);
    let sum = 0;
    for (const v of buf) sum += v * v;
    const rms = Math.sqrt(sum / buf.length);
    const db = 20 * Math.log10(rms + 1e-8); // etwa -100 .. 0
    cb(Math.max(0, Math.min(100, (db + 70) * 1.6)));
    raf = requestAnimationFrame(loop);
  };
  loop();
  return () => { cancelAnimationFrame(raf); stream.getTracks().forEach((t) => t.stop()); ctx.close(); };
}
