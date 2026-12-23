// The homes in the west of Goodnight Bridge: a street out of the wind between two gate houses, where the show's people live. One house is missing on the side
// of the White Wards. There the neighbours keep hens and pigeons, dry their washing and look down: the yard, open to the edge. Over the street lies a plank
// way from one low roof to the other.
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import { facade } from '../../look/street/dress';
import { p } from '../../look/things/make';
import { cords } from '../west-market/dressing';
import { DECK, MID, ROOFWAY, WESTERN, YARD, type Home } from './where';

const STONE: Paint = p('concrete-stained', [.9, .85, .78], { grime: .8, wet: .3 }), PLANK: Paint = p('wood-planks', [.95, .7, .46], { grime: .65, wet: .3 }), ROPE: Paint = p('wood-planks', [.8, .62, .4], { grime: .5 }), IRON: Paint = p('metal-flaking', [.36, .4, .38], { grime: .7 });
const by = (id: string) => WESTERN.find((h) => h.id === id)!;

/** what is seen of a row of homes from outside the street, and their roofs */
export function backs(b: Block, homes: readonly Home[], seeds: number): void {
  const s = b.walls;
  homes.forEach((h, i) => { const near = MID + h.side * h.from, far = MID + h.side * h.to, seed = seeds + i * 7;
    // what is seen of it from the gorge, and its roof, which one can stand on
    facade(b, h.side > 0 ? { left: [h.x0, far], right: [h.x1, far], from: DECK + .1, top: h.top, seed, reach: .3, bare: true } : { left: [h.x1, far], right: [h.x0, far], from: DECK + .1, top: h.top, seed, reach: .3, bare: true });
    s.box([h.x0, h.top - .14, Math.min(near, far)], [h.x1, h.top + .015, Math.max(near, far)], STONE, { bevel: .02, skip: 'y' }); });
}
export function west(b: Block): void {
  const s = b.walls; backs(b, WESTERN, 611);
  // sides that no neighbour covers: both walls of the yard, and the tall houses beside the low roof in the south
  const side = (id: string, east: boolean, from: number, seed: number): void => { const h = by(id), a = MID + h.side * h.from, c = MID + h.side * h.to, lo = Math.min(a, c), hi = Math.max(a, c), x = east ? h.x1 + .02 : h.x0 - .02; facade(b, { left: [x, east ? hi : lo], right: [x, east ? lo : hi], from, top: h.top, seed, reach: .4, bare: true }); };
  side('west n1', true, DECK + .1, 671); side('west n3', false, DECK + .1, 673); side('west s2', true, by('west s3').top, 677); side('west s4', false, by('west s3').top, 679);
  // the yard: washing from wall to wall, high enough to walk under, one lamp over the table, one at the rail
  for (const [q, up, seed] of [[-4.6, 3.5, 3], [-6.2, 3.9, 8], [-7.9, 3.4, 13]] as const) b.draw('line', [YARD.x0 + .1, DECK + up, MID + q], 0, { seed, to: [YARD.x1 - YARD.x0 - .2, .15, 0] });
  for (const [x, q] of [[-87.6, -7], [-82.6, -9.4]] as const) { s.tube([[x, DECK + 3.2, MID + q], [x, DECK + 3.02, MID + q]], .012, IRON, 5); s.tube([[x, DECK + 2.86, MID + q], [x, DECK + 3.04, MID + q]], .17, { scan: 'metal-green', tint: [.8, .9, .85], grime: .6 }, 10, true); s.lamp({ at: [x, DECK + 2.7, MID + q], colour: [1, .74, .42], power: 55, reach: 10, kind: 'lamp' }); }
  // the plank way: two beams, planks with gaps, a rope on each side at the hip
  const { from, to, half, up } = ROOFWAY, dx = to[0] - from[0], dq = to[1] - from[1], long = Math.hypot(dx, dq), turn = Math.atan2(dx, dq) * 180 / Math.PI;
  b.at([from[0], up, MID + from[1]], turn, () => {
    for (const e of [-.4, .4]) s.box([e - .06, -.2, -.5], [e + .06, -.05, long + .5], IRON); for (let z = -.4, i = 0; z < long + .4; z += .24, i++) s.box([-half + (i * 7 % 3) * .03, -.05, z], [half - (i * 5 % 4) * .03, 0, z + .21], PLANK, { bevel: .008 });
    for (const e of [-half, half]) { for (const z of [.1, long / 2, long - .1]) s.tube([[e, -.1, z], [e, 1.02, z]], .032, IRON, 6, true); for (const y of [.55, 1]) s.tube(Array.from({ length: 9 }, (_, i): V3 => [e, y - Math.abs(Math.sin(i / 4 * Math.PI)) * .06, .1 + (long - .2) * i / 8]), .014, ROPE, 5); }
  });
  // lanterns from house to house
  const cord = cords(s); for (const [a, b2, y] of [[-97.4, -95, 5.6], [-88, -91.6, 5.4], [-73.4, -75.8, 5.5]] as const) cord([a, DECK + y, MID + 3.1], [b2, DECK + y, MID - 3.1], 4, .6, 2);
}
interface Stop { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw?: number }
/** the plank way: one stands on it. Its ropes hold nobody, and under it lies the street */
export function westStops(): Stop[] { const { from, to, half, up } = ROOFWAY, dx = to[0] - from[0], dq = to[1] - from[1]; return [{ x: (from[0] + to[0]) / 2, y: up - .1, z: MID + (from[1] + to[1]) / 2, hx: half, hy: .1, hz: Math.hypot(dx, dq) / 2 + .4, yaw: Math.atan2(dx, dq) }]; }
