import { isDeepStrictEqual } from 'node:util';
import { record } from '../journey-save.mjs';

export function earnedNight(raw, path, address) {
  const url = new URL(address);
  if (url.protocol !== 'http:' || !['localhost', '127.0.0.1'].includes(url.hostname) ||
      url.pathname !== '/one/' || url.search || url.hash || url.username || url.password ||
      path !== 'night' || raw?.beat !== 'knock' || !raw.kept ||
      !isDeepStrictEqual(raw, record(raw.kept, 18, 'knock')))
    throw Error('Expected the intact pre-roof M18 knock handoff, night and a local /one/ address');
  return raw;
}

/** The shot replaces both the ordinary buildings and the separate planters.
 *  Test the whole interval, then the release back to the fortieth floor. */
export function nightChecks(before, shots, after) {
  const errors = [];
  if (before?.beat !== 'knock' || before.deck.clear) errors.push('Missing the ordinary pre-roof approach');
  if (!shots.length || shots.some(s => !s.deck.clear)) errors.push('City dressing present in the film');
  if (!shots.some(s => s.deck.near)) errors.push('No near-roof layer to check');
  if (shots.some(s => s.deck.near?.visible)) errors.push('Planters on stage');
  if (!after?.beat || after.beat === 'that-night' || after.veiled || after.deck.clear) errors.push('No clear exit from the film');
  else if (before?.deck.near && after.deck.near?.id === before.deck.near.id &&
           after.deck.near.visible !== before.deck.near.visible) errors.push('Near roofs did not return to their prior state');
  return errors;
}
