import { h, store, rand, lines, printHtml, esc } from '../lib.js';
import { icon } from '../icons.js';

const saved = store('wortsuche', { title: 'Tiere im Wald', words: 'Fuchs\nEichhörnchen\nDachs\nSpecht\nIgel\nReh\nWildschwein\nEule\nHirsch\nMarder', size: 0, diag: true, back: false });
const FILL = 'ABCDEFGHIJKLMNOPRSTUVWZEEINNRSTAÄÖÜ';

const prep = (w) => w.toLocaleUpperCase('de-DE').replace(/[^A-ZÄÖÜ]/g, '');

export function buildGrid(words, size, { diag, back }) {
  const dirs = [[0, 1], [1, 0]];
  if (diag) dirs.push([1, 1], [-1, 1]);
  if (back) dirs.push(...dirs.map(([a, b]) => [-a, -b]));
  const list = [...new Set(words.map(prep).filter((w) => w.length > 1))].sort((a, b) => b.length - a.length);
  for (let attempt = 0; attempt < 40; attempt++) {
    const g = Array.from({ length: size }, () => Array(size).fill(''));
    const placed = [];
    const failed = [];
    for (const w of list) {
      let ok = false;
      for (let t = 0; t < 400 && !ok; t++) {
        const [dr, dc] = dirs[rand(dirs.length)];
        const r0 = rand(size); const c0 = rand(size);
        const r1 = r0 + dr * (w.length - 1); const c1 = c0 + dc * (w.length - 1);
        if (r1 < 0 || r1 >= size || c1 < 0 || c1 >= size) continue;
        let fits = true;
        for (let i = 0; i < w.length; i++) { const ch = g[r0 + dr * i][c0 + dc * i]; if (ch && ch !== w[i]) { fits = false; break; } }
        if (!fits) continue;
        for (let i = 0; i < w.length; i++) g[r0 + dr * i][c0 + dc * i] = w[i];
        placed.push({ w, r: r0, c: c0, dr, dc });
        ok = true;
      }
      if (!ok) failed.push(w);
    }
    if (!failed.length || attempt === 39) {
      const sol = g.map((row) => row.map((ch) => !!ch));
      for (const row of g) for (let c = 0; c < size; c++) if (!row[c]) row[c] = FILL[rand(FILL.length)];
      return { grid: g, sol, placed, failed };
    }
  }
  return null;
}

export default {
  mount(root) {
    const s = saved.get();
    const title = h('input', { class: 'input', id: 'wt', value: s.title, maxlength: 80 });
    const words = h('textarea', { class: 'input', id: 'ww', value: s.words, style: { minHeight: '220px' } });
    const size = h('select', { class: 'input', id: 'wsz', value: String(s.size) }, h('option', { value: '0' }, 'Automatisch'), [8, 10, 12, 14, 16, 18, 20].map((n) => h('option', { value: String(n) }, `${n} × ${n}`)));
    const diag = h('input', { type: 'checkbox', checked: s.diag });
    const back = h('input', { type: 'checkbox', checked: s.back });
    const showSol = h('input', { type: 'checkbox' });
    const sheet = h('div', { class: 'print-sheet' });
    const msg = h('p', { class: 'small', style: { color: 'var(--danger)' } });
    let data = null;

    const persist = () => saved.set({ title: title.value, words: words.value, size: Number(size.value), diag: diag.checked, back: back.checked });
    function gen() {
      persist();
      const list = lines(words.value);
      const longest = Math.max(0, ...list.map((w) => prep(w).length));
      const auto = Math.max(10, longest + 2, Math.ceil(Math.sqrt(list.reduce((n, w) => n + prep(w).length, 0) * 2.2)));
      const n = Number(size.value) || Math.min(20, auto);
      msg.textContent = '';
      if (!list.length) { data = null; draw(); return; }
      if (longest > n) { msg.textContent = `Das längste Wort hat ${longest} Buchstaben und passt nicht in ${n} × ${n}.`; }
      data = buildGrid(list, Math.max(n, longest), { diag: diag.checked, back: back.checked });
      if (data?.failed.length) msg.textContent = `Nicht untergebracht: ${data.failed.join(', ')}. Größeres Gitter wählen.`;
      draw();
    }
    function gridHtml(withSol, cell = 34) {
      return `<table style="border-collapse:collapse;margin:0 auto;font-family:Outfit,sans-serif">${data.grid.map((row, r) => `<tr>${row.map((ch, c) => `<td style="width:${cell}px;height:${cell}px;text-align:center;font-size:${cell * 0.55}px;font-weight:600;border:1px solid #cfc8b8;${withSol && data.sol[r][c] ? 'background:#cfe3d6;color:#1d4d37' : ''}">${ch}</td>`).join('')}</tr>`).join('')}</table>`;
    }
    function wordsHtml() {
      return `<div style="columns:3;margin-top:18px;font-size:15px">${data.placed.map((p) => `<div>☐ ${esc(lines(words.value).find((w) => prep(w) === p.w) || p.w)}</div>`).join('')}</div>`;
    }
    function draw() {
      if (!data) { sheet.replaceChildren(h('div', { class: 'empty' }, 'Wörter eintragen, eins pro Zeile.')); return; }
      const cell = Math.max(22, Math.min(40, Math.floor(560 / data.grid.length)));
      sheet.innerHTML = `<h2 style="font-size:26px;margin-bottom:16px">${esc(title.value || 'Wortsuchrätsel')}</h2>${gridHtml(showSol.checked, cell)}${wordsHtml()}`;
    }
    function print() {
      if (!data) return;
      const cell = Math.min(36, Math.floor(620 / data.grid.length));
      const t = esc(title.value || 'Wortsuchrätsel');
      printHtml(t, `<div class="name"><span>Name:</span><span>Datum:</span></div><h1>${t}</h1><p class="sub">Finde alle Wörter im Gitter.${diag.checked ? ' Sie können auch schräg stehen.' : ''}${back.checked ? ' Manche stehen rückwärts.' : ''}</p>${gridHtml(false, cell)}${wordsHtml()}
        <div class="page-break"></div><h1>${t}: Lösung</h1>${gridHtml(true, cell)}`);
    }
    [title, words].forEach((el) => el.addEventListener('input', () => { clearTimeout(gen.t); gen.t = setTimeout(gen, 400); }));
    [size, diag, back].forEach((el) => el.addEventListener('change', gen));
    showSol.addEventListener('change', draw);

    root.append(h('div', { class: 'tool-layout' },
      h('div', { class: 'panel stack' },
        h('h2', null, 'Wortsuchrätsel'),
        h('div', { class: 'field' }, h('label', { for: 'wt' }, 'Überschrift'), title),
        h('div', { class: 'field' }, h('label', { for: 'ww' }, 'Wörter'), words, h('span', { class: 'hint' }, 'Eins pro Zeile. Leerzeichen und Bindestriche fallen weg.')),
        h('div', { class: 'field' }, h('label', { for: 'wsz' }, 'Größe'), size),
        h('label', { class: 'check' }, diag, 'Auch schräg'),
        h('label', { class: 'check' }, back, 'Auch rückwärts'),
        msg,
        h('div', { class: 'row' },
          h('button', { class: 'btn', onclick: gen }, icon('shuffle'), 'Neu mischen'),
          h('button', { class: 'btn primary', onclick: print }, icon('print'), 'Drucken')),
        h('label', { class: 'check' }, showSol, 'Lösung in der Vorschau')),
      sheet));
    gen();
  },
};
