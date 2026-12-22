// Putting him back where he was when the page closed. The world says what is still true of the place.
import type { Vec } from '../core/hook';
import type { Spot } from './parts/spot';

export interface Ground {
  /** the heart of a street or a stop, or null when there is no such place now */
  place(name: string): Vec | null;
  /** a word that changes when that place is built differently */
  shape(name: string): string;
  /** floor to stand on, this near to a point, or null */
  floor(p: Vec, r: number): Vec | null;
  /** a thing that moves: puts it that far along its way and says where a spot on it then is. Null: it is not there now */
  ride(id: string, along: number, at: Vec): Vec | null;
  /** where a new hero begins */
  readonly start: Vec;
}
/** 'ride' and 'there': just as he was. 'street': the same street. 'start': that street has gone */
export type Back = { at: Vec; how: 'ride' | 'there' | 'street' | 'start' };

export function comeBack(s: Spot, g: Ground): Back {
  if (s.ride) { const at = g.ride(s.ride.id, s.ride.along, s.ride.at); if (at) return { at, how: 'ride' }; }
  const street = s.on === null ? null : g.place(s.on);
  if (!street) return { at: g.start, how: 'start' };
  const there = s.shape === g.shape(s.on!) ? g.floor(s.at, 1.5) : null;
  // (a floor above or below is another street)
  if (there && Math.abs(there.y - s.at.y) < 1) return { at: there, how: 'there' };
  return { at: g.floor(street, 6) ?? street, how: 'street' };
}
