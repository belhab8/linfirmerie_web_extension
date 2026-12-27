import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildCard } from '../src/logic/card.js';
import { parseSchedule } from '../src/logic/schedule.js';
import { summarizeBox } from '../src/logic/absents.js';
import { parseMinutesRows, buildMinutesIndex } from '../src/logic/weighting.js';

const load = (f) => JSON.parse(readFileSync(new URL(`./fixtures/${f}`, import.meta.url)));
const finalFixture = load('boxscore_final.json');
const liveFixture = load('boxscore_live.json');
const index = buildMinutesIndex(parseMinutesRows(load('minutes_current.json')), parseMinutesRows(load('minutes_previous.json')));
const game = parseSchedule(load('schedule.json'))
  .flatMap((d) => d.games)
  .find((g) => g.gameId === finalFixture.game.gameId);

const ALLOWED = ['gameId', 'away', 'home', 'startTime', 'state', 'absentsAvailable', 'absents'];
const allAbsents = (c) => [...c.absents.cadre, ...c.absents.rotation, ...c.absents.masque];

test('liste blanche stricte des clés', () => {
  const c = buildCard(game, summarizeBox(finalFixture.game), index, 'Europe/Paris');
  assert.deepEqual(Object.keys(c).sort(), [...ALLOWED].sort());
  assert.deepEqual(Object.keys(c.away).sort(), ['name', 'tricode']);
  assert.deepEqual(Object.keys(c.home).sort(), ['name', 'tricode']);
  assert.deepEqual(Object.keys(c.absents).sort(), ['cadre', 'masque', 'rotation']);
  for (const a of allAbsents(c)) assert.deepEqual(Object.keys(a).sort(), ['detail', 'name', 'reason', 'team']);
});

test('aucune valeur de score ne fuit', () => {
  const box = finalFixture.game;
  const s = JSON.stringify(buildCard(game, summarizeBox(box), index, 'Europe/Paris'));
  for (const score of [box.homeTeam.score, box.awayTeam.score]) {
    assert.ok(!s.includes(`"${score}"`) && !s.includes(`:${score}`), `score ${score} trouvé`);
  }
  assert.ok(!/score|period|wins|losses|leader/i.test(s));
});

test('carte du match terminé réel', () => {
  const c = buildCard(game, summarizeBox(finalFixture.game), index, 'Europe/Paris');
  assert.equal(c.state, 'final');
  assert.equal(c.startTime, '18:00'); // 17:00Z le 25 déc. à Paris
  assert.equal(c.absentsAvailable, true);
  assert.deepEqual(c.absents.cadre.map((a) => a.name), ['D. Fox', 'L. Shamet']); // tri MPG décroissant
  // M. Brown, J. Quaintance, J. Akins, T. Nickel : < 10 matchs sur 2 saisons => masqués
  assert.deepEqual(c.absents.rotation.map((a) => a.name), ['K. Johnson', 'M. McBride']);
  assert.equal(c.absents.masque.length, 11);
  assert.ok(['M. Brown', 'J. Quaintance', 'J. Akins', 'T. Nickel'].every((n) => c.absents.masque.some((a) => a.name === n)));
});

test('état pris du boxscore plutôt que du calendrier', () => {
  const c = buildCard({ ...game, status: 3 }, summarizeBox(liveFixture.game), index, 'UTC');
  assert.equal(c.state, 'live');
});

test('match reporté', () => {
  assert.equal(buildCard({ ...game, postponed: true }, null, index, 'UTC').state, 'postponed');
});

test('boxscore en erreur sur match terminé => absents indisponibles', () => {
  const c = buildCard({ ...game, status: 3 }, null, index, 'UTC');
  assert.equal(c.state, 'final');
  assert.equal(c.absentsAvailable, false);
  assert.equal(allAbsents(c).length, 0);
});

test('répartition par palier et tri par minutes', () => {
  const box = {
    status: 3,
    absents: [
      { personId: 2, name: 'B. Bench', team: 'BOS', reasonCode: 'DNP_COACH', detail: null },
      { personId: 1, name: 'A. Star', team: 'BOS', reasonCode: 'INACTIVE_INJURY', detail: 'Left Knee; Sprain' },
      { personId: 3, name: 'C. Role', team: 'NYK', reasonCode: 'INACTIVE_INJURY', detail: null },
      { personId: 4, name: 'D. Rookie', team: 'NYK', reasonCode: 'INACTIVE_INJURY', detail: null },
    ],
  };
  const i = buildMinutesIndex([
    { playerId: 1, gp: 30, min: 900 }, { playerId: 2, gp: 30, min: 150 }, { playerId: 3, gp: 30, min: 600 },
  ], []);
  const c = buildCard(game, box, i, 'UTC');
  assert.deepEqual(c.absents.cadre, [{ name: 'A. Star', team: 'BOS', reason: 'Blessure', detail: 'Left Knee; Sprain' }]);
  assert.deepEqual(c.absents.rotation.map((a) => a.name), ['C. Role']);
  assert.deepEqual(c.absents.masque.map((a) => a.name), ['B. Bench', 'D. Rookie']); // sans MPG => masqué, en dernier
  assert.equal(c.absents.masque[0].reason, "Choix de l'entraîneur");
});
