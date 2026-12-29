// The last street's shapes: all of it stands still, so that a worker can draw it (src/zone/city/shapes.ts).
import type { Solid } from '../../core/place';
import { arcades } from '../../look/street/dress';
import { streetShapes } from '../../look/street/look';
import type { Shapes } from '../../zone/city/shapes';
import { byHand, paving } from './dressing';
import { guards } from './edge';
import { PLAN, RAILS, WEST } from './plan';
import { BEHIND, BENCH, DEEP, FRONTS, NORTH, RETURNS, ROAD, SOUTH, TURN, edgeAt, type V2 } from './where';

export interface Flat { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }
const wall = (a: V2, b: V2, high: number, thick: number, to = 0): Flat => { const yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); return { x: (a[0] + b[0]) / 2 + to, y: ROAD + high / 2, z: (a[1] + b[1]) / 2, hx: Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, hy: high / 2, hz: thick / 2, yaw }; };
/** what of ours one bumps into. The six houses in the west are the city's own from their first storey up (card.ts, `raised`), and below it posts and the wall behind their doors */
export const solidsOf = (): Flat[] => [
  ...[...RAILS, ...WEST, ...RETURNS, SOUTH, NORTH, BEHIND].map(([a, b]) => wall(a, b, 1.1, .1)), ...FRONTS.map((h) => wall([edgeAt(h.north), h.north], [edgeAt(h.south), h.south], h.top - ROAD, DEEP, -.08 - DEEP / 2)),
  { x: BENCH.x, y: ROAD + .23, z: BENCH.z, hx: .85, hy: .23, hz: .2, yaw: BENCH.turn * Math.PI / 180 },
];
const solid = ({ yaw, ...b }: Flat): Solid => ({ tone: 'wall', ...b, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } });
export const shapes: Shapes = () => {
  const { look, lamps, prints, solids } = streetShapes(PLAN, byHand), own = solidsOf(); paving(look.wet);
  const { west, east, street, tower, top } = TURN;
  const turn: Solid = { tone: 'floor', x: (west + east) / 2, y: top - .09, z: (street + tower) / 2, hx: (east - west) / 2, hy: .09, hz: (tower - street) / 2 };
  for (const l of lamps) if (l.kind !== 'lamp') l.power *= .25; // (as on the row: under this open sky the kit's lamps are too strong)
  return { look, lamps, prints, solids: [...solids, ...own.filter((q) => q.hy > .5)], ground: { solids: [turn, ...own.map(solid), ...arcades(PLAN).map((q): Solid => ({ tone: 'wall', ...q })), ...guards()] } };
};
