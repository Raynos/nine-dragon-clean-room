// Where the gardeners' shears are ground, by their door in the white wall: a bench of thick planks with a wheel and three whetstones, under a parasol of oiled paper.
// Whoever grinds shears all day grinds a sword as well: it is this district's one shop (`bench`, src/zone/open/shops.ts).
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { BARE, BRASS, PALE, STEEL, bowl, dyed, legs, plain, turned, worn } from '../../look/things/make';
import { Y } from './where';

/** the bench's middle, half its width and depth, its height; its front looks to -z, on to the lawn */
export const WHET = { x: 214.9, z: -117.35, hx: .95, hz: .3, high: .82 } as const;
/** where he stands before it, and who works behind it */
export const BEFORE = { x: WHET.x, z: WHET.z - 1 } as const, BEHIND = { x: WHET.x + .1, z: WHET.z + .8 } as const;
/** what of it one bumps into: x, z, half widths, height */
export const WHET_STOPS: readonly (readonly [x: number, z: number, hx: number, hz: number, high: number])[] = [[WHET.x, WHET.z, WHET.hx, WHET.hz, 1.2], [WHET.x + 1.25, WHET.z + .1, .16, .16, 2.2]];

const STONES: readonly Paint[] = [plain([.34, .3, .24], { wet: .5 }), plain([.2, .24, .27], { wet: .6 }), plain([.42, .22, .14], { wet: .45 })], WHEEL = plain([.4, .37, .31], { wet: .55 }), CLOTH = dyed([.09, .2, .15]);
/** oiled paper, warm where the sun comes through, with a red edge */
const OILED = plain([.78, .42, .13], { wet: .45 }), EDGE = plain([.6, .07, .04], { wet: .45 });

function parasol(s: Shape, x: number, z: number): void {
  const RIBS = 12, OUT = 1.3, LOW = 2.12, UP = .52, at = (r: number, k: number): V3 => { const a = k / RIBS * Math.PI * 2; return [x + Math.cos(a) * r, LOW + UP * (1 - r / OUT), z + Math.sin(a) * r]; };
  turned(s, [x, 0, z], [[.16, 0], [.16, .1], [.05, .16], [.026, .2], [.024, LOW + UP]], BARE, 10); turned(s, [x, LOW + UP - .03, z], [[.07, 0], [.05, .06], [.02, .13], [0, .14]], BRASS, 8);
  for (let k = 0; k < RIBS; k++) {
    for (const [r0, r1, paint] of [[.04, .62, OILED], [.62, 1.16, OILED], [1.16, OUT, EDGE]] as const) { const a = at(r0, k), b = at(r1, k), c = at(r1, k + 1), d = at(r0, k + 1); s.quad(a, d, c, b, paint); s.quad(b, c, d, a, paint); }
    const out = at(OUT + .03, k), mid = at(.7, k); s.tube([[x, LOW + UP - .05, z], [out[0], out[1] - .012, out[2]]], .008, BARE, 4); s.tube([[x, LOW + .06, z], [mid[0], mid[1] - .02, mid[2]]], .006, BARE, 4);
  }
}

export function whet(s: Shape): void {
  const { x, z, hx, hz, high } = WHET;
  s.at([x, Y + .03, z], 0, () => {
    legs(s, hx * 2 - .1, hz * 2 - .06, high - .07, .075, PALE, { rungs: .14 });
    for (let i = 0; i < 3; i++) { const a = -hz + i * hz * 2 / 3; worn(s, [-hx, high - .07, a + .004], [hx, high, a + hz * 2 / 3 - .004], PALE, BARE, .01); }
    // the wheel at one end, half in its trough, with a crank on the side of whoever works
    const wx = -.58, wy = high + .2; s.box([wx - .3, high, -.13], [wx + .3, high + .16, .1], PALE, { bevel: .012, skip: 'y' }); s.box([wx - .27, high + .13, -.1], [wx + .27, high + .15, .07], plain([.06, .09, .09], { wet: 1 }), { skip: 'y' });
    const ring = (r: number, d: number): V3[] => Array.from({ length: 25 }, (_, i): V3 => { const a = i / 24 * Math.PI * 2; return [wx + Math.cos(a) * r, wy + Math.sin(a) * r, d]; }), near = ring(.235, -.055), far = ring(.235, .03);
    for (let i = 0; i < 24; i++) s.quad(far[i]!, near[i]!, near[i + 1]!, far[i + 1]!, WHEEL);
    for (let i = 0; i < 24; i += 2) { s.quad([wx, wy, .03], far[i]!, far[i + 1]!, far[i + 2]!, WHEEL, { normal: [0, 0, 1] }); s.quad([wx, wy, -.055], near[i + 2]!, near[i + 1]!, near[i]!, WHEEL, { normal: [0, 0, -1] }); }
    for (const d of [-.1, .07]) s.box([wx - .035, high + .1, d - .018], [wx + .035, wy + .06, d + .018], BARE, { bevel: .008 }); s.tube([[wx, wy, -.13], [wx, wy, .16]], .014, STEEL, 6); s.tube([[wx, wy, .16], [wx + .12, wy + .09, .16], [wx + .12, wy + .09, .27]], .011, STEEL, 6);
    // three stones, coarse to fine, on a wet cloth; a bowl of water; a pair of blades waiting on the plank
    s.box([-.16, high, -.17], [.42, high + .008, .15], CLOTH, { skip: 'y' }); STONES.forEach((paint, i) => { const a = -.1 + i * .18; s.box([a, high + .006, -.13], [a + .085, high + .048 - i * .006, .1], paint, { bevel: .007, skip: 'y' }); });
    bowl(s, [.62, high, .1], .12, .09, plain([.12, .25, .3], { wet: .9 }), plain([.62, .64, .6], { wet: .9 }), 14); s.at([.68, high + .012, -.16], 72, () => { s.box([-.012, 0, -.2], [.014, .008, .06], STEEL, { bevel: .003 }); s.box([-.016, -.004, .06], [.018, .02, .2], BARE, { bevel: .006 }); });
  });
  s.at([0, Y + .03, 0], 0, () => { parasol(s, WHET_STOPS[1]![0], WHET_STOPS[1]![1]); });
}
