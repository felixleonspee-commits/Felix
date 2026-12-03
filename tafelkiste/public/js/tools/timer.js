import { h, store, mmss, beep } from '../lib.js';
import { makeStage } from '../live.js';
import { icon } from '../icons.js';

const saved = store('timer', { phases: [{ name: 'Einzelarbeit', min: 5 }, { name: 'Austausch mit dem Nachbarn', min: 3 }, { name: 'Besprechung', min: 7 }], sound: true });

export default {
  mount(root) {
    const s = saved.get();
    let phases = s.phases;
    let idx = 0;
    let remaining = phases[0]?.min * 60 || 300;
    let running = false;
    let lastTick = 0;
    let raf;

    const { stage, content } = makeStage({ board: true });
    const R = 46; const C = 2 * Math.PI * R;
    const ring = h('div', { style: { position: 'relative', width: 'min(100%, 62vh)', aspectRatio: '1', margin: '0 auto' } });
    ring.innerHTML = `<svg viewBox="0 0 100 100" style="width:100%;height:100%;transform:rotate(-90deg)"><circle cx="50" cy="50" r="${R}" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="5"/><circle class="arc" cx="50" cy="50" r="${R}" fill="none" stroke="#7fbf9c" stroke-width="5" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="0" style="transition:stroke-dashoffset .3s linear, stroke .4s"/></svg>`;
    const time = h('div', { class: 'mono', style: { position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 'clamp(54px, 13vh, 150px)', fontWeight: 600, letterSpacing: '-0.02em' } });
    ring.append(time);
    const phaseName = h('div', { style: { textAlign: 'center', fontSize: 'clamp(22px, 3.5vh, 40px)', fontWeight: 600, marginBottom: '16px', minHeight: '1.2em' } });
    const next = h('div', { style: { textAlign: 'center', opacity: '.65', marginTop: '14px', minHeight: '1.4em' } });
    const playBtn = h('button', { class: 'btn primary big', onclick: () => toggle() });
    const controls = h('div', { class: 'row no-print', style: { justifyContent: 'center', marginTop: '18px' } },
      h('button', { class: 'btn ghost big', onclick: () => add(-60), 'aria-label': 'Eine Minute weniger' }, '−1'),
      playBtn,
      h('button', { class: 'btn ghost big', onclick: () => add(60), 'aria-label': 'Eine Minute mehr' }, '+1'),
      h('button', { class: 'btn ghost big', onclick: () => jump(idx + 1), 'aria-label': 'Nächste Phase' }, 'Weiter'),
      h('button', { class: 'btn ghost icon big', onclick: () => reset(), 'aria-label': 'Zurücksetzen' }, icon('reset')));
    content.append(phaseName, ring, next, controls);
    content.style.justifyContent = 'center';

    const total = () => (phases[idx]?.min || 0) * 60;
    function paint() {
      time.textContent = mmss(remaining);
      const p = phases[idx];
      phaseName.textContent = p ? (phases.length > 1 ? `${idx + 1}/${phases.length} · ${p.name}` : p.name) : 'Fertig';
      const n = phases[idx + 1];
      next.textContent = n ? `Danach: ${n.name} (${n.min} min)` : '';
      const arc = ring.querySelector('.arc');
      const frac = total() ? remaining / total() : 0;
      arc.style.strokeDashoffset = String(C * (1 - frac));
      arc.style.stroke = remaining <= 10 && remaining > 0 ? '#e0a458' : remaining === 0 ? '#e0a458' : '#7fbf9c';
      playBtn.replaceChildren(icon(running ? 'pause' : 'play'), running ? 'Pause' : 'Start');
    }
    function loop(now) {
      if (!running) return;
      const dt = (now - lastTick) / 1000;
      lastTick = now;
      const before = Math.ceil(remaining);
      remaining = Math.max(0, remaining - dt);
      const after = Math.ceil(remaining);
      if (after !== before && after <= 3 && after > 0 && sound.checked) beep({ freq: 520, dur: 0.08, vol: 0.15 });
      if (remaining === 0) {
        if (sound.checked) beep({ freq: 880, dur: 0.35, times: 3, gap: 0.12 });
        stage.animate([{ background: '#3d5a49' }, { background: 'var(--board)' }], { duration: 1200 });
        if (idx < phases.length - 1) { idx++; remaining = total(); }
        else { running = false; }
      }
      paint();
      raf = requestAnimationFrame(loop);
    }
    function toggle() {
      if (!phases.length) return;
      if (remaining === 0 && idx >= phases.length - 1) reset();
      running = !running;
      if (running) { lastTick = performance.now(); raf = requestAnimationFrame(loop); }
      paint();
    }
    function add(sec) { remaining = Math.max(0, remaining + sec); if (remaining > total()) phases[idx] && (phases[idx] = { ...phases[idx], min: Math.ceil(remaining / 60) }); paint(); }
    function jump(i) { if (i >= phases.length) return; idx = i; remaining = total(); paint(); }
    function reset() { running = false; cancelAnimationFrame(raf); idx = 0; remaining = total(); paint(); }

    // Seitenleiste: schnelle Zeiten und Ablauf
    const sound = h('input', { type: 'checkbox', checked: s.sound, onchange: () => persist() });
    const listEl = h('div', { class: 'list-edit' });
    function persist() { saved.set({ phases, sound: sound.checked }); }
    function drawList() {
      listEl.replaceChildren(...phases.map((p, i) => h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 76px auto', gap: '6px' } },
        h('input', { class: 'input', value: p.name, 'aria-label': 'Name der Phase', oninput: (e) => { p.name = e.target.value; persist(); paint(); } }),
        h('input', { class: 'input mono', type: 'number', min: 0.5, step: 0.5, value: p.min, 'aria-label': 'Minuten', oninput: (e) => { p.min = Math.max(0.5, Number(e.target.value) || 1); persist(); if (!running && i === idx) remaining = total(); paint(); } }),
        h('button', { class: 'btn icon ghost', 'aria-label': 'Phase löschen', disabled: phases.length < 2, onclick: () => { phases.splice(i, 1); persist(); drawList(); reset(); } }, icon('x')))));
    }
    drawList();
    const quick = h('div', { class: 'row' }, [1, 2, 3, 5, 10, 15, 20].map((m) =>
      h('button', { class: 'btn sm', onclick: () => { phases = [{ name: `${m} ${m === 1 ? 'Minute' : 'Minuten'}`, min: m }]; persist(); drawList(); reset(); } }, `${m}′`)));

    root.append(h('div', { class: 'tool-layout' },
      h('div', null,
        h('div', { class: 'panel stack' }, h('h2', null, 'Schnellstart'), quick),
        h('div', { class: 'panel stack' }, h('h2', null, 'Ablauf'), h('p', { class: 'small muted' }, 'Mehrere Phasen laufen nacheinander. Minuten pro Phase rechts.'), listEl,
          h('button', { class: 'btn sm ghost', onclick: () => { phases.push({ name: 'Neue Phase', min: 5 }); persist(); drawList(); paint(); } }, icon('plus'), 'Phase'),
          h('label', { class: 'check' }, sound, 'Ton am Ende jeder Phase'))),
      stage));
    paint();
    const key = (e) => { if (e.code === 'Space' && !['INPUT', 'TEXTAREA', 'BUTTON'].includes(e.target.tagName)) { e.preventDefault(); toggle(); } };
    addEventListener('keydown', key);
    return () => { running = false; cancelAnimationFrame(raf); removeEventListener('keydown', key); };
  },
};
