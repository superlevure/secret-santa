/** Tidies a typed first name: trims it and collapses inner spaces. */
export function cleanName(name) {
  return name.trim().replace(/\s+/g, ' ');
}

/** Key used to compare first names regardless of case, accents and spacing. */
export function normalizeName(name) {
  return cleanName(name)
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('fr');
}

/** Orders first names the way a French reader expects (Émile next to Emma). */
export function compareNames(a, b) {
  return a.localeCompare(b, 'fr', { sensitivity: 'base' });
}
