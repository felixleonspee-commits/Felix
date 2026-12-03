import { h, store, shuffle } from '../lib.js';
import { liveTool, studentBase } from '../live.js';
import { icon } from '../icons.js';

const saved = store('satzbaustelle', { title: '', words: 'Der Hund\ndie Katze\njagt\nfrisst\nim Garten\nheute\nden Ball' });
const TINTS = ['#dbe9e0', '#f1e3c8', '#e3e0f0', '#f3dcd3', '#dfe7ef', '#e8ecd5'];

function brick(text, i, opts = {}) {
  return h('button', {
    type: 'button',
    ...opts,
    style: { position: 'relative', padding: '12px 16px 10px', borderRadius: '10px', border: '1px solid rgba(0,0,0,.12)', background: TINTS[i % TINTS.length], fontWeight: 600, fontSize: '18px', cursor: 'pointer', boxShadow: '0 3px 0 rgba(0,0,0,.12)', ...(opts.style || {}) },
  }, h('span', { 'aria-hidden': 'true', style: { position: 'absolute', top: '-7px', left: '14px', width: '12px', height: '7px', borderRadius: '3px 3px 0 0', background: 'inherit', border: '1px solid rgba(0,0,0,.12)', borderBottom: 0 } }), text);
}

export default {
  mount(root) {
    return liveTool(root, {
      type: 'satzbaustelle',
      icon: 'satz',
      setup(form) {
        const s = saved.get();
        const title = h('input', { class: 'input', id: 'bt', maxlength: 120, placeholder: 'Baue Sätze mit Zeitangabe', value: s.title });
        const words = h('textarea', { class: 'input', id: 'bw', value: s.words, style: { minHeight: '180px' } });
        form.append(h('h2', null, 'Satzbaustelle einrichten'),
          h('div', { class: 'field' }, h('label', { for: 'bt' }, 'Auftrag'), title),
          h('div', { class: 'field' }, h('label', { for: 'bw' }, 'Bausteine'), words, h('span', { class: 'hint' }, 'Ein Baustein pro Zeile. Ein Baustein darf mehrere Wörter haben.')));
        return () => {
          const list = words.value.split('\n').map((w) => w.trim()).filter(Boolean);
          if (list.length < 2) throw new Error('Es braucht mindestens zwei Bausteine.');
          saved.set({ title: title.value.trim(), words: words.value });
          return { title: title.value.trim(), words: list };
        };
      },
      render(st, el, ctrl) {
        const map = new Map();
        st.entries.forEach((e) => {
          const k = e.data.sentence;
          const cur = map.get(k) || { s: k, n: 0, ids: [] };
          cur.n++; cur.ids.push(e.id); map.set(k, cur);
        });
        const list = [...map.values()].sort((a, b) => b.n - a.n);
        el.replaceChildren(
          h('h2', { class: 'stage-title' }, st.config.title || 'Satzbaustelle'),
          h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '14px 10px', marginBottom: '26px' } }, st.config.words.map((w, i) => brick(w, i, { tabindex: -1, style: { cursor: 'default' } }))),
          list.length ? h('div', { style: { display: 'grid', gap: '10px' } }, list.map((x) =>
            h('div', { style: { display: 'flex', gap: '12px', alignItems: 'center', padding: '12px 16px', borderRadius: '14px', background: 'var(--paper)', fontSize: '20px', animation: 'rise .5s var(--ease) both' } },
              h('span', { style: { flex: '1' } }, x.s),
              x.n > 1 ? h('span', { class: 'pill mono' }, `${x.n}×`) : null,
              h('button', { class: 'btn icon ghost sm', 'aria-label': 'Satz entfernen', onclick: () => x.ids.forEach((id) => ctrl.admin('remove', { id })) }, icon('x')))))
            : h('div', { class: 'waiting', style: { minHeight: '200px' } }, h('div', { class: 'dots' }, h('i'), h('i'), h('i')), h('p', null, 'Die ersten Sätze sind in Arbeit')));
      },
    });
  },

  student(root, room, code) {
    const base = studentBase(root, room, code, 'Satzbaustelle');
    const words = room.config.words;
    const pool = shuffle(words.map((w, i) => ({ w, i })));
    let built = [];
    let end = '.';
    function sentence() {
      let s = built.map((b) => b.w).join(' ');
      if (s) s = s[0].toUpperCase() + s.slice(1) + end;
      return s;
    }
    function draw() {
      const used = new Set(built.map((b) => b.i));
      const btn = h('button', { class: 'btn primary big', style: { width: '100%' }, disabled: built.length < 2 }, 'Satz abschicken');
      btn.onclick = async () => {
        if (await base.submit({ sentence: sentence() }, btn)) base.done(`„${sentence()}“`, 'Neuen Satz bauen', () => { built = []; draw(); });
      };
      base.body.replaceChildren(
        h('p', { class: 'q' }, room.config.title || 'Baue einen Satz.'),
        h('div', { 'aria-live': 'polite', style: { minHeight: '92px', padding: '20px 14px 14px', borderRadius: '16px', border: '2px dashed var(--line)', display: 'flex', flexWrap: 'wrap', gap: '14px 8px', alignItems: 'center', marginBottom: '10px' } },
          built.length ? built.map((b, k) => brick(b.w, b.i, { 'aria-label': `${b.w} entfernen`, onclick: () => { built.splice(k, 1); draw(); } })) : h('span', { class: 'muted' }, 'Tippe unten auf Bausteine')),
        h('div', { class: 'row', style: { marginBottom: '18px' } },
          ...['.', '?', '!'].map((p) => h('button', { class: 'btn sm', 'aria-pressed': String(end === p), style: end === p ? { background: 'var(--ink)', color: 'var(--paper)' } : null, onclick: () => { end = p; draw(); } }, p)),
          h('button', { class: 'btn sm ghost', onclick: () => { built = []; draw(); } }, icon('reset'), 'Leeren')),
        h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '14px 8px', marginBottom: '22px' } },
          pool.map((p) => brick(p.w, p.i, { disabled: used.has(p.i), style: { opacity: used.has(p.i) ? '.3' : '1' }, onclick: () => { built.push(p); draw(); } }))),
        h('p', { class: 'small muted', style: { marginBottom: '8px' } }, sentence() || ' '),
        btn);
    }
    draw();
    return base.cleanup;
  },
};
