// Outil de développement : affiche dans le terminal la carte de chaque match
// (exactement ce que la popup aura le droit d'afficher), à partir des fixtures
// ou d'un fichier boxscore donné.
// Usage : npm run apercu [-- chemin/vers/boxscore.json ...]

import { readFileSync } from 'node:fs';
import { summarizeBox } from '../src/logic/absents.js';
import { parseSchedule } from '../src/logic/schedule.js';
import { parseMinutesRows, buildMinutesIndex } from '../src/logic/weighting.js';
import { buildCard } from '../src/logic/card.js';

const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const fx = (f) => new URL(`../tests/fixtures/${f}`, import.meta.url);

const index = buildMinutesIndex(
  parseMinutesRows(read(fx('minutes_current.json'))),
  parseMinutesRows(read(fx('minutes_previous.json'))),
);
const scheduleGames = parseSchedule(read(fx('schedule.json'))).flatMap((d) => d.games);
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

const files = process.argv.length > 2 ? process.argv.slice(2) : [fx('boxscore_final.json'), fx('boxscore_live.json')];
const BADGES = { final: '', live: 'En cours', upcoming: 'À venir', postponed: 'Reporté' };

for (const file of files) {
  const box = read(file).game;
  const game = scheduleGames.find((g) => g.gameId === box.gameId) ?? {
    // Match absent du calendrier capturé : on reconstruit le minimum.
    gameId: box.gameId, status: box.gameStatus, postponed: false, startUtc: box.gameTimeUTC,
    away: { tricode: box.awayTeam.teamTricode, name: `${box.awayTeam.teamCity} ${box.awayTeam.teamName}` },
    home: { tricode: box.homeTeam.teamTricode, name: `${box.homeTeam.teamCity} ${box.homeTeam.teamName}` },
  };
  const c = buildCard(game, summarizeBox(box), index, timeZone);
  const all = c.absents.cadre.length + c.absents.rotation.length;

  console.log('\n────────────────────────────────────────');
  console.log(`${c.away.tricode} @ ${c.home.tricode}    ${c.startTime}   ${BADGES[c.state]}`);
  console.log(`(${c.away.name} @ ${c.home.name})`);
  if (!c.absentsAvailable && c.state !== 'upcoming' && c.state !== 'postponed') console.log('Absents indisponibles');
  else if (all === 0 && (c.state === 'final' || c.state === 'live')) console.log('Aucun absent majeur');
  for (const a of c.absents.cadre) console.log(`⭐ ${a.name} (${a.team}) — ${a.reason}${a.detail ? `\n     ${a.detail}` : ''}`);
  for (const a of c.absents.rotation) console.log(`·  ${a.name} (${a.team}) — ${a.reason}${a.detail ? `\n     ${a.detail}` : ''}`);
  if (c.absents.masque.length) {
    console.log(`▸ voir tous les absents (${c.absents.masque.length})`);
    for (const a of c.absents.masque) console.log(`     ${a.name} (${a.team}) — ${a.reason}`);
  }
}
console.log(`\n(fuseau : ${timeZone})`);
