// Cache clé/valeur avec durée de vie, au-dessus d'un "area" compatible
// chrome.storage.local ({get(key), set(obj)}). En cas d'échec du chargement,
// une valeur périmée est resservie plutôt que rien.

/**
 * @template T
 * @param {{get(key: string): Promise<object>, set(obj: object): Promise<void>}} area
 * @param {string} key
 * @param {number} ttlMs  Infinity = conservé pour toujours
 * @param {Date} now
 * @param {() => Promise<T>} loader
 * @returns {Promise<T>}
 */
export async function cached(area, key, ttlMs, now, loader) {
  const entry = (await area.get(key))[key];
  if (entry && now.getTime() - entry.at < ttlMs) return entry.value;
  try {
    const value = await loader();
    await area.set({ [key]: { at: now.getTime(), value } });
    return value;
  } catch (err) {
    if (entry) return entry.value;
    throw err;
  }
}
