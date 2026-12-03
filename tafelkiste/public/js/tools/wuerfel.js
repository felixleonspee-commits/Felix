import { h, store, rand, beep } from '../lib.js';
import { makeStage } from '../live.js';

const saved = store('wuerfel', { count: 2, min: 1, max: 100 });
const PIPS = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[26, 26], [50, 50], [74, 74]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]], 6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]] };
const die = (n) => `<svg viewBox="0 0 100 100"><rect x="4" y="4" width="92" height="92" rx="20" fill="#fffdf8" stroke="#dcd5c5" stroke-width="2"/>${PIPS[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#1d2320"/>`).join('')}</svg>`;

export default {
  mount(root) {
    const s = saved.get();
    let mode = 'wuerfel';
    let count = s.count;
    const history = [];
    const { stage, content } = makeStage({ board: true });
    const area = h('div', { style: { flex: '1', display: 'grid', placeItems: 'center', minHeight: '360px' } });
    const sum = h('div', { class: 'mono', style: { textAlign: 'center', fontSize: '24px', opacity: '.75', minHeight: '1.4em' } });
    const go = h('button', { class: 'btn primary big', onclick: () => roll() }, 'Los');
    const hist = h('div', { class: 'mono small', style: { textAlign: 'center', opacity: '.55', marginTop: '10px', minHeight: '1.4em' } });
    content.append(area, sum, h('div', { class: 'row', style: { justifyContent: 'center', marginTop: '14px' } }, go), hist);

    const minI = h('input', { class: 'input mono', type: 'number', value: s.min });
    const maxI = h('input', { class: 'input mono', type: 'number', value: s.max });
    const persist = () => saved.set({ count, min: Number(minI.value), max: Number(maxI.value) });
    minI.oninput = persist; maxI.oninput = persist;

    function roll() {
      go.disabled = true;
      let ticks = 0;
      const final = () => {
        if (mode === 'wuerfel') return Array.from({ length: count }, () => 1 + rand(6));
        if (mode === 'muenze') return [rand(2)];
        const a = Math.round(Number(minI.value)); const b = Math.round(Number(maxI.value));
        const lo = Math.min(a, b); const hi = Math.max(a, b);
        return [lo + rand(hi - lo + 1)];
      };
      const tick = () => {
        const vals = final();
        paint(vals, ticks < 9);
        beep({ freq: 300 + rand(300), dur: 0.03, vol: 0.06, type: 'square' });
        if (++ticks < 10) setTimeout(tick, 50 + ticks * 12);
        else {
          go.disabled = false;
          const label = mode === 'wuerfel' ? vals.join(' + ') + (vals.length > 1 ? ` = ${vals.reduce((a, b) => a + b, 0)}` : '') : mode === 'muenze' ? (vals[0] ? 'Kopf' : 'Zahl') : String(vals[0]);
          history.unshift(label);
          hist.textContent = history.slice(1, 6).length ? 'Vorher: ' + history.slice(1, 6).join('  ·  ') : '';
        }
      };
      tick();
    }
    function paint(vals, moving) {
      const tilt = () => (moving ? `rotate(${rand(40) - 20}deg) scale(.94)` : 'none');
      if (mode === 'wuerfel') {
        area.replaceChildren(h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '22px', justifyContent: 'center' } },
          vals.map((v) => h('div', { style: { width: 'clamp(90px, 16vh, 160px)', transform: tilt(), transition: 'transform .08s' }, html: die(v) }))));
        sum.textContent = vals.length > 1 && !moving ? `Summe ${vals.reduce((a, b) => a + b, 0)}` : '';
      } else if (mode === 'muenze') {
        area.replaceChildren(h('div', { style: { width: 'clamp(160px, 30vh, 260px)', aspectRatio: '1', borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #f1d48a, #c49a3a)', display: 'grid', placeItems: 'center', fontSize: 'clamp(34px, 6vh, 56px)', fontWeight: 700, color: '#5a4310', transform: moving ? `scaleX(${Math.random().toFixed(2)})` : 'none', boxShadow: 'inset 0 -8px 0 rgba(0,0,0,.15)' } }, vals[0] ? 'Kopf' : 'Zahl'));
        sum.textContent = '';
      } else {
        area.replaceChildren(h('div', { class: 'mono', style: { fontSize: 'clamp(80px, 22vh, 220px)', fontWeight: 600, opacity: moving ? '.5' : '1' } }, vals[0]));
        sum.textContent = moving ? '' : `zwischen ${Math.min(minI.value, maxI.value)} und ${Math.max(minI.value, maxI.value)}`;
      }
    }

    const countBox = h('div', { class: 'row' });
    const paintCount = () => countBox.replaceChildren(...[1, 2, 3, 4, 5, 6].map((n) => h('button', { class: 'btn sm', style: count === n ? { background: 'var(--ink)', color: 'var(--paper)' } : null, onclick: () => { count = n; persist(); paintCount(); paint(Array(n).fill(6), false); } }, n)));
    paintCount();
    const rangeBox = h('div', { style: { display: 'none', gridTemplateColumns: '1fr 1fr', gap: '10px' } },
      h('div', { class: 'field' }, h('span', { class: 'label' }, 'Von'), minI), h('div', { class: 'field' }, h('span', { class: 'label' }, 'Bis'), maxI));
    const modeBox = h('div', { style: { display: 'grid', gap: '8px' } });
    const paintMode = () => modeBox.replaceChildren(...[['wuerfel', 'Würfel'], ['muenze', 'Münze'], ['zahl', 'Zufallszahl']].map(([m, n]) =>
      h('button', { class: 'btn' + (mode === m ? ' primary' : ''), onclick: () => { mode = m; paintMode(); countWrap.style.display = m === 'wuerfel' ? 'grid' : 'none'; rangeBox.style.display = m === 'zahl' ? 'grid' : 'none'; history.length = 0; hist.textContent = ''; paint(m === 'wuerfel' ? Array(count).fill(6) : m === 'muenze' ? [1] : ['?'], false); } }, n)));
    paintMode();
    const countWrap = h('div', { class: 'field' }, h('span', { class: 'label' }, 'Anzahl Würfel'), countBox);

    root.append(h('div', { class: 'tool-layout' }, h('div', { class: 'panel stack' }, h('h2', null, 'Zufall'), modeBox, countWrap, rangeBox, h('p', { class: 'small muted' }, 'Leertaste würfelt.')), stage));
    paint(Array(count).fill(6), false);
    const key = (e) => { if (e.code === 'Space' && !['INPUT', 'BUTTON', 'TEXTAREA'].includes(e.target.tagName)) { e.preventDefault(); if (!go.disabled) roll(); } };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  },
};
