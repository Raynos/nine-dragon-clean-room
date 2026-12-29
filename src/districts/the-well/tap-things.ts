// What One Tap (event.ts) puts beside the tap: two hundred cans, the line of chalk, the padlock, and what two streets leave there once they are one.
import { hash2 } from '../../core/rng';
import { awning } from '../../look/parts/parts';
import type { Paint, Shape } from '../../look/parts/shape';
import { P } from '../../look/hall/paints';
import { CHALK, TAPS, type Side } from './queue';
import { on } from './where';

type RGB = readonly [number, number, number];
export const CANS = 100, /** cans in one slice of a row, and degrees from slice to slice */ SLICE = 6, STEP = 0.36;
const TINTS: readonly (readonly RGB[])[] = [[[0.5, 1.5, 1.6], [0.7, 1.6, 1.3], [1.7, 1.7, 1.55], [0.35, 1.0, 1.1]], [[2.0, 0.62, 0.36], [2.1, 1.35, 0.4], [1.7, 1.7, 1.55], [1.5, 0.42, 0.26]]];
/** an oil can that has carried water for years: worn paint, a wooden grip */
export function can(s: Shape, tint: RGB, grip = true): void {
  const w = 0.112; s.box([-w, 0, -w], [w, 0.355, w], { scan: 'metal-flaking', tint: [...tint], grime: 0.55, wet: 0.35 }, { bevel: 0.014 }); if (grip) s.tube([[-w * 0.7, 0.35, 0], [-w * 0.7, 0.42, 0], [w * 0.7, 0.42, 0], [w * 0.7, 0.35, 0]], 0.011, P.wood, 5);
}
export const canTint = (side: Side, k: number): RGB => TINTS[side]![Math.floor(hash2(k + side * 300, 8) * 4)]!;
/** The clinic door is under the first row. The stand below the pulley is beside the tiled trough, clear of the return path. */
export const RACK = { deck: 2.55, pulley: 3.48, deg: -63.91, r: 37.82 };
export const SEAT = { deg: -67.94, r: 37.33 };
export function rack(s: Shape): void {
  const { deck, pulley, deg, r } = RACK;
  for (let i = 0; i < 17; i++) {
    const q = -63.3+i*STEP;
    s.at(on(q,37.5,deck),q,() => {
      s.box([-.112,-.053,-.335],[.112,0,.335],P.planks,{bevel:.005});
    });
    if (i % 4 === 0) {
      s.tube([on(q,38.66,deck+.65),on(q,37.165,deck-.055),on(q,38.66,deck-.055)],.026,P.iron,6);
      s.tube([on(q,37.165,deck),on(q,37.165,deck+.88)],.023,P.iron,6);
    }
  }
  for (const h of [deck+.085,deck+.53,deck+.895]) {
    s.tube(Array.from({length:10},(_,i)=>on(-63.49+i*.68,37.165,h)),.023,h>deck+.8 ? P.red : P.iron,6,true);
  }
  s.tube([on(deg,38.67,pulley),on(deg,r-.15,pulley)],.038,P.iron,7,true);
  s.tube([on(deg,r+.061,pulley),on(deg,r-.061,pulley)],.096,P.brass,10,true);
  // A fixed lower landing for the tin, no part on the walk.
  s.at(on(deg,r,.472),deg,() => {
    s.box([-.145,-.055,-.148],[.145,0,.72],P.wood);
    s.tube([[0,-.05,-.09],[0,-.426,.64]],.024,P.iron,6);
  });
}
/** One street's hundred, two wide and three high, the front of the row first and the topmost before what it stands on: so a row grows shorter from its
 *  front by leaving out the first ones, and it is one draw. Drawn round the tower's middle, so that turning it moves it up along the street */
const ROWS = [{ first: -63.3, way: 1, r: [37.38, 37.63] }, { first: -67.1, way: -1, r: [33.72, 33.47] }] as const;
export function row(side: Side): (s: Shape) => void {
  const { first, way, r } = ROWS[side], base = side ? .05 : RACK.deck;
  return (s) => { for (let k = 0; k < CANS; k++) { const n = Math.floor(k / SLICE), up = 2 - Math.floor((k % SLICE) / 2), deg = first + way * STEP * n, j = (q: number): number => hash2(k + side * 211, q) - 0.5; s.at(on(deg, r[k % 2]! + j(1) * 0.02, base + up * 0.357), deg + j(2) * 9 + (up ? 0 : j(3) * 6), () => { can(s, canTint(side, k)); }); } };
}
/** how far a row has moved up when so many of it are gone (degrees) */
export const upBy = (side: Side, gone: number): number => -ROWS[side].way * STEP * Math.floor(Math.min(gone, CANS - 1) / SLICE);
/** where the first of a row stands, and where the two set theirs down among the others' */
export const FRONT = { mine: [-63.3 - 0.45, 37.5], theirs: [-67.1 + 0.5, 33.62] } as const;

