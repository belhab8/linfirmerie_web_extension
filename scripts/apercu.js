// Outil de développement : affiche dans le terminal les absents d'un boxscore,
// classés par palier, à partir des fixtures (ou d'un fichier boxscore donné).
// Usage : npm run apercu [-- chemin/vers/boxscore.json]

import { readFileSync } from 'node:fs';
import { summarizeBox, gameStateOf } from '../src/logic/absents.js';
import { translateReason } from '../src/logic/reasons.js';
import { parseMinutesRows, buildMinutesIndex, mpgFor, tierFor } from '../src/logic/weighting.js';

const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const fx = (f) => new URL(`../tests/fixtures/${f}`, import.meta.url);

const index = buildMinutesIndex(
  parseMinutesRows(read(fx('minutes_current.json'))),
  parseMinutesRows(read(fx('minutes_previous.json'))),
);

const files = process.argv.length > 2 ? process.argv.slice(2) : [fx('boxscore_final.json'), fx('boxscore_live.json')];
const LABELS = { cadre: '⭐ Cadres', rotation: '· Rotation', masque: '  Masqués' };

for (const file of files) {
  const game = read(file).game;
  const info = summarizeBox(game);
  console.log(`\n${game.awayTeam.teamTricode} @ ${game.homeTeam.teamTricode} — état : ${gameStateOf(info.status)}`);
  for (const tier of ['cadre', 'rotation', 'masque']) {
    const list = info.absents.filter((a) => tierFor(a.personId, index) === tier);
    console.log(`  ${LABELS[tier]} (${list.length})`);
    for (const a of list) {
      const mpg = mpgFor(a.personId, index);
      const detail = a.detail ? ` — ${a.detail}` : '';
      console.log(`     ${a.name} (${a.team}) — ${translateReason(a.reasonCode)}${detail}  [${mpg === null ? '—' : mpg.toFixed(1)} min]`);
    }
  }
}
