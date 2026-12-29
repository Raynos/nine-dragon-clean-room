// The railway has a matching pair of ledgers. Neither the case nor the
// receipt is a campaign item. The saved stop determines its physical shelf.
import type { Vec } from '../../core/hook';
import { atSite, depthOf, type StreetSite } from '../../zone/rooms/street/plan';
import { rooms } from './site';

export const LEFT = 'station-road.left-luggage', NAME = 'The Clipped Corner';
export const [claim, recut] = [rooms[0]!, rooms[1]!];
export const shelf = (claim.hole.wide + claim.wide) / 4;
export const middle = -depthOf(claim) / 2;
export function at(q: StreetSite, side: number, height: number, depth: number): Vec {
  const [x, y, z] = atSite(q, side, height, depth);
  return { x, y, z };
}
export const stops = {
  ticket: at(claim, shelf, .05, .97), hall: at(recut, 0, .05, middle),
  double: at(recut, -.887, .05, middle), single: at(recut, .887, .05, middle),
  bind: at(claim, .887, .05, middle),
};
export type Shelf = Exclude<keyof typeof stops, 'hall'>;
export const reach = .86;
export function within(p: Vec, site: Shelf) {
  const q = stops[site];
  return Math.abs(q.y - p.y) < .265 && Math.hypot(q.x - p.x, q.z - p.z) <= reach;
}
