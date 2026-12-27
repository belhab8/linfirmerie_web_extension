import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseSchedule, defaultDayIndex, dayLabel, startTimeLabel, dayIndexFor, navBounds, dayAfterRefresh, needsBoxscore } from '../src/logic/schedule.js';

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

const mkDay = (date, startUtc) => ({ date, games: [{ gameId: 'x', status: 1, postponed: false, startUtc, away: null, home: null }] });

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
  const days = [mkDay('2026-12-25', '2026-12-25T17:00:00Z'), mkDay('2026-12-26', '2026-12-27T00:00:00Z'), mkDay('2026-12-27', '2026-12-28T00:00:00Z')];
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

const day = (date, startUtc) => ({ date, games: [{ startUtc }] });
const season = [mkDay('2026-12-25', '2026-12-25T17:00:00Z'), mkDay('2026-12-26', '2026-12-27T00:00:00Z'),
  mkDay('2026-12-27', '2026-12-28T00:00:00Z'), mkDay('2026-12-28', '2026-12-29T00:00:00Z')];

test('navBounds: jour par défaut et dernier jour atteignable (ce soir)', () => {
  assert.deepEqual(navBounds(season, new Date('2026-12-27T10:00:00Z')), { start: 1, max: 2 });
  assert.deepEqual(navBounds([], new Date()), { start: -1, max: -1 });
});

test('dayAfterRefresh: resté sur le jour par défaut => suit le nouveau jour par défaut (le matin)', () => {
  // ouvert la veille au soir sur le 26 (jour par défaut), rafraîchi le lendemain matin
  assert.equal(dayAfterRefresh(season, new Date('2026-12-28T08:00:00Z'), '2026-12-26', true), 2);
});

test('dayAfterRefresh: jour choisi par l\'utilisateur conservé', () => {
  assert.equal(dayAfterRefresh(season, new Date('2026-12-28T08:00:00Z'), '2026-12-25', false), 0);
});

test('dayAfterRefresh: jour choisi disparu ou hors bornes => le plus proche autorisé', () => {
  assert.equal(dayAfterRefresh(season, new Date('2026-12-27T10:00:00Z'), '2026-12-28', false), 2);
  assert.equal(dayAfterRefresh([], new Date(), '2026-12-28', false), -1);
});

test('needsBoxscore: pas de requête pour un match pas encore commencé ni reporté', () => {
  const now = new Date('2026-12-27T20:00:00Z');
  const g = (over) => ({ status: 1, postponed: false, startUtc: '2026-12-28T00:00:00Z', ...over });
  assert.equal(needsBoxscore(g({}), now), false); // à venir
  assert.equal(needsBoxscore(g({ startUtc: '2026-12-27T19:30:00Z' }), now), true); // heure passée, calendrier pas à jour
  assert.equal(needsBoxscore(g({ status: 2 }), now), true);
  assert.equal(needsBoxscore(g({ status: 3, startUtc: '2026-12-25T17:00:00Z' }), now), true);
  assert.equal(needsBoxscore(g({ postponed: true, startUtc: '2026-12-27T19:30:00Z' }), now), false);
});
