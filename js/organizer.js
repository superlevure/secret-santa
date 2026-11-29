import { drawAssignments, findBlockedPeople, MIN_PARTICIPANTS } from './draw.js';
import { encodeDraw } from './link.js';
import { cleanName, normalizeName } from './names.js';
import { loadSetup, saveSetup } from './storage.js';

// French typography: narrow no-break space before « : ? ! » and inside guillemets.
const NNBSP = '\u202F';
const SHARE_TEXT = `Choisis ton prénom pour découvrir à qui tu offres un cadeau${NNBSP}!`;

let setup;
const el = {};

/** Shows the organizer page: participants, exclusions, then the draw and its link. */
export function startOrganizer() {
  setup = loadSetup();
  for (const id of [
    'organizer-view',
    'participant-form',
    'participant-input',
    'participant-error',
    'participant-list',
    'participant-empty',
    'exclusion-form',
    'exclusion-from',
    'exclusion-to',
    'exclusion-both',
    'exclusion-error',
    'exclusion-list',
    'exclusion-empty',
    'draw-button',
    'draw-error',
    'draw-result',
    'stale-warning',
    'share-link',
    'copy-button',
    'share-button',
    'copy-status',
  ]) {
    el[id] = document.getElementById(id);
  }

  el['participant-form'].addEventListener('submit', addParticipant);
  el['exclusion-form'].addEventListener('submit', addExclusion);
  el['draw-button'].addEventListener('click', runDraw);
  el['copy-button'].addEventListener('click', copyLink);
  el['share-button'].addEventListener('click', shareLink);
  el['share-button'].hidden = typeof navigator.share !== 'function';

  el['organizer-view'].hidden = false;
  render();
}

function addParticipant(event) {
  event.preventDefault();
  const name = cleanName(el['participant-input'].value);
  if (name === '') {
    showMessage('participant-error', 'Écris un prénom avant de l’ajouter.');
    return;
  }
  const existing = setup.participants.find((participant) => normalizeName(participant) === normalizeName(name));
  if (existing) {
    showMessage(
      'participant-error',
      `«${NNBSP}${existing}${NNBSP}» est déjà dans la liste. Ajoute une initiale pour les distinguer, par exemple «${NNBSP}${existing} G.${NNBSP}».`,
    );
    return;
  }

  setup.participants.push(name);
  el['participant-input'].value = '';
  showMessage('participant-error', '');
  commit();
  el['participant-input'].focus();
}

function removeParticipant(name) {
  setup.participants = setup.participants.filter((participant) => participant !== name);
  setup.exclusions = setup.exclusions.filter(({ from, to }) => from !== name && to !== name);
  commit();
  el['participant-input'].focus();
}

function addExclusion(event) {
  event.preventDefault();
  const from = el['exclusion-from'].value;
  const to = el['exclusion-to'].value;
  const both = el['exclusion-both'].checked;
  if (from === to) {
    showMessage('exclusion-error', 'Choisis deux personnes différentes.');
    return;
  }

  const existing = new Set(
    setup.exclusions.flatMap((exclusion) => directedPairs(exclusion).map((pair) => pair.join('\n'))),
  );
  const isAlreadyCovered = directedPairs({ from, to, both }).every((pair) => existing.has(pair.join('\n')));
  if (isAlreadyCovered) {
    showMessage('exclusion-error', 'Cette exclusion existe déjà.');
    return;
  }

  setup.exclusions.push({ from, to, both });
  showMessage('exclusion-error', '');
  commit();
}

function removeExclusion(exclusion) {
  setup.exclusions = setup.exclusions.filter((candidate) => candidate !== exclusion);
  commit();
  el['exclusion-from'].focus();
}

function runDraw() {
  const { participants, exclusions } = setup;
  if (participants.length < MIN_PARTICIPANTS) {
    showMessage('draw-error', `Il faut au moins ${MIN_PARTICIPANTS} participants pour lancer le tirage.`);
    return;
  }
  const receivers = drawAssignments(participants, exclusions);
  if (receivers === null) {
    showMessage('draw-error', explainImpossibleDraw());
    return;
  }

  setup.lastDraw = { fragment: encodeDraw(participants, receivers), setupKey: currentSetupKey() };
  showMessage('draw-error', '');
  commit();
  el['draw-result'].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  el['copy-button'].focus({ preventScroll: true });
}

function explainImpossibleDraw() {
  const { cannotGive, cannotReceive } = findBlockedPeople(setup.participants, setup.exclusions);
  if (cannotGive.length > 0) {
    return `${cannotGive[0]} ne peut offrir de cadeau à personne avec ces exclusions. Retire une de ses exclusions.`;
  }
  if (cannotReceive.length > 0) {
    return `Personne ne peut offrir de cadeau à ${cannotReceive[0]} avec ces exclusions. Retire une de ses exclusions.`;
  }
  return 'Aucun tirage possible avec ces exclusions. Retire une exclusion ou ajoute des participants.';
}

