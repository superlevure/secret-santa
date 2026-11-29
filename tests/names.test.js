import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { cleanName, compareNames, normalizeName } from '../js/names.js';

describe('cleanName', () => {
  test('trims and collapses spaces', () => {
    assert.equal(cleanName('  Jean   Pierre '), 'Jean Pierre');
  });
});

describe('normalizeName', () => {
  test('treats case, accents and spacing as the same name', () => {
    assert.equal(normalizeName(' CHLOÉ '), normalizeName('chloe'));
    assert.equal(normalizeName('Jean  Pierre'), normalizeName('jean pierre'));
  });

  test('keeps different names apart', () => {
    assert.notEqual(normalizeName('Marie G.'), normalizeName('Marie'));
  });
});

describe('compareNames', () => {
  test('sorts accented names with their unaccented neighbours', () => {
    assert.deepEqual(['Zoé', 'Émile', 'Eva', 'Alice'].sort(compareNames), ['Alice', 'Émile', 'Eva', 'Zoé']);
  });
});
