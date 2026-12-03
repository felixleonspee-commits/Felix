import { h, store, shuffle, lines, printHtml, esc, toast } from '../lib.js';
import { icon } from '../icons.js';

const PRESETS = {
  reihen: { name: 'Zweiertische in Reihen', rows: 5, cols: 8, pattern: (r, c) => c % 3 !== 2 },
  u: { name: 'U-Form', rows: 6, cols: 9, pattern: (r, c, R, C) => c === 0 || c === C - 1 || r === R - 1 },
  gruppen: { name: 'Gruppentische', rows: 5, cols: 8, pattern: (r, c) => r % 3 !== 2 && c % 3 !== 2 },
  einzel: { name: 'Einzeltische', rows: 5, cols: 7, pattern: (r, c) => c % 2 === 0 },
};
function makeCells(key) {
  const p = PRESETS[key];
  return Array.from({ length: p.rows * p.cols }, (_, i) => p.pattern(Math.floor(i / p.cols), i % p.cols, p.rows, p.cols));
}

const saved = store('sitzplan', {
  title: 'Klasse 7b', names: 'Aylin\nBen\nCarla\nDeniz\nEmil\nFatma\nGreta\nHamid\nIda\nJonas\nKaan\nLea\nMila\nNoah\nOskar\nPia\nQuentin\nRosa\nSami\nTilda\nUmut\nVera',
  rows: 5, cols: 8, cells: makeCells('reihen'), seats: [], flipped: false,
});

