import { h, store, micLevel, toast, beep, mmss } from '../lib.js';
import { makeStage } from '../live.js';
import { icon } from '../icons.js';

const saved = store('fluesterwelt', { limit: 45, every: 20, goal: 10 });

// Kleine Tierfiguren aus Grundformen, jeweils im 60er-Raster.
const ANIMALS = {
  Hase: '<ellipse cx="30" cy="42" rx="16" ry="13" fill="#d9cbb5"/><circle cx="40" cy="30" r="9" fill="#d9cbb5"/><ellipse cx="37" cy="13" rx="3.5" ry="11" fill="#d9cbb5"/><ellipse cx="44" cy="14" rx="3.5" ry="10" fill="#cbb999"/><circle cx="43" cy="29" r="1.6" fill="#22302a"/><circle cx="15" cy="40" r="4" fill="#fff"/>',
  Igel: '<path d="M8 46 Q12 22 32 22 Q50 22 52 40 L54 46Z" fill="#7a5a3a"/><path d="M14 28l-4-6M22 23l-2-7M31 21v-7M40 23l3-6M47 29l5-4" stroke="#5a4028" stroke-width="3" stroke-linecap="round"/><ellipse cx="50" cy="43" rx="8" ry="5" fill="#d9b48a"/><circle cx="57" cy="42" r="1.8" fill="#22302a"/><circle cx="50" cy="40" r="1.4" fill="#22302a"/>',
  Vogel: '<ellipse cx="30" cy="36" rx="15" ry="12" fill="#6f9fc8"/><circle cx="42" cy="26" r="8" fill="#6f9fc8"/><path d="M49 25l7 2-7 2z" fill="#e0a458"/><circle cx="44" cy="24" r="1.6" fill="#22302a"/><path d="M18 34 Q26 26 34 36" fill="#5584ad"/><path d="M26 48v6M32 48v6" stroke="#e0a458" stroke-width="2"/>',
  Schnecke: '<path d="M6 50 H50 Q56 50 56 44 L52 40 H10Z" fill="#c9b27a"/><circle cx="26" cy="34" r="14" fill="#a8742a"/><path d="M26 34m-8 0a8 8 0 1 0 8-8 5 5 0 1 0 5 5" stroke="#7a5420" stroke-width="2.5" fill="none"/><path d="M50 40l2-10M54 41l5-8" stroke="#c9b27a" stroke-width="2.5" stroke-linecap="round"/>',
  Fuchs: '<ellipse cx="28" cy="40" rx="15" ry="10" fill="#d0763a"/><path d="M12 40 Q0 30 6 22 Q12 34 20 36Z" fill="#d0763a"/><circle cx="6" cy="23" r="3" fill="#fff"/><path d="M38 22 L56 30 L40 40Z" fill="#d0763a"/><path d="M40 22l2-8 5 9zM48 26l5-7 1 9z" fill="#b35f2a"/><circle cx="56" cy="30" r="2" fill="#22302a"/><circle cx="45" cy="28" r="1.5" fill="#22302a"/>',
  Frosch: '<ellipse cx="30" cy="40" rx="18" ry="12" fill="#6aa35a"/><circle cx="20" cy="27" r="7" fill="#6aa35a"/><circle cx="40" cy="27" r="7" fill="#6aa35a"/><circle cx="20" cy="26" r="3.5" fill="#fff"/><circle cx="40" cy="26" r="3.5" fill="#fff"/><circle cx="20" cy="26" r="1.8" fill="#22302a"/><circle cx="40" cy="26" r="1.8" fill="#22302a"/><path d="M22 42 Q30 48 38 42" stroke="#3f6b33" stroke-width="2" fill="none"/>',
  Maus: '<ellipse cx="30" cy="42" rx="14" ry="10" fill="#a9a39a"/><circle cx="43" cy="36" r="7" fill="#a9a39a"/><circle cx="40" cy="28" r="5" fill="#c8c1b6"/><circle cx="47" cy="35" r="1.4" fill="#22302a"/><circle cx="50" cy="38" r="1.6" fill="#e08a8a"/><path d="M16 44 Q4 44 6 34" stroke="#a9a39a" stroke-width="2" fill="none"/>',
  Marienkäfer: '<ellipse cx="30" cy="40" rx="15" ry="13" fill="#c8402e"/><path d="M30 27v26" stroke="#22302a" stroke-width="2"/><circle cx="30" cy="26" r="7" fill="#22302a"/><circle cx="23" cy="36" r="3" fill="#22302a"/><circle cx="37" cy="36" r="3" fill="#22302a"/><circle cx="24" cy="46" r="2.5" fill="#22302a"/><circle cx="36" cy="46" r="2.5" fill="#22302a"/>',
  Ente: '<ellipse cx="28" cy="42" rx="17" ry="10" fill="#f0d36a"/><circle cx="42" cy="28" r="8" fill="#f0d36a"/><path d="M49 28l8 2-8 3z" fill="#e0843a"/><circle cx="44" cy="26" r="1.6" fill="#22302a"/><path d="M14 38 Q24 32 30 42" fill="#e3c252"/>',
  Eule: '<ellipse cx="30" cy="38" rx="15" ry="18" fill="#8a6a4a"/><ellipse cx="30" cy="44" rx="9" ry="10" fill="#c9ab84"/><circle cx="24" cy="30" r="6" fill="#fff"/><circle cx="36" cy="30" r="6" fill="#fff"/><circle cx="24" cy="30" r="3" fill="#22302a"/><circle cx="36" cy="30" r="3" fill="#22302a"/><path d="M28 35l2 4 2-4z" fill="#e0a458"/><path d="M16 22l4 4M44 22l-4 4" stroke="#8a6a4a" stroke-width="4" stroke-linecap="round"/>',
};
const NAMES = Object.keys(ANIMALS);