async function copyLink() {
  try {
    await navigator.clipboard.writeText(el['share-link'].value);
    announceCopy('Lien copié');
  } catch {
    el['share-link'].select();
    announceCopy('Lien sélectionné, copie-le');
  }
}

let copyResetTimer;
function announceCopy(message) {
  el['copy-button'].textContent = message;
  el['copy-status'].textContent = message;
  clearTimeout(copyResetTimer);
  copyResetTimer = setTimeout(() => {
    el['copy-button'].textContent = 'Copier le lien';
    el['copy-status'].textContent = '';
  }, 2500);
}

function shareLink() {
  navigator.share({ title: 'Père Noël Secret', text: SHARE_TEXT, url: el['share-link'].value }).catch(() => {
    // The person closed the share sheet: nothing to do.
  });
}

function commit() {
  saveSetup(setup);
  render();
}

function render() {
  renderParticipants();
  renderExclusionForm();
  renderExclusions();
  renderDraw();
}

function renderParticipants() {
  const list = el['participant-list'];
  list.replaceChildren(
    ...setup.participants.map((name) => {
      const item = document.createElement('li');
      item.className = 'name-tag';
      const label = document.createElement('span');
      label.textContent = name;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'name-tag-remove';
      remove.textContent = '×';
      remove.setAttribute('aria-label', `Retirer ${name}`);
      remove.addEventListener('click', () => removeParticipant(name));
      item.append(label, remove);
      return item;
    }),
  );

  const missing = MIN_PARTICIPANTS - setup.participants.length;
  el['participant-empty'].hidden = missing <= 0;
  el['participant-empty'].textContent =
    setup.participants.length === 0
      ? `Ajoute au moins ${MIN_PARTICIPANTS} prénoms pour pouvoir lancer le tirage.`
      : `Encore ${missing} prénom${missing > 1 ? 's' : ''} et le tirage sera possible.`;
}

function renderExclusionForm() {
  const canExclude = setup.participants.length >= 2;
  el['exclusion-form'].hidden = !canExclude;
  if (!canExclude) {
    showMessage('exclusion-error', '');
    return;
  }

  const fillSelect = (select, fallbackIndex) => {
    const previous = select.value;
    select.replaceChildren(...setup.participants.map((name) => new Option(name, name)));
    select.value = setup.participants.includes(previous) ? previous : setup.participants[fallbackIndex];
  };
  fillSelect(el['exclusion-from'], 0);
  fillSelect(el['exclusion-to'], 1);
}

function renderExclusions() {
  el['exclusion-list'].replaceChildren(
    ...setup.exclusions.map((exclusion) => {
      const item = document.createElement('li');
      const description = document.createElement('span');
      description.textContent = describeExclusion(exclusion);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'text-button';
      remove.textContent = 'Retirer';
      remove.setAttribute('aria-label', `Retirer l’exclusion : ${describeExclusion(exclusion)}`);
      remove.addEventListener('click', () => removeExclusion(exclusion));
      item.append(description, remove);
      return item;
    }),
  );

  el['exclusion-empty'].hidden = setup.exclusions.length > 0;
  el['exclusion-empty'].textContent =
    setup.participants.length < 2
      ? 'Ajoute des participants pour pouvoir créer des exclusions.'
      : 'Aucune exclusion pour l’instant : tout le monde peut tomber sur tout le monde.';
}

function renderDraw() {
  const { lastDraw } = setup;
  el['draw-button'].textContent = lastDraw ? 'Relancer le tirage' : 'Lancer le tirage';
  el['draw-result'].hidden = lastDraw === null;
  if (lastDraw === null) {
    return;
  }
  el['share-link'].value = `${location.origin}${location.pathname}#${lastDraw.fragment}`;
  el['stale-warning'].hidden = lastDraw.setupKey === currentSetupKey();
}

function describeExclusion({ from, to, both }) {
  return both ? `${from} et ${to} ne tombent pas l’un sur l’autre` : `${from} n’offre pas à ${to}`;
}

function directedPairs({ from, to, both }) {
  return both ? [[from, to], [to, from]] : [[from, to]];
}

/** Identifies the participants and exclusions a draw was made with. */
function currentSetupKey() {
  return JSON.stringify([setup.participants, setup.exclusions]);
}

function showMessage(id, message) {
  el[id].textContent = message;
  el[id].hidden = message === '';
}
