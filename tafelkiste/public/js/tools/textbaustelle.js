import { h, store, shuffle } from '../lib.js';
import { liveTool, studentBase } from '../live.js';
import { icon } from '../icons.js';

const saved = store('textbaustelle', { title: '', text: '', mode: 'absatz' });

function split(text, mode) {
  const t = text.replace(/\r/g, '').trim();
  if (mode === 'zeile') return t.split('\n').map((s) => s.trim()).filter(Boolean);
  if (mode === 'satz') return (t.match(/[^.!?]+[.!?]+["“”»«]?|[^.!?]+$/g) || []).map((s) => s.trim()).filter(Boolean);
  return t.split(/\n\s*\n/).map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

export default {
  mount(root) {
    let reveal = false;
    return liveTool(root, {
      type: 'textbaustelle',
      icon: 'text',
      setup(form) {
        const s = saved.get();
        const title = h('input', { class: 'input', id: 'tt', maxlength: 120, placeholder: 'Vorgangsbeschreibung: Tee kochen', value: s.title });
        const text = h('textarea', { class: 'input', id: 'tx', placeholder: 'Text einfügen. Leerzeilen trennen die Abschnitte.', value: s.text, style: { minHeight: '200px' } });
        const mode = h('select', { class: 'input', id: 'tm', value: s.mode },
          h('option', { value: 'absatz' }, 'Absätze (Leerzeile dazwischen)'),
          h('option', { value: 'zeile' }, 'Jede Zeile ein Teil'),
          h('option', { value: 'satz' }, 'Jeder Satz ein Teil'));
        const preview = h('p', { class: 'small muted' });
        const upd = () => { const n = split(text.value, mode.value).length; preview.textContent = n ? `${n} Teile` : ''; };
        text.oninput = upd; mode.onchange = upd; upd();
        form.append(h('h2', null, 'Textbaustelle einrichten'),
          h('div', { class: 'field' }, h('label', { for: 'tt' }, 'Überschrift'), title),
          h('div', { class: 'field' }, h('label', { for: 'tx' }, 'Text in richtiger Reihenfolge'), text, preview),
          h('div', { class: 'field' }, h('label', { for: 'tm' }, 'Aufteilen nach'), mode));
        return () => {
          const parts = split(text.value, mode.value);
          if (parts.length < 3) throw new Error('Es braucht mindestens drei Teile.');
          if (parts.length > 20) throw new Error('Höchstens 20 Teile, bitte kürzen.');
          saved.set({ title: title.value.trim(), text: text.value, mode: mode.value });
          let order = shuffle(parts.map((_, i) => i));
          while (order.every((v, i) => v === i)) order = shuffle(order);
          return { title: title.value.trim(), parts, shuffled: order };
        };
      },
      sidePanel(ctrl) {
        return h('div', { class: 'panel' }, h('label', { class: 'check' }, h('input', { type: 'checkbox', onchange: (e) => { reveal = e.target.checked; ctrl.rerender(); } }), 'Lösung an der Tafel zeigen'));
      },
      render(st, el) {
        const { parts, title } = st.config;
        const subs = st.entries.map((e) => e.data.order);
        const perfect = subs.filter((o) => o.every((v, i) => v === i)).length;
        // Pro Position: Anteil richtiger Platzierungen
        const posRight = parts.map((_, i) => (subs.length ? subs.filter((o) => o[i] === i).length / subs.length : 0));
        el.replaceChildren(
          h('h2', { class: 'stage-title' }, title || 'Textbaustelle'),
          h('div', { class: 'stat-row', style: { marginBottom: '20px' } },
            h('span', null, h('b', null, subs.length), ' Abgaben'),
            h('span', null, h('b', null, perfect), ' komplett richtig')),
          h('ol', { style: { listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '10px' } }, parts.map((p, i) =>
            h('li', { style: { display: 'grid', gridTemplateColumns: '44px 1fr 90px', gap: '14px', alignItems: 'center', padding: '12px 14px', borderRadius: '14px', background: 'var(--paper)' } },
              h('b', { class: 'mono', style: { fontSize: '20px', color: 'var(--accent)' } }, i + 1),
              h('span', { style: { filter: reveal ? 'none' : 'blur(7px)', transition: 'filter .5s', userSelect: reveal ? 'auto' : 'none' } }, p),
              h('div', { title: 'Anteil richtig an dieser Stelle' },
                h('div', { class: 'mono small', style: { textAlign: 'right' } }, subs.length ? Math.round(posRight[i] * 100) + ' %' : '–'),
                h('div', { style: { height: '6px', borderRadius: '6px', background: 'var(--paper-2)', overflow: 'hidden' } }, h('div', { style: { height: '100%', width: posRight[i] * 100 + '%', background: 'var(--accent-2)' } })))))));
      },
    });
  },

  student(root, room, code) {
    const base = studentBase(root, room, code, 'Textbaustelle');
    const { parts, shuffled, title } = room.config;
    let order = shuffled.slice();
    function move(i, d) { const j = i + d; if (j < 0 || j >= order.length) return; [order[i], order[j]] = [order[j], order[i]]; draw(i + d); }
    function draw(focusIdx) {
      const list = h('ol', { style: { listStyle: 'none', padding: 0, margin: '0 0 18px', display: 'grid', gap: '10px' } }, order.map((p, i) =>
        h('li', { style: { display: 'grid', gridTemplateColumns: '1fr auto', gap: '8px', alignItems: 'center', padding: '12px', borderRadius: '14px', background: 'var(--card)', border: '1px solid var(--line)' } },
          h('span', null, h('b', { class: 'mono', style: { color: 'var(--accent)', marginRight: '8px' } }, i + 1), parts[p]),
          h('div', { style: { display: 'grid', gap: '4px' } },
            h('button', { class: 'btn icon sm', 'aria-label': 'Nach oben', disabled: i === 0, onclick: () => move(i, -1), 'data-i': i + 'u' }, h('span', { style: { transform: 'rotate(90deg)', display: 'grid' } }, icon('back'))),
            h('button', { class: 'btn icon sm', 'aria-label': 'Nach unten', disabled: i === order.length - 1, onclick: () => move(i, 1), 'data-i': i + 'd' }, h('span', { style: { transform: 'rotate(-90deg)', display: 'grid' } }, icon('back')))))));
      const btn = h('button', { class: 'btn primary big', style: { width: '100%' } }, 'Reihenfolge abgeben');
      btn.onclick = async () => {
        if (await base.submit({ order }, btn)) {
          const right = order.filter((v, i) => v === i).length;
          base.done(right === order.length ? 'Alles an der richtigen Stelle. Stark!' : `${right} von ${order.length} Teilen stehen richtig.`, 'Nochmal sortieren', () => draw());
        }
      };
      base.body.replaceChildren(h('p', { class: 'q' }, title || 'Bring die Teile in die richtige Reihenfolge.'), list, btn);
      if (focusIdx != null) list.children[focusIdx]?.querySelector('button:not([disabled])')?.focus();
    }
    draw();
    return base.cleanup;
  },
};
