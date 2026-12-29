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

/** Code déduit d'une description quand la NBA n'a pas renseigné notPlayingReason. */
const FROM_DESCRIPTION = [
  [/coach/i, 'DNP_COACH'],
  [/\billness\b|\bill\b|\bsick/i, 'DNP_ILLNESS'],
  [/personal/i, 'DNP_PERSONAL'],
  [/suspen/i, 'DNP_SUSPENSION'],
  [/g league|two-way|two way/i, 'DNP_GLEAGUE'],
  [/\brest\b/i, 'DNP_REST'],
];
const codeFromDescription = (detail) => FROM_DESCRIPTION.find(([re]) => re.test(detail))?.[1] ?? 'DNP_INJURY';

const clean = (s) => (typeof s === 'string' && s.trim() !== '' ? s.trim() : null);

/**
 * Match terminé : tout joueur avec played "0".
 * Sans code NBA : s'il y a une description (« Left Wrist Contusion »), la raison en est déduite
 * (blessure par défaut) ; sinon un joueur ACTIVE est un choix de l'entraîneur.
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
      const detail = clean(p.notPlayingDescription);
      out.push({
        personId: p.personId,
        name: p.nameI || p.name,
        team: team.teamTricode,
        reasonCode: reason
          ?? (detail ? codeFromDescription(detail) : null)
          ?? (final && p.status === 'ACTIVE' ? 'DNP_COACH' : null),
        detail,
      });
    }
  }
  return out;
}

/** Seul objet conservé d'un boxscore : aucun score n'en sort. @returns {BoxInfo} */
export function summarizeBox(boxGame) {
  return { status: boxGame.gameStatus, absents: extractAbsents(boxGame) };
}
