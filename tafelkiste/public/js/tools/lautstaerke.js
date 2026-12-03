import { h, store, micLevel, toast } from '../lib.js';
import { makeStage } from '../live.js';
import { icon } from '../icons.js';

const saved = store('lautstaerke', { limit: 60, sens: 1 });

export default {
  mount(root) {
    const s = saved.get();
    let stop = null;
    let smooth = 0;
    let over = 0;
    const { stage, content } = makeStage({ board: true });
    const face = h('div', { style: { width: 'min(46vh, 80%)', aspectRatio: '1', margin: '0 auto', transition: 'transform .2s' } });
    const label = h('div', { style: { textAlign: 'center', fontSize: 'clamp(28px, 5vh, 54px)', fontWeight: 700, marginTop: '10px', letterSpacing: '-0.02em' } }, 'Mikrofon aus');
    const meter = h('div', { style: { position: 'relative', height: '28px', borderRadius: '14px', background: 'rgba(255,255,255,.08)', overflow: 'hidden', marginTop: '26px' } });
    const fill = h('div', { style: { height: '100%', width: '0%', borderRadius: '14px', background: '#7fbf9c', transition: 'width .12s linear, background .3s' } });
    const mark = h('div', { style: { position: 'absolute', top: 0, bottom: 0, width: '3px', background: '#eef1e9' } });
    meter.append(fill, mark);
    const startBtn = h('button', { class: 'btn primary big', onclick: () => (stop ? off() : on()) }, icon('mic'), 'Mikrofon an');
    content.append(face, label, meter, h('div', { class: 'row', style: { justifyContent: 'center', marginTop: '22px' } }, startBtn));
    content.style.justifyContent = 'center';

    const limit = h('input', { type: 'range', min: 20, max: 95, value: s.limit, oninput: () => { persist(); paintMark(); } });
    const sens = h('input', { type: 'range', min: 0.5, max: 2, step: 0.1, value: s.sens, oninput: persist });
    function persist() { saved.set({ limit: Number(limit.value), sens: Number(sens.value) }); }
    const paintMark = () => { mark.style.left = limit.value + '%'; };
    paintMark();

    function drawFace(state) {
      const mouth = { ruhig: 'M35 66 Q50 76 65 66', okay: 'M36 68 H64', laut: 'M36 72 Q50 58 64 72' }[state];
      const col = { ruhig: '#7fbf9c', okay: '#e0c27a', laut: '#e08a6a' }[state];
      face.innerHTML = `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="${col}"/><circle cx="36" cy="42" r="5" fill="#22302a"/><circle cx="64" cy="42" r="5" fill="#22302a"/><path d="${mouth}" stroke="#22302a" stroke-width="5" fill="none" stroke-linecap="round"/></svg>`;
    }
    drawFace('ruhig');
    let lastState = '';

    async function on() {
      try {
        stop = await micLevel((lvl) => {
          const v = Math.min(100, lvl * Number(sens.value));
          smooth = smooth * 0.85 + v * 0.15;
          fill.style.width = smooth + '%';
          const lim = Number(limit.value);
          const st = smooth > lim ? 'laut' : smooth > lim * 0.75 ? 'okay' : 'ruhig';
          over = st === 'laut' ? over + 1 : 0;
          fill.style.background = { ruhig: '#7fbf9c', okay: '#e0c27a', laut: '#e08a6a' }[st];
          face.style.transform = st === 'laut' ? `scale(${1 + Math.min(0.08, over / 400)}) rotate(${Math.sin(over / 3) * 3}deg)` : 'none';
          if (st !== lastState) { lastState = st; drawFace(st); label.textContent = { ruhig: 'Schön ruhig', okay: 'Geht noch', laut: 'Zu laut' }[st]; }
        });
        startBtn.replaceChildren(icon('pause'), 'Mikrofon aus');
      } catch {
        toast('Kein Zugriff aufs Mikrofon. Bitte im Browser erlauben.');
      }
    }
    function off() { if (stop) stop(); stop = null; startBtn.replaceChildren(icon('mic'), 'Mikrofon an'); label.textContent = 'Mikrofon aus'; fill.style.width = '0%'; lastState = ''; drawFace('ruhig'); }

    root.append(h('div', { class: 'tool-layout' },
      h('div', { class: 'panel stack' },
        h('h2', null, 'Einstellungen'),
        h('div', { class: 'field' }, h('span', { class: 'label' }, 'Ab wann ist es zu laut?'), limit, h('span', { class: 'hint' }, 'Der helle Strich in der Anzeige.')),
        h('div', { class: 'field' }, h('span', { class: 'label' }, 'Empfindlichkeit'), sens, h('span', { class: 'hint' }, 'Höher, wenn das Mikrofon weit weg steht.')),
        h('p', { class: 'small muted' }, 'Das Mikrofon wird nur auf diesem Gerät ausgewertet. Es wird nichts aufgenommen oder gesendet.')),
      stage));
    return () => off();
  },
};
