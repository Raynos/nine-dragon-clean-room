// The trader's cart in the gap on Goodnight Bridge, behind the great cloth and across from the lamp maker: two wheels, a striped awning, and on it whatever the
// show has left over. And the robe the wind has taken: it lies in the net under the hall's window until somebody fetches it.
import type { Block } from '../../look/kit/block';
import type { Shape } from '../../look/parts/shape';
import { cloth, dyed, p, plain, turned, WOOD, type RGB } from '../../look/things/make';
import { DECK, MID, NET } from './where';

/** its middle; its long side stands across the bridge, and he buys from the east. Half its length, half its depth, how high its board is */
export const CART = { x: -38.9, q: -5.6, half: .98, deep: .4, high: .96, roof: 2.42 } as const;
/** where the robe lies in the net */
export const ROBE = { x: -1.4, q: 11.3 } as const;
const STRIPES: readonly RGB[] = [[.16, .4, .42], [.78, .68, .48]], FLOWERS: readonly RGB[] = [[.7, .16, .2], [.8, .5, .14], [.2, .46, .44]], IRON = p('metal-flaking', [.42, .46, .44], { grime: .5 });

function wheel(s: Shape, x: number, z: number): void {
  const r = .34, ring = Array.from({ length: 17 }, (_, i) => { const a = i / 16 * 2 * Math.PI; return [x + Math.cos(a) * r, r + Math.sin(a) * r, z] as const; });
  s.tube(ring, .03, WOOD, 6); for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI, c = Math.cos(a) * r, d = Math.sin(a) * r; s.tube([[x - c, r - d, z], [x + c, r + d, z]], .016, WOOD, 5); } s.tube([[x, r, z - .05], [x, r, z + .05]], .05, IRON, 8, true);
}
export function cart(b: Block): void {
  const { x, q, half: h, deep: d, high, roof } = CART;
  // (turned so that its own +z looks east, at whoever buys)
  b.at([x, DECK, MID + q], 90, () => {
    const s = b.walls, BOARD = p('wood-planks', [1.2, .78, .46], { grime: .5, wet: .15 }), SIDE = p('wood-planks', [.34, .5, .46], { grime: .6, wet: .25 });
    s.box([-h, high - .05, -d], [h, high, d], BOARD, { bevel: .012 }); s.box([-h + .04, .46, -d + .04], [h - .04, high - .05, d - .04], SIDE, { bevel: .01 }); for (const u of [-h + .06, 0, h - .06]) s.box([u - .03, .44, d - .045], [u + .03, high - .05, d - .015], WOOD);
    for (const z of [-d - .02, d + .02]) wheel(s, .3, z); s.box([-h + .1, 0, -.05], [-h + .18, .46, .05], WOOD); for (const z of [-d + .08, d - .08]) s.tube([[h - .1, .62, z], [h + .42, .7, z]], .022, WOOD, 6);
    // four thin posts, the awning in six stripes, and its hem
    for (const u of [-h + .05, h - .05]) for (const [z, y] of [[-d + .04, roof], [d - .04, roof - .2]] as const) s.box([u - .02, high, z - .02], [u + .02, y, z + .02], WOOD);
    const n = 8, w = (2 * h + .3) / n; for (let i = 0; i < n; i++) { const u0 = -h - .15 + i * w, u1 = u0 + w, c = dyed(STRIPES[i % 2]!, { grime: .45 }), z0 = -d - .1, z1 = d + .42, y1 = roof - .34; s.quad([u0, y1, z1], [u1, y1, z1], [u1, roof, z0], [u0, roof, z0], c); s.quad([u0, roof - .012, z0], [u1, roof - .012, z0], [u1, y1 - .012, z1], [u0, y1 - .012, z1], c); s.quad([u0, y1 - .16, z1], [u1, y1 - .16, z1], [u1, y1, z1], [u0, y1, z1], c); s.quad([u1, y1 - .16, z1 - .004], [u0, y1 - .16, z1 - .004], [u0, y1, z1 - .004], [u1, y1, z1 - .004], c); }
    // on it: rolls of cloth, two tins of paint, a stack of flat boxes, wooden swords in a jar, a string of paper flowers under the awning
    for (const [i, c] of ([[.5, .1, .12], [.12, .3, .42], [.62, .46, .14]] as const).entries()) s.tube([[-.86, high + .06 + (i === 2 ? .1 : 0), -.2 + (i % 2) * .13 + (i === 2 ? .06 : 0)], [-.3, high + .06 + (i === 2 ? .1 : 0), -.2 + (i % 2) * .13 + (i === 2 ? .06 : 0)]], .06, dyed([...c], { grime: .3 }), 10, true);
    for (const [u, c] of [[.02, [.5, .08, .06]], [.2, [.1, .3, .32]]] as const) { turned(s, [u, high, .16], [[.075, 0], [.075, .15], [.068, .155]], IRON, 14); turned(s, [u, high + .15, .16], [[.066, 0], [.066, .006]], plain([...c], { wet: .9 }), 14); }
    for (let i = 0; i < 4; i++) s.box([.44 + i * .012, high + i * .07, -.24 + i * .01], [.86 - i * .02, high + .065 + i * .07, .1 - i * .012], p('wood-planks', [1.3 - i * .22, .7 + i * .12, .5 + i * .08], { grime: .4 }), { bevel: .008 });
    turned(s, [-.62, high, .2], [[.08, 0], [.1, .14], [.085, .26]], plain([.12, .26, .3], { wet: .8 }), 12); for (let i = 0; i < 5; i++) { const a = i * 1.3; s.tube([[-.62 + Math.cos(a) * .03, high + .08, .2 + Math.sin(a) * .03], [-.62 + Math.cos(a) * .12, high + .7 + i % 2 * .08, .2 + Math.sin(a) * .1]], .014, i % 2 ? WOOD : plain([.55, .56, .55], { grime: .4 }), 5); }
    for (let i = 0; i < 9; i++) { const u = -h + .14 + i * (2 * h - .28) / 8, y = roof - .42 - Math.sin(i / 8 * Math.PI) * .1; turned(s, [u, y, d + .18], [[.012, 0], [.055, .03], [.04, .06], [.01, .07]], plain([...FLOWERS[i % 3]!], { grime: .2 }), 8); }
    // one bulb under the awning
    turned(s, [0, roof - .5, .1], [[.02, 0], [.05, .05], [.03, .11]], plain([1, .78, .46], { glow: .85 }), 10); s.lamp({ at: [0, roof - .7, .55], colour: [1, .75, .45], power: 15, reach: 4.6, kind: 'lamp' });
  });
}
/** a long red robe as it fell: a cloth with folds, one sleeve thrown out */
export function robe(b: Block): void {
  const RED = dyed([.36, .035, .045], { grime: .3 }), HEM = dyed([.38, .27, .1], { grime: .3 }), s = b.walls;
  s.at([ROBE.x, DECK - NET.down - .1, MID + ROBE.q], 24, () => {
    // (each piece flat on the net, wider to its hem, in folds that run its length; `lift` where the hem lies on it)
    const lay = (x: number, z0: number, z1: number, half: number, flare: number, seed: number, paint = RED, lift = 0): void => { cloth(s, (u, v) => { const w = half * (1 + flare * v), k = u - .5; return [x + k * 2 * w + Math.sin(v * 4 + seed) * .035, .035 + lift + (.5 + .5 * Math.sin(u * 15 + v * 1.4 + seed)) * .05 * (.4 + v) + Math.sin(v * 9 + u * 3 + seed) * .012, z0 + (z1 - z0) * v]; }, 20, 12, paint); };
    lay(0, -.62, .62, .25, .8, 0); lay(0, .55, .63, .44, .02, 0, HEM, .012); lay(-.44, -.56, -.2, .24, .15, 2); lay(.5, -.5, -.12, .27, .2, 4); lay(0, -.7, -.58, .1, .4, 1, HEM, .02);
  });
}
export const cartStops = (): { x: number; y: number; z: number; hx: number; hy: number; hz: number }[] => [{ x: CART.x, y: DECK + CART.high / 2, z: MID + CART.q, hx: CART.deep, hy: CART.high / 2, hz: CART.half }];
