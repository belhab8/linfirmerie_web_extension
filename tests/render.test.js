import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderCard } from '../popup/render.js';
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
    .replace(/voir tous les absents \(\d+\)/, '');
  assert.doesNotMatch(text, /\d/);
});

test('masqués repliés dans details/summary', () => {
  const masque = [
    { name: 'X. Un', team: 'BOS', reason: 'En G League', detail: null },
    { name: 'Y. Deux', team: 'NYK', reason: "Choix de l'entraîneur", detail: null },
  ];
  const el = renderCard(doc, emptyCard({ absents: { cadre: [], rotation: [], masque } }));
  const [summary] = el.findAll('SUMMARY');
  assert.equal(summary.textContent, 'voir tous les absents (2)');
  assert.equal(el.findAll('DETAILS').length, 1);
});

test('pas de details sans masqués', () => {
  assert.equal(renderCard(doc, emptyCard({})).findAll('DETAILS').length, 0);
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
