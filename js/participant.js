import { compareNames } from './names.js';

const NNBSP = '\u202F';

/** Shows the participant page: pick your name, confirm it, then flip the tag. */
export function startParticipant({ names, receivers }) {
  const view = document.getElementById('participant-view');
  const select = document.getElementById('giver-select');
  const confirm = document.getElementById('confirm');
  const confirmQuestion = document.getElementById('confirm-question');
  const revealButton = document.getElementById('reveal-button');
  const tag = document.getElementById('tag');
  const front = document.getElementById('tag-front');
  const back = document.getElementById('tag-back');
  const receiverName = document.getElementById('receiver-name');
  const hideButton = document.getElementById('hide-button');

  const people = names.map((name, index) => ({ name, index })).sort((a, b) => compareNames(a.name, b.name));
  for (const { name, index } of people) {
    select.add(new Option(name, String(index)));
  }

  const selectedGiver = () => (select.value === '' ? null : Number(select.value));

  const setFlipped = (flipped) => {
    tag.classList.toggle('is-flipped', flipped);
    front.inert = flipped;
    back.inert = !flipped;
  };

  select.addEventListener('change', () => {
    const giver = selectedGiver();
    confirm.hidden = giver === null;
    if (giver !== null) {
      confirmQuestion.textContent = `Tu es bien ${names[giver]}${NNBSP}?`;
    }
  });

  revealButton.addEventListener('click', () => {
    const giver = selectedGiver();
    if (giver === null) {
      return;
    }
    receiverName.textContent = names[receivers[giver]];
    setFlipped(true);
    hideButton.focus({ preventScroll: true });
  });

  hideButton.addEventListener('click', () => {
    receiverName.textContent = '';
    select.value = '';
    confirm.hidden = true;
    setFlipped(false);
    select.focus({ preventScroll: true });
  });

  setFlipped(false);
  view.hidden = false;
}
