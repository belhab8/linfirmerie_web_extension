import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameUrl, gamesDayUrl, isGamesListUrl, pickGamesTab, dateFromGamesUrl, takeEcho, ISSUES_URL } from '../src/logic/links.js';

const card = { gameId: '0022600010', away: { tricode: 'SAS', name: 'x' }, home: { tricode: 'NYK', name: 'y' } };

test('gameUrl: page du match en mode « Watch »', () => {
  assert.equal(gameUrl(card), 'https://www.nba.com/game/sas-vs-nyk-0022600010?watchFullGame');
});

test('gamesDayUrl: liste des matchs à la date US', () => {
  assert.equal(gamesDayUrl('2026-12-26'), 'https://www.nba.com/games?date=2026-12-26');
});

test('isGamesListUrl', () => {
  assert.equal(isGamesListUrl('https://www.nba.com/games'), true);
  assert.equal(isGamesListUrl('https://www.nba.com/games?date=2026-12-25'), true);
  assert.equal(isGamesListUrl('https://www.nba.com/games/'), true);
  assert.equal(isGamesListUrl('https://www.nba.com/game/sas-vs-nyk-0022600010'), false);
  assert.equal(isGamesListUrl('https://www.nba.com/gamestats'), false);
  assert.equal(isGamesListUrl('https://evil.com/www.nba.com/games'), false);
  assert.equal(isGamesListUrl(undefined), false);
});

test('pickGamesTab: onglet actif prioritaire, sinon le premier, sinon null', () => {
  const a = { id: 1, active: false, url: 'https://www.nba.com/games' };
  const b = { id: 2, active: true, url: 'https://www.nba.com/games?date=2026-12-25' };
  const other = { id: 3, active: true, url: 'https://example.com' };
  assert.equal(pickGamesTab([a, b]).id, 2);
  assert.equal(pickGamesTab([a, other]).id, 1);
  assert.equal(pickGamesTab([other]), null);
  assert.equal(pickGamesTab([]), null);
});

test('dateFromGamesUrl: date ouverte sur nba.com/games, sinon null', () => {
  assert.equal(dateFromGamesUrl('https://www.nba.com/games?date=2026-12-25'), '2026-12-25');
  assert.equal(dateFromGamesUrl('https://www.nba.com/games/?date=2026-12-25&x=1'), '2026-12-25');
  assert.equal(dateFromGamesUrl('https://www.nba.com/games'), null);
  assert.equal(dateFromGamesUrl('https://www.nba.com/games?date=demain'), null);
  assert.equal(dateFromGamesUrl('https://www.nba.com/game/sas-vs-nyk-0022600010?date=2026-12-25'), null);
  assert.equal(dateFromGamesUrl(undefined), null);
});

test('takeEcho: chaque URL posée par la synchro n\'est ignorée qu\'une fois', () => {
  const u = (d) => `https://www.nba.com/games?date=${d}`;
  const pending = new Set();
  pending.add(u('2026-12-25'));
  pending.add(u('2026-12-24')); // deux clics ◀ rapides
  assert.equal(takeEcho(pending, u('2026-12-25')), true); // écho arrivé en retard : ignoré
  assert.equal(takeEcho(pending, u('2026-12-24')), true);
  assert.equal(takeEcho(pending, u('2026-12-25')), false); // l'utilisateur revient au 25 sur nba.com : suivi
  assert.equal(pending.size, 0);
});

test('ISSUES_URL: issues du dépôt GitHub', () => {
  assert.equal(ISSUES_URL, 'https://github.com/belhab8/linfirmerie_web_extension/issues');
});
