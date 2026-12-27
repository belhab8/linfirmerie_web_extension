// Rendu DOM d'une carte de match. N'utilise que createElement / textContent /
// append / className (jamais innerHTML) et ne lit QUE le modèle Card.

const BADGES = { live: 'En cours', upcoming: 'À venir', postponed: 'Reporté' };

function el(doc, tag, className, text) {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function absentItem(doc, a, tier) {
  const li = el(doc, 'li', `absent ${tier}`);
  const line = el(doc, 'div', 'absent-line');
  if (tier === 'cadre') line.append(el(doc, 'span', 'star', '★'));
  else if (tier === 'rotation') line.append(el(doc, 'span', 'dot', '·'));
  line.append(
    el(doc, 'span', 'name', a.name),
    el(doc, 'span', 'team', a.team),
    el(doc, 'span', 'reason', a.reason),
  );
  li.append(line);
  if (a.detail) li.append(el(doc, 'div', 'detail', a.detail));
  return li;
}

/** @param {Document} doc  @param {import('../src/logic/card.js').Card} card */
export function renderCard(doc, card) {
  const root = el(doc, 'article', `card state-${card.state}`);

  const head = el(doc, 'header', 'card-head');
  const matchup = el(doc, 'span', 'matchup');
  matchup.append(el(doc, 'span', 'tri', card.away.tricode), el(doc, 'span', 'at', '@'), el(doc, 'span', 'tri', card.home.tricode));
  const badge = BADGES[card.state];
  head.append(matchup, badge ? el(doc, 'span', `badge badge-${card.state}`, badge) : el(doc, 'span', 'time', card.startTime));
  root.append(head, el(doc, 'p', 'teams', `${card.away.name} @ ${card.home.name}`));

  const { cadre, rotation, masque } = card.absents;
  const played = card.state === 'final' || card.state === 'live';

  if (!card.absentsAvailable) {
    if (played) root.append(el(doc, 'p', 'notice', 'Absents indisponibles'));
    return root;
  }

  if (cadre.length + rotation.length > 0) {
    const list = el(doc, 'ul', 'absents');
    for (const a of cadre) list.append(absentItem(doc, a, 'cadre'));
    for (const a of rotation) list.append(absentItem(doc, a, 'rotation'));
    root.append(list);
  } else if (played) {
    root.append(el(doc, 'p', 'notice', 'Aucun absent majeur'));
  }

  if (masque.length > 0) {
    const details = el(doc, 'details', 'more');
    details.append(el(doc, 'summary', '', `voir tous les absents (${masque.length})`));
    const list = el(doc, 'ul', 'absents');
    for (const a of masque) list.append(absentItem(doc, a, 'masque'));
    details.append(list);
    root.append(details);
  }
  return root;
}
