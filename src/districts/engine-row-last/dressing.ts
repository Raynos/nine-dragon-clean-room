// What stands on the last street by hand: its boards, the backs of the six narrow fronts, a lamp over each door, and the bench at the end.
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import type { Shape } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { IRON, WOOD } from '../engine-row/engine';
import { BENCH, DEEP, FRONTS, HOUSES, ROAD, TURN, edgeAt, faceAt, frontAt } from './where';

const BOARDS: Paint = { scan: 'wood-planks', tint: [.86, .72, .56], wet: .2, grime: .5 }, STONE: Paint = { scan: 'paving-blocks', tint: [.86, .8, .7], wet: .2, grime: .6 };
/** old flags of stone, and a strip of boards worn pale down the middle, where everybody has walked home */
export function paving(wet: Shape): void {
  // At the turn the boards run across the joints in the old slabs. Bind their ends on both sides.
  const { west, east, street, tower, top } = TURN, n = 9, dz = (tower - street) / n;
  for (let i = 0; i < n; ++i) {
    const z = street + i * dz;
    wet.box([west, top - .18, z], [east, top, z + dz], i === 1 || i === 6 ? WOOD : BOARDS, { bevel: .009 });
  }
  for (const x of [west + .08, east - .08]) wet.box([x - .055, top, street], [x + .055, top + .015, tower], IRON);
  const r = dice(23), cell = 2.2;
  for (let z = -199.4; z < -159; z += cell) {
    const z1 = Math.min(z + cell, -158.95), west = z1 < -194.3 ? -191.1 : z > -166 ? -188.55 : faceAt((z + z1) / 2) - .1, east = Math.min(edgeAt(z + .01), edgeAt(Math.min(z1, -159.01))) + .12, mid = -187.75 + (z + 199) * .05;
    for (const [a, b, by, k] of [[west, mid - 1.1, STONE, .92], [mid - 1.1, mid + 1.1, BOARDS, 1.2], [mid + 1.1, east, STONE, .88]] as const) { const m = k * (.9 + r() * .2), t = by.tint!; wet.quad([a, ROAD + .012, z1], [b, ROAD + .012, z1], [b, ROAD + .012, z], [a, ROAD + .012, z], { ...by, tint: [t[0] * m, t[1] * m, t[2] * m] }, { u0: Math.floor(r() * 5), v0: Math.floor(r() * 5) }); }
  }
}
/** where the lamp over a door hangs: `west` or not, and its place in the row */
export const lampAt = (west: boolean, i: number): V3 => { const { door } = (west ? HOUSES : FRONTS)[i]!; return west ? [faceAt(door) + .42, ROAD + 2.72, door] : [frontAt(door) - .42, ROAD + 2.72, door]; };
const GLASS: Paint = { scan: 'plain', tint: [1, .66, .3], glow: .8 };
/** A bare end of planks, seen from its front (+z): the houses' meters with their pipes, notices one over the other, and what somebody has leant there */
function end(s: Shape, meters: boolean): void {
  const TIN: Paint = { scan: 'metal-green', tint: [.7, .85, .75], grime: .6 }, PIPE: Paint = { scan: 'metal-flaking', tint: [.5, .46, .4], grime: .8 }, INK: Paint = { scan: 'plain', tint: [.03, .028, .03] }, paper = (x: number, y: number, w: number, h: number, tilt: number, tint: [number, number, number], lines: number): void => {
    const c = Math.cos(tilt), q = Math.sin(tilt), at = (a: number, b: number, z: number): V3 => [x + a * c - b * q, y + a * q + b * c, z]; s.quad(at(-w / 2, -h / 2, .012), at(w / 2, -h / 2, .012), at(w / 2, h / 2, .012), at(-w / 2, h / 2, .012), { scan: 'plain', tint, grime: .5 });
    for (let i = 0; i < lines; i++) { const y0 = h * (.32 - i * .62 / lines), long = w * (i === 0 ? .36 : .28 + (i * 7 % 5) * .03), t = i === 0 ? h * .05 : h * .014; s.quad(at(-long, y0 - t, .015), at(long, y0 - t, .015), at(long, y0 + t, .015), at(-long, y0 + t, .015), INK); }
  };
  const RED: [number, number, number] = [.3, .035, .025], OLD: [number, number, number] = [.5, .42, .28], PALE: [number, number, number] = [.55, .52, .44];
  if (meters) {
    for (const [i, x] of [-.24, .1].entries()) {
      s.box([x - .14, 1.32, 0], [x + .14, 1.74, .13], TIN, { bevel: .012 }); s.box([x - .1, 1.5, .13], [x + .1, 1.68, .136], { scan: 'plain', tint: [.5, .5, .44], wet: .8 }); s.box([x - .075, 1.57, .136], [x + .075, 1.62, .139], INK); s.tube([[x, 1.545, .137], [x, 1.545, .142]], .02, { scan: 'plain', tint: [.4, .05, .03] }, 10, true);
      s.tube([[x - .05, 1.74, .05], [x - .05, 2.3 + i * .16, .05], [-.46, 2.3 + i * .16, .05], [-.46, 3.3, .05]], .016, PIPE, 7); s.tube([[x + .05, 1.32, .05], [x + .05, .05, .05]], .016, PIPE, 7);
    }
    paper(.34, 1.42, .22, .32, -.05, RED, 4); paper(.33, 1.02, .24, .34, .07, OLD, 7); paper(-.28, .98, .2, .28, -.08, PALE, 6);
  } else {
    paper(-.24, 1.5, .34, .48, .03, RED, 5); paper(.12, 1.62, .26, .36, -.06, PALE, 8); paper(.15, 1.22, .24, .3, .05, OLD, 6); paper(-.2, 1.04, .22, .28, -.1, PALE, 5);
    s.box([.24, 1.95, 0], [.46, 2.2, .1], TIN, { bevel: .01 }); s.tube([[.35, 2.2, .05], [.35, 3.4, .05]], .016, PIPE, 7);
  }
  // a broom, and a bucket upside down to dry
  s.tube([[.42, .3, .1], [.36, 1.5, .03]], .013, { scan: 'wood-planks', tint: [1.2, .95, .6] }, 6); s.tube([[.435, .02, .115], [.42, .32, .1]], .055, { scan: 'wood-planks', tint: [1, .7, .32], grime: .5 }, 9, true);
  s.tube([[-.3, 0, .2], [-.3, .26, .2]], .13, { scan: 'metal-flaking', tint: [.45, .56, .62], grime: .5 }, 14, true);
}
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
  // the two ends of their row, which one sees first from either side
  const [n, e] = [FRONTS[0]!, FRONTS[5]!]; s.at([edgeAt(n.north) - .08 - DEEP / 2, ROAD, n.north + .02], 180, () => end(s, true)); s.at([edgeAt(e.south) - .08 - DEEP / 2, ROAD, e.south - .02], 0, () => end(s, false));
  s.at([BENCH.x, ROAD, BENCH.z], BENCH.turn, () => { s.box([-.85, .4, -.2], [.85, .46, .2], WOOD, { bevel: .01 }); for (const x of [-.65, .65]) s.box([x - .05, 0, -.16], [x + .05, .4, .16], IRON); });
}
