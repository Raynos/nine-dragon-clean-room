// The noodle stall on the pavement, past the open stair to the hall under the road: a dark counter with pots and bowls, red and cream cloth over it, three
// lanterns. It looks to whoever comes up the road from the south. Who cooks and who eats there stands in people.ts.
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import { lantern } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { BLACK, can, INOX, painted, plain, RED_WOOD, turned } from '../../look/things/make';
import { shade } from './road';
import { VERGE, on } from './things';

const RED: Paint = { scan: 'plain', tint: [.33, .03, .022], wet: .4, grime: .7 }, CREAM: Paint = { scan: 'plain', tint: [.8, .59, .29], wet: .4, grime: .7 };
/** a straight awning in stripes, its front edge in scallops: from the wall (z = 0) `out` m to the front and `down` m lower there */
export function striped(s: Shape, wide: number, out: number, down: number, [one, two]: readonly [Paint, Paint] = [RED, CREAM]): void {
  const n = Math.round(wide / .21), w = wide / n, top = (x0: number, x1: number, up: number, paint: Paint): void => { s.quad([x0, up - down, out], [x1, up - down, out], [x1, up, 0], [x0, up, 0], paint); s.quad([x1, up - down - .02, out], [x0, up - down - .02, out], [x0, up - .02, 0], [x1, up - .02, 0], { ...paint, wet: 0 }); };
  for (let i = 0; i < n; i++) {
    const x = -wide / 2 + w * i, paint = i % 2 ? two : one; top(x, x + w, 0, paint);
    // (a scallop: half a round, as five points under its stripe, seen from both sides)
    const y = -down, dip = (k: number): V3 => { const a = Math.PI * k / 6; return [x + w / 2 - Math.cos(a) * w / 2, y - .13 - Math.sin(a) * .11, out + .006]; }; s.quad([x, y - .13, out + .006], [x + w, y - .13, out + .006], [x + w, y, out + .006], [x, y, out + .006], paint); s.quad([x + w, y - .13, out], [x, y - .13, out], [x, y, out], [x + w, y, out], paint);
    for (const [a, b, c, d] of [[0, 1, 5, 6], [1, 2, 4, 5], [2, 3, 3, 4]] as const) { const [e, f, g, h] = [dip(a), dip(b), dip(c), dip(d)]; s.quad(e, f, g, h, paint); s.quad(h, g, f, e, paint); }
  }
  for (const e of [-1, 1]) { const x = e * (wide / 2 - .03); s.tube([[x, -.03, 0], [x, -down - .03, out]], .016, BLACK, 5); } s.tube([[-wide / 2, -down - .03, out], [wide / 2, -down - .03, out]], .016, BLACK, 5);
}

const BOARD: Paint = { scan: 'wood-dark', tint: [.62, .34, .23], wet: .4, grime: .7 }, NEON = plain([1, .16, .42], { glow: 1.1 }), BOWL = plain([.5, .47, .4], { wet: .7, grime: .3 }), BLUE = plain([.05, .1, .26], { wet: .7 });
const SAUCES = [plain([.2, .02, .012], { wet: .9 }), plain([.05, .025, .01], { wet: .9 }), plain([.22, .14, .03], { wet: .9 })] as const;
/** the sign for noodles, each stroke as a tube: from x, y to x, y (m) */
const NOODLES = [[-.2, .23, .2, .23], [.02, .23, -.04, .11], [-.19, .11, .19, .11], [-.19, .11, -.19, -.23], [.19, .11, .19, -.23], [-.19, -.23, .19, -.23], [-.07, .11, -.07, -.23], [.07, .11, .07, -.23], [-.07, 0, .07, 0], [-.07, -.11, .07, -.11]] as const;
/** its middle on the pavement, how it is turned, and half its size (m) */
export const STALL = (() => { const { at, turn } = on(39.3, 5.05, VERGE); return { at, turn: turn + 36, half: [1.35, 1.2, .6] as const }; })();
/** a place by the stall, as it stands: metres to the right of its middle for whoever looks at it, and towards him */
export const byStall = (x: number, z: number): V3 => { const t = STALL.turn * Math.PI / 180, { at } = STALL; return [at[0] + Math.cos(t) * x + Math.sin(t) * z, at[1], at[2] - Math.sin(t) * x + Math.cos(t) * z]; };

