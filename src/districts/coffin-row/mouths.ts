// Where the two stairs in the rock come out on the roads: an opening in the painted face, a frame of timbers that holds it, a step and a lamp. The city has the passages
// (1.2 m wide) and the stairs; without this the face ran across them, and nobody could know that there was a way.
import { hash2 } from '../../core/rng';
import type { Paint, Shape } from '../../look/parts/shape';
import { rockAt } from './face';
import { DOORWAY } from './racks';

export interface Mouth { id: string; /** the middle of its sill, on the rock's face */ x: number; y: number; z: number; /** degrees: +z of its own frame looks out to the road */ turn: number }
export const WIDE = 1.3, HIGH = 2.3;
/** a passage's floor: its top, a point on its middle line, and the way it leads out to the road */
const PASSAGES = [{ id: 'north low', y: 150, x: -93, z: -122.8, turn: 90 }, { id: 'north high', y: 158.54, x: -93, z: -122.8, turn: 90 }, { id: 'south low', y: 150, x: -103.9, z: -60.38, turn: 80.48 }, { id: 'south high', y: 158.09, x: -103.9, z: -60.38, turn: 80.48 }] as const;
export const MOUTHS: readonly Mouth[] = PASSAGES.map(({ id, x, y, z, turn }) => {
  const a = turn * Math.PI / 180; let t = 0; for (let k = 0; k < 400 && x + t * Math.sin(a) < rockAt(y + 1, z + t * Math.cos(a)); k++) t += .025;
  return { id, x: x + t * Math.sin(a), y, z: z + t * Math.cos(a), turn };
});
/** the four of the stairs, and the one behind Chow's doorway (hall.ts) */
const OPENINGS: readonly { y: number; z: number }[] = [...MOUTHS, DOORWAY];
/** whether a place on the face lies in one of the openings */
export const open = (y: number, z: number): boolean => OPENINGS.some((m) => Math.abs(z - m.z) < WIDE / 2 + .06 && y > m.y - .06 && y < m.y + HIGH + .06);
/** whether an opening comes within a metre or so of it: there the face is drawn in small pieces */
export const beside = (y: number, z: number): boolean => OPENINGS.some((m) => Math.abs(z - m.z) < WIDE / 2 + .8 && y > m.y - .8 && y < m.y + HIGH + .8);

const LOG: Paint = { scan: 'wood-dark', tint: [1.7, 1.3, .98], wet: .15, grime: .5 }, BOARD: Paint = { scan: 'wood-planks', tint: [1.35, 1.05, .8], wet: .1, grime: .55 }, IRON: Paint = { scan: 'metal-flaking', tint: [.6, .55, .5], wet: .5, grime: .6 };
export function mouths(s: Shape): void {
  for (const [k, m] of MOUTHS.entries()) s.at([m.x, m.y, m.z], m.turn, () => {
    const w = WIDE / 2, back = -.75, front = .42, eave = m.z < -100 ? .85 : .46; // (the concrete lintel stands .79 m out in the north, .2 m in the south)
    // two posts, a cap that is longer than it needs to be, and boards behind them that hold back the loose rock
    for (const q of [-1, 1]) {
      s.box([q * (w + .09) - .09, -.12, front - .18], [q * (w + .09) + .09, HIGH, front], LOG, { bevel: .02, shift: k + q });
      for (let i = 0; i < 6; i++) s.box([q * (w - .01) - .02, i * HIGH / 6 + .008, back], [q * (w - .01) + .02, (i + 1) * HIGH / 6 - .008, front - .18 + .02 * hash2(i, k)], BOARD, { shift: i * .6 + k });
    }
    for (const [y, over] of [[HIGH - .015, .02], [HIGH + .235, 0]] as const) s.box([-1.1 - over * 2, y, -.3], [1.12 + over, y + .245, eave + over], LOG, { bevel: .025, shift: k * 2 + y });
    for (let i = 0; i < 4; i++) s.box([-w - .04, HIGH - .01, back + i * (front - back - .2) / 4 + .006], [w + .04, HIGH + .035, back + (i + 1) * (front - back - .2) / 4 - .006], BOARD, { shift: i + k });
    s.box([-w, -.1, front - .16], [w, .03, front + .06], BOARD, { bevel: .015, shift: k });
    // (the city frames its openings in pale concrete, half a metre wider than the way: the cap above and old boards on both sides cover that)
    for (const q of [-1, 1]) for (let i = 0; i < 2; i++) { const a = q * (w + .18 + i * .15), c = q * (w + .32 + i * .15); s.box([Math.min(a, c), -.1, front - .2], [Math.max(a, c), HIGH, front + .012 * i], i ? LOG : BOARD, { bevel: .008, shift: i + k }); }
    // its lamp hangs under a tin hood from the cap: whoever looks along the road sees that a way goes in there
    const lamp = eave + .2; s.tube([[0, HIGH + .1, eave], [0, HIGH + .16, lamp - .02], [0, HIGH + .06, lamp]], .012, IRON, 5); s.tube([[0, HIGH + .1, lamp], [0, HIGH + .01, lamp]], .1, IRON, 10);
    s.box([-.035, HIGH - .06, lamp - .035], [.035, HIGH + .02, lamp + .035], { scan: 'plain', tint: [1, .7, .42], glow: .8, wet: 0, grime: 0 }, { bevel: .03 });
    s.lamp({ at: [0, HIGH - .3, lamp + .09], colour: [1, .7, .42], power: 9, reach: 5, kind: 'lamp' });
  });
}

