import { h, store, rand, beep } from '../lib.js';
import { makeStage } from '../live.js';
import { icon } from '../icons.js';

const saved = store('bruch', { model: 'pizza', level: 1 });
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const FILL = { pizza: '#d9873a', schoko: '#6b4228', band: '#2d6a4f' };
const EMPTY = { pizza: '#f3e2bf', schoko: '#e9dccb', band: '#e4ece6' };

/** Bruchmodell als SVG. on(i) wird beim Antippen eines Teils aufgerufen. */
function model(kind, den, filled, on, size = 260) {
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = document.createElementNS(NS, 'svg');
  const parts = [];
  if (kind === 'pizza') {
    svgEl.setAttribute('viewBox', '-110 -110 220 220');
    for (let i = 0; i < den; i++) {
      const a0 = (i / den) * Math.PI * 2 - Math.PI / 2;
      const a1 = ((i + 1) / den) * Math.PI * 2 - Math.PI / 2;
      const d = den === 1 ? 'M -100 0 A 100 100 0 1 0 100 0 A 100 100 0 1 0 -100 0' : `M0 0 L${Math.cos(a0) * 100} ${Math.sin(a0) * 100} A100 100 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${Math.cos(a1) * 100} ${Math.sin(a1) * 100}Z`;
      parts.push(d);
    }
    svgEl.innerHTML = '<circle r="106" fill="#c99350"/>' + parts.map((d, i) => `<path data-i="${i}" d="${d}" fill="${i < filled ? FILL.pizza : EMPTY.pizza}" stroke="#fffdf8" stroke-width="3"/>`).join('')
      + (filled ? Array.from({ length: filled }, (_, i) => { const a = ((i + 0.5) / den) * Math.PI * 2 - Math.PI / 2; return `<circle cx="${Math.cos(a) * 60}" cy="${Math.sin(a) * 60}" r="${Math.max(4, 12 - den / 2)}" fill="#a3402c" pointer-events="none"/>`; }).join('') : '');
  } else {
    // Schokolade als Raster, Band als eine Zeile
    const cols = kind === 'band' ? den : bestCols(den);
    const rows = Math.ceil(den / cols);
    const W = 220; const H = kind === 'band' ? 60 : (W / cols) * rows * 0.75;
    svgEl.setAttribute('viewBox', `-4 -4 ${W + 8} ${H + 8}`);
    let html = '';
    for (let i = 0; i < den; i++) {
      const c = i % cols; const r = Math.floor(i / cols);
      const w = W / cols; const hh = H / rows;
      html += `<rect data-i="${i}" x="${c * w + 1.5}" y="${r * hh + 1.5}" width="${w - 3}" height="${hh - 3}" rx="${kind === 'band' ? 4 : 6}" fill="${i < filled ? FILL[kind] : EMPTY[kind]}"/>`;
    }
    svgEl.innerHTML = html;
  }
  Object.assign(svgEl.style, { width: '100%', maxWidth: size + 'px', margin: '0 auto', cursor: on ? 'pointer' : 'default', touchAction: 'manipulation' });
  if (on) svgEl.addEventListener('click', (e) => { const i = e.target.dataset?.i; if (i != null) on(Number(i)); });
  return svgEl;
}
function bestCols(n) { for (const c of [4, 3, 5, 6, 2]) if (n % c === 0 && n / c <= c) return c; return Math.min(n, Math.ceil(Math.sqrt(n * 1.3))); }

/** Bruch im Satz als gestapelte Zahl */
const frac = (z, n, big) => h('span', { class: 'mono', style: { display: 'inline-grid', justifyItems: 'center', verticalAlign: 'middle', fontSize: big ? '44px' : '28px', fontWeight: 600, lineHeight: '1.05', margin: '0 6px' } },
  h('span', null, z), h('span', { style: { width: '100%', height: '3px', background: 'currentColor', borderRadius: '2px' } }), h('span', null, n));

const LEVELS = [
  'Bruch ablesen', 'Bruch legen', 'Vergleichen: gleicher Nenner', 'Vergleichen: gleicher Zähler', 'Erweitern',
  'Kürzen', 'Vergleichen: verschiedene Nenner', 'Addieren: gleicher Nenner', 'Addieren: verschiedene Nenner',
];

