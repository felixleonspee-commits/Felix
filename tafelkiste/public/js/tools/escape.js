import { h, store, beep, mmss } from '../lib.js';
import { makeStage } from '../live.js';
import { icon } from '../icons.js';

const SAMPLE = {
  title: 'Das verschwundene Klassenbuch',
  story: 'Das Klassenbuch ist im Lehrerzimmer eingeschlossen. Fünf Schlösser trennen euch davon. Schafft ihr es, bevor die Pause vorbei ist?',
  minutes: 20,
  riddles: [
    { q: 'Auf dem Tisch krabbeln drei Spinnen und zwei Käfer. Wie viele Beine sind das zusammen?', a: '36', hint: 'Spinnen haben acht Beine, Käfer sechs.' },
    { q: 'Ich habe Städte, aber keine Häuser. Wälder, aber keine Bäume. Wasser, aber keine Fische. Was bin ich?', a: 'Karte', hint: 'Man braucht mich im Erdkundeunterricht.' },
    { q: 'Setzt die Reihe fort: 3, 6, 12, 24, …', a: '48', hint: 'Jede Zahl ist das Doppelte der vorherigen.' },
    { q: 'Auf einem Zettel steht TDIVMF. Jeder Buchstabe ist um eins im Alphabet verrutscht. Wie heißt das Wort?', a: 'Schule', hint: 'Geht bei jedem Buchstaben einen Schritt zurück: T wird zu S.' },
    { q: 'Das letzte Schloss: Zählt die Lösungen von Schloss 1 und Schloss 3 zusammen.', a: '84', hint: '36 plus 48.' },
  ],
};
const saved = store('escape', SAMPLE);
const norm = (s) => String(s).toLocaleUpperCase('de-DE').replace(/\s+/g, '').trim();

