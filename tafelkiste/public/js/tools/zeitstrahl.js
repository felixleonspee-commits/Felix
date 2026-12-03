import { h, store } from '../lib.js';
import { liveTool, studentBase } from '../live.js';

const saved = store('zeitstrahl', { topic: '', from: 1900, to: 2000 });
const fmt = (y) => (y < 0 ? `${-y} v. Chr.` : String(y));

export default {
  mount(root) {
    return liveTool(root, {
      type: 'zeitstrahl',
      icon: 'zeitstrahl',
      setup(form) {
        const s = saved.get();
        const t = h('input', { class: 'input', id: 'zt', maxlength: 200, placeholder: 'Die Weimarer Republik', value: s.topic });
        const from = h('input', { class: 'input', id: 'zf', type: 'number', value: s.from });
        const to = h('input', { class: 'input', id: 'zto', type: 'number', value: s.to });
        form.append(h('h2', null, 'Zeitstrahl einrichten'),
          h('div', { class: 'field' }, h('label', { for: 'zt' }, 'Thema'), t),
          h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' } },
            h('div', { class: 'field' }, h('label', { for: 'zf' }, 'Von'), from),
            h('div', { class: 'field' }, h('label', { for: 'zto' }, 'Bis'), to)),
          h('p', { class: 'hint small muted' }, 'Jahre vor Christus als negative Zahl, also -50 für 50 v. Chr.'));
        return () => {
          const cfg = { topic: t.value.trim(), from: Math.round(Number(from.value)), to: Math.round(Number(to.value)) };
          if (!cfg.topic) throw new Error('Bitte ein Thema eingeben.');
          if (!(cfg.to > cfg.from)) throw new Error('„Bis“ muss nach „Von“ liegen.');
          saved.set(cfg);
          return cfg;
        };
      },
      render(st, el, ctrl) {
        const { from, to, topic } = st.config;
        const span = to - from;
        const events = st.entries.map((e) => ({ ...e.data, id: e.id })).sort((a, b) => a.year - b.year);
        const wrap = h('div', { style: { position: 'relative', flex: '1', minHeight: '420px', margin: '0 10px' } });
        const axisY = 50;
        wrap.append(h('div', { style: { position: 'absolute', left: '0', right: '0', top: axisY + '%', height: '4px', background: 'var(--ink)', borderRadius: '4px' } }));
        // Skala mit etwa sechs Strichen
        const step = niceStep(span / 6);
        for (let y = Math.ceil(from / step) * step; y <= to; y += step) {
          const x = ((y - from) / span) * 100;
          wrap.append(h('div', { class: 'mono small', style: { position: 'absolute', left: x + '%', top: `calc(${axisY}% + 10px)`, transform: 'translateX(-50%)', color: 'var(--muted)' } }, fmt(y)),
            h('div', { style: { position: 'absolute', left: x + '%', top: `calc(${axisY}% - 6px)`, width: '2px', height: '16px', background: 'var(--ink)' } }));
        }
        // Ereignisse abwechselnd oben und unten, bei Nähe weiter nach außen
        const lanes = { up: [], down: [] };
        const minGap = (215 / Math.max(300, el.clientWidth - 20)) * 100;
        events.forEach((ev, i) => {
          const x = Math.min(100, Math.max(0, ((ev.year - from) / span) * 100));
          const side = i % 2 ? 'down' : 'up';
          let lane = 0;
          while (lanes[side].some((p) => p.lane === lane && Math.abs(p.x - x) < minGap)) lane++;
          lanes[side].push({ x, lane });
          const offset = 34 + lane * 70;
          const card = h('div', {
            style: { position: 'absolute', left: x + '%', [side === 'up' ? 'bottom' : 'top']: `calc(${side === 'up' ? 100 - axisY : axisY}% + ${offset}px)`, transform: 'translateX(-50%)', background: 'var(--card)', border: '1px solid var(--line)', borderRadius: '12px', padding: '6px 10px', maxWidth: '190px', fontSize: '15px', lineHeight: '1.25', boxShadow: 'var(--shadow)', animation: 'rise .5s var(--ease) both', cursor: 'pointer' },
            title: 'Antippen zum Entfernen',
            onclick: () => { if (confirm(`„${ev.text}“ entfernen?`)) ctrl.admin('remove', { id: ev.id }); },
          }, h('b', { class: 'mono', style: { color: 'var(--accent)', display: 'block' } }, fmt(ev.year)), ev.text);
          const stem = h('div', { style: { position: 'absolute', left: `calc(${x}% - 1px)`, width: '2px', background: 'var(--accent-2)', opacity: '.5', [side === 'up' ? 'bottom' : 'top']: `${side === 'up' ? 100 - axisY : axisY}%`, height: offset + 'px' } });
          const dot = h('div', { style: { position: 'absolute', left: `calc(${x}% - 7px)`, top: `calc(${axisY}% - 5px)`, width: '14px', height: '14px', borderRadius: '50%', background: 'var(--accent)', border: '3px solid var(--card)' } });
          wrap.append(stem, dot, card);
        });
        el.replaceChildren(h('h2', { class: 'stage-title' }, topic), wrap,
          h('div', { class: 'stat-row', style: { paddingTop: '10px' } }, h('span', null, h('b', null, events.length), ' Ereignisse'), h('span', null, 'Karte antippen, um sie zu entfernen')));
      },
    });
  },

  student(root, room, code) {
    const base = studentBase(root, room, code, 'Zeitstrahl');
    const { topic, from, to } = room.config;
    let count = 0;
    function draw() {
      const err = h('p', { class: 'small', style: { color: 'var(--danger)' } });
      const year = h('input', { class: 'input mono', id: 'sy', type: 'number', inputmode: 'numeric', placeholder: String(Math.round((from + to) / 2)), style: { fontSize: '22px' } });
      const text = h('input', { class: 'input', id: 'st', maxlength: 80, placeholder: 'Was ist passiert?' });
      const btn = h('button', { class: 'btn primary big', style: { width: '100%' } }, 'Eintragen');
      base.body.replaceChildren(
        h('p', { class: 'q' }, topic),
        h('p', { class: 'muted small', style: { margin: '-12px 0 16px' } }, `Zeitraum ${fmt(from)} bis ${fmt(to)}. Bis zu fünf Ereignisse.`),
        h('form', { class: 'stack', onsubmit: async (e) => {
          e.preventDefault();
          const y = Math.round(Number(year.value));
          if (year.value === '' || !Number.isFinite(y)) { err.textContent = 'Bitte ein Jahr eintragen.'; return; }
          if (y < from || y > to) { err.textContent = `Das Jahr liegt außerhalb von ${fmt(from)} bis ${fmt(to)}.`; return; }
          if (!text.value.trim()) { err.textContent = 'Bitte kurz beschreiben, was passiert ist.'; return; }
          if (await base.submit({ year: y, text: text.value.trim() }, btn)) {
            count++;
            base.done(count < 5 ? 'Dein Ereignis steht auf dem Zeitstrahl.' : 'Du hast alle fünf Ereignisse eingetragen.', count < 5 ? 'Noch eins eintragen' : null, count < 5 ? draw : null);
          }
        } },
        h('div', { class: 'field' }, h('label', { for: 'sy' }, 'Jahr'), year),
        h('div', { class: 'field' }, h('label', { for: 'st' }, 'Ereignis'), text),
        err, btn));
    }
    draw();
    return base.cleanup;
  },
};

function niceStep(raw) {
  const p = Math.pow(10, Math.floor(Math.log10(Math.max(raw, 1))));
  for (const m of [1, 2, 5, 10]) if (m * p >= raw) return m * p;
  return 10 * p;
}
