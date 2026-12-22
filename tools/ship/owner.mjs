// The first word of project/OWNER.md steers the build. The owner changes it from a browser.
import { fileAt } from './repo.mjs';

/** 'go', 'pause' or 'stop'. A word nobody planned for counts as a pause, which is the safe reading. */
export function ownerWord(commit) {
  const word = (fileAt(commit, 'project/OWNER.md') ?? '').match(/[A-Za-z]+/)?.[0].toLowerCase();
  return ['go', 'pause', 'stop'].includes(word) ? word : 'pause';
}

export function sayOwner(word, say) {
  if (word === 'pause') say('\nTHE OWNER SAYS PAUSE. Finish the row you are on. Start no new row.');
  if (word === 'stop') say('\nTHE OWNER SAYS STOP. End here: leave nothing half done, send your report, and finish.');
}