export default {
  mount(root) {
    let room = saved.get();
    let phase = 'intro'; let step = 0; let left = 0; let timer = null; let hints = 0; let showHint = false; let timeEl = null;
    const { stage, content } = makeStage({ board: true });
    const side = h('div');

    function editor() {
      const title = h('input', { class: 'input', value: room.title, 'aria-label': 'Titel' });
      const story = h('textarea', { class: 'input', value: room.story, style: { minHeight: '90px' }, 'aria-label': 'Geschichte' });
      const minutes = h('input', { class: 'input mono', type: 'number', min: 1, max: 90, value: room.minutes, 'aria-label': 'Minuten' });
      const list = h('div', { class: 'stack' });
      const persist = () => { room = { title: title.value, story: story.value, minutes: Number(minutes.value) || 20, riddles: room.riddles }; saved.set(room); };
      [title, story, minutes].forEach((el) => el.addEventListener('input', () => { persist(); if (phase === 'intro') draw(); }));
      function drawList() {
        list.replaceChildren(...room.riddles.map((r, i) => h('div', { style: { border: '1px solid var(--line)', borderRadius: '14px', padding: '12px', display: 'grid', gap: '8px' } },
          h('div', { class: 'row', style: { justifyContent: 'space-between' } }, h('b', null, `Schloss ${i + 1}`),
            h('button', { class: 'btn icon ghost sm', 'aria-label': 'Schloss löschen', disabled: room.riddles.length < 2, onclick: () => { room.riddles.splice(i, 1); persist(); drawList(); } }, icon('x'))),
          h('textarea', { class: 'input', value: r.q, placeholder: 'Rätsel', style: { minHeight: '70px' }, oninput: (e) => { r.q = e.target.value; persist(); } }),
          h('input', { class: 'input', value: r.a, placeholder: 'Lösung', oninput: (e) => { r.a = e.target.value; persist(); } }),
          h('input', { class: 'input', value: r.hint, placeholder: 'Tipp (optional)', oninput: (e) => { r.hint = e.target.value; persist(); } }))));
      }
      drawList();
      side.replaceChildren(h('div', { class: 'panel stack' },
        h('h2', null, 'Escape-Room bauen'),
        h('div', { class: 'field' }, h('span', { class: 'label' }, 'Titel'), title),
        h('div', { class: 'field' }, h('span', { class: 'label' }, 'Geschichte zum Einstieg'), story),
        h('div', { class: 'field' }, h('span', { class: 'label' }, 'Zeit in Minuten'), minutes),
        list,
        h('button', { class: 'btn sm', onclick: () => { room.riddles.push({ q: '', a: '', hint: '' }); persist(); drawList(); } }, icon('plus'), 'Schloss hinzufügen'),
        h('button', { class: 'btn sm ghost', onclick: () => { if (confirm('Beispiel-Raum laden? Deine Rätsel werden ersetzt.')) { room = structuredClone(SAMPLE); saved.set(room); editor(); reset(); } } }, icon('reset'), 'Beispiel laden'),
        h('p', { class: 'small muted' }, 'Groß- und Kleinschreibung sowie Leerzeichen spielen bei der Lösung keine Rolle. Tipp: Rätsel am Board zeigen und die Lösungen geheim halten, also diese Leiste im Vollbild ausblenden.')));
    }

    function reset() { clearInterval(timer); phase = 'intro'; step = 0; hints = 0; showHint = false; draw(); }
    function start() {
      const valid = room.riddles.filter((r) => r.q.trim() && r.a.trim());
      if (!valid.length) return;
      phase = 'play'; step = 0; hints = 0; showHint = false; left = room.minutes * 60;
      timer = setInterval(() => {
        left--;
        if (left <= 0) { clearInterval(timer); phase = 'lost'; beep({ freq: 200, dur: 0.6, type: 'sawtooth', vol: 0.1 }); draw(); }
        else if (timeEl) { timeEl.textContent = mmss(left); timeEl.style.color = left <= 60 ? '#e0a458' : 'inherit'; }
      }, 1000);
      draw();
    }
    function tryAnswer(val, input) {
      const r = playable()[step];
      if (norm(val) === norm(r.a)) {
        beep({ freq: 660, times: 3, dur: 0.08, gap: 0.03 });
        step++; showHint = false;
        if (step >= playable().length) { clearInterval(timer); phase = 'won'; beep({ freq: 880, times: 5, dur: 0.1, gap: 0.04 }); }
        draw();
      } else {
        beep({ freq: 180, dur: 0.2, type: 'square', vol: 0.08 });
        input.parentElement.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-12px)' }, { transform: 'translateX(12px)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(0)' }], { duration: 380 });
        input.select();
      }
    }
    const playable = () => room.riddles.filter((r) => r.q.trim() && r.a.trim());

    function locks() {
      const n = playable().length;
      return h('div', { style: { display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' } }, Array.from({ length: n }, (_, i) =>
        h('div', { style: { width: '50px', height: '50px', borderRadius: '14px', display: 'grid', placeItems: 'center', background: i < step ? '#7fbf9c' : i === step && phase === 'play' ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.07)', color: i < step ? 'var(--board)' : 'var(--board-ink)', transition: 'background .4s' } }, icon(i < step ? 'unlock' : 'lock'))));
    }
    function draw() {
      const box = h('div', { style: { flex: '1', display: 'grid', placeItems: 'center', textAlign: 'center', gap: '22px', padding: '10px 0' } });
      if (phase === 'intro') {
        box.append(h('div', { style: { maxWidth: '720px' } },
          h('div', { style: { display: 'grid', placeItems: 'center', marginBottom: '18px' } }, h('div', { style: { width: '72px' } }, icon('escape'))),
          h('h2', { style: { fontSize: 'clamp(32px, 5vw, 58px)', marginBottom: '16px' } }, room.title || 'Escape-Room'),
          h('p', { style: { fontSize: '21px', opacity: '.8', marginBottom: '28px' } }, room.story),
          h('p', { class: 'mono', style: { opacity: '.6', marginBottom: '22px' } }, `${playable().length} Schlösser · ${room.minutes} Minuten`),
          h('button', { class: 'btn primary big', onclick: start, disabled: !playable().length }, icon('play'), 'Los geht’s')));
      } else if (phase === 'play') {
        const r = playable()[step];
        const inp = h('input', { class: 'input mono', 'aria-label': 'Lösung', autocomplete: 'off', placeholder: 'Lösung', style: { fontSize: '28px', textAlign: 'center', maxWidth: '360px', background: 'rgba(255,255,255,.95)', color: 'var(--ink)' } });
        box.append(h('div', { style: { width: '100%', maxWidth: '820px', display: 'grid', gap: '22px' } },
          (timeEl = h('div', { class: 'mono', style: { fontSize: '34px', fontWeight: 600, color: left <= 60 ? '#e0a458' : 'inherit' } }, mmss(left))),
          locks(),
          h('div', { style: { fontSize: '15px', opacity: '.6', marginTop: '6px' } }, `Schloss ${step + 1}`),
          h('p', { style: { fontSize: 'clamp(24px, 3.4vw, 38px)', fontWeight: 600, lineHeight: '1.3' } }, r.q),
          h('form', { class: 'row', style: { justifyContent: 'center' }, onsubmit: (e) => { e.preventDefault(); tryAnswer(inp.value, inp); } }, inp, h('button', { class: 'btn primary big', type: 'submit' }, icon('unlock'), 'Öffnen')),
          r.hint ? (showHint ? h('p', { style: { background: 'rgba(224,164,88,.15)', color: '#f0c98a', padding: '12px 18px', borderRadius: '14px', fontSize: '19px' } }, r.hint)
            : h('div', null, h('button', { class: 'btn ghost', onclick: () => { showHint = true; hints++; draw(); } }, 'Tipp anzeigen'))) : null));
        setTimeout(() => inp.focus(), 30);
      } else {
        const won = phase === 'won';
        box.append(h('div', null,
          h('div', { style: { fontSize: 'clamp(36px, 6vw, 72px)', fontWeight: 700, animation: 'pop .6s var(--ease)' } }, won ? 'Ausgebrochen!' : 'Die Zeit ist um'),
          h('p', { style: { fontSize: '22px', opacity: '.8', margin: '14px 0 26px' } }, won
            ? `Alle ${playable().length} Schlösser in ${mmss(room.minutes * 60 - left)} geknackt, mit ${hints} ${hints === 1 ? 'Tipp' : 'Tipps'}.`
            : `${step} von ${playable().length} Schlössern geöffnet.`),
          locks(),
          h('div', { style: { marginTop: '28px' } }, h('button', { class: 'btn primary big', onclick: reset }, icon('reset'), 'Nochmal'))));
      }
      content.replaceChildren(box);
    }
    root.append(h('div', { class: 'tool-layout' }, side, stage));
    editor();
    draw();
    return () => clearInterval(timer);
  },
};
