// The square's look for the city (src/zone/city/district.ts): fetched when he is within 90 m of it.
import type { Looks } from '../../zone/city/district';
import { streetLook } from '../../look/street/look';
import { DECK, FLOOR, PLAN, TEMPLE } from './plan';
import { opening } from './opening';
import { houses, middle, neck, paving, stops } from './square';
import { gate, temple } from './temple';

const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number): { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number } => ({ x, y, z, hx, hy, hz, yaw: 0 }), { x, z, hall, low, floor, high, upper } = TEMPLE;
// what stands in the way of light: the deck itself, the temple with its roofs, the posts
export const SQUARE_SOLIDS = [box((DECK[0] - 9) / 2, FLOOR - .5, 114, (-9 - DECK[0]) / 2, .5, 31), box((DECK[1] + 11) / 2, FLOOR - .5, 114, (DECK[1] - 11) / 2, .5, 31), box(1, FLOOR - .5, 93.4, 10, .5, 10.6), box(1, FLOOR - .5, 134.6, 10, .5, 10.6), box(x, (FLOOR + low) / 2, z, hall[0], (low - FLOOR) / 2, hall[1]), box(x, low + .4, z, 10, .3, 6.5), box(x, (floor + high) / 2, z, upper[0], (high - floor) / 2, upper[1]), box(x, high + .7, z, 7.6, .5, 4.8),
  ...[[-9.8, 114, .8, 11.6], [11.8, 114, .8, 11.6], [1, 103.2, 10, .8], [1, 124.8, 10, .8]].map(([cx, cz, hx, hz]) => box(cx!, 239.7, cz!, hx!, 7.5, hz!))];

export const load = async (): Promise<Looks> => {
  const { look, solids, lamps, things } = streetLook(PLAN, (b) => { opening(b); neck(b); houses(b); temple(b); gate(b); middle(b); }); paving(look.wet);
  return { look, things, lamps, solids: [...solids, ...SQUARE_SOLIDS], ground: { solids: stops() } };
};
