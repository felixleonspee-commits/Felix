import { h, store } from '../lib.js';
import { liveTool, studentBase } from '../live.js';

const saved = store('standpunkt', { thesis: '', left: 'Stimme gar nicht zu', right: 'Stimme voll zu', reasons: true });

export default {
  mount(root) {
    let showReasons = true;
    return liveTool(root, {
      type: 'standpunkt',
      icon: 'standpunkt',
      setup(form) {
        const s = saved.get();
        const t = h('textarea', { class: 'input', id: 'pt', maxlength: 240, placeholder: 'Handys sollten in der Pause erlaubt sein.', value: s.thesis, style: { minHeight: '90px' } });
        const l = h('input', { class: 'input', id: 'pl', maxlength: 40, value: s.left });
        const r = h('input', { class: 'input', id: 'pr', maxlength: 40, value: s.right });
        const reasons = h('input', { type: 'checkbox', checked: s.reasons });
        form.append(h('h2', null, 'Standpunkt einrichten'),
          h('div', { class: 'field' }, h('label', { for: 'pt' }, 'These'), t),
          h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' } },
            h('div', { class: 'field' }, h('label', { for: 'pl' }, 'Linkes Ende'), l),
            h('div', { class: 'field' }, h('label', { for: 'pr' }, 'Rechtes Ende'), r)),
          h('label', { class: 'check' }, reasons, 'Begründung abfragen'));
        return () => {
          const cfg = { thesis: t.value.trim(), left: l.value.trim(), right: r.value.trim(), reasons: reasons.checked };
          if (!cfg.thesis) throw new Error('Bitte eine These eingeben.');
          saved.set(cfg);
          return cfg;
        };
      },
      sidePanel(ctrl) {
        return h('div', { class: 'panel' }, h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: true, onchange: (e) => { showReasons = e.target.checked; ctrl.rerender(); } }), 'Begründungen an der Tafel zeigen'));
      },
      render(st, el) {
        const { thesis, left, right } = st.config;
        const entries = st.entries.map((e) => e.data);
        const avg = entries.length ? entries.reduce((s, e) => s + e.pos, 0) / entries.length : null;
        // Punkte in 20 Spalten stapeln
        const cols = Array.from({ length: 20 }, () => []);
        entries.forEach((e) => cols[Math.min(19, Math.floor(e.pos / 5))].push(e));
        const line = h('div', { style: { position: 'relative', height: '220px', margin: '10px 8px 0' } },
          h('div', { style: { position: 'absolute', left: 0, right: 0, bottom: '0', height: '6px', borderRadius: '6px', background: 'linear-gradient(90deg, var(--ochre), var(--paper-2) 50%, var(--accent))' } }),
          cols.map((c, i) => c.map((e, j) => h('div', { title: e.reason || '', style: { position: 'absolute', left: `calc(${i * 5 + 2.5}% - 11px)`, bottom: `${16 + j * 26}px`, width: '22px', height: '22px', borderRadius: '50%', background: e.pos < 40 ? 'var(--ochre)' : e.pos > 60 ? 'var(--accent)' : 'var(--ink-2)', animation: 'rise .5s var(--ease) both', border: '2px solid var(--card)' } }))),
          avg != null ? h('div', { style: { position: 'absolute', left: avg + '%', bottom: '-30px', transform: 'translateX(-50%)', fontSize: '13px', fontWeight: 600, whiteSpace: 'nowrap' } }, '▲ Mitte der Klasse') : null);
        const labels = h('div', { style: { display: 'flex', justifyContent: 'space-between', margin: '40px 8px 0', fontWeight: 600, fontSize: '18px' } },
          h('span', { style: { color: 'var(--ochre)' } }, left), h('span', { style: { color: 'var(--accent)' } }, right));
        const groups = [['Eher ' + left.toLowerCase(), (e) => e.pos < 40, 'var(--ochre)'], ['Dazwischen', (e) => e.pos >= 40 && e.pos <= 60, 'var(--ink-2)'], ['Eher ' + right.toLowerCase(), (e) => e.pos > 60, 'var(--accent)']];
        const reasons = showReasons && st.config.reasons ? h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '18px', marginTop: '28px' } },
          groups.map(([name, f, color]) => h('div', null,
            h('div', { style: { fontWeight: 600, color, marginBottom: '8px', fontSize: '15px' } }, name),
            entries.filter(f).filter((e) => e.reason).map((e) => h('p', { style: { borderLeft: `3px solid ${color}`, padding: '4px 10px', marginBottom: '8px', fontSize: '16px' } }, e.reason))))) : null;
        el.replaceChildren(h('h2', { class: 'stage-title' }, thesis),
          entries.length ? null : h('p', { class: 'muted' }, 'Noch hat sich niemand aufgestellt.'),
          line, labels, reasons);
      },
    });
  },

  student(root, room, code) {
    const base = studentBase(root, room, code, 'Standpunkt');
    const { thesis, left, right, reasons } = room.config;
    let pos = 50;
    function draw() {
      const out = h('div', { class: 'mono', style: { textAlign: 'center', fontSize: '15px', color: 'var(--muted)' } });
      const range = h('input', { type: 'range', min: 0, max: 100, value: pos, style: { height: '44px' }, oninput: (e) => { pos = Number(e.target.value); upd(); } });
      const upd = () => { out.textContent = pos < 40 ? left : pos > 60 ? right : 'unentschieden'; };
      upd();
      const reason = reasons ? h('textarea', { class: 'input', id: 'sr', maxlength: 200, placeholder: 'Weil …', style: { minHeight: '100px' } }) : null;
      const btn = h('button', { class: 'btn primary big', style: { width: '100%' } }, 'Aufstellen');
      base.body.replaceChildren(
        h('p', { class: 'q' }, thesis),
        h('div', { style: { display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: '15px', gap: '12px' } }, h('span', null, left), h('span', { style: { textAlign: 'right' } }, right)),
        range, out,
        reason ? h('div', { class: 'field', style: { marginTop: '18px' } }, h('label', { for: 'sr' }, 'Deine Begründung'), reason) : null,
        h('div', { style: { marginTop: '18px' } }, btn));
      btn.onclick = async () => {
        if (await base.submit({ pos, reason: reason ? reason.value.trim() : undefined }, btn)) base.done('Du stehst jetzt auf der Linie.', 'Position ändern', draw);
      };
    }
    draw();
    return base.cleanup;
  },
};
