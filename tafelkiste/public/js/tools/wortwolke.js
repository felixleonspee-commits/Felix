import { h, store } from '../lib.js';
import { liveTool, studentBase } from '../live.js';

const saved = store('wortwolke', { question: '', maxPerPerson: 3 });
const COLORS = ['var(--ink)', 'var(--accent)', 'var(--ochre)', 'var(--ink-2)', 'var(--accent-2)'];

// Gleiche Wörter zusammenfassen: Groß/Klein und Leerzeichen egal.
const norm = (w) => w.toLowerCase().replace(/\s+/g, ' ').trim();

export function countWords(entries) {
  const map = new Map();
  for (const e of entries) {
    const k = norm(e.data.word);
    const cur = map.get(k) || { word: e.data.word.trim(), n: 0, ids: [] };
    cur.n++; cur.ids.push(e.id);
    map.set(k, cur);
  }
  return [...map.values()].sort((a, b) => b.n - a.n);
}

// Einfache Spiralanordnung: größte Wörter zuerst in die Mitte.
function layout(words, W, H) {
  const placed = [];
  const max = words[0]?.n || 1;
  const ctx = document.createElement('canvas').getContext('2d');
  const out = [];
  words.slice(0, 80).forEach((w, i) => {
    const size = Math.round(18 + (Math.sqrt(w.n / max)) * Math.min(80, W / 9));
    ctx.font = `600 ${size}px Outfit, sans-serif`;
    const tw = ctx.measureText(w.word).width + 14;
    const th = size * 1.05;
    for (let t = 0; t < 2400; t += 1) {
      const a = t * 0.35;
      const r = 3 * Math.sqrt(t) * 3;
      const x = W / 2 + r * Math.cos(a) * 1.5 - tw / 2;
      const y = H / 2 + r * Math.sin(a) - th / 2;
      if (x < 0 || y < 0 || x + tw > W || y + th > H) continue;
      if (placed.some((p) => x < p.x + p.w && x + tw > p.x && y < p.y + p.h && y + th > p.y)) continue;
      placed.push({ x, y, w: tw, h: th });
      out.push({ ...w, x, y, size, color: COLORS[i % COLORS.length] });
      break;
    }
  });
  return out;
}

export default {
  mount(root) {
    let moderate = false;
    return liveTool(root, {
      type: 'wortwolke',
      icon: 'wortwolke',
      setup(form) {
        const s = saved.get();
        const q = h('textarea', { class: 'input', id: 'wq', rows: 2, maxlength: 200, placeholder: 'Was fällt dir zum Thema Wasser ein?', value: s.question, style: { minHeight: '80px' } });
        const n = h('input', { class: 'input', id: 'wn', type: 'number', min: 1, max: 10, value: s.maxPerPerson });
        form.append(h('h2', null, 'Wortwolke einrichten'),
          h('div', { class: 'field' }, h('label', { for: 'wq' }, 'Frage oder Impuls'), q),
          h('div', { class: 'field' }, h('label', { for: 'wn' }, 'Begriffe pro Person'), n, h('span', { class: 'hint' }, 'Höchstens zehn.')));
        return () => {
          const cfg = { question: q.value.trim(), maxPerPerson: Math.min(10, Math.max(1, Number(n.value) || 3)) };
          if (!cfg.question) throw new Error('Bitte einen Impuls eingeben.');
          saved.set(cfg);
          return cfg;
        };
      },
      sidePanel(ctrl) {
        const btn = h('label', { class: 'check' }, h('input', { type: 'checkbox', onchange: (e) => { moderate = e.target.checked; ctrl.rerender(); } }), 'Begriffe zum Entfernen antippen');
        return h('div', { class: 'panel' }, h('h2', null, 'Moderieren'), btn, h('p', { class: 'small muted', style: { marginTop: '8px' } }, 'Unpassende Wörter verschwinden damit für alle.'));
      },
      render(st, el, ctrl) {
        const words = countWords(st.entries);
        const cloud = h('div', { style: { position: 'relative', flex: '1', minHeight: '380px' } });
        el.replaceChildren(h('h2', { class: 'stage-title' }, st.config.question), cloud,
          h('div', { class: 'stat-row', style: { paddingTop: '14px' } }, h('span', null, h('b', null, words.length), ' verschiedene Begriffe'), h('span', null, h('b', null, st.entries.length), ' insgesamt')));
        if (!words.length) {
          cloud.append(h('div', { class: 'waiting' }, h('div', { class: 'dots' }, h('i'), h('i'), h('i')), h('p', null, 'Warte auf die ersten Begriffe')));
          return;
        }
        requestAnimationFrame(() => {
          const W = cloud.clientWidth; const H = Math.max(cloud.clientHeight, 380);
          for (const w of layout(words, W, H)) {
            const span = h('span', {
              title: `${w.n}×`,
              style: { position: 'absolute', left: w.x + 'px', top: w.y + 'px', fontSize: w.size + 'px', fontWeight: '600', color: w.color, lineHeight: '1', whiteSpace: 'nowrap', padding: '0 7px', cursor: moderate ? 'pointer' : 'default', animation: 'rise .6s var(--ease) both', textDecoration: moderate ? 'line-through dotted' : 'none' },
            }, w.word);
            if (moderate) span.onclick = () => w.ids.forEach((id) => ctrl.admin('remove', { id }));
            cloud.append(span);
          }
        });
      },
    });
  },

  student(root, room, code) {
    const base = studentBase(root, room, code, 'Wortwolke');
    const max = room.config.maxPerPerson;
    let sent = 0;
    const mine = [];
    function draw() {
      const inp = h('input', { class: 'input', maxlength: 40, placeholder: 'Dein Begriff', 'aria-label': 'Dein Begriff', style: { fontSize: '20px', minHeight: '58px' }, autocomplete: 'off' });
      const btn = h('button', { class: 'btn primary big', type: 'submit', style: { width: '100%' } }, 'Abschicken');
      const form = h('form', { class: 'stack', onsubmit: async (e) => {
        e.preventDefault();
        const word = inp.value.trim();
        if (!word) return;
        if (await base.submit({ word }, btn)) { sent++; mine.push(word); sent >= max ? finish() : draw(); }
      } }, inp, btn);
      base.body.replaceChildren(
        h('p', { class: 'q' }, room.config.question),
        h('p', { class: 'muted small', style: { margin: '-12px 0 14px' } }, `Noch ${max - sent} von ${max} Begriffen`),
        form,
        mine.length ? h('div', { class: 'chips', style: { marginTop: '18px' } }, mine.map((m) => h('span', { class: 'chip' }, m))) : null);
      setTimeout(() => inp.focus(), 30);
    }
    function finish() {
      base.done('Alle deine Begriffe sind in der Wolke.');
      base.body.firstChild.append(h('div', { class: 'chips', style: { justifyContent: 'center', marginTop: '16px' } }, mine.map((m) => h('span', { class: 'chip' }, m))));
    }
    draw();
    return base.cleanup;
  },
};
