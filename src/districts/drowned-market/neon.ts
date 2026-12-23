// Three great neon signs on the pillars round the noodle bar: a fish, a prawn and a crab, bent out of tubes on rusty backs, and no word. They are
// what the water is full of: each has a lamp that counts as a sign, so its colour lies in it down to his feet (pool.ts).
import type { Paint, V3 } from '../../look/parts/shape';
import type { Set4 } from '../../look/hall/build';
import { P } from '../../look/hall/paints';
import { round } from './where';

type Line = readonly (readonly [number, number])[];
type RGB = readonly [number, number, number];
/** closed or open lines about the sign's middle, m; each is one tube. Mirrored ones are drawn on both sides */
interface Drawn { deg: number; y: number; hue: RGB; wide: number; high: number; lines: readonly Line[]; both?: readonly Line[] }
const ring = (x: number, y: number, r: number): Line => Array.from({ length: 13 }, (_, i) => [x + Math.cos(i / 12 * Math.PI * 2) * r, y + Math.sin(i / 12 * Math.PI * 2) * r] as const);
const SIGNS: readonly Drawn[] = [
  // the fish hangs by its mouth
  { deg: 225, y: 6.7, hue: [1, .05, .09], wide: 1.9, high: 3.7, lines: [ring(.12, 1.02, .09), [[-.42, .62], [-.14, .48], [.16, .48], [.42, .62]], [[0, .2], [0, -.75]], [[-.28, -1.02], [-.6, -1.62], [-.2, -1.42], [0, -1.6], [.2, -1.42], [.6, -1.62], [.28, -1.02]]],
    both: [[[0, 1.58], [.2, 1.36], [.38, .95], [.47, .4], [.44, -.15], [.32, -.68], [.1, -1.06]], [[.46, .3], [.78, .02], [.72, -.28], [.45, -.16]], [[.12, .05], [.26, -.1], [.12, -.24]], [[.12, -.38], [.24, -.52], [.12, -.66]]] },
  { deg: 195, y: 7.2, hue: [1, .42, .05], wide: 2.3, high: 2.9, lines: [
    // its back, head and horn; its belly; the joints of its shell; its fan
    [[-1, .5], [-.62, .82], [-.1, .95], [.42, .82], [.78, .45], [.92, -.05], [.8, -.52], [.5, -.84], [.12, -.94]], [[-1, .5], [-.6, .36], [-.1, .4], [.24, .26], [.42, -.06], [.36, -.42], [.12, -.6]], [[-.3, .94], [-.2, .4]], [[.12, .92], [.06, .36]], [[.52, .74], [.28, .22]], [[.86, .22], [.42, -.02]], [[.88, -.3], [.4, -.26]],
    [[.12, -.94], [-.28, -1.18], [-.22, -.86], [-.5, -.7], [.12, -.6]], ring(-.6, .6, .06), [[-.98, .52], [-1.02, .95], [-.5, 1.28], [.2, 1.3]], [[-.98, .5], [-1.08, .1], [-.9, -.4]], [[-.42, .36], [-.56, .04], [-.4, -.12]], [[-.14, .38], [-.24, .04], [-.08, -.12]], [[.14, .3], [.02, .0], [.16, -.18]]] },
  { deg: 135, y: 6.9, hue: [.95, .1, .42], wide: 2.5, high: 2.7, lines: [[[-.62, .12], [-.3, .3], [.3, .3], [.62, .12], [.7, -.18], [.46, -.52], [0, -.64], [-.46, -.52], [-.7, -.18], [-.62, .12]], [[-.26, -.28], [0, -.38], [.26, -.28]]],
    both: [[[.16, .3], [.2, .5]], ring(.21, .57, .06), [[.62, .1], [.95, .34], [.9, .68]], [[.9, .68], [.62, .86], [.66, 1.16], [.86, .92], [.96, 1.2], [1.12, .9], [.9, .68]], [[.7, -.12], [1.02, .02], [1.14, -.24]], [[.66, -.28], [1.0, -.3], [1.1, -.62]], [[.54, -.44], [.84, -.6], [.86, -.94]], [[.36, -.56], [.56, -.8], [.5, -1.1]]] },
];
const BACK: Paint = { ...P.iron, tint: [.42, .2, .12], grime: 1, wet: .7 };
export function neon({ shape }: Set4): void {
  for (const { deg, y, hue, wide, high, lines, both = [] } of SIGNS) {
    const [x, z] = round(deg, 18.4), tube: Paint = { scan: 'plain', tint: [hue[0], hue[1], hue[2]], glow: .6 }, w = wide / 2, h = high / 2;
    shape.at([x, y, z], deg + 180, () => {
      shape.box([-w, -h, 1.5], [w, h, 1.56], BACK, { bevel: .02 }); for (const u of [-w + .14, w - .14]) shape.box([u - .05, -h - .12, 1.36], [u + .05, h + .12, 1.5], P.iron); shape.tube([[w - .2, h, 1.44], [w - .1, h + 1.6, 1.4], [w - .3, h + 4, 1.38]], .02, P.iron, 5);
      const k = Math.min(wide / 2.5, 1), bend = (l: Line, m: number): void => { shape.tube(l.map(([a, b]): V3 => [a * m * Math.max(k, .92), b, 1.66]), .03, tube, 6); const [a, b] = l[0]!; shape.tube([[a * m * Math.max(k, .92), b, 1.55], [a * m * Math.max(k, .92), b, 1.66]], .016, P.black, 4); };
      for (const l of lines) bend(l, 1); for (const l of both) { bend(l, 1); bend(l, -1); }
      shape.lamp({ at: [0, 0, 2.3], colour: [hue[0], hue[1], hue[2]], power: 42, reach: 10, kind: 'sign' });
    });
  }
}
