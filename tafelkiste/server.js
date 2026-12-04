// Tafelkiste: kleiner Server ohne Abhängigkeiten.
// Liefert die Web-App aus und verwaltet Live-Räume (Umfrage, Wortwolke usw.).
// Räume liegen nur im Arbeitsspeicher und verfallen nach einigen Stunden Ruhe.

'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 8080;
const PUBLIC = path.join(__dirname, 'public');
const ROOM_TTL_MS = 1000 * 60 * 60 * 8; // 8 Stunden ohne Aktivität
const MAX_ENTRIES = 1500;
const MAX_BODY = 32 * 1024;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

// Welche Raumtypen es gibt und wie Einsendungen geprüft werden.
// onePerClient: eine neue Einsendung ersetzt die alte desselben Geräts.
const ROOM_TYPES = {
  umfrage: { onePerClient: true, check: (d, c) => Array.isArray(d.choices) && d.choices.length > 0 && d.choices.length <= (c.multi ? c.options.length : 1) && d.choices.every((i) => Number.isInteger(i) && i >= 0 && i < c.options.length) },
  wortwolke: { onePerClient: false, perClientLimit: (c) => c.maxPerPerson || 3, check: (d) => typeof d.word === 'string' && d.word.trim().length > 0 && d.word.length <= 40 },
  zeitstrahl: { onePerClient: false, perClientLimit: () => 5, check: (d) => typeof d.text === 'string' && d.text.trim() && d.text.length <= 80 && Number.isFinite(d.year) },
  standpunkt: { onePerClient: true, check: (d) => Number.isFinite(d.pos) && d.pos >= 0 && d.pos <= 100 && (d.reason === undefined || (typeof d.reason === 'string' && d.reason.length <= 200)) },
  wippe: { onePerClient: false, perClientLimit: () => 6, check: (d) => ['pro', 'contra'].includes(d.side) && typeof d.text === 'string' && d.text.trim() && d.text.length <= 140 && Number.isInteger(d.weight) && d.weight >= 1 && d.weight <= 3 },
  textbaustelle: { onePerClient: true, check: (d, c) => Array.isArray(d.order) && d.order.length === c.parts.length },
  satzbaustelle: { onePerClient: false, perClientLimit: () => 10, check: (d) => typeof d.sentence === 'string' && d.sentence.length <= 300 },
};

const rooms = new Map();

function newCode() {
  for (let i = 0; i < 50; i++) {
    const code = String(crypto.randomInt(100000, 1000000));
    if (!rooms.has(code)) return code;
  }
  throw new Error('Kein freier Code');
}

function publicRoom(room) {
  return {
    code: room.code,
    type: room.type,
    config: room.config,
    open: room.open,
    rev: room.rev,
    entries: room.entries.map((e) => ({ id: e.id, data: e.data, t: e.t })),
  };
}

// --- Server-Sent Events --------------------------------------------------
function broadcast(room) {
  room.rev++;
  room.touched = Date.now();
  const payload = `data: ${JSON.stringify(publicRoom(room))}\n\n`;
  for (const res of room.listeners) res.write(payload);
}

// --- einfache Drosselung pro IP ------------------------------------------
const buckets = new Map();
function allowed(ip) {
  const now = Date.now();
  const b = buckets.get(ip) || { tokens: 40, t: now };
  b.tokens = Math.min(40, b.tokens + ((now - b.t) / 1000) * 4);
  b.t = now;
  if (b.tokens < 1) { buckets.set(ip, b); return false; }
  b.tokens -= 1;
  buckets.set(ip, b);
  return true;
}

setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    if (now - room.touched > ROOM_TTL_MS) {
      for (const res of room.listeners) res.end();
      rooms.delete(code);
    }
  }
  for (const [ip, b] of buckets) if (now - b.t > 60000) buckets.delete(ip);
}, 60000).unref();

// --- Hilfsfunktionen -----------------------------------------------------
function send(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) { reject(new Error('zu groß')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); }
      catch { reject(new Error('kein JSON')); }
    });
    req.on('error', reject);
  });
}

function cleanConfig(type, cfg) {
  const c = typeof cfg === 'object' && cfg ? cfg : {};
  const str = (v, n) => String(v ?? '').slice(0, n);
  const list = (v, max, n) => (Array.isArray(v) ? v : []).slice(0, max).map((x) => str(x, n));
  switch (type) {
    case 'umfrage': return { question: str(c.question, 200), options: list(c.options, 8, 80).filter(Boolean), multi: !!c.multi, hidden: !!c.hidden };
    case 'wortwolke': return { question: str(c.question, 200), maxPerPerson: Math.min(10, Math.max(1, Number(c.maxPerPerson) || 3)) };
    case 'zeitstrahl': return { topic: str(c.topic, 200), from: Number(c.from) || 0, to: Number(c.to) || 100 };
    case 'standpunkt': return { thesis: str(c.thesis, 240), left: str(c.left, 40) || 'Stimme nicht zu', right: str(c.right, 40) || 'Stimme zu', reasons: c.reasons !== false };
    case 'wippe': return { question: str(c.question, 200) };
    case 'textbaustelle': return { title: str(c.title, 120), parts: list(c.parts, 20, 600).filter(Boolean), shuffled: Array.isArray(c.shuffled) ? c.shuffled.slice(0, 20).map(Number) : [] };
    case 'satzbaustelle': return { title: str(c.title, 120), words: list(c.words, 40, 40).filter(Boolean) };
    default: return {};
  }
}

