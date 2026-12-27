// Message affiché quand le calendrier NBA est injoignable, et délai avant un nouvel essai automatique.
// Module pur (aucun appel chrome.*), testé sous Node.

const MIN = 60 * 1000;

/** @returns {{text: string, retryMs: number}} */
export function loadErrorInfo(err) {
  if (err?.status === 403) {
    return {
      text: 'nba.com bloque temporairement les requêtes depuis ta connexion (erreur 403). Ce n\'est pas l\'extension : '
        + 'cela passe en général tout seul. Nouvel essai automatique dans 15 min, ou essaie depuis un autre réseau.',
      retryMs: 15 * MIN, // espacé : insister prolonge le blocage
    };
  }
  return { text: 'Impossible de joindre les données NBA. Réessaie dans un instant.', retryMs: 2 * MIN };
}
