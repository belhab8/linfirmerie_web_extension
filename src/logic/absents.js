// Extraction des absents d'un boxscore NBA live.
// Module pur (aucun appel chrome.*), testé sous Node.

/** @typedef {'upcoming'|'live'|'final'} GameState */
/** @typedef {{personId: number, name: string, team: string, reasonCode: string|null, detail: string|null}} RawAbsent */
/** @typedef {{status: 1|2|3, absents: RawAbsent[]}} BoxInfo */

const STATES = { 1: 'upcoming', 2: 'live', 3: 'final' };

/** @returns {GameState} */
export function gameStateOf(status) {
  return STATES[status] ?? 'upcoming';
}

const clean = (s) => (typeof s === 'string' && s.trim() !== '' ? s.trim() : null);

/**
 * Match terminé : tout joueur avec played "0". Un joueur ACTIVE sans raison
 * est un choix de l'entraîneur (la NBA ne renseigne pas de code dans ce cas).
 * Match en cours / à venir : seulement les joueurs déclarés inactifs, car un
 * remplaçant pas encore entré a lui aussi played "0".
 * @returns {RawAbsent[]}
 */
export function extractAbsents(boxGame) {
  const final = gameStateOf(boxGame.gameStatus) === 'final';
  const out = [];
  for (const team of [boxGame.awayTeam, boxGame.homeTeam]) {
    for (const p of team.players ?? []) {
      const reason = clean(p.notPlayingReason);
      const isAbsent = final ? p.played === '0' : p.status === 'INACTIVE' || reason !== null;
      if (!isAbsent) continue;
      out.push({
        personId: p.personId,
        name: p.nameI || p.name,
        team: team.teamTricode,
        reasonCode: reason ?? (final && p.status === 'ACTIVE' ? 'DNP_COACH' : null),
        detail: clean(p.notPlayingDescription),
      });
    }
  }
  return out;
}

/** Seul objet conservé d'un boxscore : aucun score n'en sort. @returns {BoxInfo} */
export function summarizeBox(boxGame) {
  return { status: boxGame.gameStatus, absents: extractAbsents(boxGame) };
}
