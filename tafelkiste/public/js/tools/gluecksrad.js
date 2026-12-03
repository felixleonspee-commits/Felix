import { h, store, lines, beep } from '../lib.js';
import { makeStage } from '../live.js';
import { icon } from '../icons.js';

const saved = store('gluecksrad', { names: 'Aylin\nBen\nCarla\nDeniz\nEmil\nFatma\nGreta\nHamid\nIda\nJonas', remove: true, sound: true });
const COLORS = ['#2d6a4f', '#a8742a', '#48514c', '#3f8a68', '#c49a5a', '#22302a', '#7a9e87', '#8a5a2b'];

export default {
  mount(root) {
    const s = saved.get();
    const ta = h('textarea', { class: 'input', id: 'gn', value: s.names, style: { minHeight: '240px' } });
    const remove = h('input', { type: 'checkbox', checked: s.remove });
    const sound = h('input', { type: 'checkbox', checked: s.sound });
    const drawn = h('div', { class: 'chips' });
    let names = lines(s.names);
    let out = [];
    let angle = 0;
    let spinning = false;

    const persist = () => saved.set({ names: ta.value, remove: remove.checked, sound: sound.checked });
    ta.oninput = () => { names = lines(ta.value); persist(); paint(); };
    remove.onchange = persist; sound.onchange = persist;

    const active = () => names.filter((n) => !out.includes(n));
    const { stage, content } = makeStage({ board: true });
    const canvas = h('canvas', { style: { width: '100%', height: '100%', touchAction: 'none' }, 'aria-hidden': 'true' });
    const wheelBox = h('div', { style: { position: 'relative', width: 'min(100%, 58vh)', aspectRatio: '1', margin: '0 auto', cursor: 'pointer' }, onclick: () => spin() },
      canvas,
      h('div', { 'aria-hidden': 'true', style: { position: 'absolute', top: '-6px', left: '50%', transform: 'translateX(-50%)', width: 0, height: 0, borderLeft: '18px solid transparent', borderRight: '18px solid transparent', borderTop: '34px solid var(--board-ink)', filter: 'drop-shadow(0 3px 2px rgba(0,0,0,.3))' } }));
    const result = h('div', { 'aria-live': 'assertive', style: { textAlign: 'center', fontSize: 'clamp(30px, 5vw, 64px)', fontWeight: 700, minHeight: '1.3em', letterSpacing: '-0.03em', marginTop: '18px' } });
    const spinBtn = h('button', { class: 'btn primary big', onclick: () => spin() }, icon('rotate'), 'Drehen');
    content.append(wheelBox, result, h('div', { class: 'row', style: { justifyContent: 'center', marginTop: '14px' } }, spinBtn));

    function paint() {
      const list = active();
      const dpr = window.devicePixelRatio || 1;
      const size = canvas.clientWidth || 500;
      canvas.width = size * dpr; canvas.height = size * dpr;
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);
      const r = size / 2;
      ctx.clearRect(0, 0, size, size);
      if (!list.length) {
        ctx.fillStyle = 'rgba(255,255,255,.08)';
        ctx.beginPath(); ctx.arc(r, r, r - 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#eef1e9'; ctx.font = '600 20px Outfit'; ctx.textAlign = 'center';
        ctx.fillText(names.length ? 'Alle waren dran' : 'Erst Namen eintragen', r, r);
        return;
      }
      const seg = (Math.PI * 2) / list.length;
      list.forEach((n, i) => {
        const a0 = angle + i * seg - Math.PI / 2;
        ctx.beginPath(); ctx.moveTo(r, r); ctx.arc(r, r, r - 4, a0, a0 + seg); ctx.closePath();
        ctx.fillStyle = COLORS[i % COLORS.length];
        if (list.length % COLORS.length === 1 && i === list.length - 1 && i > 0) ctx.fillStyle = COLORS[(i + 2) % COLORS.length];
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.stroke();
        ctx.save();
        const mid = a0 + seg / 2;
        const leftHalf = Math.cos(mid) < -0.01;
        ctx.translate(r, r); ctx.rotate(leftHalf ? mid + Math.PI : mid);
        ctx.fillStyle = '#fff';
        const fs = Math.max(11, Math.min(26, (r * seg) / 1.6, 340 / Math.max(6, n.length)));
        ctx.font = `600 ${fs}px Outfit, sans-serif`; ctx.textAlign = leftHalf ? 'left' : 'right'; ctx.textBaseline = 'middle';
        const label = n.length > 22 ? n.slice(0, 21) + '…' : n;
        ctx.fillText(label, leftHalf ? -(r - 18) : r - 18, 0);
        ctx.restore();
      });
      ctx.beginPath(); ctx.arc(r, r, r * 0.09, 0, Math.PI * 2); ctx.fillStyle = '#eef1e9'; ctx.fill();
    }

    function spin() {
      const list = active();
      if (spinning || !list.length) return;
      spinning = true; spinBtn.disabled = true; result.textContent = '';
      const seg = (Math.PI * 2) / list.length;
      const winner = Math.floor(Math.random() * list.length);
      // Zielwinkel: Mitte des Gewinnersegments unter dem Zeiger (oben), etwas Zufall im Segment
      const jitter = (Math.random() - 0.5) * seg * 0.7;
      const target = -(winner * seg + seg / 2 + jitter);
      const start = angle;
      const turns = 5 + Math.floor(Math.random() * 3);
      const TAU = Math.PI * 2;
      const delta = (((target - start) % TAU) + TAU) % TAU + turns * TAU;
      const dur = 4200 + Math.random() * 1200;
      const t0 = performance.now();
      let lastSeg = -1;
      const ease = (t) => 1 - Math.pow(1 - t, 4);
      const step = (now) => {
        const t = Math.min(1, (now - t0) / dur);
        angle = start + delta * ease(t);
        const cur = Math.floor((((-angle) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / seg);
        if (sound.checked && cur !== lastSeg) { lastSeg = cur; beep({ freq: 1200, dur: 0.025, vol: 0.08, type: 'square' }); }
        paint();
        if (t < 1) requestAnimationFrame(step);
        else {
          spinning = false; spinBtn.disabled = false;
          const name = list[winner];
          result.textContent = name;
          result.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 500, easing: 'cubic-bezier(.34,1.56,.64,1)' });
          if (sound.checked) beep({ freq: 880, dur: 0.15, times: 2, gap: 0.05 });
          if (remove.checked) { out.push(name); setTimeout(paint, 900); }
          drawnList();
        }
      };
      requestAnimationFrame(step);
    }

    function drawnList() {
      drawn.replaceChildren(...out.map((n) => h('span', { class: 'chip' }, n)));
    }

    const side = h('div', null,
      h('div', { class: 'panel stack' },
        h('h2', null, 'Namen'),
        h('div', { class: 'field' }, h('label', { for: 'gn', class: 'sr' }, 'Namen, einer pro Zeile'), ta, h('span', { class: 'hint' }, 'Einer pro Zeile. Bleibt in deinem Browser gespeichert.')),
        h('label', { class: 'check' }, remove, 'Gezogene Namen herausnehmen'),
        h('label', { class: 'check' }, sound, 'Ton')),
      h('div', { class: 'panel stack' },
        h('h2', null, 'Schon dran'),
        drawn,
        h('button', { class: 'btn sm', onclick: () => { out = []; drawnList(); paint(); result.textContent = ''; } }, icon('reset'), 'Alle wieder rein')));

    root.append(h('div', { class: 'tool-layout' }, side, stage));
    const ro = new ResizeObserver(() => paint());
    ro.observe(wheelBox);
    const key = (e) => { if (e.code === 'Space' && e.target === document.body) { e.preventDefault(); spin(); } };
    addEventListener('keydown', key);
    return () => { ro.disconnect(); removeEventListener('keydown', key); };
  },
};
