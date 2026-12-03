import { h, store, shuffle, printHtml, esc } from '../lib.js';
import { icon } from '../icons.js';

const saved = store('kreuzwort', {
  title: 'Der Wasserkreislauf',
  entries: 'Wolke; Hier sammelt sich der Wasserdampf am Himmel\nRegen; Wasser fällt in Tropfen herab\nVerdunstung; Wasser wird durch Wärme zu Dampf\nSonne; Sie liefert die Energie für den Kreislauf\nMeer; Größter Wasserspeicher der Erde\nGrundwasser; Wasser unter der Erdoberfläche\nFluss; Bringt Wasser zurück ins Meer\nSchnee; Gefrorener Niederschlag',
});

const prep = (w) => w.toLocaleUpperCase('de-DE').replace(/[^A-ZÄÖÜ]/g, '');

export function parse(text) {
  return text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const i = l.search(/[;:|\t]/);
    const word = i >= 0 ? l.slice(0, i) : l;
    const clue = i >= 0 ? l.slice(i + 1).trim() : '';
    return { raw: word.trim(), word: prep(word), clue };
  }).filter((e) => e.word.length > 1);
}

/** Wörter in ein Gitter legen. Gibt die beste von mehreren Anordnungen zurück. */
export function layout(entries) {
  let best = null;
  const tries = Math.min(80, 10 + entries.length * 6);
  for (let t = 0; t < tries; t++) {
    const order = t === 0 ? entries.slice().sort((a, b) => b.word.length - a.word.length) : [entries.slice().sort((a, b) => b.word.length - a.word.length)[0], ...shuffle(entries.slice().sort((a, b) => b.word.length - a.word.length).slice(1))];
    const res = attempt(order);
    const score = res.placed.length * 1000 - res.area + res.crossings * 5;
    if (!best || score > best.score) best = { ...res, score };
    if (best.placed.length === entries.length && t > 12) break;
  }
  return best;
}

function attempt(order) {
  const cells = new Map();
  const key = (r, c) => r + ',' + c;
  const placed = [];
  let crossings = 0;
  const can = (w, r, c, dr, dc) => {
    let cross = 0;
    if (cells.has(key(r - dr, c - dc)) || cells.has(key(r + dr * w.length, c + dc * w.length))) return -1;
    for (let i = 0; i < w.length; i++) {
      const rr = r + dr * i; const cc = c + dc * i;
      const ch = cells.get(key(rr, cc));
      if (ch) { if (ch.ch !== w[i] || ch[dr ? 'v' : 'h']) return -1; cross++; continue; }
      // Nachbarn quer zur Richtung müssen frei sein
      if (cells.has(key(rr + dc, cc + dr)) || cells.has(key(rr - dc, cc - dr))) return -1;
    }
    return cross;
  };
  const put = (e, r, c, dr, dc) => {
    for (let i = 0; i < e.word.length; i++) {
      const k = key(r + dr * i, c + dc * i);
      const cell = cells.get(k) || { ch: e.word[i] };
      cell[dr ? 'v' : 'h'] = true;
      cells.set(k, cell);
    }
    placed.push({ ...e, r, c, dir: dr ? 'down' : 'across' });
  };
  let pending = order.slice();
  put(pending.shift(), 0, 0, 0, 1);
  let progress = true;
  while (pending.length && progress) {
    progress = false;
    for (const e of pending.slice()) {
      const options = [];
      for (const p of placed) {
        for (let i = 0; i < p.word.length; i++) {
          for (let j = 0; j < e.word.length; j++) {
            if (p.word[i] !== e.word[j]) continue;
            const pr = p.r + (p.dir === 'down' ? i : 0); const pc = p.c + (p.dir === 'across' ? i : 0);
            const [dr, dc] = p.dir === 'across' ? [1, 0] : [0, 1];
            const r = pr - dr * j; const c = pc - dc * j;
            const x = can(e.word, r, c, dr, dc);
            if (x > 0) options.push({ r, c, dr, dc, x });
          }
        }
      }
      if (options.length) {
        // Bevorzugt kompakt und mit vielen Kreuzungen
        const b = bounds(placed);
        options.forEach((o) => {
          const r2 = o.r + o.dr * (e.word.length - 1); const c2 = o.c + o.dc * (e.word.length - 1);
          const area = (Math.max(b.r1, r2) - Math.min(b.r0, o.r) + 1) * (Math.max(b.c1, c2) - Math.min(b.c0, o.c) + 1);
          o.s = o.x * 50 - area + Math.random() * 8;
        });
        options.sort((a, b2) => b2.s - a.s);
        const o = options[0];
        put(e, o.r, o.c, o.dr, o.dc);
        crossings += o.x;
        pending = pending.filter((p) => p !== e);
        progress = true;
      }
    }
  }
  const b = bounds(placed);
  placed.forEach((p) => { p.r -= b.r0; p.c -= b.c0; });
  const rows = b.r1 - b.r0 + 1; const cols = b.c1 - b.c0 + 1;
  // Nummern vergeben, zeilenweise von oben links
  const starts = new Map();
  let n = 0;
  placed.slice().sort((a, c) => a.r - c.r || a.c - c.c).forEach((p) => {
    const k = p.r + ',' + p.c;
    if (!starts.has(k)) starts.set(k, ++n);
    p.num = starts.get(k);
  });
  const grid = Array.from({ length: rows }, () => Array(cols).fill(null));
  placed.forEach((p) => { for (let i = 0; i < p.word.length; i++) grid[p.r + (p.dir === 'down' ? i : 0)][p.c + (p.dir === 'across' ? i : 0)] = p.word[i]; });
  return { placed, grid, rows, cols, starts, area: rows * cols, crossings, missing: order.filter((e) => !placed.some((p) => p.word === e.word && p.clue === e.clue)) };
}
function bounds(placed) {
  let r0 = Infinity; let c0 = Infinity; let r1 = -Infinity; let c1 = -Infinity;
  for (const p of placed) {
    const r2 = p.r + (p.dir === 'down' ? p.word.length - 1 : 0); const c2 = p.c + (p.dir === 'across' ? p.word.length - 1 : 0);
    r0 = Math.min(r0, p.r); c0 = Math.min(c0, p.c); r1 = Math.max(r1, r2); c1 = Math.max(c1, c2);
  }
  return { r0, c0, r1, c1 };
}