function makeTask(level) {
  const dens = [2, 3, 4, 5, 6, 8, 10, 12];
  const d = dens[rand(dens.length)];
  const z = 1 + rand(d - 1);
  switch (level) {
    case 1: return { kind: 'read', z, d };
    case 2: return { kind: 'build', z, d };
    case 3: { let z2 = 1 + rand(d - 1); if (z2 === z) z2 = z === 1 ? 2 : z - 1; return { kind: 'cmp', a: [z, d], b: [Math.min(z2, d - 1) || 1, d] }; }
    case 4: { const zz = 1 + rand(3); const d1 = zz + 1 + rand(5); let d2 = zz + 1 + rand(5); if (d2 === d1) d2 = d1 + 1; return { kind: 'cmp', a: [zz, d1], b: [zz, d2] }; }
    case 5: { const base = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [1, 6], [5, 6]][rand(8)]; const k = 2 + rand(3); return { kind: 'expand', z: base[0], d: base[1], k }; }
    case 6: { const base = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [3, 5], [5, 6]][rand(8)]; const k = 2 + rand(3); return { kind: 'reduce', z: base[0] * k, d: base[1] * k, rz: base[0], rd: base[1] }; }
    case 7: { const p = [[[1, 2], [2, 3]], [[3, 4], [2, 3]], [[1, 3], [2, 6]], [[2, 5], [1, 2]], [[3, 8], [1, 4]], [[5, 6], [3, 4]], [[2, 4], [3, 6]], [[4, 5], [7, 10]]][rand(8)]; return rand(2) ? { kind: 'cmp', a: p[0], b: p[1] } : { kind: 'cmp', a: p[1], b: p[0] }; }
    case 8: { const dd = [4, 5, 6, 8, 10, 12][rand(6)]; const a = 1 + rand(dd - 2); const b = 1 + rand(dd - a - 1); return { kind: 'add', a: [a, dd], b: [b, dd] }; }
    default: { const p = [[[1, 2], [1, 4]], [[1, 3], [1, 6]], [[1, 2], [1, 3]], [[1, 4], [1, 8]], [[2, 5], [1, 10]], [[1, 2], [1, 6]], [[1, 3], [1, 4]], [[3, 4], [1, 8]]][rand(8)]; return { kind: 'add', a: p[0], b: p[1] }; }
  }
}

