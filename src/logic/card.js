// Modèle de carte affichable : liste blanche stricte, aucun champ de score.
// C'est le SEUL objet que le panneau a le droit de rendre.
// Module pur (aucun appel chrome.*), testé sous Node.

import { startTimeLabel } from './schedule.js';
import { gameStateOf } from './absents.js';
import { mpgFor, tierFor } from './weighting.js';
import { translateReason } from './reasons.js';

/** @typedef {{name: string, team: string, reason: string, detail: string|null}} Absent */
/**
 * @typedef {{gameId: string, away: {tricode: string, name: string}, home: {tricode: string, name: string},
 *   startTime: string, state: 'upcoming'|'live'|'final'|'postponed', absentsAvailable: boolean,
 *   absents: {cadre: Absent[], rotation: Absent[], masque: Absent[]}}} Card
 */

const team = (t) => ({ tricode: t.tricode, name: t.name });

/** MPG décroissant, MPG inconnu en dernier. */
const byMpgDesc = (index) => (a, b) => {
  const ma = mpgFor(a.personId, index);
  const mb = mpgFor(b.personId, index);
  if (ma === null && mb === null) return 0;
  if (ma === null) return 1;
  if (mb === null) return -1;
  return mb - ma;
};

/** @returns {Card} */
export function buildCard(game, boxInfo, index, timeZone) {
  let state;
  if (game.postponed) state = 'postponed';
  else state = gameStateOf(boxInfo ? boxInfo.status : game.status);

  const absents = { cadre: [], rotation: [], masque: [] };
  if (boxInfo && state !== 'postponed') {
    for (const a of [...boxInfo.absents].sort(byMpgDesc(index))) {
      absents[tierFor(a.personId, index)].push({
        name: a.name,
        team: a.team,
        reason: translateReason(a.reasonCode),
        detail: a.detail,
      });
    }
  }

  return {
    gameId: game.gameId,
    away: team(game.away),
    home: team(game.home),
    startTime: startTimeLabel(game.startUtc, timeZone),
    state,
    absentsAvailable: boxInfo !== null,
    absents,
  };
}
