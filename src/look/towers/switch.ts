// The new towers (clothe.ts, paint.ts, mesh.ts) show only on wish, with ?towers=new in the address, until they are whole.
/** the catalogue's real balconies on them (hang.ts): ?towers=new&balconies=1, until they have been seen */
export const BALCONIES = typeof location !== 'undefined' && new URLSearchParams(location.search).has('balconies');
export const NEW_TOWERS = typeof location !== 'undefined' && new URLSearchParams(location.search).get('towers') === 'new';
