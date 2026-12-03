import { h, store, shuffle, beep } from '../lib.js';
import { makeStage } from '../live.js';
import { icon } from '../icons.js';

const saved = store('paarspiel', {
  pairs: 'Hund = dog\nKatze = cat\nHaus = house\nBaum = tree\nApfel = apple\nSchule = school\nBuch = book\nWasser = water',
  teams: 2,
});
const TEAM_COLORS = ['#2d6a4f', '#a8742a', '#5b6fa8', '#a4452a'];

export function parsePairs(text) {
  return text.split('\n').map((l) => l.split(/\s*(?:=|;|\t|→)\s*/)).filter((p) => p.length >= 2 && p[0].trim() && p[1].trim()).map(([a, b]) => [a.trim(), b.trim()]).slice(0, 18);
}

export default {
  mount(root) {
    const s = saved.get();
    let teams = s.teams;
    let cards = []; let open = []; let turn = 0; let scores = []; let moves = 0; let lock = false;
    const pairsTa = h('textarea', { class: 'input', value: s.pairs, style: { minHeight: '220px' }, 'aria-label': 'Paare' });
    const { stage, content } = makeStage();
    const persist = () => saved.set({ pairs: pairsTa.value, teams });
    pairsTa.oninput = persist;

    function start() {
      const pairs = parsePairs(pairsTa.value);
      if (pairs.length < 2) { content.replaceChildren(h('div', { class: 'waiting' }, h('p', null, 'Mindestens zwei Paare eintragen. Format: Begriff = Partner'))); return; }
      cards = shuffle(pairs.flatMap(([a, b], i) => [{ text: a, pair: i, side: 0 }, { text: b, pair: i, side: 1 }])).map((c) => ({ ...c, found: null, up: false }));
      open = []; turn = 0; moves = 0; scores = Array(Math.max(1, teams)).fill(0); lock = false;
      draw();
    }
    function flip(i) {
      const c = cards[i];
      if (lock || c.up || c.found != null) return;
      c.up = true; open.push(i);
      beep({ freq: 500, dur: 0.04, vol: 0.06 });
      if (open.length === 2) {
        moves++;
        const [a, b] = open.map((k) => cards[k]);
        if (a.pair === b.pair) {
          a.found = b.found = turn; scores[turn]++; open = [];
          beep({ freq: 880, times: 2, dur: 0.09, gap: 0.03 });
        } else {
          lock = true;
          setTimeout(() => { a.up = b.up = false; open = []; lock = false; if (teams > 1) turn = (turn + 1) % teams; draw(); }, 1400);
        }
      }
      draw();
    }
    function draw() {
      const n = cards.length;
      const cols = n <= 8 ? 4 : n <= 12 ? 4 : n <= 20 ? 5 : 6;
      const done = cards.length && cards.every((c) => c.found != null);
      const head = h('div', { class: 'row', style: { marginRight: '50px', marginBottom: '16px', justifyContent: 'space-between' } },
        teams > 1
          ? h('div', { class: 'row' }, scores.map((sc, t) => h('span', { class: 'pill', style: { background: t === turn && !done ? TEAM_COLORS[t] : 'var(--paper-2)', color: t === turn && !done ? '#fff' : 'var(--ink)', fontSize: '17px', padding: '6px 14px' } }, `Team ${t + 1}: ${sc}`)))
          : h('span', { class: 'pill' }, `${scores[0]} Paare gefunden`),
        h('span', { class: 'stat-row' }, h('span', null, h('b', null, moves), ' Züge')));
      const grid = h('div', { style: { display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: '10px', flex: '1' } },
        cards.map((c, i) => h('button', {
          'aria-label': c.up || c.found != null ? c.text : `Karte ${i + 1}`,
          onclick: () => flip(i),
          style: {
            minHeight: '86px', borderRadius: '14px', border: c.found != null ? `3px solid ${TEAM_COLORS[c.found]}` : '1px solid var(--line)', cursor: 'pointer',
            background: c.up || c.found != null ? (c.side ? 'var(--ochre-soft)' : 'var(--accent-soft)') : 'var(--board)',
            color: c.up || c.found != null ? 'var(--ink)' : 'var(--board-ink)', fontWeight: 600, fontSize: 'clamp(15px, 1.7vw, 22px)', padding: '8px',
            transition: 'transform .35s var(--ease), background .2s', transform: c.up ? 'rotateY(0)' : 'none', opacity: c.found != null ? '.75' : '1',
          },
        }, c.up || c.found != null ? c.text : '?')));
      content.replaceChildren(head, grid);
      if (done) {
        const best = Math.max(...scores);
        const winners = scores.map((x, i) => (x === best ? i + 1 : 0)).filter(Boolean);
        content.append(h('div', { style: { textAlign: 'center', marginTop: '18px', fontSize: '26px', fontWeight: 700, animation: 'pop .5s var(--ease)' } },
          teams > 1 ? (winners.length > 1 ? `Unentschieden zwischen Team ${winners.join(' und ')}` : `Team ${winners[0]} gewinnt!`) : `Geschafft in ${moves} Zügen!`),
        h('div', { class: 'row', style: { justifyContent: 'center', marginTop: '12px' } }, h('button', { class: 'btn primary', onclick: start }, icon('reset'), 'Nochmal')));
      }
    }
    const teamBox = h('div', { class: 'row' });
    const paintTeams = () => teamBox.replaceChildren(...[1, 2, 3, 4].map((t) => h('button', { class: 'btn sm', style: teams === t ? { background: 'var(--ink)', color: 'var(--paper)' } : null, onclick: () => { teams = t; persist(); paintTeams(); start(); } }, t === 1 ? 'Allein' : `${t} Teams`)));
    paintTeams();

    root.append(h('div', { class: 'tool-layout' },
      h('div', { class: 'panel stack' },
        h('h2', null, 'Paare'),
        pairsTa,
        h('span', { class: 'hint small muted' }, 'Eine Zeile pro Paar: Begriff = Partner. Bis zu 18 Paare.'),
        h('span', { class: 'label' }, 'Spielweise'), teamBox,
        h('button', { class: 'btn primary', onclick: start }, icon('shuffle'), 'Neu mischen und starten')),
      stage));
    start();
  },
};
