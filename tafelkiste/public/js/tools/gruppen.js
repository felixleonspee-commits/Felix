import { h, store, shuffle, lines, printHtml, esc } from '../lib.js';
import { makeStage } from '../live.js';
import { icon } from '../icons.js';

const saved = store('gruppen', { names: 'Aylin\nBen\nCarla\nDeniz\nEmil\nFatma\nGreta\nHamid\nIda\nJonas\nKaan\nLea\nMila\nNoah\nOskar\nPia\nRosa\nSami\nTilda\nUmut', mode: 'anzahl', n: 5 });
const TINTS = ['#dbe9e0', '#f1e3c8', '#e3e0f0', '#f3dcd3', '#dfe7ef', '#e8ecd5', '#efe0e8', '#e0ece9'];

export function makeGroups(list, mode, n) {
  const k = mode === 'anzahl' ? Math.max(1, Math.min(n, list.length)) : Math.max(1, Math.ceil(list.length / Math.max(1, n)));
  const groups = Array.from({ length: k }, () => []);
  shuffle(list).forEach((name, i) => groups[i % k].push(name));
  return groups;
}

export default {
  mount(root) {
    const s = saved.get();
    let mode = s.mode;
    let groups = [];
    const names = h('textarea', { class: 'input', value: s.names, style: { minHeight: '240px' }, 'aria-label': 'Namen' });
    const n = h('input', { class: 'input mono', type: 'number', min: 1, max: 30, value: s.n, 'aria-label': 'Zahl' });
    const absent = h('div', { class: 'chips' });
    const off = new Set();
    const { stage, content } = makeStage();
    const persist = () => saved.set({ names: names.value, mode, n: Number(n.value) || 4 });
    names.oninput = () => { persist(); drawAbsent(); };
    n.oninput = persist;

    function drawAbsent() {
      absent.replaceChildren(...lines(names.value).map((nm) => h('button', { class: 'chip', style: { border: 0, cursor: 'pointer', textDecoration: off.has(nm) ? 'line-through' : 'none', opacity: off.has(nm) ? '.45' : '1' }, onclick: () => { off.has(nm) ? off.delete(nm) : off.add(nm); drawAbsent(); } }, nm)));
    }
    function make() {
      const list = lines(names.value).filter((x) => !off.has(x));
      groups = list.length ? makeGroups(list, mode, Number(n.value) || 4) : [];
      draw();
    }
    function draw() {
      if (!groups.length) { content.replaceChildren(h('div', { class: 'waiting' }, icon('gruppen'), h('p', null, 'Namen eintragen und auf „Gruppen bilden“ tippen.'))); return; }
      content.replaceChildren(h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: '14px', marginTop: '30px' } },
        groups.map((g, i) => h('div', { style: { background: TINTS[i % TINTS.length], borderRadius: '18px', padding: '16px 18px', animation: 'rise .5s var(--ease) both', animationDelay: i * 60 + 'ms' } },
          h('div', { style: { fontWeight: 700, marginBottom: '8px', display: 'flex', justifyContent: 'space-between' } }, `Gruppe ${i + 1}`, h('span', { class: 'mono small muted' }, g.length)),
          g.map((nm) => h('div', { style: { fontSize: '19px', padding: '2px 0' } }, nm))))));
    }
    const modeBox = h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' } });
    const paintMode = () => modeBox.replaceChildren(...[['anzahl', 'Anzahl Gruppen'], ['groesse', 'Personen pro Gruppe']].map(([m, t]) =>
      h('button', { class: 'btn sm' + (mode === m ? ' primary' : ''), onclick: () => { mode = m; persist(); paintMode(); } }, t)));
    paintMode();
    drawAbsent();

    root.append(h('div', { class: 'tool-layout' },
      h('div', null,
        h('div', { class: 'panel stack' },
          h('h2', null, 'Gruppen bilden'),
          h('div', { class: 'field' }, h('span', { class: 'label' }, 'Namen'), names, h('span', { class: 'hint' }, 'Einer pro Zeile.')),
          modeBox, n,
          h('div', { class: 'row' },
            h('button', { class: 'btn primary', onclick: make }, icon('shuffle'), 'Gruppen bilden'),
            h('button', { class: 'btn', onclick: () => groups.length && printHtml('Gruppen', `<h1>Gruppen</h1><p class="sub">${new Date().toLocaleDateString('de-DE')}</p><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px">${groups.map((g, i) => `<div style="border:1.5px solid #999;border-radius:10px;padding:10px"><b>Gruppe ${i + 1}</b><br>${g.map(esc).join('<br>')}</div>`).join('')}</div>`) }, icon('print'), 'Drucken'))),
        h('div', { class: 'panel stack' }, h('h2', null, 'Wer fehlt heute?'), h('p', { class: 'small muted' }, 'Antippen, um jemanden auszulassen.'), absent)),
      stage));
    draw();
  },
};
