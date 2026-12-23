// The market's evening colours: four of the stalls' bulbs burn in coloured glass, one each in jade, magenta, vermilion and cyan, so that the damp paving
// draws their lines; and two strings of small bulbs sag over the aisle. The lamps are the ones that hang there already: none is new.
// Places are the hall's own metres (src/look/market/hall.ts).
import type { Green } from '../../look/green/green';
import { climber } from '../../look/green/plants';
import { strongest } from '../../look/light/lines';
import type { Lamp, Shape, V3 } from '../../look/parts/shape';
import { turned } from '../../look/things/make';

type RGB = [number, number, number];
/** which bulb, by where it hangs, and its colour (linear) */
export const GLASS: readonly { x: number; z: number; colour: RGB }[] = [
  { x: -2.95, z: -3.63, colour: [.032, .823, .434] }, { x: 2.22, z: -3.63, colour: [1, .042, .266] },
  { x: 9.83, z: 2.42, colour: [1, .08, .04] }, { x: 12.57, z: -3.63, colour: [.056, .716, .838] },
];
/** a coloured lamp gives less light than a white one of the same power, and reaches 3 m past the edge of its stall */
const POWER = 34, REACH = 4.6;
/** from pillar to pillar, across the aisle, and how far each sags, m */
export const STRINGS: readonly { from: V3; to: V3; sag: number }[] = [
  { from: [-3.75, 4.7, -4.35], to: [3.85, 4.75, 4.35], sag: .75 }, { from: [5.15, 4.75, 4.35], to: [12.75, 4.7, -4.35], sag: .7 },
];
const EVERY = .46, BULB: readonly (readonly [number, number])[] = [[0, 0], [.026, .012], [.034, .036], [.024, .062], [.011, .08]];

/** where a string hangs at `t`, 0 to 1 */
export const hangs = ({ from, to, sag }: (typeof STRINGS)[number], t: number): V3 => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t), from[2] + (to[2] - from[2]) * t];

/** gives the bulbs their glass and hangs the strings: drawn into `s`, and the lamps changed where they are in the list */
export function colours(s: Shape, lamps: Lamp[]): void {
  for (const g of GLASS) {
    const i = lamps.findIndex((l) => l.kind === 'lamp' && l.at[1] < 2.6 && Math.hypot(l.at[0] - g.x, l.at[2] - g.z) < .3), l = lamps[i]; if (!l) continue;
    lamps[i] = { ...l, colour: g.colour, power: POWER, reach: REACH };
    turned(s, [l.at[0], l.at[1] + .02, l.at[2]], [[0, 0], [.05, .012], [.078, .05], [.082, .085], [.06, .13], [.04, .15]], { scan: 'plain', tint: g.colour, glow: .55 }, 12);
  }
  // (the cold lamp in the middle of the aisle lay on the damp stone as a white patch)
  for (const [i, l] of lamps.entries()) if (l.at[1] > 4 && Math.abs(l.at[2] + .6) < .1 && l.colour[2] > .9) lamps[i] = { ...l, colour: [1, .7, .4] };
  for (const q of STRINGS) {
    const long = Math.hypot(q.to[0] - q.from[0], q.to[2] - q.from[2]), n = Math.round(long / EVERY); s.tube(Array.from({ length: 17 }, (_, i) => hangs(q, i / 16)), .009, { scan: 'plain', tint: [.02, .02, .022], wet: .5 }, 4);
    for (let i = 1; i < n; i++) { const [x, y, z] = hangs(q, i / n); turned(s, [x, y - .09, z], BULB, { scan: 'plain', tint: [1, .7, .36], glow: .6 }, 6); }
  }
}

/** The lamps whose lines are drawn in the paving beyond their reach, in the world's metres: those of the aisle and of the signs over it. The coloured ones lie stronger there than they burn: more light would wash out the awnings over them */
export const shines = (lamps: readonly Lamp[], { x, y, z }: { x: number; y: number; z: number }): ReturnType<typeof strongest> => strongest(lamps.filter((l) => l.at[0] > -5 && l.at[0] < 14 && l.at[2] > -6 && l.at[2] < 6 && l.at[1] > 1.95 && l.power >= 30))
  .map((l) => ({ ...l, power: l.power * (l.power === POWER ? 5 : 1), at: [l.at[0] + x, l.at[1] + y, l.at[2] + z] }));

/** what hangs green over the aisle: from the two roofs in the south, and on the western front beside the way through */
export const HANGING: readonly { at: V3; turn: number; wide: number; drop: number; seed: number }[] = [
  { at: [-.9, 6.6, 6.88], turn: 180, wide: 1.9, drop: 1.7, seed: 3 }, { at: [10.9, 6.6, 6.88], turn: 180, wide: 2.3, drop: 1.5, seed: 8 },
  { at: [-4.88, 5.1, -2.6], turn: 90, wide: 1.5, drop: 1.4, seed: 5 }, { at: [-4.88, 5.1, 1.7], turn: 90, wide: 1.7, drop: 1.6, seed: 12 },
];
export function hanging(g: Green): void { for (const { at, turn, ...o } of HANGING) g.at(at, turn, () => climber(g, { ...o, near: 1, loose: .6, out: .4, crown: .25 })); }
