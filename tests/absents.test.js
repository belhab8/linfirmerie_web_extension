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

/** Match terminé minimal avec un seul joueur. */
const oneFinal = (player) => ({
  gameStatus: 3,
  awayTeam: { teamTricode: 'MIN', players: [{ personId: 1, nameI: 'T. Shannon Jr.', played: '0', status: 'ACTIVE', ...player }] },
  homeTeam: { teamTricode: 'BOS', players: [] },
});

test('final: ACTIVE sans code mais avec une description de blessure => blessure, pas choix de l\'entraîneur', () => {
  const [a] = extractAbsents(oneFinal({ notPlayingDescription: 'Left Wrist Contusion' }));
  assert.equal(translateReason(a.reasonCode), 'Blessure');
  assert.equal(a.detail, 'Left Wrist Contusion');
});

test('sans code : raison déduite de la description', () => {
  const reasonOf = (desc, status = 'ACTIVE') =>
    translateReason(extractAbsents(oneFinal({ status, notPlayingDescription: desc }))[0].reasonCode);
  assert.equal(reasonOf('Illness'), 'Maladie');
  assert.equal(reasonOf('Left Pinkie Avulsion; Drill Injury'), 'Blessure'); // « ill » dans un mot ≠ maladie
  assert.equal(reasonOf('Personal Reasons'), 'Raison personnelle');
  assert.equal(reasonOf('Suspension - League'), 'Suspension');
  assert.equal(reasonOf('G League - Two-Way'), 'En G League');
  assert.equal(reasonOf('Rest'), 'Repos');
  assert.equal(reasonOf("Coach's Decision"), "Choix de l'entraîneur");
  assert.equal(reasonOf('Right Ankle Sprain', 'INACTIVE'), 'Blessure');
  assert.equal(reasonOf('Restricted Minutes; Left Knee'), 'Blessure'); // « Rest » seulement en mot entier
});

test('un code NBA existant reste prioritaire sur la description', () => {
  const [a] = extractAbsents(oneFinal({ status: 'INACTIVE', notPlayingReason: 'INACTIVE_GLEAGUE_TWOWAY', notPlayingDescription: 'Left Wrist Contusion' }));
  assert.equal(a.reasonCode, 'INACTIVE_GLEAGUE_TWOWAY');
});