/** The line down the middle, drawn by somebody who walked backwards with a lump of chalk: it wavers, thins out and stops where the lump broke. `bold`: painted over again, and again */
export const chalk = (bold: boolean) => (s: Shape): void => {
  const n = 96, soft = (i: number, q: number): number => { const a = Math.floor(i / 9), t = (i / 9) % 1, k = t * t * (3 - 2 * t); return hash2(a, q) * (1 - k) + hash2(a + 1, q) * k - 0.5; };
  for (let c = 0; c < (bold ? 4 : 1); c++) for (let i = 0; i < n; i++) {
    const worn = hash2(i, 71 + c * 7); if (worn < (bold ? 0.03 : 0.09) || (!bold && Math.floor(i / 5) % 9 === 6)) continue; const deg = (q: number): number => CHALK.from + ((CHALK.to - CHALK.from) * q) / n, off = (q: number): number => CHALK.r + soft(q, 75 + c * 5) * 0.09 + (bold ? (c - 1.5) * 0.028 : 0), wide = (q: number): number => (bold ? 0.028 : 0.017) * (0.75 + soft(q, 81 + c) * 0.7), k = (bold ? 0.62 : 0.4) * (0.7 + worn * 0.3);
    const [a, b] = [i, i + 1]; s.quad(on(deg(a), off(a) - wide(a), 0), on(deg(b), off(b) - wide(b), 0), on(deg(b), off(b) + wide(b), 0), on(deg(a), off(a) + wide(a), 0), { scan: 'plain', tint: [k, k * 0.98, k * 0.9], wet: 0 }, { normal: [0, 1, 0] });
  }
};
/** All of these stand at the tap and look to the street (z) */
/** the water, from the spout into the can under it */
export const stream = (s: Shape): void => { s.tube([[0, 0.985, 0.04], [0, 0.7, 0.043], [0, 0.43, 0.045]], 0.013, { scan: 'plain', tint: [0.5, 0.66, 0.7], wet: 1, glow: 0.12 }, 7); };
/** two turns of chain round the spout and the handle, and what holds them */
export function chain(s: Shape): void {
  const link: Paint = { ...P.iron, tint: [0.62, 0.62, 0.64] }; for (const [y, lean] of [[1.13, 0.02], [1.08, -0.02]] as const) for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, b = ((i + 0.8) / 14) * Math.PI * 2, r = 0.085; s.tube([[Math.cos(a) * r, y + lean * Math.cos(a), -0.08 + Math.sin(a) * 0.13], [Math.cos(b) * r, y + lean * Math.cos(b) + 0.012, -0.08 + Math.sin(b) * 0.13]], 0.011, link, 5, true); }
  s.at([0, 0.93, 0.085], 0, () => { padlock(s); });
}
export function padlock(s: Shape): void { s.tube([[-0.033, 0.07, 0], [-0.033, 0.12, 0], [-0.016, 0.142, 0], [0.016, 0.142, 0], [0.033, 0.12, 0], [0.033, 0.07, 0]], 0.009, { ...P.iron, tint: [0.7, 0.7, 0.72] }, 6); s.box([-0.055, -0.03, -0.02], [0.055, 0.075, 0.02], { ...P.brass, wet: 0.4 }, { bevel: 0.01 }); s.box([-0.007, 0.0, 0.019], [0.007, 0.03, 0.022], P.black); }
/** the pipe and the tap, red: one coat, and somebody has taken care of the edges */
export function red(s: Shape): void {
  const paint: Paint = { ...P.red, tint: [2.6, 0.32, 0.22], grime: 0.05, wet: 0.5 }; s.tube([[0.5, 5, -0.2], [0.5, 1.1, -0.2], [0, 1.1, -0.2], [0, 1.1, 0.02], [0, 0.975, 0.04]], 0.0335, paint, 10); s.box([-0.8, 1.545, -0.365], [0.8, 1.585, -0.25], paint, { bevel: 0.01 }); s.box([-0.755, 0.415, 0.295], [0.755, 0.445, 0.41], paint, { bevel: 0.01 });
}
/** the other street's bench: a door that has become a seat, 1.6 m long, ochre as their coats */
export function bench(s: Shape): void {
  const wood: Paint = { ...P.planks, tint: [1.15, 0.72, 0.26], grime: 0.35 }; for (const z of [-0.15, 0.01, 0.17]) s.box([-0.8, 0.41, z - 0.072], [0.8, 0.45, z + 0.072], wood, { bevel: 0.01 }); for (const x of [-0.62, 0.62]) { s.box([x - 0.035, 0, -0.19], [x + 0.035, 0.41, -0.12], P.wood, { bevel: 0.006 }); s.box([x - 0.035, 0, 0.13], [x + 0.035, 0.41, 0.2], P.wood, { bevel: 0.006 }); s.box([x - 0.03, 0.34, -0.2], [x + 0.03, 0.41, 0.21], P.wood); }
}
/** this street's awning, green-blue as theirs, over the tap and the bench */
export const roof = (s: Shape): void => { awning(s, { wide: 4.2, out: 1.35, drop: 0.42, tint: [0.45, 1.25, 1.2] }); for (const x of [-2.05, 2.05]) s.tube([[x, -0.75, 0.03], [x, -0.36, 1.25]], 0.016, P.iron, 6); };
export { TAPS };