export default {
  mount(root) {
    const s = saved.get();
    let stop = null;
    let smooth = 0;
    let quietFor = 0;
    let loudFor = 0;
    let animals = [];
    let last = 0;
    let celebrated = false;

    const { stage, content } = makeStage({ board: true });
    const meadow = h('div', { style: { position: 'relative', flex: '1', minHeight: '380px', borderRadius: '22px', overflow: 'hidden', background: 'linear-gradient(#b9d9ea 0%, #dcecef 52%, #9cc48a 52%, #7fae6c 100%)' } });
    meadow.innerHTML = '<svg viewBox="0 0 400 200" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%"><circle cx="340" cy="38" r="20" fill="#f5d77a"/><path d="M0 108 Q60 80 120 104 T240 100 T400 96 V200 H0Z" fill="#a9cf95"/><path d="M0 130 Q100 112 200 128 T400 120 V200 H0Z" fill="#8fbd7a"/></svg>';
    const status = h('div', { style: { display: 'flex', justifyContent: 'space-between', gap: '16px', marginTop: '16px', alignItems: 'center', flexWrap: 'wrap' } });
    const bar = h('div', { style: { flex: '1', minWidth: '200px', height: '14px', borderRadius: '8px', background: 'rgba(255,255,255,.1)', overflow: 'hidden' } });
    const barFill = h('div', { style: { height: '100%', width: '0%', background: '#7fbf9c', transition: 'width .3s linear' } });
    bar.append(barFill);
    const msg = h('div', { style: { fontWeight: 600, fontSize: '20px' } }, 'Mikrofon starten, dann wird es spannend.');
    const startBtn = h('button', { class: 'btn primary', onclick: () => (stop ? off() : on()) }, icon('mic'), 'Starten');
    status.append(msg, bar, startBtn);
    content.append(meadow, status);

    const limit = h('input', { type: 'range', min: 15, max: 90, value: s.limit, oninput: persist });
    const every = h('input', { class: 'input mono', type: 'number', min: 5, max: 300, value: s.every, oninput: persist });
    const goal = h('input', { class: 'input mono', type: 'number', min: 1, max: 30, value: s.goal, oninput: persist });
    function persist() { saved.set({ limit: Number(limit.value), every: Number(every.value) || 20, goal: Number(goal.value) || 10 }); }

    function placeAnimal() {
      const name = NAMES[animals.length % NAMES.length];
      const x = 6 + Math.random() * 82;
      const y = 56 + Math.random() * 30;
      const size = 70 + (y - 56) * 2.2;
      const el = h('div', { title: name, style: { position: 'absolute', left: x + '%', top: y + '%', width: size + 'px', transform: 'translate(-50%, -100%)', zIndex: String(Math.round(y)) } });
      el.innerHTML = `<svg viewBox="0 0 60 60" style="overflow:visible;transform-origin:50% 100%;animation:pop .8s cubic-bezier(.34,1.56,.64,1)">${ANIMALS[name]}</svg>`;
      el.animate([{ transform: 'translate(-50%, -100%)' }, { transform: 'translate(-50%, -106%)' }, { transform: 'translate(-50%, -100%)' }], { duration: 2600 + Math.random() * 1200, iterations: Infinity, delay: 900 });
      meadow.append(el);
      animals.push(el);
      beep({ freq: 660 + animals.length * 40, dur: 0.12, vol: 0.12 });
    }
    function scare() {
      const el = animals.pop();
      if (!el) return;
      el.getAnimations().forEach((a) => a.cancel());
      el.animate([{ transform: 'translate(-50%, -100%)', opacity: 1 }, { transform: 'translate(200%, -140%)', opacity: 0 }], { duration: 700, easing: 'ease-in' }).onfinish = () => el.remove();
    }

    async function on() {
      try {
        last = performance.now();
        stop = await micLevel((lvl) => {
          const now = performance.now();
          const dt = (now - last) / 1000;
          last = now;
          smooth = smooth * 0.9 + lvl * 0.1;
          const lim = Number(limit.value);
          const target = Number(every.value) || 20;
          const g = Number(goal.value) || 10;
          if (smooth > lim) {
            loudFor += dt; quietFor = Math.max(0, quietFor - dt * 2);
            if (loudFor > 2.5) { loudFor = 0; scare(); celebrated = false; }
            msg.textContent = 'Psst! Die Tiere erschrecken sich.';
          } else {
            loudFor = Math.max(0, loudFor - dt);
            quietFor += dt;
            if (quietFor >= target && animals.length < g) { quietFor = 0; placeAnimal(); }
            msg.textContent = animals.length >= g ? 'Alle Tiere sind da. Super leise!' : `${animals.length} von ${g} Tieren · nächstes in ${mmss(target - quietFor)}`;
          }
          if (animals.length >= g && !celebrated) { celebrated = true; beep({ freq: 784, dur: 0.18, times: 4, gap: 0.06 }); }
          barFill.style.width = Math.min(100, (quietFor / target) * 100) + '%';
          barFill.style.background = smooth > lim ? '#e08a6a' : '#7fbf9c';
        });
        startBtn.replaceChildren(icon('pause'), 'Pause');
      } catch {
        toast('Kein Zugriff aufs Mikrofon. Bitte im Browser erlauben.');
      }
    }
    function off() { if (stop) stop(); stop = null; startBtn.replaceChildren(icon('mic'), 'Weiter'); msg.textContent = 'Pausiert'; }

    root.append(h('div', { class: 'tool-layout' },
      h('div', { class: 'panel stack' },
        h('h2', null, 'So funktioniert es'),
        h('p', { class: 'small muted' }, 'Bleibt die Klasse leise, kommt nach der eingestellten Zeit ein Tier auf die Wiese. Wird es länger als zwei Sekunden laut, läuft das letzte wieder weg.'),
        h('div', { class: 'field' }, h('span', { class: 'label' }, 'Wie leise muss es sein?'), limit, h('span', { class: 'hint' }, 'Links streng, rechts großzügig.')),
        h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' } },
          h('div', { class: 'field' }, h('span', { class: 'label' }, 'Sekunden pro Tier'), every),
          h('div', { class: 'field' }, h('span', { class: 'label' }, 'Ziel'), goal)),
        h('button', { class: 'btn sm', onclick: () => { animals.forEach((a) => a.remove()); animals = []; quietFor = 0; celebrated = false; } }, icon('reset'), 'Wiese leeren')),
      stage));
    return () => off();
  },
};
