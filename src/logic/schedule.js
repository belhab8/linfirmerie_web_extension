// Calendrier NBA : parsing, choix du jour par défaut, libellés.
// Module pur (aucun appel chrome.*), testé sous Node.

/** @typedef {{tricode: string, name: string}} Team */
/** @typedef {{gameId: string, status: 1|2|3, postponed: boolean, startUtc: string, away: Team, home: Team}} ScheduleGame */
/** @typedef {{date: string, games: ScheduleGame[]}} GameDay  date = "YYYY-MM-DD" (date US) */

const toTeam = (t) => ({ tricode: t.teamTricode, name: `${t.teamCity} ${t.teamName}` });

/** "MM/DD/YYYY 00:00:00" -> "YYYY-MM-DD" */
function isoDate(gameDate) {
  const [mm, dd, yyyy] = gameDate.slice(0, 10).split('/');
  return `${yyyy}-${mm}-${dd}`;
}

/** @returns {GameDay[]} */
export function parseSchedule(json) {
  return json.leagueSchedule.gameDates
    .filter((d) => d.games.length > 0)
    .map((d) => ({
      date: isoDate(d.gameDate),
      games: d.games.map((g) => ({
        gameId: g.gameId,
        status: g.gameStatus,
        postponed: /PPD|postponed/i.test(g.gameStatusText ?? ''),
        startUtc: g.gameDateTimeUTC,
        away: toTeam(g.awayTeam),
        home: toTeam(g.homeTeam),
      })),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** Index du dernier jour dont le premier match a commencé ; 0 si aucun ; -1 si vide. */
export function defaultDayIndex(days, now) {
  if (days.length === 0) return -1;
  const t = now.getTime();
  let idx = 0;
  days.forEach((d, i) => {
    const first = Math.min(...d.games.map((g) => Date.parse(g.startUtc)));
    if (first <= t) idx = i;
  });
  return idx;
}

/** Index du jour `date` ("YYYY-MM-DD"), sinon du prochain jour avec des matchs ; -1 si aucun. */
export function dayIndexFor(days, date) {
  return days.findIndex((d) => d.date >= date);
}

/** Jour par défaut et dernier jour atteignable (les matchs de ce soir) ; -1 si vide. */
export function navBounds(days, now) {
  const start = defaultDayIndex(days, now);
  return { start, max: start === -1 ? -1 : Math.min(start + 1, days.length - 1) };
}

/**
 * Jour à afficher après un rafraîchissement : le nouveau jour par défaut si l'utilisateur
 * n'avait pas quitté l'ancien (cas du panneau resté ouvert la nuit), sinon son jour, borné.
 */
export function dayAfterRefresh(days, now, prevDate, followDefault) {
  const { start, max } = navBounds(days, now);
  if (start === -1 || followDefault) return start;
  const i = dayIndexFor(days, prevDate);
  return i === -1 || i > max ? max : i;
}

/**
 * Faut-il demander la feuille du match ? Non tant qu'il n'a pas commencé (elle n'existe pas encore,
 * nba.com répond 403) ni s'il est reporté : le calendrier suffit pour « À venir » / « Reporté ».
 */
export function needsBoxscore(game, now) {
  if (game.postponed) return false;
  return game.status >= 2 || Date.parse(game.startUtc) <= now.getTime();
}

const dayFmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

/** "2026-12-26" -> "Matchs du sam. 26 déc." */
export function dayLabel(date) {
  return `Matchs du ${dayFmt.format(new Date(`${date}T12:00:00Z`))}`;
}

/** Heure de début "HH:MM" dans le fuseau donné. */
export function startTimeLabel(startUtc, timeZone) {
  return new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone })
    .format(new Date(startUtc));
}
