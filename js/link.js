/**
 * Packs a draw into the URL fragment of the shared link, and back.
 *
 * The fragment never reaches the server. It is only encoded, not encrypted:
 * it keeps the results from being read at a glance, nothing more.
 */

const FORMAT_VERSION = 1;

/** Encodes a draw as a URL-safe fragment (without the leading '#'). */
export function encodeDraw(names, receivers) {
  return toBase64Url(JSON.stringify({ v: FORMAT_VERSION, n: names, r: receivers }));
}

/** Decodes a fragment into `{ names, receivers }`, or `null` if the link is damaged. */
export function decodeDraw(fragment) {
  let data;
  try {
    data = JSON.parse(fromBase64Url(fragment));
  } catch {
    return null;
  }
  return isValidDraw(data) ? { names: data.n, receivers: data.r } : null;
}

function isValidDraw(data) {
  if (data?.v !== FORMAT_VERSION || !Array.isArray(data.n) || !Array.isArray(data.r)) {
    return false;
  }
  const count = data.n.length;
  const namesAreValid = data.n.every((name) => typeof name === 'string' && name.trim() !== '');
  const receiversArePermutation =
    data.r.length === count &&
    new Set(data.r).size === count &&
    data.r.every((receiver, giver) => Number.isInteger(receiver) && receiver >= 0 && receiver < count && receiver !== giver);
  return count > 1 && namesAreValid && receiversArePermutation;
}

function toBase64Url(text) {
  let binary = '';
  for (const byte of new TextEncoder().encode(text)) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded) {
  const binary = atob(encoded.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
}
