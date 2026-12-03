import { h, store } from '../lib.js';
import { liveTool, studentBase } from '../live.js';

const saved = store('wippe', { question: '' });
const SIDES = { pro: { label: 'Pro', color: 'var(--accent)' }, contra: { label: 'Contra', color: 'var(--ochre)' } };

export default {
  mount(root) {
    return liveTool(root, {
      type: 'wippe',
      icon: 'wippe',
      setup(form) {
        const q = h('textarea', { class: 'input', id: 'aq', maxlength: 200, placeholder: 'Sollte die Schule erst um 9 Uhr beginnen?', value: saved.get().question, style: { minHeight: '90px' } });
        form.append(h('h2', null, 'Wippe einrichten'),
          h('div', { class: 'field' }, h('label', { for: 'aq' }, 'Streitfrage'), q,
            h('span', { class: 'hint' }, 'Jede Person schreibt Argumente und gibt ihnen ein Gewicht von 1 bis 3.')));
        return () => {
          const cfg = { question: q.value.trim() };
          if (!cfg.question) throw new Error('Bitte eine Streitfrage eingeben.');
          saved.set(cfg);
          return cfg;
        };
      },
      render(st, el, ctrl) {
        const args = st.entries.map((e) => ({ ...e.data, id: e.id }));
        const sum = (side) => args.filter((a) => a.side === side).reduce((s, a) => s + a.weight, 0);
        const pro = sum('pro');
        const con = sum('contra');
        const total = pro + con || 1;
        // Schwerere Seite geht nach unten. Pro liegt links.
        const angle = Math.max(-16, Math.min(16, ((con - pro) / total) * 22));
        const beam = h('div', { style: { position: 'relative', height: '190px', margin: '0 auto', maxWidth: '760px', width: '100%' } },
          h('div', { style: { position: 'absolute', left: '50%', bottom: '0', width: '0', height: '0', borderLeft: '46px solid transparent', borderRight: '46px solid transparent', borderBottom: '80px solid var(--ink)', transform: 'translateX(-50%)' } }),
          h('div', { style: { position: 'absolute', left: '4%', right: '4%', bottom: '78px', height: '14px', borderRadius: '8px', background: 'var(--ink-2)', transform: `rotate(${angle}deg)`, transition: 'transform 1.4s cubic-bezier(.34,1.56,.64,1)', transformOrigin: '50% 50%' } },
            h('div', { class: 'mono', style: { position: 'absolute', left: '0', bottom: '18px', background: 'var(--accent)', color: '#fff', padding: '8px 16px', borderRadius: '12px', fontWeight: 700, fontSize: '22px' } }, `Pro ${pro}`),
            h('div', { class: 'mono', style: { position: 'absolute', right: '0', bottom: '18px', background: 'var(--ochre)', color: '#fff', padding: '8px 16px', borderRadius: '12px', fontWeight: 700, fontSize: '22px' } }, `Contra ${con}`)));
        const col = (side) => h('div', null,
          h('div', { style: { fontWeight: 700, color: SIDES[side].color, marginBottom: '10px' } }, SIDES[side].label),
          args.filter((a) => a.side === side).sort((a, b) => b.weight - a.weight).map((a) =>
            h('div', { title: 'Antippen zum Entfernen', onclick: () => { if (confirm('Argument entfernen?')) ctrl.admin('remove', { id: a.id }); }, style: { display: 'flex', gap: '10px', alignItems: 'baseline', padding: '8px 12px', borderRadius: '12px', background: 'var(--paper)', marginBottom: '8px', cursor: 'pointer', animation: 'rise .5s var(--ease) both' } },
              h('span', { 'aria-label': `Gewicht ${a.weight}`, style: { color: SIDES[side].color, letterSpacing: '2px', flex: 'none' } }, '●'.repeat(a.weight) + '○'.repeat(3 - a.weight)),
              h('span', null, a.text))));
        el.replaceChildren(h('h2', { class: 'stage-title' }, st.config.question), beam,
          h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginTop: '30px' } }, col('pro'), col('contra')));
      },
    });
  },

  student(root, room, code) {
    const base = studentBase(root, room, code, 'Argumentationswippe');
    let side = 'pro';
    let weight = 2;
    let count = 0;
    function draw() {
      const text = h('textarea', { class: 'input', maxlength: 140, placeholder: 'Mein Argument', 'aria-label': 'Argument', style: { minHeight: '100px' } });
      const sideBtns = h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' } });
      const wBtns = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' } });
      const paint = () => {
        sideBtns.replaceChildren(...['pro', 'contra'].map((s) => h('button', { class: 'choice', type: 'button', 'aria-pressed': String(side === s), style: { justifyContent: 'center', marginBottom: 0 }, onclick: () => { side = s; paint(); } }, SIDES[s].label)));
        wBtns.replaceChildren(...[1, 2, 3].map((w) => h('button', { class: 'choice', type: 'button', 'aria-pressed': String(weight === w), style: { justifyContent: 'center', marginBottom: 0, flexDirection: 'column', gap: '2px' }, onclick: () => { weight = w; paint(); } }, h('b', null, '●'.repeat(w)), h('span', { class: 'small' }, ['leicht', 'mittel', 'schwer'][w - 1]))));
      };
      paint();
      const btn = h('button', { class: 'btn primary big', style: { width: '100%' } }, 'Auf die Wippe legen');
      btn.onclick = async () => {
        if (!text.value.trim()) { text.focus(); return; }
        if (await base.submit({ side, text: text.value.trim(), weight }, btn)) {
          count++;
          base.done('Dein Argument liegt auf der Wippe.', count < 6 ? 'Noch ein Argument' : null, count < 6 ? draw : null);
        }
      };
      base.body.replaceChildren(h('p', { class: 'q' }, room.config.question),
        h('div', { class: 'stack' }, h('span', { class: 'label' }, 'Seite'), sideBtns, text, h('span', { class: 'label' }, 'Wie schwer wiegt es?'), wBtns, btn));
    }
    draw();
    return base.cleanup;
  },
};