export default {
  mount(root) {
    const s = saved.get();
    let mode = 'frei';
    let kind = s.model;
    let level = s.level;
    let left = { d: 4, z: 1 }; let right = { d: 8, z: 2 };
    let task = null; let state = {}; let score = { right: 0, total: 0 };
    const { stage, content } = makeStage();

    const persist = () => saved.set({ model: kind, level });

    function freeView() {
      const compare = h('div', { style: { textAlign: 'center', marginTop: '22px', fontSize: '22px', fontWeight: 600 } });
      const updCompare = () => {
        const l = left.z / left.d; const r = right.z / right.d;
        compare.textContent = Math.abs(l - r) < 1e-9 ? 'Beide Brüche sind gleich groß.' : l > r ? 'Der linke Bruch ist größer.' : 'Der rechte Bruch ist größer.';
      };
      const side = (st) => {
        const box = h('div', { style: { display: 'grid', gap: '14px', justifyItems: 'center' } });
        const paint = () => { updCompare(); box.replaceChildren(
          model(kind, st.d, st.z, (i) => { st.z = i + 1 === st.z ? i : i + 1; paint(); }),
          h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px' } },
            h('button', { class: 'btn icon', 'aria-label': 'Weniger Teile', onclick: () => { st.d = Math.max(1, st.d - 1); st.z = Math.min(st.z, st.d); paint(); } }, '−'),
            frac(st.z, st.d, true),
            h('button', { class: 'btn icon', 'aria-label': 'Mehr Teile', onclick: () => { st.d = Math.min(24, st.d + 1); paint(); } }, '+')),
          h('div', { class: 'small muted mono' }, `${(st.z / st.d).toLocaleString('de-DE', { maximumFractionDigits: 3 })} · ${Math.round((st.z / st.d) * 1000) / 10} %`)); };
        paint();
        return box;
      };
      content.replaceChildren(
        h('p', { class: 'muted', style: { marginBottom: '18px' } }, 'Teile antippen zum Färben. Mit − und + änderst du, in wie viele Teile geschnitten wird.'),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '30px', alignItems: 'start' } }, side(left), side(right)),
        compare);
    }

    function newTask() { task = makeTask(level); state = { z: 0, answered: false }; taskView(); }
    function feedback(ok, text) {
      if (state.answered) return;
      state.answered = true; score.total++; if (ok) score.right++;
      beep(ok ? { freq: 880, times: 2, dur: 0.1, gap: 0.04 } : { freq: 240, dur: 0.25, type: 'triangle' });
      state.msg = { ok, text };
      taskView();
    }
    function taskView() {
      const t = task;
      const top = h('div', { class: 'row', style: { justifyContent: 'space-between', marginBottom: '18px', marginRight: '50px' } },
        h('span', { class: 'pill' }, `Stufe ${level} · ${LEVELS[level - 1]}`),
        h('span', { class: 'stat-row' }, h('span', null, h('b', null, `${score.right}/${score.total}`), ' richtig')));
      const body = h('div', { style: { display: 'grid', gap: '22px', justifyItems: 'center', textAlign: 'center' } });
      const numIn = (ph) => h('input', { class: 'input mono', type: 'number', inputmode: 'numeric', min: 0, placeholder: ph, style: { width: '96px', textAlign: 'center', fontSize: '24px' } });
      const fracInput = (onCheck, zFixed, dFixed) => {
        const z = zFixed != null ? null : numIn('?'); const d = dFixed != null ? null : numIn('?');
        const btn = h('button', { class: 'btn primary', type: 'submit' }, 'Prüfen');
        return h('form', { class: 'row', style: { justifyContent: 'center' }, onsubmit: (e) => { e.preventDefault(); onCheck(Number(z ? z.value : zFixed), Number(d ? d.value : dFixed)); } },
          h('span', { style: { display: 'inline-grid', gap: '6px', justifyItems: 'center' } }, z || h('b', { class: 'mono', style: { fontSize: '28px' } }, zFixed), h('span', { style: { width: '100%', height: '3px', background: 'var(--ink)' } }), d || h('b', { class: 'mono', style: { fontSize: '28px' } }, dFixed)),
          btn);
      };
      if (t.kind === 'read') {
        body.append(h('h3', { style: { fontSize: '26px' } }, 'Welcher Bruch ist gefärbt?'), model(kind, t.d, t.z, null),
          fracInput((z, d) => feedback(z * t.d === d * t.z && d > 0, `Gefärbt sind ${t.z} von ${t.d} Teilen.`)));
      } else if (t.kind === 'build') {
        body.append(h('h3', { style: { fontSize: '26px' } }, 'Färbe ', frac(t.z, t.d), ' ein.'),
          model(kind, t.d, state.z, (i) => { if (!state.answered) { state.z = i + 1 === state.z ? i : i + 1; taskView(); } }),
          h('button', { class: 'btn primary', onclick: () => feedback(state.z === t.z, `Richtig wären ${t.z} von ${t.d} Teilen.`) }, 'Prüfen'));
      } else if (t.kind === 'cmp') {
        const [az, ad] = t.a; const [bz, bd] = t.b;
        const real = az * bd === bz * ad ? '=' : az * bd > bz * ad ? '>' : '<';
        body.append(h('h3', { style: { fontSize: '26px' } }, 'Welches Zeichen passt?'),
          h('div', { style: { display: 'flex', alignItems: 'center', gap: '20px' } }, frac(az, ad, true), h('span', { style: { fontSize: '44px', width: '50px', fontWeight: 700, color: 'var(--accent)' } }, state.answered ? real : '?'), frac(bz, bd, true)),
          state.answered ? h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', width: '100%', maxWidth: '520px' } }, model('band', ad, az, null), model('band', bd, bz, null)) : null,
          h('div', { class: 'row', style: { justifyContent: 'center' } }, ['<', '=', '>'].map((c) => h('button', { class: 'btn big', style: { width: '80px', fontSize: '28px' }, onclick: () => feedback(c === real, `${az}/${ad} ${real} ${bz}/${bd}`) }, c))));
      } else if (t.kind === 'expand') {
        body.append(h('h3', { style: { fontSize: '26px' } }, 'Erweitere mit ', h('b', { class: 'mono' }, t.k), '.'),
          h('div', { style: { display: 'flex', alignItems: 'center', gap: '16px' } }, frac(t.z, t.d, true), h('span', { style: { fontSize: '40px' } }, '=')),
          fracInput((z, d) => feedback(z === t.z * t.k && d === t.d * t.k, `${t.z}/${t.d} = ${t.z * t.k}/${t.d * t.k}`)));
      } else if (t.kind === 'reduce') {
        body.append(h('h3', { style: { fontSize: '26px' } }, 'Kürze so weit wie möglich.'),
          h('div', { style: { display: 'flex', alignItems: 'center', gap: '16px' } }, frac(t.z, t.d, true), h('span', { style: { fontSize: '40px' } }, '=')),
          fracInput((z, d) => feedback(z === t.rz && d === t.rd, `${t.z}/${t.d} = ${t.rz}/${t.rd}`)));
      } else if (t.kind === 'add') {
        const [az, ad] = t.a; const [bz, bd] = t.b;
        const D = (ad * bd) / gcd(ad, bd); const Z = az * (D / ad) + bz * (D / bd); const g = gcd(Z, D);
        body.append(h('h3', { style: { fontSize: '26px' } }, 'Rechne aus.'),
          h('div', { style: { display: 'flex', alignItems: 'center', gap: '14px' } }, frac(az, ad, true), h('span', { style: { fontSize: '40px' } }, '+'), frac(bz, bd, true), h('span', { style: { fontSize: '40px' } }, '=')),
          fracInput((z, d) => feedback(d > 0 && z * D === Z * d, `Ergebnis: ${Z}/${D}${g > 1 ? ` = ${Z / g}/${D / g}` : ''}`)),
          h('p', { class: 'small muted' }, 'Gekürzt oder ungekürzt, beides zählt.'));
      }
      if (state.msg) {
        body.append(h('div', { role: 'status', style: { padding: '14px 20px', borderRadius: '14px', background: state.msg.ok ? 'var(--accent-soft)' : 'var(--ochre-soft)', fontWeight: 600, fontSize: '19px', animation: 'pop .4s var(--ease)' } },
          state.msg.ok ? 'Richtig! ' : 'Leider nicht. ', h('span', { style: { fontWeight: 400 } }, state.msg.text)),
        h('button', { class: 'btn dark big', onclick: newTask }, 'Nächste Aufgabe', icon('arrow')));
      }
      content.replaceChildren(top, body);
      const first = body.querySelector('input');
      if (first && !state.answered) first.focus();
    }

    const modelSel = h('div', { class: 'row' });
    const paintModels = () => modelSel.replaceChildren(...[['pizza', 'Pizza'], ['schoko', 'Schokolade'], ['band', 'Streifen']].map(([k, n]) =>
      h('button', { class: 'btn sm', style: kind === k ? { background: 'var(--ink)', color: 'var(--paper)' } : null, onclick: () => { kind = k; persist(); paintModels(); mode === 'frei' ? freeView() : taskView(); } }, n)));
    paintModels();
    const levelSel = h('select', { class: 'input', value: String(level), onchange: (e) => { level = Number(e.target.value); persist(); score = { right: 0, total: 0 }; newTask(); } },
      LEVELS.map((l, i) => h('option', { value: String(i + 1) }, `${i + 1}. ${l}`)));
    const modeBtns = h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' } });
    const paintMode = () => modeBtns.replaceChildren(...[['frei', 'Frei legen'], ['aufgaben', 'Aufgaben']].map(([m, n]) =>
      h('button', { class: 'btn' + (mode === m ? ' primary' : ''), onclick: () => { mode = m; paintMode(); levelBox.style.display = m === 'aufgaben' ? 'grid' : 'none'; m === 'frei' ? freeView() : newTask(); } }, n)));
    const levelBox = h('div', { class: 'field', style: { display: 'none' } }, h('span', { class: 'label' }, 'Stufe'), levelSel);
    paintMode();

    root.append(h('div', { class: 'tool-layout' },
      h('div', { class: 'panel stack' }, h('h2', null, 'Bruchwerkstatt'), modeBtns, h('span', { class: 'label' }, 'Modell'), modelSel, levelBox),
      stage));
    freeView();
  },
};