export default {
  mount(root) {
    const s = saved.get();
    let { rows, cols, cells, seats, flipped } = s;
    if (cells.length !== rows * cols) cells = Array(rows * cols).fill(true);
    let editMode = false;
    let picked = null;
    const title = h('input', { class: 'input', value: s.title, maxlength: 60, 'aria-label': 'Titel' });
    const names = h('textarea', { class: 'input', value: s.names, style: { minHeight: '200px' }, 'aria-label': 'Namen' });
    const info = h('p', { class: 'small muted' });
    const board = h('div', { class: 'print-sheet', style: { overflowX: 'auto' } });

    const persist = () => saved.set({ title: title.value, names: names.value, rows, cols, cells, seats, flipped });
    title.oninput = () => { persist(); draw(); };
    names.oninput = () => { persist(); updInfo(); };
    const seatCount = () => cells.filter(Boolean).length;
    const updInfo = () => { const n = lines(names.value).length; const p = seatCount(); info.textContent = `${n} Namen, ${p} Plätze${n > p ? `. Es fehlen ${n - p} Plätze.` : '.'}`; };

    function distribute() {
      const list = shuffle(lines(names.value));
      seats = cells.map(() => '');
      const idx = cells.map((c, i) => (c ? i : -1)).filter((i) => i >= 0);
      list.forEach((n, k) => { if (k < idx.length) seats[idx[k]] = n; });
      if (list.length > idx.length) toast(`${list.length - idx.length} Namen haben keinen Platz bekommen.`);
      picked = null; persist(); draw();
    }
    function resize(dr, dc) {
      const nr = Math.max(2, Math.min(10, rows + dr)); const nc = Math.max(2, Math.min(12, cols + dc));
      const nCells = []; const nSeats = [];
      for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
        const inside = r < rows && c < cols;
        nCells.push(inside ? cells[r * cols + c] : false);
        nSeats.push(inside ? seats[r * cols + c] || '' : '');
      }
      rows = nr; cols = nc; cells = nCells; seats = nSeats; persist(); draw();
    }

    function cellClick(i) {
      if (editMode) { cells[i] = !cells[i]; if (!cells[i]) seats[i] = ''; persist(); draw(); return; }
      if (!cells[i]) return;
      if (picked == null) { picked = i; draw(); return; }
      [seats[picked], seats[i]] = [seats[i] || '', seats[picked] || ''];
      picked = null; persist(); draw();
    }

    function draw() {
      updInfo();
      const order = [...Array(rows * cols).keys()];
      if (flipped) order.reverse();
      const grid = h('div', { style: { display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(70px, 1fr))`, gap: '8px', minWidth: cols * 78 + 'px' } },
        order.map((i) => {
          const on = cells[i];
          const name = seats[i];
          return h('button', {
            type: 'button',
            'aria-label': on ? (name || 'freier Platz') : 'kein Tisch',
            onclick: () => cellClick(i),
            style: {
              height: '62px', borderRadius: '10px', fontWeight: 600, fontSize: '15px', lineHeight: '1.15', padding: '4px', cursor: 'pointer',
              border: on ? '1.5px solid #a99f88' : editMode ? '1.5px dashed #d0c8b6' : '1px solid transparent',
              background: !on ? 'transparent' : picked === i ? 'var(--accent)' : name ? '#f3ead7' : '#faf6ec',
              color: picked === i ? '#fff' : 'var(--ink)', boxShadow: on ? '0 2px 0 rgba(0,0,0,.08)' : 'none', overflow: 'hidden',
            },
          }, on ? name || h('span', { class: 'muted small' }, 'frei') : '');
        }));
      const desk = h('div', { style: { margin: flipped ? '0 auto 18px' : '18px auto 0', width: '200px', padding: '10px', textAlign: 'center', borderRadius: '10px', background: 'var(--board)', color: 'var(--board-ink)', fontWeight: 600 } }, 'Tafel / Pult');
      board.replaceChildren(
        h('h2', { style: { fontSize: '24px', marginBottom: '14px' } }, title.value || 'Sitzplan'),
        flipped ? desk : null, grid, flipped ? null : desk,
        h('p', { class: 'small muted no-print', style: { marginTop: '14px' } }, editMode ? 'Tische antippen, um sie hinzuzufügen oder zu entfernen.' : 'Zwei Plätze nacheinander antippen tauscht die Namen.'));
    }

    function print() {
      const order = [...Array(rows * cols).keys()];
      if (flipped) order.reverse();
      const desk = '<div style="margin:14px auto;width:200px;padding:8px;text-align:center;border-radius:8px;background:#22302a;color:#fff;font-weight:600">Tafel / Pult</div>';
      const grid = `<div style="display:grid;grid-template-columns:repeat(${cols},1fr);gap:6px">${order.map((i) => (cells[i] ? `<div style="height:52px;border:1.5px solid #888;border-radius:8px;display:grid;place-items:center;text-align:center;font-weight:600;font-size:13px;padding:2px">${esc(seats[i] || '')}</div>` : '<div></div>')).join('')}</div>`;
      printHtml(title.value || 'Sitzplan', `<h1>${esc(title.value || 'Sitzplan')}</h1><p class="sub">Stand: ${new Date().toLocaleDateString('de-DE')}</p>${flipped ? desk + grid : grid + desk}`, '@page { size: landscape; }');
    }

    const presetSel = h('select', { class: 'input', 'aria-label': 'Vorlage', onchange: (e) => {
      if (!e.target.value) return;
      const p = PRESETS[e.target.value];
      rows = p.rows; cols = p.cols; cells = makeCells(e.target.value); seats = cells.map(() => ''); persist(); draw(); e.target.value = '';
    } }, h('option', { value: '' }, 'Vorlage wählen …'), Object.entries(PRESETS).map(([k, p]) => h('option', { value: k }, p.name)));
    const editBtn = h('button', { class: 'btn sm', onclick: () => { editMode = !editMode; picked = null; editBtn.lastChild.textContent = editMode ? 'Fertig' : 'Tische bearbeiten'; draw(); } }, icon('edit'), h('span', null, 'Tische bearbeiten'));

    root.append(h('div', { class: 'tool-layout' },
      h('div', null,
        h('div', { class: 'panel stack' },
          h('h2', null, 'Klasse'),
          h('div', { class: 'field' }, h('span', { class: 'label' }, 'Titel'), title),
          h('div', { class: 'field' }, h('span', { class: 'label' }, 'Namen'), names, info),
          h('div', { class: 'row' },
            h('button', { class: 'btn primary', onclick: distribute }, icon('shuffle'), 'Zufällig verteilen'),
            h('button', { class: 'btn', onclick: print }, icon('print'), 'Drucken'))),
        h('div', { class: 'panel stack' },
          h('h2', null, 'Raum'),
          presetSel,
          h('div', { class: 'row' },
            h('span', { class: 'small' }, 'Reihen'), h('button', { class: 'btn sm icon', 'aria-label': 'Reihe weniger', onclick: () => resize(-1, 0) }, '−'), h('button', { class: 'btn sm icon', 'aria-label': 'Reihe mehr', onclick: () => resize(1, 0) }, '+'),
            h('span', { class: 'small', style: { marginLeft: '8px' } }, 'Spalten'), h('button', { class: 'btn sm icon', 'aria-label': 'Spalte weniger', onclick: () => resize(0, -1) }, '−'), h('button', { class: 'btn sm icon', 'aria-label': 'Spalte mehr', onclick: () => resize(0, 1) }, '+')),
          h('div', { class: 'row' }, editBtn,
            h('button', { class: 'btn sm', onclick: () => { flipped = !flipped; persist(); draw(); } }, icon('rotate'), 'Drehen'),
            h('button', { class: 'btn sm ghost', onclick: () => { seats = cells.map(() => ''); persist(); draw(); } }, icon('trash'), 'Namen leeren')))),
      board));
    draw();
  },
};