const bowl = (s: Shape, at: V3): void => turned(s, at, [[.04, 0], [.05, .012], [.088, .055], [.082, .055], [.05, .02], [0, .018]], BOWL, 14);
function pot(s: Shape, x: number, r: number, high: number): void {
  turned(s, [x, .955, .3], [[r * .92, 0], [r, .02], [r, high], [r + .015, high + .01], [r - .01, high + .01], [r - .02, high - .05], [0, high - .05]], INOX, 18);
  for (const e of [-1, 1]) s.tube([[x + e * r, .955 + high * .75, .27], [x + e * (r + .05), .955 + high * .75, .3], [x + e * r, .955 + high * .75, .33]], .009, BLACK, 5);
}
export function stall(b: Block): void {
  const s = b.walls, W = STALL.half[0]; b.at(STALL.at, STALL.turn, () => {
    // boards at the back and the sides, posts, and the counter with its thick top
    for (let i = 0; i < 9; i++) s.box([-W + i * .3, .05, -.6], [-W + i * .3 + .288, 2.5, -.565], BOARD, { bevel: .004 });
    for (const e of [-1, 1]) { const x = e * (W - .02); s.box([x - .02, .05, -.58], [x + .02, .96, .3], BOARD); for (const z of [-.56, .52]) s.box([x - .035, 0, z - .035], [x + .035, z < 0 ? 2.72 : 2.42, z + .035], BOARD, { bevel: .006 }); }
    for (let i = 0; i < 11; i++) s.box([-W + .03 + i * .24, .04, .28], [-W + .03 + i * .24 + .228, .9, .31], BOARD, { bevel: .004 });
    s.box([-W - .05, .9, .06], [W + .05, .955, .62], RED_WOOD, { bevel: .012 }); s.box([-W, 2.62, -.62], [W, 2.68, -.1], BOARD);
    // two pots on the fire, one with its lid; bowls in stacks and two that wait; sauces; a shelf with more of all that
    pot(s, -.72, .2, .26); pot(s, -.2, .17, .2); turned(s, [-.2, 1.165, .3], [[.175, 0], [.1, .035], [.02, .045], [.025, .07], [0, .075]], INOX, 16);
    for (const [x, z, n] of [[.28, .24, 5], [.5, .3, 4], [.74, .22, 6], [.2, .5, 1], [.92, .48, 1]] as const) { for (let i = 0; i < n; i++) bowl(s, [x, .955 + i * .028, z]); turned(s, [x, .955 + (n - 1) * .028 + .046, z], [[.0835, 0], [.0885, .008]], BLUE, 14); }
    for (const [i, x] of [1.08, 1.16, 1.24].entries()) turned(s, [x, .955, .4], [[.03, 0], [.032, .01], [.032, .13], [.012, .17], [.012, .21], [0, .212]], SAUCES[i]!, 9);
    s.box([-W + .05, 1.55, -.565], [W - .05, 1.58, -.36], BOARD); for (let i = 0; i < 9; i++) { const x = -1.12 + i * .28; if (i % 3 === 2) can(s, [x, 1.58, -.46], .07, .17, i % 2 ? INOX : painted([.32, .05, .03]), 12); else for (let k = 0; k < 3 + (i % 2); k++) bowl(s, [x, 1.58 + k * .028, -.46]); }
    // cloth over it, three lanterns at its edge, one shaded lamp over the pots
    s.at([0, 2.76, -.2], 0, () => striped(s, 3.1, 1.5, .5)); for (const x of [-1.02, 0, 1.02]) s.at([x, 1.98, 1.12], 0, () => lantern(s, { size: .21, colour: [.95, .2, .025] })); shade(s, [-.1, 2.05, .2], 13, 3.4);
    // the sign, at the corner that one sees from down the road
    s.at([W + .32, 1.95, .5], 0, () => { s.box([-.26, -.3, -.05], [.26, .3, -.02], BLACK, { bevel: .01 }); for (const [a, c, d, e] of NOODLES) s.tube([[a, c, 0], [d, e, 0]], .0115, NEON, 6, true); s.lamp({ at: [0, 0, .35], colour: [1, .2, .45], power: 7, reach: 3.5, kind: 'sign' }); }); s.tube([[W, 2.3, .5], [W + .32, 2.3, .48]], .014, BLACK, 5);
    b.draw('gas', [-W - .35, 0, .42], 20, { seed: 2 }); b.draw('crates', [W + .5, 0, .1], -8, { seed: 4 });
  });
}
/** what one meets of it */
export const stallSolid = (): Solid => { const { at: [x, y, z], turn, half: [hx, hy, hz] } = STALL, t = turn * Math.PI / 360; return { x, y: y + hy, z, hx, hy, hz, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }, tone: 'wall' }; };
