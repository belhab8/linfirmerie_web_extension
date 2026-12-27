// Pondération des absents par minutes jouées par match (MPG).
// Module pur (aucun appel chrome.*), testé sous Node.

/** @typedef {{playerId: number, gp: number, min: number}} MinutesRow  min = total de la saison */
/** @typedef {{current: Map<number, MinutesRow>, previous: Map<number, MinutesRow>}} MinutesIndex */
/** @typedef {'cadre'|'rotation'|'masque'} Tier */

const CADRE_ABOVE = 27; // > 27 MPG
const ROTATION_FROM = 15; // >= 15 MPG
const MIN_GAMES_CURRENT = 10;

const seasonLabel = (start) => `${start}-${String((start + 1) % 100).padStart(2, '0')}`;

/** La saison NBA commence en octobre : "2026-27" d'octobre 2026 à septembre 2027. */
export function seasonFor(now) {
  const y = now.getUTCFullYear();
  return seasonLabel(now.getUTCMonth() >= 9 ? y : y - 1);
}

export function previousSeason(season) {
  return seasonLabel(Number(season.slice(0, 4)) - 1);
}

/** @returns {MinutesRow[]} */
export function parseMinutesRows(statsJson) {
  const { headers, rowSet } = statsJson.resultSets[0];
  const iId = headers.indexOf('PLAYER_ID');
  const iGp = headers.indexOf('GP');
  const iMin = headers.indexOf('MIN');
  return rowSet.map((r) => ({ playerId: r[iId], gp: r[iGp], min: r[iMin] }));
}

/** @returns {MinutesIndex} */
export function buildMinutesIndex(currentRows, previousRows) {
  const toMap = (rows) => new Map(rows.map((r) => [r.playerId, r]));
  return { current: toMap(currentRows), previous: toMap(previousRows) };
}

/** Repli : courante (>= 10 matchs) -> précédente -> courante (> 0 match) -> null. */
export function mpgFor(playerId, index) {
  const cur = index.current.get(playerId);
  const prev = index.previous.get(playerId);
  if (cur && cur.gp >= MIN_GAMES_CURRENT) return cur.min / cur.gp;
  if (prev && prev.gp > 0) return prev.min / prev.gp;
  if (cur && cur.gp > 0) return cur.min / cur.gp;
  return null;
}

/** @returns {Tier} */
export function tierFor(playerId, index) {
  const mpg = mpgFor(playerId, index);
  if (mpg === null) return 'rotation';
  if (mpg > CADRE_ABOVE) return 'cadre';
  if (mpg >= ROTATION_FROM) return 'rotation';
  return 'masque';
}
