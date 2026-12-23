// The lamp maker's stall in the gap on Goodnight Bridge, before the steel of the studio's first frame: he makes the show's paper lanterns, and no two alike.
// The masks behind him are torn posters out of the art set (hands.ts).
import type { Block } from '../../look/kit/block';
import type { Shape } from '../../look/parts/shape';
import { p, plain, turned, WOOD, type RGB } from '../../look/things/make';
import { DECK, FRAMES, MID } from './where';

/** its back on the steel, `q0` to `q1` off the middle line, `deep` towards the gap */
export const LAMPS = { x: FRAMES[0]! - .26, q0: -8, q1: -4.4, deep: 1.25, counter: .86, roof: 2.95 } as const;
const RED: RGB = [.68, .22, .27], CREAM: RGB = [.8, .69, .5], RIB = plain([.2, .1, .05]), W = LAMPS.q1 - LAMPS.q0;
/** half its width at each height from its foot, both as shares: ball, drum, onion, gourd, melon, spindle */
const FORMS = [
  [[.3, 0], [.8, .18], [1, .5], [.8, .82], [.3, 1]], [[.62, 0], [.66, .04], [.66, .96], [.62, 1]], [[.22, 0], [.9, .3], [1, .5], [.6, .8], [.26, 1]],
  [[.4, 0], [.95, .2], [.85, .42], [.42, .56], [.66, .75], [.3, 1]], [[.5, 0], [.95, .25], [1, .5], [.95, .75], [.5, 1]], [[.18, 0], [.6, .3], [.78, .6], [.55, .88], [.24, 1]],
] as const;
const PAPERS: readonly (readonly [form: number, hue: RGB, half: number, high: number])[] = [[0, [1, .42, .1], .2, .36], [1, [1, .8, .46], .15, .46], [4, [.16, .62, .6], .2, .34], [2, [1, .24, .34], .19, .46], [3, [1, .68, .12], .18, .5], [4, [.5, .3, .86], .21, .36], [0, [.36, .74, .22], .19, .34], [5, [1, .2, .1], .2, .44]];
function lantern(s: Shape, x: number, top: number, z: number, [form, hue, half, high]: (typeof PAPERS)[number]): void {
  const y = top - high; s.tube([[x, top, z], [x, LAMPS.roof - .24, z]], .006, RIB, 4);
  turned(s, [x, y, z], FORMS[form]!.map(([r, h]) => [r * half, h * high] as const), plain([...hue], { glow: .5 }), 14);
  for (const h of [0, 1]) { const r = FORMS[form]!.at(h ? -1 : 0)![0] * half + .008; s.tube([[x, y + h * high - .014, z], [x, y + h * high + .014, z]], r, RIB, 12, true); }
  s.tube([[x, y, z], [x, y - .2, z]], .012, plain([.6, .08, .05]), 5);
}
export function lampStall(b: Block): void {
  const { x, q0, deep, counter, roof } = LAMPS; b.at([x, DECK, MID + q0], -90, () => {
    const s = b.walls, CANE = p('wood-planks', [1.7, 1.4, .8]); for (const u of [.05, W - .05]) for (const [z, h] of [[.06, roof], [deep, roof - .5]] as const) s.box([u - .045, 0, z - .045], [u + .045, h, z + .045], WOOD, { bevel: .01, skip: 'y' });
    // the counter, a shelf under it with cartons, and the bar the lanterns hang from
    s.box([0, counter - .06, deep - .62], [W, counter, deep + .06], p('wood-planks', [1.25, .8, .5], { grime: .5, wet: .15 }), { bevel: .012 }); s.box([.05, .3, deep - .56], [W - .05, .34, deep], WOOD, { bevel: .006 }); s.box([.05, .1, deep - .6], [W - .05, counter - .06, deep - .57], WOOD, { skip: 'yY' });
    for (let i = 0; i < 7; i++) { const u = .16 + i * .48, w = .3 + (i * 5 % 3) * .05, h = .2 + (i * 7 % 4) * .05; s.box([u, .34, deep - .5], [u + w, .34 + h, deep - .08], p('wood-planks', [1.3 - i % 3 * .2, .95 - i % 3 * .15, .6], { grime: .5 }), { bevel: .008 }); }
    s.tube([[0, roof - .24, .78], [W, roof - .24, .78]], .022, WOOD, 6);
    PAPERS.forEach((l, i) => { lantern(s, .28 + i * (W - .56) / 7, roof - .54 - (i * 3 % 4) * .07, .78 + (i % 2) * .08, l); });
    // two lamps on the counter, and what he works with: split bamboo in a jar, and a frame without its paper
    for (const u of [.42, W - .5]) { s.box([u - .12, counter, deep - .3], [u + .12, counter + .3, deep - .06], plain([1, .7, .36], { glow: .75 }), { bevel: .012 }); for (const y of [0, .29]) s.box([u - .135, counter + y, deep - .315], [u + .135, counter + y + .02, deep - .045], RIB); }
    turned(s, [1.15, counter, deep - .2], [[.07, 0], [.085, .1], [.07, .2]], plain([.1, .24, .3], { wet: .8 }), 12); for (let i = 0; i < 7; i++) s.tube([[1.15 + Math.cos(i) * .03, counter + .1, deep - .2 + Math.sin(i) * .03], [1.15 + Math.cos(i * 2.1) * .13, counter + .48 + i % 3 * .05, deep - .2 + Math.sin(i * 2.1) * .1]], .006, CANE, 4);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * Math.PI, r = (t: number): number => .17 * Math.sin(Math.PI * (.12 + t * .76)); s.tube([0, .25, .5, .75, 1].map((t) => [2 + Math.cos(a) * r(t), counter + .01 + t * .32, deep - .28 + Math.sin(a) * r(t)] as const), .005, CANE, 4); }
    // the awning, red and cream, with a cut hem; it is seen from below as well
    const n = 12, w = (W + .3) / n, y = roof - .56, z = deep + .42; for (let i = 0; i < n; i++) { const u0 = -.15 + i * w, u1 = u0 + w, c = plain([...(i % 2 ? CREAM : RED)], { grime: .55 });
      s.quad([u0, y, z], [u1, y, z], [u1, roof, 0], [u0, roof, 0], c); s.quad([u0, roof - .012, 0], [u1, roof - .012, 0], [u1, y - .012, z], [u0, y - .012, z], c); s.quad([u0, y - .2, z], [u1, y - .2, z], [u1, y, z], [u0, y, z], c); s.quad([u1, y - .2, z - .004], [u0, y - .2, z - .004], [u0, y, z - .004], [u1, y, z - .004], c); }
    // (low and before the counter: at the lanterns' own height it burnt the nearest of them white)
    s.lamp({ at: [W / 2, 1.45, deep + .55], colour: [1, .7, .42], power: 30, reach: 6, kind: 'lamp' });
  });
}
export const lampStops = (): { x: number; y: number; z: number; hx: number; hy: number; hz: number }[] => [{ x: LAMPS.x - LAMPS.deep / 2, y: DECK + .6, z: MID + (LAMPS.q0 + LAMPS.q1) / 2, hx: LAMPS.deep / 2 + .06, hy: .6, hz: W / 2 }];
