// Exécution par lots limités : évite les rafales de requêtes qui déclenchent l'anti-robots de nba.com.
// Module pur (aucun appel chrome.*), testé sous Node.

/**
 * Comme Promise.allSettled(items.map(fn)), mais avec au plus `limit` appels en cours.
 * @template T, R
 * @param {T[]} items  @param {number} limit  @param {(item: T) => Promise<R>} fn
 * @returns {Promise<PromiseSettledResult<R>[]>}
 */
export async function mapSettled(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      try {
        results[i] = { status: 'fulfilled', value: await fn(items[i]) };
      } catch (reason) {
        results[i] = { status: 'rejected', reason };
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}
