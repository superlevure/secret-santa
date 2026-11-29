/**
 * Keeps the organizer's setup in this browser, so the list can be reused for
 * a new draw (or next year) and the last link can be sent again.
 */

const STORAGE_KEY = 'pere-noel-secret';

/**
 * Reads the saved setup: `{ participants, exclusions, lastDraw }` where
 * `lastDraw` is `{ fragment, setupKey }` or `null`.
 */
export function loadSetup() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    saved = null;
  }

  const participants = Array.isArray(saved?.participants)
    ? saved.participants.filter((name) => typeof name === 'string' && name !== '')
    : [];
  const known = new Set(participants);
  const exclusions = Array.isArray(saved?.exclusions)
    ? saved.exclusions
        .filter((exclusion) => known.has(exclusion?.from) && known.has(exclusion?.to) && exclusion.from !== exclusion.to)
        .map(({ from, to, both }) => ({ from, to, both: Boolean(both) }))
    : [];
  const lastDraw =
    typeof saved?.lastDraw?.fragment === 'string' && typeof saved?.lastDraw?.setupKey === 'string'
      ? { fragment: saved.lastDraw.fragment, setupKey: saved.lastDraw.setupKey }
      : null;

  return { participants, exclusions, lastDraw };
}

/** Saves the setup. Fails silently when the browser refuses storage (private mode). */
export function saveSetup(setup) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(setup));
  } catch {
    // Nothing to do: the page keeps working, the setup just isn't remembered.
  }
}
