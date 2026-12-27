import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadErrorInfo, boxErrorsNote } from '../src/logic/errors.js';

const httpErr = (status) => Object.assign(new Error(`HTTP ${status}`), { name: 'HttpError', status });

test('loadErrorInfo: 403 => blocage nba.com expliqué, réessai espacé (15 min)', () => {
  const info = loadErrorInfo(httpErr(403));
  assert.match(info.text, /nba\.com bloque/);
  assert.match(info.text, /403/);
  assert.match(info.text, /pas l'extension/);
  assert.equal(info.retryMs, 15 * 60 * 1000);
});

test('loadErrorInfo: autre erreur (réseau, 5xx, délai) => message générique, réessai 2 min', () => {
  for (const err of [new Error('timeout'), httpErr(500), new TypeError('Failed to fetch')]) {
    const info = loadErrorInfo(err);
    assert.equal(info.text, 'Impossible de joindre les données NBA. Réessaie dans un instant.');
    assert.equal(info.retryMs, 2 * 60 * 1000);
  }
});

test('boxErrorsNote: un 403 sur une feuille de match => note de blocage ; autres erreurs => rien', () => {
  assert.match(boxErrorsNote([httpErr(404), httpErr(403)]), /nba\.com bloque.*403/s);
  assert.match(boxErrorsNote([httpErr(403)]), /15 min/);
  assert.equal(boxErrorsNote([httpErr(500), new Error('timeout')]), null);
  assert.equal(boxErrorsNote([]), null);
});
