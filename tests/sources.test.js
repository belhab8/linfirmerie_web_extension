import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cached, cachedSwr } from '../src/data/cache.js';
import {
  HttpError, fetchJson, SCHEDULE_URL, boxscoreUrl, minutesUrl, getSchedule, getBoxInfo, getMinutesIndex,
} from '../src/data/sources.js';

import { parseMinutesRows } from '../src/logic/weighting.js';
const load = (f) => JSON.parse(readFileSync(new URL(`./fixtures/${f}`, import.meta.url)));
const finalFixture = load('boxscore_final.json');
const liveFixture = load('boxscore_live.json');
const ID = finalFixture.game.gameId;
const NOW = new Date('2026-12-27T11:00:00Z');
const HOUR = 3600 * 1000;

/** Faux chrome.storage.local en mémoire. */
function memoryArea() {
  const data = {};
  return {
    data,
    async get(key) { return key in data ? { [key]: structuredClone(data[key]) } : {}; },
    async set(obj) { Object.assign(data, structuredClone(obj)); },
  };
}

/** routes : url -> json ; failure : code HTTP ou 'timeout' pour les autres URL. */
function deps(routes, failure = 404, now = NOW) {
  let calls = 0;
  const d = {
    area: memoryArea(),
    now,
    async fetchJson(url) {
      calls++;
      if (url in routes) return structuredClone(routes[url]);
      if (failure === 'timeout') throw new Error('timeout');
      throw new HttpError(failure, url);
    },
    calls: () => calls,
  };
  return d;
}

test('cached: TTL respecté', async () => {
  const area = memoryArea();
  let n = 0;
  const loader = async () => ++n;
  assert.equal(await cached(area, 'k', HOUR, NOW, loader), 1);
  assert.equal(await cached(area, 'k', HOUR, new Date(NOW.getTime() + HOUR - 1), loader), 1);
  assert.equal(await cached(area, 'k', HOUR, new Date(NOW.getTime() + HOUR + 1), loader), 2);
});

test('cached: TTL infini', async () => {
  const area = memoryArea();
  let n = 0;
  await cached(area, 'k', Infinity, NOW, async () => ++n);
  assert.equal(await cached(area, 'k', Infinity, new Date('2099-01-01'), async () => ++n), 1);
});

test('cached: valeur périmée resservie si le chargement échoue', async () => {
  const area = memoryArea();
  await cached(area, 'k', HOUR, NOW, async () => 'ancienne');
  const later = new Date(NOW.getTime() + 2 * HOUR);
  assert.equal(await cached(area, 'k', HOUR, later, async () => { throw new Error('réseau'); }), 'ancienne');
});

test('cached: échec sans valeur en cache => erreur propagée', async () => {
  await assert.rejects(cached(memoryArea(), 'k', HOUR, NOW, async () => { throw new Error('réseau'); }));
});

test('fetchJson: HTTP non-OK => HttpError avec status', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('x', { status: 403 }));
  await assert.rejects(fetchJson('https://cdn.nba.com/x'), (e) => e instanceof HttpError && e.status === 403);
});

test('fetchJson: timeout => erreur', async (t) => {
  t.mock.method(globalThis, 'fetch', (url, { signal }) => new Promise((_, reject) => {
    signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
  }));
  await assert.rejects(fetchJson('https://stats.nba.com/x', { timeoutMs: 20 }));
});

test('minutesUrl: paramètres attendus par stats.nba.com', () => {
  const u = new URL(minutesUrl('2026-27'));
  assert.equal(u.host, 'stats.nba.com');
  assert.equal(u.searchParams.get('Season'), '2026-27');
  assert.equal(u.searchParams.get('PerMode'), 'Totals');
  assert.equal(u.searchParams.get('SeasonType'), 'Regular Season');
  assert.ok(u.searchParams.has('DraftPick'));
});

test('getSchedule: parse et met en cache 6 h', async () => {
  const d = deps({ [SCHEDULE_URL]: load('schedule.json') });
  const days = await getSchedule(d);
  assert.equal(days.length, 4);
  await getSchedule(d);
  assert.equal(d.calls(), 1);
});

test('getBoxInfo: match terminé mis en cache', async () => {
  const d = deps({ [boxscoreUrl(ID)]: finalFixture });
  const info = await getBoxInfo(d, ID);
  assert.equal(info.status, 3);
  await getBoxInfo(d, ID);
  assert.equal(d.calls(), 1);
  assert.ok(!JSON.stringify(d.area.data).includes('"score"'), 'aucun score dans le cache');
});

test('getBoxInfo: match en cours jamais mis en cache', async () => {
  const d = deps({ [boxscoreUrl(ID)]: liveFixture });
  await getBoxInfo(d, ID);
  await getBoxInfo(d, ID);
  assert.equal(d.calls(), 2);
});

test('getBoxInfo: erreur HTTP propagée avec son code (403 = blocage nba.com)', async () => {
  await assert.rejects(getBoxInfo(deps({}, 403), ID), (e) => e instanceof HttpError && e.status === 403);
  await assert.rejects(getBoxInfo(deps({}, 500), ID), (e) => e.status === 500);
});

