// What stands on the last street by hand: its boards, the backs of the six narrow fronts, a lamp over each door, and the bench at the end.
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import type { Shape } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { IRON, WOOD } from '../engine-row/engine';
import { BENCH, DEEP, FRONTS, HOUSES, ROAD, edgeAt, faceAt, frontAt } from './where';

const BOARDS: Paint = { scan: 'wood-planks', tint: [.86, .72, .56], wet: .2, grime: .5 }, STONE: Paint = { scan: 'paving-blocks', tint: [.86, .8, .7], wet: .2, grime: .6 };
/** old flags of stone, and a strip of boards worn pale down the middle, where everybody has walked home */
export function paving(wet: Shape): void {
  const r = dice(23), cell = 2.2;
  for (let z = -199.4; z < -159; z += cell) {
    const z1 = Math.min(z + cell, -158.95), west = z1 < -194.3 ? -191.1 : z > -166 ? -188.55 : faceAt((z + z1) / 2) - .1, east = Math.min(edgeAt(z + .01), edgeAt(Math.min(z1, -159.01))) + .12, mid = -187.75 + (z + 199) * .05;
    for (const [a, b, by, k] of [[west, mid - 1.1, STONE, .92], [mid - 1.1, mid + 1.1, BOARDS, 1.2], [mid + 1.1, east, STONE, .88]] as const) { const m = k * (.9 + r() * .2), t = by.tint!; wet.quad([a, ROAD + .012, z1], [b, ROAD + .012, z1], [b, ROAD + .012, z], [a, ROAD + .012, z], { ...by, tint: [t[0] * m, t[1] * m, t[2] * m] }, { u0: Math.floor(r() * 5), v0: Math.floor(r() * 5) }); }
  }
}
/** where the lamp over a door hangs: `west` or not, and its place in the row */
export const lampAt = (west: boolean, i: number): V3 => { const { door } = (west ? HOUSES : FRONTS)[i]!; return west ? [faceAt(door) + .42, ROAD + 2.72, door] : [frontAt(door) - .42, ROAD + 2.72, door]; };
const GLASS: Paint = { scan: 'plain', tint: [1, .66, .3], glow: .8 };
export function byHand(b: Block): void {
  const s = b.walls, r = dice(41);
  for (const west of [true, false]) HOUSES.forEach((_, i) => {
    const at = lampAt(west, i), out = west ? 1 : -1; s.tube([[at[0] - out * .42, at[1] + .3, at[2]], [at[0], at[1] + .3, at[2]], [at[0], at[1] + .1, at[2]]], .014, IRON, 5); s.tube([[at[0], at[1] - .1, at[2]], [at[0], at[1] + .1, at[2]]], .075, GLASS, 8, true); s.tube([[at[0], at[1] + .1, at[2]], [at[0], at[1] + .13, at[2]]], .13, IRON, 10, true);
    s.lamp({ at, colour: [1, .64, .32], power: 13, reach: 6, kind: 'lamp' });
  });
  // the narrow fronts from behind and from above: planks on posts that stand out over the gorge
  for (const [i, h] of FRONTS.entries()) {
    const z = (h.north + h.south) / 2, long = h.south - h.north, turn = Math.atan2(edgeAt(h.south) - edgeAt(h.north), long) * 180 / Math.PI;
    s.at([edgeAt(z) - .08 - DEEP / 2, ROAD, z], turn, () => {
      s.box([-DEEP / 2 + .1, 0, -long / 2 + .02], [DEEP / 2, h.top - ROAD - .04, long / 2 - .02], { ...WOOD, tint: [.5 + r() * .2, .42 + r() * .12, .34] }); s.box([-DEEP / 2 - .3, h.top - ROAD - .04, -long / 2 - .04], [DEEP / 2 + .22, h.top - ROAD + .06, long / 2 + .04], { scan: 'roof-tin', tint: i % 2 ? [.6, .42, .34] : [.42, .5, .5], grime: .7 }, { bevel: .01 });
    });
  }
  s.at([BENCH.x, ROAD, BENCH.z], BENCH.turn, () => { s.box([-.85, .4, -.2], [.85, .46, .2], WOOD, { bevel: .01 }); for (const x of [-.65, .65]) s.box([x - .05, 0, -.16], [x + .05, .4, .16], IRON); });
}
