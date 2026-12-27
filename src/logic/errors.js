// Message affiché quand le calendrier NBA est injoignable, et délai avant un nouvel essai automatique.
// Module pur (aucun appel chrome.*), testé sous Node.

const MIN = 60 * 1000;
export const BLOCKED_RETRY_MS = 15 * MIN; // espacé : insister prolonge le blocage
const BLOCKED = 'nba.com bloque temporairement les requêtes depuis ta connexion (erreur 403). Ce n\'est pas l\'extension : '
  + 'cela passe en général tout seul. Nouvel essai automatique dans 15 min, ou essaie depuis un autre réseau.';

/** @returns {{text: string, retryMs: number}} */
export function loadErrorInfo(err) {
  if (err?.status === 403) return { text: BLOCKED, retryMs: BLOCKED_RETRY_MS };
  return { text: 'Impossible de joindre les données NBA. Réessaie dans un instant.', retryMs: 2 * MIN };
}

/**
 * Note à afficher au-dessus des cartes quand des feuilles de match échouent : seul un 403 mérite
 * une explication (blocage). Les matchs pas commencés ne sont plus demandés, donc un 403 n'est pas normal.
 * @returns {string|null}
 */
export function boxErrorsNote(errors) {
  return errors.some((e) => e?.status === 403) ? BLOCKED : null;
}
