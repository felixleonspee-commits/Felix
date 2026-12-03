import { h, store, shuffle, beep, mmss } from '../lib.js';
import { makeStage } from '../live.js';
import { icon } from '../icons.js';

const saved = store('begriffe', {
  words: 'Fotosynthese; Pflanze, Licht, Sauerstoff\nVulkan; Lava, Berg, Ausbruch\nDemokratie; Wahl, Volk, Regierung\nThermometer; Temperatur, Grad, messen\nKompass; Norden, Richtung, Nadel\nPyramide; Ägypten, Dreieck, Pharao\nGleichung; Mathe, x, gleich\nBibliothek; Bücher, ausleihen, lesen\nRegenbogen; Farben, Sonne, Regen\nMagnet; anziehen, Eisen, Pol\nKlassenfahrt; Reise, Jugendherberge, Ausflug\nHausaufgaben; Schule, zu Hause, erledigen\nTrampolin; springen, hüpfen, Sport\nMikroskop; vergrößern, klein, Linse\nAlphabet; Buchstaben, ABC, Reihenfolge',
  teams: 2, seconds: 60, taboo: true,
});

export default {
  mount(root) {
    const s = saved.get();
    let teams = s.teams; let seconds = s.seconds;
    let deck = []; let scores = []; let team = 0; let phase = 'ready'; let left = 0; let current = null; let roundLog = []; let timer = null;
    const wordsTa = h('textarea', { class: 'input', value: s.words, style: { minHeight: '200px' }, 'aria-label': 'Begriffe' });
    const taboo = h('input', { type: 'checkbox', checked: s.taboo });
    const secIn = h('input', { class: 'input mono', type: 'number', min: 15, max: 300, step: 15, value: seconds, 'aria-label': 'Sekunden pro Runde' });
    const { stage, content } = makeStage({ board: true });
    const persist = () => saved.set({ words: wordsTa.value, teams, seconds: Number(secIn.value) || 60, taboo: taboo.checked });
    [wordsTa, secIn].forEach((el) => (el.oninput = persist));
    taboo.onchange = () => { persist(); draw(); };

    const parse = () => wordsTa.value.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const [w, t = ''] = l.split(/\s*;\s*/); return { w, taboo: t.split(',').map((x) => x.trim()).filter(Boolean) }; });
    function newGame() { clearInterval(timer); deck = shuffle(parse()); scores = Array(teams).fill(0); team = 0; phase = 'ready'; draw(); }
    function next() { current = deck.shift() || null; if (!current) { endRound(); } }
    function startRound() {
      seconds = Number(secIn.value) || 60; left = seconds; roundLog = []; phase = 'play'; next();
      if (!current) return;
      timer = setInterval(() => { left--; if (left <= 3 && left > 0) beep({ freq: 520, dur: 0.07, vol: 0.12 }); if (left <= 0) endRound(); else draw(); }, 1000);
      draw();
    }
    function endRound() { clearInterval(timer); if (phase !== 'play') return; phase = 'summary'; beep({ freq: 400, dur: 0.4, times: 2, gap: 0.1, type: 'triangle' }); draw(); }
    function mark(ok) {
      if (phase !== 'play' || !current) return;
      roundLog.push({ w: current.w, ok });
      if (ok) { scores[team]++; beep({ freq: 880, dur: 0.08, vol: 0.15 }); } else deck.push(current);
      next(); if (phase === 'play') draw();
    }
    function draw() {
      const board = h('div', { class: 'row', style: { gap: '8px', marginRight: '50px' } }, scores.map((sc, t) =>
        h('span', { class: 'pill', style: { fontSize: '17px', padding: '6px 14px', background: t === team ? 'var(--board-ink)' : 'rgba(255,255,255,.08)', color: t === team ? 'var(--board)' : 'var(--board-ink)' } }, `Team ${t + 1}: ${sc}`)));
      const center = h('div', { style: { flex: '1', display: 'grid', placeItems: 'center', textAlign: 'center', padding: '20px 0' } });
      if (phase === 'ready') {
        center.append(h('div', null,
          h('div', { style: { fontSize: 'clamp(30px, 5vw, 56px)', fontWeight: 700 } }, `Team ${team + 1} ist dran`),
          h('p', { style: { opacity: '.7', margin: '10px 0 24px', fontSize: '19px' } }, `Eine Person erklärt, das Team rät. ${Number(secIn.value) || 60} Sekunden. Noch ${deck.length} Begriffe im Stapel.`),
          deck.length ? h('button', { class: 'btn primary big', onclick: startRound }, icon('play'), 'Runde starten') : h('button', { class: 'btn primary big', onclick: newGame }, 'Neues Spiel')));
      } else if (phase === 'play') {
        center.append(h('div', { style: { width: '100%' } },
          h('div', { class: 'mono', style: { fontSize: '40px', fontWeight: 600, color: left <= 10 ? '#e0a458' : 'inherit' } }, mmss(left)),
          h('div', { style: { fontSize: 'clamp(42px, 8vw, 96px)', fontWeight: 700, letterSpacing: '-0.03em', margin: '10px 0', animation: 'pop .35s var(--ease)' } }, current.w),
          taboo.checked && current.taboo.length ? h('div', { style: { display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '26px' } },
            h('span', { style: { opacity: '.6', alignSelf: 'center' } }, 'Verboten:'), current.taboo.map((t) => h('span', { style: { padding: '6px 14px', borderRadius: '999px', background: 'rgba(224,138,106,.2)', color: '#f2b49c', fontWeight: 600, fontSize: '20px' } }, t))) : null,
          h('div', { class: 'row', style: { justifyContent: 'center' } },
            h('button', { class: 'btn big ghost', onclick: () => mark(false) }, 'Überspringen'),
            h('button', { class: 'btn primary big', onclick: () => mark(true) }, icon('check'), 'Erraten'))));
      } else {
        const ok = roundLog.filter((r) => r.ok).length;
        center.append(h('div', null,
          h('div', { style: { fontSize: 'clamp(28px, 4vw, 48px)', fontWeight: 700 } }, `Team ${team + 1}: ${ok} ${ok === 1 ? 'Punkt' : 'Punkte'}`),
          h('div', { class: 'chips', style: { justifyContent: 'center', margin: '18px 0 26px' } }, roundLog.map((r) => h('span', { class: 'chip', style: { background: r.ok ? 'rgba(127,191,156,.25)' : 'rgba(255,255,255,.08)', textDecoration: r.ok ? 'none' : 'line-through' } }, r.w))),
          h('button', { class: 'btn primary big', onclick: () => { team = (team + 1) % teams; phase = 'ready'; draw(); } }, 'Nächstes Team', icon('arrow'))));
      }
      content.replaceChildren(board, center);
    }
    const teamBox = h('div', { class: 'row' });
    const paintTeams = () => teamBox.replaceChildren(...[2, 3, 4].map((t) => h('button', { class: 'btn sm', style: teams === t ? { background: 'var(--ink)', color: 'var(--paper)' } : null, onclick: () => { teams = t; persist(); paintTeams(); newGame(); } }, `${t} Teams`)));
    paintTeams();
    const key = (e) => { if (phase !== 'play' || ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return; if (e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); mark(true); } if (e.key === 'ArrowLeft') mark(false); };
    addEventListener('keydown', key);

    root.append(h('div', { class: 'tool-layout' },
      h('div', { class: 'panel stack' },
        h('h2', null, 'Begriffe'),
        wordsTa,
        h('span', { class: 'hint small muted' }, 'Eine Zeile pro Begriff. Verbotene Wörter nach einem Semikolon, mit Komma getrennt.'),
        h('label', { class: 'check' }, taboo, 'Verbotene Wörter zeigen'),
        h('div', { class: 'field' }, h('span', { class: 'label' }, 'Sekunden pro Runde'), secIn),
        teamBox,
        h('button', { class: 'btn', onclick: newGame }, icon('reset'), 'Neues Spiel'),
        h('p', { class: 'small muted' }, 'Tastatur: Enter oder Pfeil rechts für erraten, Pfeil links zum Überspringen.')),
      stage));
    newGame();
    return () => { clearInterval(timer); removeEventListener('keydown', key); };
  },
};
