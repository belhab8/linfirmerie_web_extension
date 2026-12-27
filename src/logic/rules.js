// Règle declarativeNetRequest : les sources NBA n'acceptent que des requêtes venant de nba.com.
// Elle est posée dynamiquement par background.js, restreinte aux requêtes de l'extension
// (initiatorDomains = son identifiant) : les autres sites qui appellent cdn/stats.nba.com ne sont pas touchés.
// Module pur (aucun appel chrome.*), testé sous Node.

export const HEADER_RULE_IDS = [1];

/** @param {string} extensionId  chrome.runtime.id */
export function headerRules(extensionId) {
  return [{
    id: HEADER_RULE_IDS[0],
    priority: 1,
    action: {
      type: 'modifyHeaders',
      requestHeaders: [
        { header: 'Referer', operation: 'set', value: 'https://www.nba.com/' },
        { header: 'Origin', operation: 'set', value: 'https://www.nba.com' },
      ],
    },
    condition: {
      requestDomains: ['cdn.nba.com', 'stats.nba.com'],
      resourceTypes: ['xmlhttprequest'],
      initiatorDomains: [extensionId],
    },
  }];
}
