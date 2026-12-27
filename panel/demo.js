// Mode démo : le panneau ouvert avec ?demo lit les fixtures de tests/fixtures
// au lieu du réseau NBA. Sert à tester l'affichage hors ligne ou quand la NBA
// bloque l'IP. Aucun effet sur le fonctionnement normal.
//
// Journée affichée par défaut : 25 déc. 2026.
//  - 1er match : boxscore terminé réel (NYK–SAS)
//  - 2e match : boxscore « en cours » (fixture construite, joueurs NYK/SAS réattribués aux équipes de l'affiche)
//  - autres : 404, donc « Absents indisponibles » (pas 403, qui signifierait un blocage)

import { SCHEDULE_URL, boxscoreUrl, minutesUrl, HttpError } from '../src/data/sources.js';
import { parseSchedule } from '../src/logic/schedule.js';

export const DEMO_NOW = new Date('2026-12-26T10:00:00Z');

const FILES = {
  schedule: 'schedule.json',
  final: 'boxscore_final.json',
  live: 'boxscore_live.json',
  minutesCurrent: 'minutes_current.json',
  minutesPrevious: 'minutes_previous.json',
};

/** @param {Record<keyof FILES, any>} fixtures */
export function demoFetchJson(fixtures) {
  const [g1, g2] = parseSchedule(fixtures.schedule)[0].games;
  const live = structuredClone(fixtures.live);
  live.game.gameId = g2.gameId;
  live.game.awayTeam.teamTricode = g2.away.tricode;
  live.game.homeTeam.teamTricode = g2.home.tricode;
  const routes = {
    [SCHEDULE_URL]: fixtures.schedule,
    [boxscoreUrl(g1.gameId)]: fixtures.final,
    [boxscoreUrl(g2.gameId)]: live,
    [minutesUrl('2026-27')]: fixtures.minutesCurrent,
    [minutesUrl('2025-26')]: fixtures.minutesPrevious,
  };
  return async (url) => {
    if (url in routes) return structuredClone(routes[url]);
    throw new HttpError(404, url);
  };
}

/** Dépendances de src/data/sources.js pour le mode démo (cache en mémoire). */
export async function loadDemoDeps() {
  const entries = await Promise.all(Object.entries(FILES).map(async ([key, file]) => {
    const res = await fetch(new URL(`../tests/fixtures/${file}`, import.meta.url));
    return [key, await res.json()];
  }));
  const data = {};
  return {
    area: {
      async get(key) { return key in data ? { [key]: data[key] } : {}; },
      async set(obj) { Object.assign(data, obj); },
    },
    fetchJson: demoFetchJson(Object.fromEntries(entries)),
    now: DEMO_NOW,
  };
}