export default {
  mount(root) {
    const s = saved.get();
    const title = h('input', { class: 'input', id: 'kt', value: s.title, maxlength: 80 });
    const entries = h('textarea', { class: 'input', id: 'ke', value: s.entries, style: { minHeight: '260px' } });
    const showSol = h('input', { type: 'checkbox' });
    const sheet = h('div', { class: 'print-sheet' });
    const msg = h('p', { class: 'small', style: { color: 'var(--danger)' } });
    let data = null;

    function gen() {
      saved.set({ title: title.value, entries: entries.value });
      const list = parse(entries.value);
      msg.textContent = '';
      data = list.length >= 2 ? layout(list) : null;
      if (data?.missing.length) msg.textContent = `Ohne Kreuzung, daher weggelassen: ${data.missing.map((m) => m.raw).join(', ')}. Neu mischen probieren oder Wörter ergänzen.`;
      draw();
    }
    function gridHtml(withSol, cell) {
      const { grid, starts } = data;
      return `<table style="border-collapse:collapse;margin:0 auto">${grid.map((row, r) => `<tr>${row.map((ch, c) => {
        if (!ch) return `<td style="width:${cell}px;height:${cell}px"></td>`;
        const n = starts.get(r + ',' + c);
        return `<td style="width:${cell}px;height:${cell}px;border:1.5px solid #333;position:relative;text-align:center;vertical-align:middle;font:600 ${cell * 0.5}px Outfit,sans-serif;background:#fff">${n ? `<span style="position:absolute;top:1px;left:2px;font-size:${Math.max(8, cell * 0.28)}px;font-weight:400">${n}</span>` : ''}${withSol ? ch : ''}</td>`;
      }).join('')}</tr>`).join('')}</table>`;
    }
    function cluesHtml() {
      const part = (dir, name) => {
        const list = data.placed.filter((p) => p.dir === dir).sort((a, b) => a.num - b.num);
        return list.length ? `<div><h3 style="font-size:16px;margin:0 0 6px">${name}</h3>${list.map((p) => `<p style="margin:0 0 4px;font-size:14px"><b>${p.num}</b> ${esc(p.clue || '(ohne Hinweis)')} <span style="color:#888">(${p.word.length})</span></p>`).join('')}</div>` : '';
      };
      return `<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:22px">${part('across', 'Waagerecht')}${part('down', 'Senkrecht')}</div>`;
    }
    function draw() {
      if (!data) { sheet.replaceChildren(h('div', { class: 'empty' }, 'Mindestens zwei Begriffe eintragen. Format: Wort; Hinweis')); return; }
      const cell = Math.max(20, Math.min(38, Math.floor(600 / Math.max(data.cols, data.rows))));
      sheet.innerHTML = `<h2 style="font-size:26px;margin-bottom:16px">${esc(title.value || 'Kreuzworträtsel')}</h2><div style="overflow-x:auto">${gridHtml(showSol.checked, cell)}</div>${cluesHtml()}`;
    }
    function print() {
      if (!data) return;
      const cell = Math.min(34, Math.floor(640 / Math.max(data.cols, data.rows)));
      const t = esc(title.value || 'Kreuzworträtsel');
      printHtml(t, `<div class="name"><span>Name:</span><span>Datum:</span></div><h1>${t}</h1><p class="sub">Ä, Ö und Ü zählen als ein Kästchen.</p>${gridHtml(false, cell)}${cluesHtml()}
        <div class="page-break"></div><h1>${t}: Lösung</h1>${gridHtml(true, cell)}`);
    }
    [title, entries].forEach((el) => el.addEventListener('input', () => { clearTimeout(gen.t); gen.t = setTimeout(gen, 500); }));
    showSol.addEventListener('change', draw);

    root.append(h('div', { class: 'tool-layout' },
      h('div', { class: 'panel stack' },
        h('h2', null, 'Kreuzworträtsel'),
        h('div', { class: 'field' }, h('label', { for: 'kt' }, 'Überschrift'), title),
        h('div', { class: 'field' }, h('label', { for: 'ke' }, 'Begriffe und Hinweise'), entries, h('span', { class: 'hint' }, 'Eine Zeile pro Begriff: Wort; Hinweis')),
        msg,
        h('div', { class: 'row' },
          h('button', { class: 'btn', onclick: gen }, icon('shuffle'), 'Neu anordnen'),
          h('button', { class: 'btn primary', onclick: print }, icon('print'), 'Drucken')),
        h('label', { class: 'check' }, showSol, 'Lösung in der Vorschau')),
      sheet));
    gen();
  },
};
