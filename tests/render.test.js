import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderCard } from '../panel/render.js';
import { buildCard } from '../src/logic/card.js';
import { parseSchedule } from '../src/logic/schedule.js';
import { summarizeBox } from '../src/logic/absents.js';
import { parseMinutesRows, buildMinutesIndex } from '../src/logic/weighting.js';

/** Mini faux DOM : juste ce que renderCard a le droit d'utiliser. */
class FakeEl {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.className = ''; this.ownText = ''; this.attrs = {}; }
  set textContent(v) { this.ownText = String(v); this.children = []; }
  get textContent() { return this.ownText + this.children.map((c) => c.textContent).join(''); }
  append(...nodes) { for (const n of nodes) this.children.push(typeof n === 'string' ? { textContent: n } : n); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  set innerHTML(_) { throw new Error('innerHTML interdit'); }
  findAll(tag) {
    const out = [];
    for (const c of this.children) if (c instanceof FakeEl) { if (c.tagName === tag) out.push(c); out.push(...c.findAll(tag)); }
    return out;
  }
  byClass(cls) {
    const out = [];
    for (const c of this.children) if (c instanceof FakeEl) { if (c.className.split(' ').includes(cls)) out.push(c); out.push(...c.byClass(cls)); }
    return out;
  }
}
const doc = { createElement: (tag) => new FakeEl(tag) };

const load = (f) => JSON.parse(readFileSync(new URL(`./fixtures/${f}`, import.meta.url)));
const finalBox = load('boxscore_final.json');
const liveBox = load('boxscore_live.json');
const index = buildMinutesIndex(parseMinutesRows(load('minutes_current.json')), parseMinutesRows(load('minutes_previous.json')));
const game = parseSchedule(load('schedule.json')).flatMap((d) => d.games).find((g) => g.gameId === finalBox.game.gameId);

const emptyCard = (over) => ({
  gameId: '1', away: { tricode: 'BOS', name: 'Boston Celtics' }, home: { tricode: 'NYK', name: 'New York Knicks' },
  startTime: '01:30', state: 'final', absentsAvailable: true, absents: { cadre: [], rotation: [], masque: [] }, ...over,
});

test('carte en cours: badge et absents', () => {
  const el = renderCard(doc, buildCard(game, summarizeBox(liveBox.game), index, 'Europe/Paris'));
  const text = el.textContent;
  assert.match(text, /En cours/);
  assert.match(text, /D\. Fox/);
  assert.match(text, /M\. Diawara/);
  assert.doesNotMatch(text, /J\. Akins/);
});

test('carte terminée sans absent majeur', () => {
  assert.match(renderCard(doc, emptyCard({})).textContent, /Aucun absent majeur/);
});

test('aucun chiffre hors heure et compteur', () => {
  const card = buildCard(game, summarizeBox(finalBox.game), index, 'Europe/Paris');
  const text = renderCard(doc, card).textContent
    .replace(card.startTime, '')
    .replace(/voir tous les absents \(\d+\)/, '')
    .replace(/\d+ cadres? et \d+ rotations? manquants?/, '');
  assert.doesNotMatch(text, /\d/);
});

test('masqués repliés dans details/summary', () => {
  const masque = [
    { name: 'X. Un', team: 'BOS', reason: 'En G League', detail: null },
    { name: 'Y. Deux', team: 'NYK', reason: "Choix de l'entraîneur", detail: null },
  ];
  const el = renderCard(doc, emptyCard({ absents: { cadre: [], rotation: [], masque } }));
  const [summary] = el.byClass('more')[0].findAll('SUMMARY');
  assert.equal(summary.textContent, 'voir tous les absents (2)');
  assert.equal(el.byClass('more').length, 1);
});

test('pas de details sans masqués', () => {
  assert.equal(renderCard(doc, emptyCard({})).byClass('more').length, 0);
});

test('absents indisponibles', () => {
  const text = renderCard(doc, emptyCard({ absentsAvailable: false })).textContent;
  assert.match(text, /Absents indisponibles/);
  assert.doesNotMatch(text, /Aucun absent majeur/);
});

test('à venir et reporté: badge, sans message d\'absents', () => {
  const up = renderCard(doc, emptyCard({ state: 'upcoming', absentsAvailable: false })).textContent;
  assert.match(up, /À venir/);
  assert.doesNotMatch(up, /indisponibles|Aucun absent/);
  const ppd = renderCard(doc, emptyCard({ state: 'postponed', absentsAvailable: false })).textContent;
  assert.match(ppd, /Reporté/);
  assert.doesNotMatch(ppd, /indisponibles|Aucun absent/);
});

test('cadre marqué ★ et détail affiché', () => {
  const cadre = [{ name: 'A. Star', team: 'BOS', reason: 'Blessure', detail: 'Left Knee; Sprain' }];
  const text = renderCard(doc, emptyCard({ absents: { cadre, rotation: [], masque: [] } })).textContent;
  assert.match(text, /★/);
  assert.match(text, /A\. Star/);
  assert.match(text, /Blessure/);
  assert.match(text, /Left Knee; Sprain/);
});

const A = (name, team, reason = 'Blessure') => ({ name, team, reason, detail: null });

