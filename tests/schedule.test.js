import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseSchedule, defaultDayIndex, dayLabel, startTimeLabel, dayIndexFor } from '../src/logic/schedule.js';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/schedule.json', import.meta.url)));

function minimalSchedule(overrides) {
  const team = (tricode, city, name) => ({ teamTricode: tricode, teamCity: city, teamName: name, score: 0 });
  return {
    leagueSchedule: {
      gameDates: [{
        gameDate: '12/26/2026 00:00:00',
        games: [{
          gameId: '0022600999', gameStatus: 1, gameStatusText: '7:00 pm ET',
          gameDateTimeUTC: '2026-12-27T00:00:00Z',
          homeTeam: team('NYK', 'New York', 'Knicks'), awayTeam: team('BOS', 'Boston', 'Celtics'),
          ...overrides,
        }],
      }],
    },
  };
}

const day = (date, startUtc) => ({ date, games: [{ gameId: 'x', status: 1, postponed: false, startUtc, away: null, home: null }] });

test('parseSchedule: jours triés, matchs mappés', () => {
  const days = parseSchedule(fixture);
  assert.equal(days.length, 4);
  assert.deepEqual(days.map((d) => d.date), ['2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28']);
  const g = days[0].games[0];
  assert.match(g.gameId, /^\d{10}$/);
  assert.equal(g.away.tricode.length, 3);
  assert.ok([1, 2, 3].includes(g.status));
  assert.equal(g.postponed, false);
  assert.match(g.startUtc, /Z$/);
});

test('parseSchedule: nom complet = ville + nom', () => {
  const g = parseSchedule(minimalSchedule({}))[0].games[0];
  assert.deepEqual(g.home, { tricode: 'NYK', name: 'New York Knicks' });
  assert.deepEqual(g.away, { tricode: 'BOS', name: 'Boston Celtics' });
});

test('parseSchedule: PPD => postponed', () => {
  const json = minimalSchedule({ gameStatusText: 'PPD', gameStatus: 1 });
  assert.equal(parseSchedule(json)[0].games[0].postponed, true);
});

test('parseSchedule: ignore les jours sans match', () => {
  const json = minimalSchedule({});
  json.leagueSchedule.gameDates.push({ gameDate: '12/27/2026 00:00:00', games: [] });
  assert.equal(parseSchedule(json).length, 1);
});

test('defaultDayIndex: calendrier vide => -1', () => assert.equal(defaultDayIndex([], new Date()), -1));

test('defaultDayIndex: dernier jour commencé', () => {
  const days = [day('2026-12-25', '2026-12-25T17:00:00Z'), day('2026-12-26', '2026-12-27T00:00:00Z'), day('2026-12-27', '2026-12-28T00:00:00Z')];
  assert.equal(defaultDayIndex(days, new Date('2026-12-27T07:00:00Z')), 1);
  assert.equal(defaultDayIndex(days, new Date('2026-12-01T00:00:00Z')), 0);
});

test('defaultDayIndex: fixture réelle à 12h Paris le 27 => nuit du 26', () => {
  assert.equal(defaultDayIndex(parseSchedule(fixture), new Date('2026-12-27T11:00:00Z')), 1);
});

test('startTimeLabel: fuseau du navigateur', () => {
  assert.equal(startTimeLabel('2026-12-27T00:30:00Z', 'Europe/Paris'), '01:30');
  assert.equal(startTimeLabel('2026-12-27T00:30:00Z', 'America/Toronto'), '19:30');
});

test('dayLabel', () => assert.equal(dayLabel('2026-12-26'), 'Matchs du sam. 26 déc.'));

test('dayIndexFor: jour exact, sinon le prochain jour avec des matchs, sinon -1', () => {
  const days = [{ date: '2026-12-25', games: [] }, { date: '2026-12-26', games: [] }, { date: '2026-12-28', games: [] }];
  assert.equal(dayIndexFor(days, '2026-12-26'), 1);
  assert.equal(dayIndexFor(days, '2026-12-27'), 2);
  assert.equal(dayIndexFor(days, '2026-12-01'), 0);
  assert.equal(dayIndexFor(days, '2026-12-29'), -1);
  assert.equal(dayIndexFor([], '2026-12-26'), -1);
});