// --- API -----------------------------------------------------------------
async function api(req, res, url) {
  const ip = req.socket.remoteAddress || '?';
  const parts = url.pathname.split('/').filter(Boolean); // ['api','rooms',code?,action?]

  if (parts[1] === 'health') return send(res, 200, { tafelkiste: true });
  if (req.method === 'POST' && !allowed(ip)) return send(res, 429, { error: 'Zu viele Anfragen. Kurz warten.' });

  // Raum anlegen
  if (req.method === 'POST' && parts.length === 2 && parts[1] === 'rooms') {
    const body = await readBody(req);
    if (!ROOM_TYPES[body.type]) return send(res, 400, { error: 'Unbekannter Raumtyp' });
    const room = {
      code: newCode(),
      key: crypto.randomBytes(16).toString('hex'),
      type: body.type,
      config: cleanConfig(body.type, body.config),
      open: true,
      entries: [],
      rev: 0,
      touched: Date.now(),
      listeners: new Set(),
    };
    rooms.set(room.code, room);
    return send(res, 201, { code: room.code, key: room.key, room: publicRoom(room) });
  }

  const room = rooms.get(parts[2]);
  if (!room) return send(res, 404, { error: 'Diesen Code gibt es nicht oder er ist abgelaufen.' });
  const action = parts[3];

  if (req.method === 'GET' && !action) return send(res, 200, publicRoom(room));

  if (req.method === 'GET' && action === 'events') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.write(`retry: 2000\ndata: ${JSON.stringify(publicRoom(room))}\n\n`);
    room.listeners.add(res);
    const ping = setInterval(() => res.write(': ping\n\n'), 25000);
    req.on('close', () => { clearInterval(ping); room.listeners.delete(res); });
    return;
  }

  if (req.method === 'POST' && action === 'submit') {
    const body = await readBody(req);
    const spec = ROOM_TYPES[room.type];
    if (!room.open) return send(res, 409, { error: 'Die Lehrkraft hat die Runde beendet.' });
    const clientId = String(body.clientId || '').slice(0, 64);
    if (!clientId) return send(res, 400, { error: 'Gerät nicht erkannt' });
    const data = body.data || {};
    if (!spec.check(data, room.config)) return send(res, 400, { error: 'Eingabe passt nicht' });
    for (const k of ['word', 'text', 'reason', 'sentence']) if (typeof data[k] === 'string') data[k] = data[k].trim();
    if (spec.onePerClient) {
      room.entries = room.entries.filter((e) => e.clientId !== clientId);
    } else if (spec.perClientLimit) {
      const n = room.entries.filter((e) => e.clientId === clientId).length;
      if (n >= spec.perClientLimit(room.config)) return send(res, 409, { error: 'Du hast schon alles abgeschickt, was geht.' });
    }
    if (room.entries.length >= MAX_ENTRIES) return send(res, 409, { error: 'Der Raum ist voll.' });
    room.entries.push({ id: crypto.randomBytes(6).toString('hex'), clientId, data, t: Date.now() });
    broadcast(room);
    return send(res, 200, { ok: true });
  }

  if (req.method === 'POST' && action === 'admin') {
    const body = await readBody(req);
    if (body.key !== room.key) return send(res, 403, { error: 'Kein Zugriff' });
    switch (body.action) {
      case 'reset': room.entries = []; break;
      case 'close': room.open = false; break;
      case 'open': room.open = true; break;
      case 'remove': room.entries = room.entries.filter((e) => e.id !== body.id); break;
      case 'config': room.config = cleanConfig(room.type, body.config); break;
      default: return send(res, 400, { error: 'Unbekannte Aktion' });
    }
    broadcast(room);
    return send(res, 200, { ok: true });
  }

  return send(res, 404, { error: 'Nicht gefunden' });
}

// --- statische Dateien ---------------------------------------------------
function serveStatic(req, res, url) {
  let p = decodeURIComponent(url.pathname);
  if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(PUBLIC, p));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, st) => {
    const target = !err && st.isFile() ? file : path.join(PUBLIC, 'index.html');
    const ext = path.extname(target);
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.woff2' ? 'public, max-age=31536000' : 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Permissions-Policy': 'microphone=(self), camera=()',
    });
    fs.createReadStream(target).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname.startsWith('/api/')) {
      // Erlaubt, dass eine HTML-Version auf einer anderen Adresse (z. B. GitHub Pages) diesen Server nutzt
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
      return await api(req, res, url);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    serveStatic(req, res, url);
  } catch (e) {
    if (!res.headersSent) send(res, 400, { error: e.message || 'Fehler' });
  }
});

server.listen(PORT, () => {
  console.log(`Tafelkiste läuft auf http://localhost:${PORT}`);
});
