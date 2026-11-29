import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { drawAssignments, findBlockedPeople, MIN_PARTICIPANTS } from '../js/draw.js';

const FAMILY = ['Alice', 'Bob', 'Chloé', 'David', 'Émile', 'Fanny', 'Gaspard', 'Hélène'];
const RUNS = 200;

/** Small deterministic generator, so a seed always yields the same draw. */
function seededRandom(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function assertFollowsRules(participants, exclusions, receivers) {
  assert.ok(receivers, 'a draw should have been found');
  assert.equal(receivers.length, participants.length);
  assert.equal(new Set(receivers).size, participants.length, 'everyone receives exactly one gift');

  receivers.forEach((receiver, giver) => {
    assert.notEqual(receiver, giver, `${participants[giver]} drew themselves`);
    assert.notEqual(receivers[receiver], giver, `${participants[giver]} and ${participants[receiver]} swap gifts`);
  });

  for (const { from, to, both } of exclusions) {
    const giver = participants.indexOf(from);
    const receiver = participants.indexOf(to);
    assert.notEqual(receivers[giver], receiver, `${from} must not give to ${to}`);
    if (both) {
      assert.notEqual(receivers[receiver], giver, `${to} must not give to ${from}`);
    }
  }
}

describe('drawAssignments', () => {
  test('gives everyone exactly one person, never themselves, never a mutual swap', () => {
    for (let run = 0; run < RUNS; run++) {
      assertFollowsRules(FAMILY, [], drawAssignments(FAMILY, []));
    }
  });

  test('respects one-way and two-way exclusions', () => {
    const exclusions = [
      { from: 'Alice', to: 'Bob', both: true },
      { from: 'Chloé', to: 'David', both: true },
      { from: 'Émile', to: 'Fanny', both: false },
      { from: 'Gaspard', to: 'Alice', both: false },
    ];
    for (let run = 0; run < RUNS; run++) {
      assertFollowsRules(FAMILY, exclusions, drawAssignments(FAMILY, exclusions));
    }
  });

  test('a one-way exclusion leaves the other direction possible', () => {
    const exclusions = [{ from: 'Alice', to: 'Bob', both: false }];
    const people = ['Alice', 'Bob', 'Chloé'];
    // With three people the only draws are the two loops; excluding Alice → Bob leaves Alice → Chloé → Bob → Alice.
    assert.deepEqual(drawAssignments(people, exclusions), [2, 0, 1]);
  });

  test('handles a large family made of couples', () => {
    const people = Array.from({ length: 24 }, (_, index) => `Personne ${index + 1}`);
    const couples = Array.from({ length: 12 }, (_, index) => ({
      from: people[2 * index],
      to: people[2 * index + 1],
      both: true,
    }));
    for (let run = 0; run < 20; run++) {
      assertFollowsRules(people, couples, drawAssignments(people, couples));
    }
  });

  test(`needs at least ${MIN_PARTICIPANTS} people`, () => {
    assert.equal(drawAssignments([], []), null);
    assert.equal(drawAssignments(['Alice', 'Bob'], []), null);
  });

  test('returns null when the exclusions leave no possible draw', () => {
    // Three people with Alice ⇄ Bob excluded: both remaining loops use Alice → Bob or Bob → Alice.
    assert.equal(drawAssignments(['Alice', 'Bob', 'Chloé'], [{ from: 'Alice', to: 'Bob', both: true }]), null);
  });

  test('quickly spots a household too large to be drawn', () => {
    // Twelve people in one household can only give to the four others: impossible.
    const household = Array.from({ length: 12 }, (_, index) => `Foyer ${index + 1}`);
    const others = ['Alice', 'Bob', 'Chloé', 'David'];
    const exclusions = household.flatMap((from, index) =>
      household.slice(index + 1).map((to) => ({ from, to, both: true })),
    );
    const started = performance.now();
    assert.equal(drawAssignments([...household, ...others], exclusions), null);
    assert.ok(performance.now() - started < 1000, 'should not explore every combination');
  });

  test('is reproducible with the same random source', () => {
    assert.deepEqual(drawAssignments(FAMILY, [], seededRandom(42)), drawAssignments(FAMILY, [], seededRandom(42)));
  });

  test('ignores exclusions about people who are not participating', () => {
    const exclusions = [{ from: 'Alice', to: 'Zoé', both: true }];
    assertFollowsRules(FAMILY, [], drawAssignments(FAMILY, exclusions));
  });
});

describe('findBlockedPeople', () => {
  test('names who cannot give to anyone', () => {
    const people = ['Alice', 'Bob', 'Chloé', 'David'];
    const exclusions = ['Bob', 'Chloé', 'David'].map((to) => ({ from: 'Alice', to, both: false }));
    assert.deepEqual(findBlockedPeople(people, exclusions), { cannotGive: ['Alice'], cannotReceive: [] });
  });

  test('names who nobody can give to', () => {
    const people = ['Alice', 'Bob', 'Chloé', 'David'];
    const exclusions = ['Bob', 'Chloé', 'David'].map((from) => ({ from, to: 'Alice', both: false }));
    assert.deepEqual(findBlockedPeople(people, exclusions), { cannotGive: [], cannotReceive: ['Alice'] });
  });

  test('reports nobody when everyone has options', () => {
    assert.deepEqual(findBlockedPeople(FAMILY, []), { cannotGive: [], cannotReceive: [] });
  });
});
