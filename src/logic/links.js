// Liens vers nba.com (backlog F1 et F2). Module pur, testé sous Node.
// Formats observés sur nba.com le 27/12/2026 :
//  - page d'un match : /game/{ext}-vs-{dom}-{gameId} (c'est le gameId qui compte),
//    bouton « Watch » = ?watchFullGame ;
//  - liste des matchs : /games?date=AAAA-MM-JJ.
// ⚠️ Ces pages peuvent afficher le score (bouton « HIDE SCORES » sur /games).

const NBA = 'https://www.nba.com';

/** Page du match, ouverte sur le replay (« Watch »). */
export function gameUrl(card) {
  const slug = `${card.away.tricode}-vs-${card.home.tricode}`.toLowerCase();
  return `${NBA}/game/${slug}-${card.gameId}?watchFullGame`;
}

/** Liste des matchs d'une date US "AAAA-MM-JJ". */
export function gamesDayUrl(date) {
  return `${NBA}/games?date=${date}`;
}

/** Vrai pour https://www.nba.com/games, avec ou sans « / » final et paramètres. */
export function isGamesListUrl(url) {
  if (typeof url !== 'string') return false;
  try {
    const u = new URL(url);
    return u.origin === NBA && /^\/games\/?$/.test(u.pathname);
  } catch {
    return false;
  }
}

/** Onglet nba.com/games à synchroniser : l'actif s'il en est un, sinon le premier, sinon null. */
export function pickGamesTab(tabs) {
  const games = tabs.filter((t) => isGamesListUrl(t.url));
  return games.find((t) => t.active) ?? games[0] ?? null;
}

/** Date ("YYYY-MM-DD") ouverte sur nba.com/games?date=…, sinon null. */
export function dateFromGamesUrl(url) {
  if (!isGamesListUrl(url)) return null;
  const date = new URL(url).searchParams.get('date');
  return /^\d{4}-\d{2}-\d{2}$/.test(date ?? '') ? date : null;
}

/**
 * Écho d'une synchro : vrai (et retiré) si `url` a été posée par le panneau lui-même.
 * Chaque URL n'est ignorée qu'une fois, pour suivre ensuite une vraie navigation vers elle.
 */
export function takeEcho(pending, url) {
  return pending.delete(url);
}

export const REPO_URL = 'https://github.com/belhab8/linfirmerie_web_extension';
export const ISSUES_URL = `${REPO_URL}/issues`;
