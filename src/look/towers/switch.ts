// The new towers (clothe.ts, paint.ts, mesh.ts) stand by the cable car. ?towers=old in the address shows the plain ones from before, to compare the two.
/** the catalogue's real balconies on them (hang.ts): only with ?balconies=1, until they have been seen */
export const BALCONIES = typeof location !== 'undefined' && new URLSearchParams(location.search).has('balconies');
export const NEW_TOWERS = typeof location !== 'undefined' && new URLSearchParams(location.search).get('towers') !== 'old';
