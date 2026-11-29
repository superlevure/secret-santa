import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { decodeDraw, encodeDraw } from '../js/link.js';

const NAMES = ['Chloé', 'Émile', 'Zoë', 'Jean-François'];
const RECEIVERS = [1, 2, 3, 0];

/** Builds a fragment from an arbitrary payload, to simulate edited or foreign links. */
function fragmentOf(payload) {
  return Buffer.from(JSON.stringify(payload)).toString('base64url');
}

describe('encodeDraw / decodeDraw', () => {
  test('round-trips names with accents', () => {
    assert.deepEqual(decodeDraw(encodeDraw(NAMES, RECEIVERS)), { names: NAMES, receivers: RECEIVERS });
  });

  test('produces a fragment that is URL-safe and not readable at a glance', () => {
    const fragment = encodeDraw(NAMES, RECEIVERS);
    assert.match(fragment, /^[A-Za-z0-9_-]+$/);
    assert.ok(!fragment.includes('Zo'));
  });

  test('rejects a damaged or truncated link', () => {
    const fragment = encodeDraw(NAMES, RECEIVERS);
    assert.equal(decodeDraw(fragment.slice(0, -6)), null);
    assert.equal(decodeDraw('pas-un-tirage'), null);
    assert.equal(decodeDraw(''), null);
  });

  test('rejects an unknown format version', () => {
    assert.equal(decodeDraw(fragmentOf({ v: 2, n: NAMES, r: RECEIVERS })), null);
  });

  test('rejects results that are not a valid draw', () => {
    assert.equal(decodeDraw(fragmentOf({ v: 1, n: NAMES, r: [1, 1, 3, 0] })), null, 'one person receives twice');
    assert.equal(decodeDraw(fragmentOf({ v: 1, n: NAMES, r: [0, 2, 3, 1] })), null, 'someone gives to themselves');
    assert.equal(decodeDraw(fragmentOf({ v: 1, n: NAMES, r: [1, 2, 3] })), null, 'a giver is missing');
    assert.equal(decodeDraw(fragmentOf({ v: 1, n: NAMES, r: [1, 2, 3, 9] })), null, 'a receiver is unknown');
    assert.equal(decodeDraw(fragmentOf({ v: 1, n: ['Chloé', '', 'Zoë'], r: [1, 2, 0] })), null, 'a name is empty');
  });
});