/** Where a passage comes into its shaft, on the passage's middle line at the lower road's height; and how far above that the upper road lies. Both shafts are alike: 2.5 m deep
 *  and 7.1 m along the rock, from .62 m on one side of the passage to 6.46 m on the other, with a spine
 *  between the flights. `rings`: at these heights a band of concrete, .35 m high, stands 12 cm out of three of the walls. All measured in the city's solids */
export const SHAFTS = [{ x: -98.95, z: -122.8, turn: 90, rise: 8.54, mouths: [0, 1], rings: [1.3, 7.9] }, { x: -107.01, z: -60.897, turn: 80.48, rise: 8.09, mouths: [2, 3], rings: [4.55, 11.15] }] as const;
const WASHED: Paint = { scan: 'plaster-mossy', tint: [.95, .88, .7], wet: .1, grime: .75 }, SOOT: Paint = { scan: 'plaster-mossy', tint: [.5, .45, .37], wet: .1, grime: .9 };
/** The passages and the shafts inside: whitewash over the rock, boards where shoulders rub, planks, a cable with bulbs, and what people pin up where everybody has to pass */
export function linings(s: Shape): void {
  const w = WIDE / 2 - .038; // (the city's walls stand at .62: 8 mm behind them no plaster is seen)
  const bulb = (x: number, y: number, z: number, power: number): void => { s.tube([[x, y, z], [x, y - .16, z]], .005, IRON, 4); s.tube([[x, y - .13, z], [x, y - .19, z]], .07, IRON, 9); s.box([x - .03, y - .25, z - .03], [x + .03, y - .18, z + .03], { scan: 'plain', tint: [1, .72, .45], glow: .8, wet: 0, grime: 0 }, { bevel: .025 }); s.lamp({ at: [x, y - .42, z], colour: [1, .72, .45], power, reach: 5, kind: 'lamp' }); };
  for (const [n, h] of SHAFTS.entries()) {
    for (const [up, id] of h.mouths.entries()) {
      const m = MOUTHS[id]!, a = h.turn * Math.PI / 180, whole = (m.x - h.x) * Math.sin(a) + (m.z - h.z) * Math.cos(a), long = whole - .72, seed = n * 2 + up, top = HIGH - .015;
      s.at([m.x - whole * Math.sin(a), m.y, m.z - whole * Math.cos(a)], h.turn, () => {
        for (const q of [-1, 1]) {
          const wall: [number, number, number][] = [[q * w, 0, q < 0 ? long : 0], [q * w, 0, q < 0 ? 0 : long], [q * w, top, q < 0 ? 0 : long], [q * w, top, q < 0 ? long : 0]]; s.quad(wall[0]!, wall[1]!, wall[2]!, wall[3]!, WASHED, { u0: seed * 3 + q });
          const count = Math.round(long / .19); for (let i = 0; i < count; i++) { const a = i * long / count, high = .98 + .1 * hash2(i, seed * 9 + q + 60); s.box([q * (w - .012) - .012, .02, a + .005], [q * (w - .012) + .012, high, a + long / count - .005], hash2(i, seed + 70) < .15 ? LOG : BOARD, { shift: i * .43 + seed }); }
          s.box([q * (w - .025) - .02, 1.0, 0], [q * (w - .025) + .02, 1.06, long], LOG);
        }
        s.quad([-w, top, 0], [w, top, 0], [w, top, long], [-w, top, long], SOOT);
        const planks = Math.round(long / .22); for (let i = 0; i < planks; i++) s.box([-w, -.02, i * long / planks + .005], [w, .012 + .006 * hash2(i, seed + 80), (i + 1) * long / planks - .005], BOARD, { shift: i * .9 });
        for (let z = 1.2; z < long - .5; z += 2.4) { for (const q of [-1, 1]) s.box([q * (w - .035) - .035, 0, z - .06], [q * (w - .035) + .035, top - .1, z + .06], LOG, { bevel: .012, shift: z }); s.box([-w, top - .13, z - .07], [w, top, z + .07], LOG, { bevel: .012, shift: z + 1 }); }
        s.tube([[w - .1, top - .16, 0], [w - .1, top - .2, long / 2], [w - .1, top - .16, long]], .012, IRON, 5); for (let k = 0; k < Math.max(1, Math.round(long / 5)); k++) bulb(0, top - .02, (k + .5) * long / Math.max(1, Math.round(long / 5)), 8);
        // (bills over bills, a hand apart, each a hair nearer than the one below it)
        for (let i = 0; i < long * 1.1; i++) { const q = hash2(i, seed + 90) < .5 ? -1 : 1, z = .45 + (long - .9) * hash2(i, seed + 91), y = 1.36 + .4 * hash2(i, seed + 92); s.at([q * (w - .006 - .0015 * (i % 5)), y, z], -90 * q, () => s.bill(Math.floor(hash2(i, seed + 94) * 12), [0, 0, 0], .3 + .14 * hash2(i, seed + 93))); }
      });
    }
    s.at([h.x, 150, h.z], h.turn, () => {
      /* (a finger before the city's own walls: a millimetre is not enough, and behind them nothing is seen) */ const x0 = -6.42, x1 = .595, back = -2.485, high = h.rise + 5.6, face = -.015, doors = [0, h.rise] as const;
      s.quad([x0, 0, back], [x1, 0, back], [x1, high, back], [x0, high, back], WASHED, { u0: n * 5 }); s.quad([x0, 0, face], [x0, 0, back], [x0, high, back], [x0, high, face], WASHED, { u0: n * 5 + 2 }); s.quad([x1, 0, back], [x1, 0, face], [x1, high, face], [x1, high, back], WASHED, { u0: n * 5 + 4 });
      // the wall towards the road, less the two passages
      s.quad([-w, 0, face], [x0, 0, face], [x0, high, face], [-w, high, face], WASHED, { u0: n * 5 + 6 }); for (const [a, c] of [[HIGH, doors[1]], [doors[1] + HIGH, high]] as const) s.quad([x1, a, face], [-w, a, face], [-w, c, face], [x1, c, face], WASHED, { u0: n * 5 + 8 });
      for (const y of h.rings) { s.box([x0, y - .05, back - .01], [x1, y + .37, back + .135], LOG, { bevel: .02, shift: y }); s.box([x0 - .01, y - .05, back], [x0 + .135, y + .37, face], LOG, { bevel: .02, shift: y + 3 }); s.box([x1 - .135, y - .05, back], [x1 + .01, y + .37, face], LOG, { bevel: .02, shift: y + 5 }); }
      // the slab over each passage stands .39 m into the shaft: a beam in two pieces round it
      for (const y of doors) { s.box([-1.075, y + HIGH - .02, face - .41], [x1, y + HIGH + .21, face + .01], LOG, { bevel: .02, shift: y }); s.box([-1.075, y + HIGH + .2, face - .395], [x1, y + HIGH + .42, face + .01], LOG, { bevel: .02, shift: y + 2 }); }
      // the spine between the flights, both sides and both ends
      const [e, f] = [-5.025, -.805], [g, k] = [-1.305, -1.195]; s.quad([e, 0, k], [f, 0, k], [f, high, k], [e, high, k], WASHED, { u0: n + 11 }); s.quad([f, 0, g], [e, 0, g], [e, high, g], [f, high, g], WASHED, { u0: n + 13 }); s.box([f - .01, 0, g - .015], [f + .03, high, k + .015], LOG, { bevel: .01 }); s.box([e - .03, 0, g - .015], [e + .01, high, k + .015], LOG, { bevel: .01 });
      // a bulb over every landing
      for (const [x, y] of [[-.1, 2.4], [-5.9, 4.3], [-.1, 6.4], [-5.9, 8.4], [-.1, h.rise + 2.4]] as const) { s.tube([[x, y, back], [x, y + .02, back + .5]], .012, IRON, 5); bulb(x, y + .02, back + .5, 7); }
    });
  }
}
