import { h, store } from '../lib.js';
import { makeStage } from '../live.js';
import { icon } from '../icons.js';

const saved = store('winkel', { snap: 5, protractor: true, reflex: true });

export function angleType(a) {
  if (a === 0) return 'Nullwinkel';
  if (a < 90) return 'spitzer Winkel';
  if (a === 90) return 'rechter Winkel';
  if (a < 180) return 'stumpfer Winkel';
  if (a === 180) return 'gestreckter Winkel';
  if (a < 360) return 'überstumpfer Winkel';
  return 'Vollwinkel';
}

export default {
  mount(root) {
    const s = saved.get();
    let deg = 50;
    let hidden = false;
    const { stage, content } = makeStage();
    const NS = 'http://www.w3.org/2000/svg';
    const svgEl = document.createElementNS(NS, 'svg');
    svgEl.setAttribute('viewBox', '-220 -220 440 440');
    Object.assign(svgEl.style, { width: '100%', maxHeight: '62vh', touchAction: 'none', userSelect: 'none' });
    const readout = h('div', { style: { textAlign: 'center' } });
    content.append(svgEl, readout);

    const snap = h('select', { class: 'input', value: String(s.snap), onchange: persist }, [1, 5, 15].map((v) => h('option', { value: String(v) }, `${v}°-Schritte`)));
    const prot = h('input', { type: 'checkbox', checked: s.protractor, onchange: () => { persist(); draw(); } });
    const reflex = h('input', { type: 'checkbox', checked: s.reflex, onchange: () => { persist(); if (!reflex.checked && deg > 180) deg = 180; draw(); } });
    function persist() { saved.set({ snap: Number(snap.value), protractor: prot.checked, reflex: reflex.checked }); }

    function draw() {
      const R = 180;
      const rad = (deg * Math.PI) / 180;
      const x2 = Math.cos(rad) * R; const y2 = -Math.sin(rad) * R;
      const ar = 62;
      const large = deg > 180 ? 1 : 0;
      const arc = deg >= 360 ? `M ${ar} 0 A ${ar} ${ar} 0 1 0 ${-ar} 0 A ${ar} ${ar} 0 1 0 ${ar} 0`
        : `M ${ar} 0 A ${ar} ${ar} 0 ${large} 0 ${Math.cos(rad) * ar} ${-Math.sin(rad) * ar}`;
      let ticks = '';
      if (prot.checked) {
        for (let a = 0; a < 360; a += 5) {
          if (!reflex.checked && a > 180) break;
          const r1 = a % 10 === 0 ? 192 : 198; const t = (a * Math.PI) / 180;
          ticks += `<line x1="${Math.cos(t) * r1}" y1="${-Math.sin(t) * r1}" x2="${Math.cos(t) * 206}" y2="${-Math.sin(t) * 206}" stroke="#7a817c" stroke-width="${a % 30 === 0 ? 2 : 1}"/>`;
          if (a % 30 === 0) ticks += `<text x="${Math.cos(t) * 176}" y="${-Math.sin(t) * 176 + 4}" font-size="12" text-anchor="middle" fill="#7a817c" font-family="Outfit">${a}</text>`;
        }
        ticks = `<circle r="206" fill="none" stroke="#dcd5c5"/>${ticks}`;
      }
      const square = deg === 90 ? '<path d="M 30 0 V -30 H 0" fill="none" stroke="#a8742a" stroke-width="3"/>' : '';
      svgEl.innerHTML = `${ticks}
        <path d="${deg === 90 ? '' : arc}" fill="${deg >= 360 ? 'rgba(168,116,42,.15)' : 'none'}" stroke="#a8742a" stroke-width="4"/>${square}
        <line x1="0" y1="0" x2="${R}" y2="0" stroke="#1d2320" stroke-width="6" stroke-linecap="round"/>
        <line x1="0" y1="0" x2="${x2}" y2="${y2}" stroke="#2d6a4f" stroke-width="6" stroke-linecap="round"/>
        <circle r="7" fill="#1d2320"/>
        <circle class="handle" cx="${x2}" cy="${y2}" r="18" fill="#2d6a4f" stroke="#fff" stroke-width="4" style="cursor:grab"/>`;
      readout.replaceChildren(
        h('div', { class: 'mono', style: { fontSize: 'clamp(44px, 7vw, 84px)', fontWeight: 600, lineHeight: '1', filter: hidden ? 'blur(14px)' : 'none', transition: 'filter .4s' } }, `${deg}°`),
        h('div', { style: { fontSize: 'clamp(20px, 2.6vw, 30px)', color: 'var(--ink-2)', marginTop: '6px', filter: hidden ? 'blur(10px)' : 'none' } }, angleType(deg)));
    }

    let dragging = false;
    const toDeg = (e) => {
      const pt = svgEl.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      const p = pt.matrixTransform(svgEl.getScreenCTM().inverse());
      let a = (Math.atan2(-p.y, p.x) * 180) / Math.PI;
      if (a < 0) a += 360;
      const st = Number(snap.value);
      a = Math.round(a / st) * st;
      if (!reflex.checked && a > 180) a = a > 270 ? 0 : 180;
      return a;
    };
    svgEl.addEventListener('pointerdown', (e) => { dragging = true; svgEl.setPointerCapture(e.pointerId); deg = toDeg(e); draw(); });
    svgEl.addEventListener('pointermove', (e) => { if (dragging) { const a = toDeg(e); deg = deg >= 300 && a < 60 ? 360 : a; draw(); } });
    svgEl.addEventListener('pointerup', () => { dragging = false; });

    const presets = h('div', { class: 'row' }, [30, 45, 90, 135, 180, 270, 360].map((a) =>
      h('button', { class: 'btn sm', onclick: () => { if (!reflex.checked && a > 180) reflex.click(); deg = a; draw(); } }, `${a}°`)));
    const quiz = h('button', { class: 'btn primary', onclick: () => {
      if (hidden) { hidden = false; quiz.lastChild.textContent = 'Schätzrunde'; draw(); return; }
      const max = reflex.checked ? 350 : 175;
      deg = 5 * (1 + Math.floor(Math.random() * (max / 5)));
      hidden = true; quiz.lastChild.textContent = 'Auflösen'; draw();
    } }, icon('eye'), h('span', null, 'Schätzrunde'));

    root.append(h('div', { class: 'tool-layout' },
      h('div', { class: 'panel stack' },
        h('h2', null, 'Winkel'),
        h('p', { class: 'small muted' }, 'Den grünen Punkt ziehen. Pfeiltasten drehen in kleinen Schritten.'),
        presets,
        h('div', { class: 'field' }, h('span', { class: 'label' }, 'Einrasten'), snap),
        h('label', { class: 'check' }, prot, 'Winkelmesser einblenden'),
        h('label', { class: 'check' }, reflex, 'Über 180° erlauben'),
        h('div', null, quiz),
        h('p', { class: 'small muted' }, 'Schätzrunde: Ein zufälliger Winkel erscheint ohne Zahl. Die Klasse schätzt, dann löst du auf.')),
      stage));
    const key = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { deg = Math.min(reflex.checked ? 360 : 180, deg + 1); draw(); e.preventDefault(); }
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { deg = Math.max(0, deg - 1); draw(); e.preventDefault(); }
    };
    addEventListener('keydown', key);
    draw();
    return () => removeEventListener('keydown', key);
  },
};
