import test from 'node:test';
import assert from 'node:assert/strict';
import { createWanted } from '../Web/js/wanted.js';
test('only witnessed stadium misconduct raises stars, with existing heat thresholds and five-star cap', () => {
  const w = createWanted(); w.offence('stadiumThrow', 0, { seen: false }); assert.equal(w.stars, 0);
  for (let i = 1; i < 40; i++) w.offence('stadiumThrow', i, { seen: true, again: 0 });
  assert.equal(w.stars, 5); w.clear(40, 6); w.offence('stadiumThrow', 41); assert.equal(w.stars, 0);
});
test('stadium-only citations have no numeric penalty, mixed citations retain driving penalties', () => {
  const w = createWanted(); w.offence('stadiumThrow', 1); const only = w.citation();
  assert.match(only, /Stadium game rule/); assert.doesNotMatch(only, /Maximum penalty|jail/);
  w.offence('speed', 4, { seen: false }); const mixed = w.citation(); assert.match(mixed, /Maximum penalty: \$100/); assert.match(mixed, /MCL 257.627/);
});