test('absents groupés par équipe, extérieur d\'abord, cadres puis rotation', () => {
  const card = emptyCard({ absents: {
    cadre: [A('N. Star', 'NYK')],
    rotation: [A('B. Role', 'BOS'), A('N. Role', 'NYK')],
    masque: [],
  } });
  const blocks = renderCard(doc, card).byClass('team-block');
  assert.equal(blocks.length, 2);
  assert.equal(blocks[0].byClass('team-name')[0].textContent, 'BOS');
  assert.deepEqual(blocks[0].byClass('name').map((n) => n.textContent), ['B. Role']);
  assert.equal(blocks[1].byClass('team-name')[0].textContent, 'NYK');
  assert.deepEqual(blocks[1].byClass('name').map((n) => n.textContent), ['N. Star', 'N. Role']);
});

test('pas d\'étiquette d\'équipe sur les noms dans les blocs', () => {
  const card = emptyCard({ absents: { cadre: [A('N. Star', 'NYK')], rotation: [], masque: [] } });
  for (const block of renderCard(doc, card).byClass('team-block')) assert.equal(block.byClass('team').length, 0);
});

test('une équipe sans absent majeur l\'indique', () => {
  const card = emptyCard({ absents: { cadre: [A('B. Star', 'BOS')], rotation: [], masque: [] } });
  const [, home] = renderCard(doc, card).byClass('team-block');
  assert.match(home.textContent, /NYK.*Aucun absent majeur/);
});

test('aucun absent majeur des deux côtés: un seul message, pas de blocs', () => {
  const el = renderCard(doc, emptyCard({}));
  assert.equal(el.byClass('team-block').length, 0);
  assert.equal(el.textContent.match(/Aucun absent majeur/g).length, 1);
});

test('tous les absents: triés par équipe (extérieur d\'abord) avec étiquette', () => {
  const masque = [A('N. Un', 'NYK'), A('B. Un', 'BOS'), A('N. Deux', 'NYK'), A('B. Deux', 'BOS')];
  const [details] = renderCard(doc, emptyCard({ absents: { cadre: [], rotation: [], masque } })).findAll('DETAILS');
  assert.deepEqual(details.byClass('name').map((n) => n.textContent), ['B. Un', 'B. Deux', 'N. Un', 'N. Deux']);
  assert.deepEqual(details.byClass('team').map((n) => n.textContent), ['BOS', 'BOS', 'NYK', 'NYK']);
});

test('lien « Regarder le match » vers le replay nba.com, avec icône TV et avertissement score', () => {
  const [link] = renderCard(doc, emptyCard({})).byClass('open-game');
  assert.equal(link.tagName, 'A');
  assert.equal(link.attrs.href, 'https://www.nba.com/game/bos-vs-nyk-1?watchFullGame');
  assert.match(link.textContent, /Regarder le match/);
  assert.equal(link.byClass('icon-tv').length, 1);
  assert.equal(link.byClass('icon-tv')[0].attrs['aria-hidden'], 'true');
  assert.match(link.attrs.title, /score/);
  assert.equal(link.attrs['data-url'], link.attrs.href);
});

test('pas de lien pour un match reporté', () => {
  assert.equal(renderCard(doc, emptyCard({ state: 'postponed' })).byClass('open-game').length, 0);
});

const summaryOf = (el) => el.children.find((c) => c.tagName === 'SUMMARY');

test('carte repliable, pliée par défaut, en-tête et lien dans le résumé', () => {
  const el = renderCard(doc, emptyCard({}));
  assert.equal(el.tagName, 'DETAILS');
  assert.equal(el.attrs.open, undefined);
  const sum = summaryOf(el);
  assert.match(sum.textContent, /BOS@NYK/);
  assert.equal(sum.byClass('open-game').length, 1);
  assert.equal(sum.byClass('team-block').length, 0);
});

test('résumé: nombre de cadres et de rotations manquants', () => {
  const two = emptyCard({ absents: { cadre: [A('N. Star', 'NYK'), A('B. Star', 'BOS')], rotation: [A('B. Role', 'BOS')], masque: [A('X', 'BOS')] } });
  assert.equal(summaryOf(renderCard(doc, two)).byClass('count')[0].textContent, '2 cadres et 1 rotation manquants');
  const one = emptyCard({ absents: { cadre: [A('N. Star', 'NYK')], rotation: [], masque: [] } });
  assert.equal(summaryOf(renderCard(doc, one)).byClass('count')[0].textContent, '1 cadre et 0 rotation manquant');
});

test('résumé: aucun absent majeur, indisponibles, ou rien pour un match à venir sans données', () => {
  assert.equal(summaryOf(renderCard(doc, emptyCard({}))).byClass('count')[0].textContent, 'Aucun absent majeur');
  assert.equal(summaryOf(renderCard(doc, emptyCard({ absentsAvailable: false }))).byClass('count')[0].textContent, 'Absents indisponibles');
  assert.equal(summaryOf(renderCard(doc, emptyCard({ state: 'upcoming', absentsAvailable: false }))).byClass('count').length, 0);
});

test('la carte porte son gameId (pour rester dépliée après un rafraîchissement)', () => {
  assert.equal(renderCard(doc, emptyCard({})).attrs['data-game-id'], '1');
});
