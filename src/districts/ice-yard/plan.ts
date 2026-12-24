// What stands in the ice yard. The ground, the houses, the arcade and the Drum's wall are the city's own; ours is made out of this list (../quarter.ts), and beside it all that is made of ice (ice.ts).
// The slabs lie 2 cm over the city's ground: a district's lamps light only what the district itself has laid.
import type { Solid } from '../../core/place';
import { at, type Quarter } from '../quarter';
import { ice } from './ice';
import { BENCHES, CARP, LIGHTS, SAW, SHOWN, STACKS, Y } from './where';

/** the foot of the Drum's round wall */ const DRUM = (z: number): number => Math.min(79, 120 - Math.sqrt(46.4 ** 2 - (z - 140) ** 2));
/** by the wall: so far before it, at that z, and the way it looks (degrees) */ export const byDrum = (z: number, out: number): readonly [x: number, z: number, turn: number] => { const a = Math.atan2(-Math.sqrt(46.3 ** 2 - (z - 140) ** 2), z - 140); return [120 + Math.sin(a) * (46.3 + out), 140 + Math.cos(a) * (46.3 + out), a * 180 / Math.PI]; };
const solid = (x: number, z: number, high: number, hx: number, hz: number, turn: number): Solid => { const t = turn * Math.PI / 360; return { tone: 'wall', x, y: Y + high / 2, z, hx, hy: high / 2, hz, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; };
const solids = (): Solid[] => [
  ...STACKS.map(([x, z, turn, wide, high, deep]) => solid(x, z, high * .5 - .2, wide / 2 + .04, deep / 4 + .04, turn)), solid(CARP.x, CARP.z, .4, 1.5, 1, CARP.turn), solid(CARP.x, CARP.z, 2.9, 1.05, .6, CARP.turn),
  solid(SAW.x, SAW.z, 1.14, .95, .4, SAW.turn), solid(SHOWN.x, SHOWN.z, 1.58, 1.9, .32, SHOWN.turn), solid(55.6, 120.5, 1.8, .4, .4, 0), ...LIGHTS.map(([x, z]) => solid(x, z, 1.1, .3, .3, (x * 7 + z * 3) % 40)),
];
const [fx, fz, ft] = byDrum(151.6, .9);
export const QUARTER: Quarter = {
  plan: { id: 'ice-yard', seed: 517, bare: true, way: [[46.6, 94.4], [49.4, 102], [50.4, 110], [48, 118], [49.4, 127], [55, 133.6], [61.4, 137.6], [66.6, 141], [68.6, 147], [69.2, 157], [69.6, 167]].map(([x, z]) => ({ at: [x!, Y, z!], free: 2 })), yard: 4, fronts: [] }, y: Y + .02,
  ground: [[at(32.9), at(56.3), 93.7, 136], [at(56.3), at(70.9), 93.7, 104.8], [at(66.3), DRUM, 104.8, 130.4], [at(56.3), at(66.3), 115.2, 121], [at(56.3), DRUM, 130.4, 146], [at(50), at(56.3), 136, 145], [at(63.8), DRUM, 146, 150], [at(59.4), DRUM, 150, 166], [at(65.8), DRUM, 166, 168]],
  rails: [], ends: [], lamps: [[35, 108.6, 90], [51.4, 94.6, 0], [55.4, 116.6, -90], [35, 126.8, 90], [63.2, 131.3, 0], [73.2, 140.4, -90], [66.4, 153.8, 90], [66.9, 110.4, 90]],
  lines: [[33.1, 113, 56.3, 108, 6], [33.1, 125.2, 56.3, 125.4, 5.4], [57.4, 131, 73.8, 135, 5.2], [63.2, 145.6, 74.2, 148, 5]],
  goods: [['stall', 56.3, 107.5, -98, 23], ['stall', 55.75, 111.6, -98, 29], ['stall', fx, fz, ft, 33], ['crates', 56.1, 109.6, -98, 37], ['gas', 56, 105.5, 0, 5], ['basket', 54.9, 113.9, 0, 9], ['basket', 61.8, 131.2, 0, 13], ['cart', 39.4, 95.2, 80, 45], ['cart', 72, 128.4, 10, 42], ['carton', 36.2, 105.8, 30, 12], ['crates', 68.4, 98.8, 80, 41], ['crates', 60.4, 153.4, 100, 43], ['pot', 57.6, 131.6, 0, 47]],
  benches: BENCHES, things: [['tea-counter', 59.6, 131.55, 5], ['rope-coils', 36.4, 97.8, 20], ['jute-sack', 37.4, 103.2, 40], ['jute-sack', 36.7, 103.4, 10], ['fish-basket', 71.6, 126.2, 20], ['fish-basket', 71.4, 125.4, 5], ['fish-basket', 73.2, 149.2, 60], ['loading-basket', 52.6, 98.2, 30]],
  more: ice, also: solids,
};
