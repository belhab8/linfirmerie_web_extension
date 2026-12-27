// Rendu DOM d'une carte de match. N'utilise que createElement / textContent /
// append / className (jamais innerHTML) et ne lit QUE le modèle Card.

import { gameUrl } from '../src/logic/links.js';

const BADGES = { live: 'En cours', upcoming: 'À venir', postponed: 'Reporté' };

function el(doc, tag, className, text) {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function absentItem(doc, a, tier, withTeam) {
  const li = el(doc, 'li', `absent ${tier}`);
  const line = el(doc, 'div', 'absent-line');
  if (tier === 'cadre') line.append(el(doc, 'span', 'star', '★'));
  else if (tier === 'rotation') line.append(el(doc, 'span', 'dot', '·'));
  line.append(el(doc, 'span', 'name', a.name));
  if (withTeam) line.append(el(doc, 'span', 'team', a.team));
  line.append(el(doc, 'span', 'reason', a.reason));
  li.append(line);
  if (a.detail) li.append(el(doc, 'div', 'detail', a.detail));
  return li;
}

/** Lien vers le replay sur nba.com. Le clic est géré par panel.js (data-url). */
function openLink(doc, card) {
  const a = el(doc, 'a', 'open-game');
  const icon = el(doc, 'span', 'icon icon-tv');
  icon.setAttribute('aria-hidden', 'true');
  a.append(icon, 'Regarder le match');
  const url = gameUrl(card);
  a.setAttribute('href', url);
  a.setAttribute('data-url', url);
  a.setAttribute('title', 'Attention : la page nba.com peut afficher le score. Active « Hide scores » sur nba.com/games.');
  return a;
}

const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;

/** Ligne du résumé replié, ou null s'il n'y a rien à dire (à venir sans données, reporté). */
function countLine(card) {
  if (card.state === 'postponed') return null;
  const played = card.state === 'final' || card.state === 'live';
  if (!card.absentsAvailable) return played ? 'Absents indisponibles' : null;
  const c = card.absents.cadre.length;
  const r = card.absents.rotation.length;
  if (c + r === 0) return played ? 'Aucun absent majeur' : null;
  return `${plural(c, 'cadre')} et ${plural(r, 'rotation')} manquant${c + r > 1 ? 's' : ''}`;
}

/**
 * Carte repliable (pliée par défaut) : le résumé montre l'affiche, le lien et le décompte ;
 * le corps, les absents par équipe.
 * @param {Document} doc  @param {import('../src/logic/card.js').Card} card
 */
export function renderCard(doc, card) {
  const root = el(doc, 'details', `card state-${card.state}`);
  root.setAttribute('data-game-id', card.gameId);
  const sum = el(doc, 'summary', 'card-sum');
  root.append(sum);

  const head = el(doc, 'header', 'card-head');
  const matchup = el(doc, 'span', 'matchup');
  matchup.append(el(doc, 'span', 'tri', card.away.tricode), el(doc, 'span', 'at', '@'), el(doc, 'span', 'tri', card.home.tricode));
  const badge = BADGES[card.state];
  head.append(matchup, badge ? el(doc, 'span', `badge badge-${card.state}`, badge) : el(doc, 'span', 'time', card.startTime));
  sum.append(head, el(doc, 'p', 'teams', `${card.away.name} @ ${card.home.name}`));
  const count = countLine(card);
  if (count) {
    const line = el(doc, 'p', 'count-line');
    const chev = el(doc, 'span', 'chev', '▸');
    chev.setAttribute('aria-hidden', 'true');
    line.append(chev, el(doc, 'span', 'count', count));
    sum.append(line);
  }
  if (card.state !== 'postponed') sum.append(openLink(doc, card));

  const { cadre, rotation, masque } = card.absents;
  const played = card.state === 'final' || card.state === 'live';

  if (!card.absentsAvailable) return root; // le résumé l'indique déjà

  const teams = [card.away.tricode, card.home.tricode]; // extérieur d'abord, comme l'affiche

  if (cadre.length + rotation.length > 0) {
    // Un bloc par équipe : cadres puis rotation (déjà triés par minutes).
    for (const tri of teams) {
      const mine = [...cadre.filter((a) => a.team === tri).map((a) => [a, 'cadre']),
        ...rotation.filter((a) => a.team === tri).map((a) => [a, 'rotation'])];
      if (mine.length === 0 && !played) continue;
      const block = el(doc, 'section', 'team-block');
      block.append(el(doc, 'h3', 'team-name', tri));
      if (mine.length === 0) {
        block.append(el(doc, 'p', 'notice', 'Aucun absent majeur'));
      } else {
        const list = el(doc, 'ul', 'absents');
        for (const [a, tier] of mine) list.append(absentItem(doc, a, tier, false));
        block.append(list);
      }
      root.append(block);
    }
  } // sinon le résumé indique déjà « Aucun absent majeur »

  if (masque.length > 0) {
    const details = el(doc, 'details', 'more');
    details.append(el(doc, 'summary', '', `voir tous les absents (${masque.length})`));
    const list = el(doc, 'ul', 'absents');
    const rank = (a) => (teams.indexOf(a.team) + 3) % 3; // équipe inconnue en dernier
    for (const a of [...masque].sort((x, y) => rank(x) - rank(y))) list.append(absentItem(doc, a, 'masque', true));
    details.append(list);
    root.append(details);
  }
  return root;
}
