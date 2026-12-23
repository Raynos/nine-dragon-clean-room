// The one who sells in the lane what the towers throw away: nothing is broken, it was only seen twice. A door leaf from upstairs lies on two crates, and on it stands
// what came down with the rubbish this week; behind it leans a mirror nobody wanted to look into any more.
import type { Shape, V3 } from '../../look/parts/shape';
import { LANE, ROCK, SHOP } from './plan';
import { BRONZE, BULB, COVE, DOORGREEN, TILES } from './stone';

const plain = (tint: V3, wet = .1, grime = .3, metal = 0) => ({ scan: 'plain', tint, wet, grime, metal }) as const;
const CRATE = plain([.3, .2, .11], .1, .6), DOOR_LEAF = plain([.34, .1, .05], .6, .1), SILVER = plain([.7, .7, .68], .8, .1, 1), GLASS = plain([.5, .56, .6], 1, 0, 1), PORCELAIN = plain([.72, .74, .72], .9, .05), BLUE = plain([.08, .16, .42], .9, .05), SILKS = [plain([.52, .06, .08], .4, .05), plain([.08, .3, .24], .4, .05), plain([.62, .46, .16], .4, .05), plain([.2, .14, .34], .4, .05)] as const, LEATHER = plain([.05, .035, .03], .7, .1);

export function shop(s: Shape): void {
  const { x, z0, z1, half, high } = SHOP, mid = (z0 + z1) / 2, y = ROCK;
  s.at([x, y, mid], 0, () => {
    const d = (z1 - z0) / 2, t = high;
    for (const e of [-1, 1]) { s.box([e * (half - .3) - .24, 0, -d + .05], [e * (half - .3) + .24, t - .06, d - .03], CRATE, { skip: 'y' }); for (const q of [.28, .58]) s.box([e * (half - .3) - .245, q, -d + .045], [e * (half - .3) + .245, q + .02, d - .025], DOORGREEN, { skip: 'yY' }); }
    // the leaf: lacquered, with its fields and its handle still on
    s.box([-half, t - .06, -d], [half, t, d], DOOR_LEAF, { bevel: .01 }); s.box([-half + .1, t, -d + .08], [-.12, t + .006, d - .08], BRONZE, { skip: 'y' }); s.box([-half + .115, t + .001, -d + .095], [-.135, t + .008, d - .095], DOOR_LEAF, { skip: 'y' }); s.tube([[half - .08, t, -.05], [half - .08, t + .04, -.03], [half - .08, t + .04, .07], [half - .08, t, .09]], .008, BRONZE, 5);
    // silks, folded, one over the other
    SILKS.forEach((m, i) => { s.box([-.92 + i * .012, t + i * .034, -.15 - i * .006], [-.56 - i * .014, t + .032 + i * .034, .13], m, { bevel: .012 }); });
    // a vase, taller than a child, that had a twin; a reading lamp that still burns; a tray with what was left of a set
    let r = 0; const ring = (from: number, to: number, w: number, m: typeof PORCELAIN): void => { s.at([-.34, t, .06], r += 14, () => { s.box([-w, from, -w], [w, to, w], m, { bevel: w * .45 }); }); };
    ring(0, .03, .055, PORCELAIN); ring(.03, .13, .09, PORCELAIN); ring(.12, .27, .115, PORCELAIN); ring(.18, .21, .118, BLUE); ring(.26, .34, .08, PORCELAIN); ring(.33, .42, .042, PORCELAIN); ring(.41, .44, .062, BLUE);
    s.box([.62, t, -.02], [.8, t + .02, .16], BRONZE, { bevel: .008 }); s.tube([[.71, t + .02, .07], [.71, t + .3, .09], [.62, t + .4, .03]], .009, BRONZE, 5); s.at([.6, t + .36, .02], 25, () => { s.box([-.1, 0, -.06], [.1, .075, .06], DOORGREEN, { bevel: .015 }); s.box([-.085, -.004, -.045], [.085, .001, .045], { ...COVE, glow: .55 }, { skip: 'Y' }); });
    s.lamp({ at: [.58, t + .3, 0], colour: BULB, power: 14, reach: 4, kind: 'lamp' });
    s.at([.14, t, -.06], -9, () => { s.box([-.2, 0, -.13], [.2, .012, .13], SILVER, { bevel: .004 }); for (const [a, c, h] of [[-.12, -.03, .1], [.02, .05, .06], [.12, -.04, .06]] as const) { s.box([a - .034, .012, c - .034], [a + .034, .012 + h, c + .034], h > .08 ? SILVER : PORCELAIN, { bevel: .014 }); } });
    // shoes worn for one evening, on the ground before it, and an umbrella with a silver hand
    for (const [a, c, m] of [[-.16, -d - .16, LEATHER], [-.03, -d - .15, LEATHER], [.2, -d - .17, SILKS[0]], [.32, -d - .15, SILKS[0]]] as const) { s.box([a - .042, 0, c - .12], [a + .042, .05, c + .1], m, { bevel: .016 }); s.box([a - .036, .05, c + .01], [a + .036, .095, c + .1], m, { skip: 'y', bevel: .012 }); }
    s.tube([[half + .05, 0, -.14], [half + .02, .84, .02]], .022, LEATHER, 6); s.tube([[half + .02, .84, .02], [half + .017, .95, .04], [half + .05, .98, .045], [half + .075, .94, .04]], .01, SILVER, 5);
  });
  // against the wall: the mirror in its gilt frame, a little askew, and beside it a card table folded up
  const wall = LANE.z1; s.at([x + SHOP.mirror, y, wall - .07], 180, () => { s.box([-.36, 0, -.05], [.36, 1.72, 0], BRONZE, { skip: 'z', bevel: .02 }); s.box([-.29, .07, 0], [.29, 1.65, .006], GLASS, { skip: 'z' }); });
  s.at([x - SHOP.mirror, y, wall - .08], 183, () => { s.box([-.42, 0, -.05], [.42, .84, .01], CRATE, { bevel: .008 }); s.box([-.36, .06, .01], [.36, .78, .016], plain([.04, .2, .12], 0, .1), { skip: 'z' }); });
  s.box([x - SHOP.mirror - .3, y + .84, wall - .3], [x - SHOP.mirror + .2, y + 1.02, wall - .08], TILES, { bevel: .02 });
}
