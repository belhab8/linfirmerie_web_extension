// Pondération des absents par minutes jouées par match (MPG).
// Module pur (aucun appel chrome.*), testé sous Node.

/** @typedef {{playerId: number, gp: number, min: number}} MinutesRow  min = total de la saison */
/** @typedef {{current: Map<number, MinutesRow>, previous: Map<number, MinutesRow>}} MinutesIndex */
/** @typedef {'cadre'|'rotation'|'masque'} Tier */

const CADRE_ABOVE = 27; // > 27 MPG
const ROTATION_FROM = 15; // >= 15 MPG
const MIN_GAMES = 10; // en dessous, la moyenne d'une saison n'est pas prise en compte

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

/** Repli : courante (>= 10 matchs) -> précédente (>= 10 matchs) -> null. */
export function mpgFor(playerId, index) {
  for (const row of [index.current.get(playerId), index.previous.get(playerId)]) {
    if (row && row.gp >= MIN_GAMES) return row.min / row.gp;
  }
  return null;
}

/**
 * Pas de moyenne fiable (< 10 matchs sur les 2 saisons) => masqué.
 * Index vide (pondération indisponible) => rotation, pour que tous les absents restent affichés.
 * @returns {Tier}
 */
export function tierFor(playerId, index) {
  if (index.current.size === 0 && index.previous.size === 0) return 'rotation';
  const mpg = mpgFor(playerId, index);
  if (mpg === null) return 'masque';
  if (mpg > CADRE_ABOVE) return 'cadre';
  if (mpg >= ROTATION_FROM) return 'rotation';
  return 'masque';
}
