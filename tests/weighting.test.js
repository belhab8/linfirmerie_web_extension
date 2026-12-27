import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  seasonFor, previousSeason, parseMinutesRows, buildMinutesIndex, mpgFor, tierFor,
} from '../src/logic/weighting.js';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/minutes_current.json', import.meta.url)));
const idx = (cur, prev = []) => buildMinutesIndex(cur, prev);

test('seasonFor', () => {
  assert.equal(seasonFor(new Date('2026-12-27')), '2026-27');
  assert.equal(seasonFor(new Date('2026-10-01')), '2026-27');
  assert.equal(seasonFor(new Date('2026-03-01')), '2025-26');
  assert.equal(seasonFor(new Date('2099-12-01')), '2099-00');
});

test('previousSeason', () => {
  assert.equal(previousSeason('2026-27'), '2025-26');
  assert.equal(previousSeason('2000-01'), '1999-00');
});

test('parseMinutesRows: fixture réelle', () => {
  const rows = parseMinutesRows(fixture);
  assert.ok(rows.length > 300);
  assert.equal(typeof rows[0].playerId, 'number');
  assert.equal(typeof rows[0].gp, 'number');
  assert.equal(typeof rows[0].min, 'number');
  assert.ok(rows.every((r) => r.gp === 0 || r.min / r.gp <= 48), 'MIN doit être un total de saison');
});

test('paliers et bornes', () => {
  const i = idx([
    { playerId: 1, gp: 40, min: 1200 },
    { playerId: 2, gp: 40, min: 1080 },
    { playerId: 3, gp: 40, min: 600 },
    { playerId: 4, gp: 40, min: 596 },
    { playerId: 9, gp: 40, min: 1084 },
  ]);
  assert.equal(tierFor(1, i), 'cadre'); // 30
  assert.equal(tierFor(9, i), 'cadre'); // 27,1
  assert.equal(tierFor(2, i), 'rotation'); // 27 pile
  assert.equal(tierFor(3, i), 'rotation'); // 15 pile
  assert.equal(tierFor(4, i), 'masque'); // 14,9
});

test('< 10 matchs => saison précédente', () => {
  const i = idx([{ playerId: 5, gp: 5, min: 50 }], [{ playerId: 5, gp: 60, min: 1800 }]);
  assert.equal(mpgFor(5, i), 30);
  assert.equal(tierFor(5, i), 'cadre');
});

test('début de saison: stats courantes vides => précédente', () => {
  assert.equal(tierFor(6, idx([], [{ playerId: 6, gp: 70, min: 2100 }])), 'cadre');
});

test('< 10 matchs sur les 2 saisons => pas de MPG, donc masqué', () => {
  const i = idx([{ playerId: 7, gp: 5, min: 200 }], [{ playerId: 7, gp: 9, min: 300 }]);
  assert.equal(mpgFor(7, i), null);
  assert.equal(tierFor(7, i), 'masque');
});

test('saison précédente prise seulement avec >= 10 matchs', () => {
  const i = idx([{ playerId: 10, gp: 3, min: 30 }], [{ playerId: 10, gp: 10, min: 100 }]);
  assert.equal(mpgFor(10, i), 10);
  assert.equal(tierFor(10, i), 'masque');
});

test('aucune minute sur 2 saisons => masqué', () => {
  const i = idx([{ playerId: 1, gp: 40, min: 1200 }]);
  assert.equal(mpgFor(8, i), null);
  assert.equal(tierFor(8, i), 'masque');
});

test('pondération indisponible (index vide) => tout le monde en rotation, donc affiché', () => {
  assert.equal(tierFor(8, idx([], [])), 'rotation');
});