test('getBoxInfo: échec mémorisé 10 min (pas de nouvelle requête), puis nouvel essai', async () => {
  const d = deps({}, 403);
  await assert.rejects(getBoxInfo(d, ID));
  d.now = new Date(NOW.getTime() + 9 * 60 * 1000);
  await assert.rejects(getBoxInfo(d, ID), (e) => e.status === 403);
  assert.equal(d.calls(), 1);
  d.now = new Date(NOW.getTime() + 11 * 60 * 1000);
  await assert.rejects(getBoxInfo(d, ID));
  assert.equal(d.calls(), 2);
});

test('getMinutesIndex: deux saisons chargées', async () => {
  const d = deps({ [minutesUrl('2026-27')]: load('minutes_current.json'), [minutesUrl('2025-26')]: load('minutes_previous.json') });
  const r = await getMinutesIndex(d);
  assert.equal(r.ok, true);
  assert.ok(r.index.current.size > 300 && r.index.previous.size > 300);
  await getMinutesIndex(d);
  assert.equal(d.calls(), 2, 'les deux saisons viennent du cache au 2e appel');
});

test('getMinutesIndex: stats injoignable => ok:false, index vide', async () => {
  const r = await getMinutesIndex(deps({}, 'timeout'));
  assert.equal(r.ok, false);
  assert.equal(r.index.current.size, 0);
  assert.equal(r.index.previous.size, 0);
});

const DAY = 24 * HOUR;
const never = () => new Promise(() => {});
const tick = () => new Promise((r) => setTimeout(r, 0));

test('cachedSwr: valeur périmée rendue tout de suite, rafraîchie en arrière-plan', async () => {
  const area = memoryArea();
  area.data.k = { at: NOW.getTime() - 2 * HOUR, value: 'vieux' };
  let called = 0;
  assert.equal(await cachedSwr(area, 'k', HOUR, NOW, () => { called++; return never(); }), 'vieux');
  assert.equal(called, 1);
  await cachedSwr(area, 'k', HOUR, NOW, async () => 'neuf');
  await tick();
  assert.deepEqual(area.data.k, { at: NOW.getTime(), value: 'neuf' });
});

test('cachedSwr: échec du rafraîchissement silencieux, valeur fraîche sans appel, rien en cache => attente', async () => {
  const area = memoryArea();
  area.data.k = { at: NOW.getTime() - 2 * HOUR, value: 'vieux' };
  assert.equal(await cachedSwr(area, 'k', HOUR, NOW, async () => { throw new Error('x'); }), 'vieux');
  await tick();
  assert.equal(area.data.k.value, 'vieux');
  area.data.f = { at: NOW.getTime(), value: 'frais' };
  assert.equal(await cachedSwr(area, 'f', HOUR, NOW, () => assert.fail('pas d\'appel')), 'frais');
  assert.equal(await cachedSwr(area, 'vide', HOUR, NOW, async () => 'chargé'), 'chargé');
});

test('getMinutesIndex: stats lent mais minutes en cache (périmées) => pas d\'attente', { timeout: 1000 }, async () => {
  const d = deps({});
  d.fetchJson = never;
  const rows = parseMinutesRowsFixture('minutes_current.json');
  d.area.data['minutes:2026-27'] = { at: NOW.getTime() - 8 * DAY, value: rows };
  d.area.data['minutes:2025-26'] = { at: NOW.getTime() - 8 * DAY, value: rows };
  const r = await getMinutesIndex(d);
  assert.equal(r.ok, true);
  assert.ok(r.index.current.size > 300);
});

test('getMinutesIndex: saison précédente pas figée à vie (rechargée après 30 jours)', async () => {
  const d = deps({ [minutesUrl('2025-26')]: load('minutes_previous.json') });
  d.area.data['minutes:2026-27'] = { at: NOW.getTime(), value: [] };
  d.area.data['minutes:2025-26'] = { at: NOW.getTime() - 31 * DAY, value: [] };
  await getMinutesIndex(d);
  await tick();
  assert.ok(d.area.data['minutes:2025-26'].value.length > 300);
  assert.equal(d.area.data['minutes:2025-26'].at, NOW.getTime());
});

function parseMinutesRowsFixture(f) { return parseMinutesRows(load(f)); }

test('getBoxInfo: entrée de cache d\'une ancienne version de l\'extraction => rechargée une fois', async () => {
  const d = deps({ [boxscoreUrl(ID)]: finalFixture });
  d.area.data[`box:${ID}`] = { status: 3, absents: [] }; // enregistrée avant la correction des raisons
  const info = await getBoxInfo(d, ID);
  assert.equal(info.absents.length, 15);
  assert.equal(d.calls(), 1);
  await getBoxInfo(d, ID);
  assert.equal(d.calls(), 1, 'la nouvelle entrée est réutilisée');
});
