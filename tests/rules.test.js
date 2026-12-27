import { test } from 'node:test';
import assert from 'node:assert/strict';
import { headerRules, HEADER_RULE_IDS } from '../src/logic/rules.js';

test('headerRules: Referer/Origin nba.com, seulement pour les requêtes de l\'extension', () => {
  const rules = headerRules('abcdefghijklmnop');
  assert.deepEqual(rules.map((r) => r.id), HEADER_RULE_IDS);
  const [rule] = rules;
  assert.equal(rule.action.type, 'modifyHeaders');
  assert.deepEqual(rule.action.requestHeaders, [
    { header: 'Referer', operation: 'set', value: 'https://www.nba.com/' },
    { header: 'Origin', operation: 'set', value: 'https://www.nba.com' },
  ]);
  assert.deepEqual(rule.condition.requestDomains, ['cdn.nba.com', 'stats.nba.com']);
  assert.deepEqual(rule.condition.resourceTypes, ['xmlhttprequest']);
  // les autres sites qui appellent cdn/stats.nba.com ne sont pas touchés
  assert.deepEqual(rule.condition.initiatorDomains, ['abcdefghijklmnop']);
});
