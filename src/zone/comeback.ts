// Putting him back where he was when the page closed. The world says what is still true of the place.
import type { Vec } from '../core/hook';
import type { Spot } from './parts/spot';

export interface Ground {
  /** the heart of a street or a stop, or null when there is no such place now */
  place(name: string): Vec | null;
  /** a word that changes when that place is built differently */
  shape(name: string): string;
  /** floor to stand on with nothing solid about him, this near to a point, or null */
  floor(p: Vec, r: number): Vec | null;
  /** a thing that moves: puts it that far along its way and says where a spot on it then is. Null: it is not there now */
  ride(id: string, along: number, at: Vec): Vec | null;
  /** where a new hero begins */
  readonly start: Vec;
}
/** how far off he may stand when his own spot is built over, m */
const BESIDE = 15;
/** 'ride' and 'there': just as he was. 'beside': the nearest good floor by it. 'street': the same street. 'start': that street has gone */
export type Back = { at: Vec; how: 'ride' | 'there' | 'beside' | 'street' | 'start' };

export function comeBack(s: Spot, g: Ground): Back {
  if (s.ride) { const at = g.ride(s.ride.id, s.ride.along, s.ride.at); if (at) return { at, how: 'ride' }; }
  const street = s.on === null ? null : g.place(s.on);
  if (!street) return { at: g.start, how: 'start' };
  // (what carried him has gone: where it was then is the middle of the air)
  if (s.ride) return { at: g.floor(street, 6) ?? street, how: 'street' };
  // (whoever plays every evening meets a new build every evening: a spot is thrown away only when it is no good any more, never because of the build's name.
  // In the same build a floor above or below is another street; in a new one the same street may lie a little higher)
  const same = s.shape === g.shape(s.on!), there = g.floor(s.at, 1.5); if (there && Math.abs(there.y - s.at.y) < (same ? 1 : 2)) return { at: there, how: 'there' };
  const beside = g.floor(s.at, BESIDE); if (beside && Math.abs(beside.y - s.at.y) < 2) return { at: beside, how: 'beside' };
  return { at: g.floor(street, 6) ?? street, how: 'street' };
}
