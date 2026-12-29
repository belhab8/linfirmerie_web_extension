// Accès aux sources NBA (non officielles) + cache.
// Les dépendances (stockage, fetch, horloge) sont injectées pour les tests :
// deps = {area, fetchJson, now}. En production : chrome.storage.local, fetchJson, new Date().

import { cached, cachedSwr } from './cache.js';
import { parseSchedule } from '../logic/schedule.js';
import { seasonFor, previousSeason, parseMinutesRows, buildMinutesIndex } from '../logic/weighting.js';
import { summarizeBox } from '../logic/absents.js';

const HOUR = 3600 * 1000;
const SCHEDULE_TTL = 6 * HOUR;
const MINUTES_TTL = 7 * 24 * HOUR;
const BOX_ERROR_TTL = 10 * 60 * 1000;
// À monter quand l'extraction des absents change : les matchs terminés, gardés à vie,
// sont alors rechargés une fois au lieu de garder l'ancienne interprétation.
const BOX_VERSION = 2;
// Saison précédente : la clé était rafraîchie chaque semaine quand c'était la courante ;
// on la recharge encore tous les 30 jours pour ne pas figer un instantané de mi-saison.
const PREVIOUS_MINUTES_TTL = 30 * 24 * HOUR;

export const SCHEDULE_URL = 'https://cdn.nba.com/static/json/staticData/scheduleLeagueV2.json';
export const boxscoreUrl = (gameId) => `https://cdn.nba.com/static/json/liveData/boxscore/boxscore_${gameId}.json`;

export function minutesUrl(season) {
  const p = new URLSearchParams({
    LeagueID: '00', Season: season, SeasonType: 'Regular Season', PerMode: 'Totals',
    MeasureType: 'Base', PaceAdjust: 'N', PlusMinus: 'N', Rank: 'N', LastNGames: '0',
    Month: '0', OpponentTeamID: '0', Period: '0', PORound: '0', TeamID: '0', TwoWay: '0',
    DateFrom: '', DateTo: '', GameScope: '', PlayerExperience: '', PlayerPosition: '',
    StarterBench: '', Conference: '', Division: '', Location: '', Outcome: '',
    SeasonSegment: '', VsConference: '', VsDivision: '', GameSegment: '', ShotClockRange: '',
    Height: '', Weight: '', College: '', Country: '', DraftYear: '', DraftPick: '',
  });
  return `https://stats.nba.com/stats/leaguedashplayerstats?${p}`;
}

export class HttpError extends Error {
  constructor(status, url) {
    super(`HTTP ${status} sur ${url}`);
    this.name = 'HttpError';
    this.status = status;
  }
}

export async function fetchJson(url, { timeoutMs = 10000 } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new HttpError(res.status, url);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/** @returns {Promise<import('../logic/schedule.js').GameDay[]>} */
export function getSchedule({ area, fetchJson: get, now }) {
  return cached(area, 'schedule', SCHEDULE_TTL, now, async () => parseSchedule(await get(SCHEDULE_URL)));
}

/**
 * Résumé sans score de la feuille de match. Seuls les matchs terminés sont mis en cache, pour toujours.
 * En cas d'échec, l'erreur est propagée (avec son code HTTP : 403 = blocage nba.com) et mémorisée
 * 10 min, pendant lesquelles on ne redemande pas : insister prolonge un blocage.
 */
export async function getBoxInfo({ area, fetchJson: get, now }, gameId) {
  const key = `box:${gameId}`;
  const errKey = `boxerr:${gameId}`;
  const hit = (await area.get(key))[key];
  if (hit?.v === BOX_VERSION) return hit.info;
  const failed = (await area.get(errKey))[errKey];
  if (failed && now.getTime() - failed.at < BOX_ERROR_TTL) throw new HttpError(failed.status, boxscoreUrl(gameId));
  let info;
  try {
    info = summarizeBox((await get(boxscoreUrl(gameId))).game);
  } catch (err) {
    await area.set({ [errKey]: { at: now.getTime(), status: err.status ?? 0 } });
    throw err;
  }
  if (info.status === 3) await area.set({ [key]: { v: BOX_VERSION, info } });
  return info;
}

/** @returns {Promise<{ok: boolean, index: import('../logic/weighting.js').MinutesIndex}>} */
export async function getMinutesIndex({ area, fetchJson: get, now }) {
  const season = seasonFor(now);
  const prev = previousSeason(season);
  const rows = (s) => async () => parseMinutesRows(await get(minutesUrl(s)));
  try {
    const [current, previous] = await Promise.all([
      // stats.nba.com est souvent lent : des minutes périmées valent mieux que 10 s d'attente.
      cachedSwr(area, `minutes:${season}`, MINUTES_TTL, now, rows(season)),
      cachedSwr(area, `minutes:${prev}`, PREVIOUS_MINUTES_TTL, now, rows(prev)),
    ]);
    return { ok: true, index: buildMinutesIndex(current, previous) };
  } catch {
    return { ok: false, index: buildMinutesIndex([], []) };
  }
}
