import { h, store } from '../lib.js';
import { liveTool, optionsField, studentBase } from '../live.js';

const saved = store('umfrage', { question: '', options: ['', ''], multi: false, hidden: false });
const KEYS = 'ABCDEFGH';

export default {
  mount(root) {
    return liveTool(root, {
      type: 'umfrage',
      icon: 'umfrage',
      setup(form) {
        const s = saved.get();
        const q = h('textarea', { class: 'input', id: 'uq', rows: 2, maxlength: 200, placeholder: 'Wie hat dir das Experiment gefallen?', value: s.question, style: { minHeight: '80px' } });
        const opts = optionsField('Antworten', s.options, { min: 2, max: 8 });
        const multi = h('input', { type: 'checkbox', checked: s.multi });
        const hidden = h('input', { type: 'checkbox', checked: s.hidden });
        const presets = h('div', { class: 'row' },
          h('span', { class: 'small muted' }, 'Schnell:'),
          ...[['Ja / Nein', ['Ja', 'Nein']], ['Ampel', ['Verstanden', 'Teilweise', 'Noch nicht']], ['1 bis 5', ['1', '2', '3', '4', '5']]].map(([label, vals]) =>
            h('button', { class: 'btn sm', type: 'button', onclick: () => { const f = optionsField('Antworten', vals, { min: 2, max: 8 }); opts.el.replaceWith(f.el); Object.assign(opts, f); } }, label)));
        form.append(h('h2', null, 'Umfrage einrichten'),
          h('div', { class: 'field' }, h('label', { for: 'uq' }, 'Frage'), q),
          presets, opts.el,
          h('label', { class: 'check' }, multi, 'Mehrere Antworten erlauben'),
          h('label', { class: 'check' }, hidden, 'Ergebnis erst nach dem Schließen zeigen'));
        return () => {
          const cfg = { question: q.value.trim(), options: opts.values(), multi: multi.checked, hidden: hidden.checked };
          if (!cfg.question) throw new Error('Bitte eine Frage eingeben.');
          if (cfg.options.length < 2) throw new Error('Es braucht mindestens zwei Antworten.');
          saved.set(cfg);
          return cfg;
        };
      },
      render(st, el) {
        const { question, options, hidden } = st.config;
        const counts = options.map(() => 0);
        st.entries.forEach((e) => e.data.choices.forEach((i) => counts[i]++));
        const voters = st.entries.length;
        const max = Math.max(...counts);
        const showResult = !hidden || !st.open;
        el.replaceChildren(
          h('h2', { class: 'stage-title' }, question),
          showResult
            ? h('div', { class: 'bars' }, options.map((o, i) => {
              const pct = voters ? Math.round((counts[i] / voters) * 100) : 0;
              return h('div', { class: 'bar' + (max > 0 && counts[i] === max ? ' lead' : '') },
                h('div', { class: 'top' }, h('span', null, h('b', { class: 'mono' }, KEYS[i] + '  '), o), h('span', { class: 'mono' }, `${counts[i]} · ${pct} %`)),
                h('div', { class: 'track' }, h('div', { class: 'fill', style: { width: pct + '%' } })));
            }))
            : h('div', { class: 'waiting' }, h('p', { style: { fontSize: '28px', color: 'var(--ink)' } }, `${voters} ${voters === 1 ? 'Stimme' : 'Stimmen'}`), h('p', null, 'Das Ergebnis erscheint, sobald du die Runde schließt.')),
          h('div', { class: 'stat-row', style: { marginTop: 'auto', paddingTop: '26px' } }, h('span', null, h('b', null, voters), ' haben abgestimmt')));
      },
    });
  },

  student(root, room, code) {
    const base = studentBase(root, room, code, 'Umfrage');
    const { question, options, multi } = room.config;
    let picked = new Set();
    function draw() {
      const send = h('button', { class: 'btn primary big', style: { width: '100%', marginTop: '10px' }, disabled: picked.size === 0 }, 'Abstimmen');
      send.onclick = async () => {
        if (await base.submit({ choices: [...picked] }, send)) base.done('Deine Stimme ist gezählt. Du kannst sie bis zum Ende noch ändern.', 'Stimme ändern', draw);
      };
      base.body.replaceChildren(
        h('p', { class: 'q' }, question),
        multi ? h('p', { class: 'muted small', style: { marginTop: '-12px', marginBottom: '14px' } }, 'Mehrere Antworten möglich') : null,
        options.map((o, i) => h('button', { class: 'choice', 'aria-pressed': String(picked.has(i)), onclick: () => {
          if (multi) picked.has(i) ? picked.delete(i) : picked.add(i);
          else picked = new Set([i]);
          draw();
        } }, h('span', { class: 'key' }, KEYS[i]), o)),
        send);
    }
    draw();
    return base.cleanup;
  },
};
