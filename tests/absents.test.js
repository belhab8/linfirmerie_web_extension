import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gameStateOf, extractAbsents, summarizeBox } from '../src/logic/absents.js';
import { translateReason } from '../src/logic/reasons.js';

const load = (f) => JSON.parse(readFileSync(new URL(`./fixtures/${f}`, import.meta.url)));
const finalFixture = load('boxscore_final.json');
const liveFixture = load('boxscore_live.json');

const BENCH_NOT_ENTERED_ID = 1643022; // J. Akins, ACTIVE, played "0", sans raison
const INACTIVE_ID = 1642885; // M. Diawara, INACTIVE_INJURY
const DNP_ID = 203083; // A. Drummond, ACTIVE, played "0" dans le match terminé

test('gameStateOf', () => {
  assert.equal(gameStateOf(1), 'upcoming');
  assert.equal(gameStateOf(2), 'live');
  assert.equal(gameStateOf(3), 'final');
});

test('final: played "0" => absent', () => {
  const abs = extractAbsents(finalFixture.game);
  assert.equal(abs.length, 15);
  for (const a of abs) assert.match(a.team, /^[A-Z]{3}$/);
  const fox = abs.find((a) => a.personId === 1628368);
  assert.deepEqual(fox, {
    personId: 1628368, name: 'D. Fox', team: 'SAS', reasonCode: 'INACTIVE_INJURY', detail: 'Right Hamstring Strain',
  });
});

test('final: ACTIVE sans raison => DNP_COACH', () => {
  const a = extractAbsents(finalFixture.game).find((x) => x.personId === DNP_ID);
  assert.equal(a.reasonCode, 'DNP_COACH');
  assert.equal(a.detail, null);
});

test('detail nettoyé des espaces superflus', () => {
  const a = extractAbsents(finalFixture.game).find((x) => x.personId === 1630540); // "Left Athletic Pubalgia "
  assert.equal(a.detail, 'Left Athletic Pubalgia');
});

test('live: remplaçant pas encore entré ≠ absent', () => {
  const abs = extractAbsents(liveFixture.game);
  assert.ok(abs.every((a) => a.personId !== BENCH_NOT_ENTERED_ID));
  assert.ok(abs.some((a) => a.personId === INACTIVE_ID));
  assert.ok(abs.every((a) => a.reasonCode !== null));
});

test('summarizeBox ne contient aucun score', () => {
  const info = summarizeBox(finalFixture.game);
  assert.deepEqual(Object.keys(info).sort(), ['absents', 'status']);
  const s = JSON.stringify(info);
  assert.ok(!s.includes('"score"') && !s.includes('periods') && !s.includes('statistics'));
});

test('translateReason', () => {
  assert.equal(translateReason('INACTIVE_INJURY'), 'Blessure');
  assert.equal(translateReason('DNP_INJURY'), 'Blessure');
  assert.equal(translateReason('INACTIVE_ILLNESS'), 'Maladie');
  assert.equal(translateReason('INACTIVE_PERSONAL'), 'Raison personnelle');
  assert.equal(translateReason('INACTIVE_SUSPENSION'), 'Suspension');
  assert.equal(translateReason('DNP_COACH'), "Choix de l'entraîneur");
  assert.equal(translateReason('INACTIVE_GLEAGUE_TWOWAY'), 'En G League');
  assert.equal(translateReason(null), 'Absent');
  assert.equal(translateReason('WHATEVER_NEW'), 'Absent');
});
