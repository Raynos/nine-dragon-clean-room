// Who comes back to Dragon Gate Square for another go (story-v2/bosses-and-zone.md, "Rematches in Dragon Gate Square"): in that chapter's order, each from the mission it names and with its
// own reason. One at a time. Whoever has not been beaten in the ring yet comes first, and then whoever's turn was longest ago.
import type { Head } from '../world-boss';

export interface Comes { id: string; /** once this mission is over */ after: string; /** why he comes: the chapter's own words */ why: string; get(): Promise<{ default: Head }> }
export const ROSTER: readonly Comes[] = [
  { id: 'again-rail-king', after: 'm15', why: 'His leg has healed. He has eleven minutes.', get: () => import('./rail-king') },
  { id: 'again-madam-rain', after: 'm15', why: 'She has never heard him fight in the dry.', get: () => import('./madam-rain') },
  { id: 'again-foreman-wu', after: 'm15', why: 'The square\'s fuse box wants looking at.', get: () => import('./foreman-wu') },
];
/** the ring opens with the hats in the square, shuts when the storm comes, and opens again after the ending */
export const RING_OPEN = { from: 'm15', storm: 'm19', over: 'm20' } as const;
export const opens = (done: (mission: string) => boolean): boolean => done(RING_OPEN.from) && (!done(RING_OPEN.storm) || done(RING_OPEN.over));
/** `beaten`: when each was last beaten in the ring (s played); nobody comes again sooner than `rests` (s) after that */
export function next(done: (mission: string) => boolean, beaten: Readonly<Record<string, number>>, played: number, rests: number, all = ROSTER): Comes | null {
  if (!opens(done)) return null; const last = (c: Comes): number => beaten[c.id] ?? -Infinity;
  return all.filter((c) => done(c.after) && played - last(c) >= rests).reduce<Comes | null>((a, b) => (a && last(a) <= last(b) ? a : b), null);
}
