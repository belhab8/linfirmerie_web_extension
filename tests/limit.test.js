import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapSettled } from '../src/logic/limit.js';

const tick = () => new Promise((r) => setTimeout(r, 1));

test('mapSettled: au plus `limit` appels simultanés, résultats dans l\'ordre, échecs isolés', async () => {
  let running = 0;
  let peak = 0;
  const res = await mapSettled([1, 2, 3, 4, 5, 6, 7], 3, async (n) => {
    running++;
    peak = Math.max(peak, running);
    await tick();
    running--;
    if (n === 4) throw new Error('quatre');
    return n * 10;
  });
  assert.equal(peak, 3);
  assert.deepEqual(res.map((r) => r.status), ['fulfilled', 'fulfilled', 'fulfilled', 'rejected', 'fulfilled', 'fulfilled', 'fulfilled']);
  assert.deepEqual(res.filter((r) => r.status === 'fulfilled').map((r) => r.value), [10, 20, 30, 50, 60, 70]);
  assert.equal(res[3].reason.message, 'quatre');
});

test('mapSettled: liste vide', async () => {
  assert.deepEqual(await mapSettled([], 3, async () => 1), []);
});
