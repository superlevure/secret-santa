/**
 * The Secret Santa draw.
 *
 * Rules: nobody gives to themselves, exclusions are respected, and there are no
 * mutual swaps (if A gives to B, B does not give to A).
 *
 * Participants are first names; an exclusion is `{ from, to, both }` meaning
 * `from` must not give to `to` (and the reverse too when `both` is true).
 */

/** With no mutual swaps, three people is the smallest group that can be drawn. */
export const MIN_PARTICIPANTS = 3;

/**
 * Draws who gives to whom.
 *
 * Returns an array where `receivers[i]` is the index of the person that
 * participant `i` gives to, or `null` when no draw satisfies the rules.
 * The search is exhaustive, so `null` really means "impossible".
 */
export function drawAssignments(participants, exclusions, random = Math.random) {
  const count = participants.length;
  if (count < MIN_PARTICIPANTS) {
    return null;
  }

  const forbidden = buildForbidden(participants, exclusions);
  const receiverOf = new Array(count).fill(-1);
  const giverOf = new Array(count).fill(-1);
  const order = shuffle([...Array(count).keys()], random);

  const canGive = (giver, receiver) =>
    giverOf[receiver] === -1 && !forbidden[giver].has(receiver) && receiverOf[receiver] !== giver;

  const search = () => {
    const givers = order.filter((giver) => receiverOf[giver] === -1);
    if (givers.length === 0) {
      return true;
    }
    const receivers = order.filter((receiver) => giverOf[receiver] === -1);
    if (!hasPerfectMatching(givers, receivers, canGive)) {
      return false;
    }

    // Fill the most constrained giver first: dead ends show up sooner.
    let giver = -1;
    let options = null;
    for (const candidate of givers) {
      const candidateOptions = receivers.filter((receiver) => canGive(candidate, receiver));
      if (options === null || candidateOptions.length < options.length) {
        giver = candidate;
        options = candidateOptions;
      }
    }

    for (const receiver of shuffle(options, random)) {
      receiverOf[giver] = receiver;
      giverOf[receiver] = giver;
      if (search()) {
        return true;
      }
      receiverOf[giver] = -1;
      giverOf[receiver] = -1;
    }
    return false;
  };

  return search() ? receiverOf : null;
}

/**
 * Finds the people that make a draw impossible on their own: those excluded
 * from giving to everyone, and those nobody is allowed to give to.
 */
export function findBlockedPeople(participants, exclusions) {
  const forbidden = buildForbidden(participants, exclusions);
  const count = participants.length;
  return {
    cannotGive: participants.filter((_, giver) => forbidden[giver].size >= count),
    cannotReceive: participants.filter((_, receiver) =>
      forbidden.every((forbiddenReceivers) => forbiddenReceivers.has(receiver)),
    ),
  };
}

/** For each participant index, the set of indices they must not give to (themselves included). */
function buildForbidden(participants, exclusions) {
  const indexOf = new Map(participants.map((name, index) => [name, index]));
  const forbidden = participants.map((_, index) => new Set([index]));
  for (const { from, to, both } of exclusions) {
    const giver = indexOf.get(from);
    const receiver = indexOf.get(to);
    if (giver === undefined || receiver === undefined) {
      continue;
    }
    forbidden[giver].add(receiver);
    if (both) {
      forbidden[receiver].add(giver);
    }
  }
  return forbidden;
}

/**
 * Whether every remaining giver can be paired with a distinct remaining
 * receiver (Kuhn's augmenting paths). It ignores the "no mutual swaps" rule
 * between people not yet paired, so it only rules out branches that are truly
 * dead, and it catches impossible setups such as a large household before any
 * guessing happens.
 */
function hasPerfectMatching(givers, receivers, canGive) {
  const matchedGiver = new Map();
  const tryMatch = (giver, visited) => {
    for (const receiver of receivers) {
      if (visited.has(receiver) || !canGive(giver, receiver)) {
        continue;
      }
      visited.add(receiver);
      if (!matchedGiver.has(receiver) || tryMatch(matchedGiver.get(receiver), visited)) {
        matchedGiver.set(receiver, giver);
        return true;
      }
    }
    return false;
  };
  return givers.every((giver) => tryMatch(giver, new Set()));
}

/** Fisher–Yates shuffle, in place. */
function shuffle(items, random) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
