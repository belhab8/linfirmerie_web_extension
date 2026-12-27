import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { demoFetchJson, DEMO_NOW } from '../panel/demo.js';
import { SCHEDULE_URL, boxscoreUrl, minutesUrl, HttpError } from '../src/data/sources.js';
import { parseSchedule, defaultDayIndex } from '../src/logic/schedule.js';

const load = (f) => JSON.parse(readFileSync(new URL(`./fixtures/${f}`, import.meta.url)));
const fixtures = {
  schedule: load('schedule.json'),
  final: load('boxscore_final.json'),
  live: load('boxscore_live.json'),
  minutesCurrent: load('minutes_current.json'),
  minutesPrevious: load('minutes_previous.json'),
};

test('démo: le jour par défaut est le 25 déc.', () => {
  const days = parseSchedule(fixtures.schedule);
  assert.equal(days[defaultDayIndex(days, DEMO_NOW)].date, '2026-12-25');
});

test('démo: URLs servies depuis les fixtures', async () => {
  const get = demoFetchJson(fixtures);
  const days = parseSchedule(await get(SCHEDULE_URL));
  const [g1, g2, g3] = days[0].games;
  assert.equal((await get(boxscoreUrl(g1.gameId))).game.gameStatus, 3);
  assert.equal((await get(boxscoreUrl(g2.gameId))).game.gameStatus, 2);
  await assert.rejects(get(boxscoreUrl(g3.gameId)), (e) => e instanceof HttpError && e.status === 404); // pas 403 : ce serait un blocage
  assert.ok((await get(minutesUrl('2026-27'))).resultSets);
  assert.ok((await get(minutesUrl('2025-26'))).resultSets);
});

test('démo: le match "en cours" garde le gameId de son affiche', async () => {
  const get = demoFetchJson(fixtures);
  const g2 = parseSchedule(fixtures.schedule)[0].games[1];
  assert.equal((await get(boxscoreUrl(g2.gameId))).game.gameId, g2.gameId);
});

test('démo: les absents du match "en cours" portent les équipes de son affiche', async () => {
  const get = demoFetchJson(fixtures);
  const g2 = parseSchedule(fixtures.schedule)[0].games[1];
  const box = (await get(boxscoreUrl(g2.gameId))).game;
  assert.equal(box.awayTeam.teamTricode, g2.away.tricode);
  assert.equal(box.homeTeam.teamTricode, g2.home.tricode);
});
