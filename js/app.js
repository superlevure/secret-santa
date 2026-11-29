import { decodeDraw } from './link.js';
import { startOrganizer } from './organizer.js';
import { startParticipant } from './participant.js';
import { letItSnow } from './snow.js';

// The shared link carries the draw in its fragment; the bare address is the organizer page.
const fragment = location.hash.slice(1);

if (fragment === '') {
  startOrganizer();
} else {
  document.body.classList.add('is-participant');
  const draw = decodeDraw(fragment);
  if (draw) {
    startParticipant(draw);
  } else {
    document.getElementById('broken-link-view').hidden = false;
  }
}

letItSnow(document.querySelector('.snow'));

// Pasting another link into the same tab only changes the fragment: start over.
window.addEventListener('hashchange', () => location.reload());
