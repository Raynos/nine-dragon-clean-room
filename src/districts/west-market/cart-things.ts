// What Everything on the Cart (event.ts) brings into the street: the cart, a family's whole home in twelve pieces, their bed that stands in the road, and
// what stays at their house afterwards. Each is drawn round its own foot, the cart with its front to +z, what hangs on the house with the street at +z.
import { hash2 } from '../../core/rng';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { P } from '../../look/hall/paints';
import { dice } from '../../look/stand/street';
import { looksOf, seedOf, sizeOf } from '../../look/things/all';
import { dyed, plain, type RGB } from '../../look/things/make';
import { birdCage } from '../../look/things/market';
import { stool } from '../../zone/stories/things';

const OLD: Paint = { ...P.planks, tint: [0.95, 0.72, 0.5], grime: 0.55 }, IRON: Paint = { ...P.iron, tint: [0.5, 0.46, 0.42] };
/** the deck's height, and the axle's */
export const DECK = 0.66, AXLE = 0.44;
/** one of the city's shared pieces of furniture, by its name */
const shared = (kind: string, name: string, seed: number) => (s: Shape): void => { const l = looksOf(kind).find((x) => x.name === name); if (!l) throw new Error(`nobody draws a ${name}`); l.draw(s, dice(seed + seedOf(name)), sizeOf(l)); };

/** deck, shafts and leg; the wheels turn by themselves */
export function frame(s: Shape): void {
  for (let i = 0; i < 6; i++) { const x = -0.5 + i * 0.17; s.box([x, DECK - 0.05, -1.02 + hash2(i, 1) * 0.03], [x + 0.155, DECK, 1.08 - hash2(i, 2) * 0.05], { ...OLD, tint: OLD.tint!.map((v) => v * (0.8 + hash2(i, 3) * 0.4)) as unknown as V3 }, { bevel: 0.006 }); }
  for (const x of [-0.42, 0.42]) { s.box([x - 0.035, DECK - 0.13, -1.05], [x + 0.035, DECK - 0.05, 1.05], P.wood, { bevel: 0.008 }); s.tube([[x, DECK - 0.09, -0.9], [x, DECK - 0.02, -1.12], [x * 0.94, 0.95, -1.36], [x * 0.92, 0.99, -1.5]], 0.026, P.wood, 8, true); s.tube([[x, DECK - 0.1, -0.78], [x, 0.03, -0.86]], 0.024, P.wood, 6); s.box([x - 0.05, AXLE - 0.05, -0.05], [x + 0.05, DECK - 0.13, 0.05], IRON); }
  s.tube([[-0.4, 0.97, -1.44], [0.4, 0.97, -1.44]], 0.021, P.wood, 8, true); s.tube([[-0.64, AXLE, 0], [0.64, AXLE, 0]], 0.022, IRON, 8, true); for (const z of [-0.95, 0.98]) s.box([-0.52, DECK, z], [0.52, DECK + 0.07, z + 0.04], P.wood, { bevel: 0.006 });
}
/** both, round their axle */
export function wheels(s: Shape): void {
  for (const x of [-0.6, 0.6]) {
    const ring = (r: number, q: number): V3[] => Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return [x + q, Math.cos(a) * r, Math.sin(a) * r]; });
    s.tube(ring(AXLE - 0.045, 0), 0.032, P.wood, 7); s.tube(ring(AXLE - 0.012, 0), 0.014, IRON, 6); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; s.tube([[x, Math.cos(a) * 0.06, Math.sin(a) * 0.06], [x, Math.cos(a) * (AXLE - 0.05), Math.sin(a) * (AXLE - 0.05)]], 0.013, P.wood, 5); } s.tube([[x - 0.07, 0, 0], [x + 0.07, 0, 0]], 0.065, P.wood, 10, true);
  }
}
const rolled = (s: Shape): void => { // a mattress with blue stripes, in its rope
  const tick: Paint = dyed([0.5, 0.47, 0.4], { grime: 0.3 }), blue: Paint = dyed([0.1, 0.17, 0.3], { grime: 0.3 }); for (let i = 0; i < 9; i++) s.tube([[-0.45 + i * 0.1, 0.21, 0], [-0.35 + i * 0.1, 0.21, 0]], 0.205 - (i % 2) * 0.004, i % 2 ? blue : tick, 14, i === 0 || i === 8); for (const x of [-0.25, 0.25]) s.tube(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [x, 0.21 + Math.cos(a) * 0.217, Math.sin(a) * 0.217] as V3; }), 0.011, { ...P.cloth, tint: [0.42, 0.32, 0.18] }, 5);
};
const bundle = (tint: RGB) => (s: Shape): void => { const cloth = dyed(tint, { grime: 0.2 }); s.box([-0.27, 0, -0.22], [0.27, 0.3, 0.22], cloth, { bevel: 0.1 }); for (const k of [-1, 1]) s.box([k * 0.09 - 0.06, 0.27, -0.035], [k * 0.09 + 0.06, 0.38, 0.035], cloth, { bevel: 0.03 }); };
const picture = (s: Shape): void => { s.box([-0.2, 0, -0.02], [0.2, 0.52, 0.005], P.red, { bevel: 0.008 }); s.box([-0.165, 0.035, 0.004], [0.165, 0.485, 0.009], plain([0.52, 0.47, 0.36])); s.box([-0.07, 0.24, 0.008], [0.07, 0.4, 0.012], plain([0.16, 0.13, 0.11])); s.box([-0.12, 0.07, 0.008], [0.12, 0.24, 0.012], plain([0.1, 0.12, 0.16])); };
/** The home, the heaviest first and what lies on top last: that is the order it comes off in, from the end. Where each stands on the cart, and its turn (degrees) */
export const HOME: readonly { draw(s: Shape): void; at: V3; turn: number; /** m, how high it lies when it has fallen over */ low: number }[] = [
  { draw: shared('wardrobe', 'wardrobe with a mirror', 3), at: [0, DECK, 0.7], turn: 0, low: 0.28 }, { draw: shared('boxes', 'tea chests', 5), at: [0, DECK, 0.12], turn: 3, low: 0.2 },
  { draw: shared('sacks', 'laundry bags', 2), at: [0.02, DECK, -0.52], turn: -4, low: 0.05 }, { draw: rolled, at: [0, DECK + 0.9, 0.16], turn: 2, low: 0.02 },
  { draw: stool, at: [-0.24, DECK + 1.9, 0.68], turn: 14, low: 0.15 }, { draw: shared('fan', 'standing fan', 4), at: [0.36, DECK, -0.86], turn: 200, low: 0.12 },
  { draw: shared('bucket', 'zinc pail', 6), at: [-0.3, DECK + 0.74, -0.5], turn: 0, low: 0.14 }, { draw: bundle([0.32, 0.05, 0.05]), at: [0.2, DECK + 0.76, -0.42], turn: 20, low: 0 },
  { draw: shared('plant', 'money tree in a paint tin', 9), at: [-0.36, DECK, -0.84], turn: 0, low: 0.1 }, { draw: picture, at: [0.33, DECK + 0.1, 1.06], turn: 6, low: 0.02 },
  { draw: bundle([0.06, 0.15, 0.2]), at: [0.2, DECK + 1.9, 0.68], turn: -12, low: 0 }, { draw: bundle([0.42, 0.26, 0.07]), at: [-0.04, DECK + 1.31, 0.14], turn: 8, low: 0 },
];
/** it stands in the road, made: nobody has slept in it since this morning */
export const bed = shared('bed', 'iron bed', 7);
export const cage = (s: Shape): void => { birdCage(s, { seed: 4, bird: 'yellow' }); };
/** Their window up there: a small bay with the light on, the end of a bed in it. Its floor is at 0 */
export function bay(s: Shape): void {
  const wood: Paint = { ...P.wood, tint: [0.95, 0.72, 0.5] }, W = 0.95, D = 0.72, H = 2.05; s.box([-W, -0.12, 0], [W, 0, D], wood, { bevel: 0.012 }); s.box([-W - 0.08, H, 0], [W + 0.08, H + 0.09, D + 0.14], P.roof, { bevel: 0.012 }); s.box([-W, 0, D - 0.07], [W, 0.62, D], { ...P.planks, tint: [0.36, 0.72, 0.62] }, { bevel: 0.008 }); s.box([-W - 0.02, 0.62, D - 0.1], [W + 0.02, 0.67, D + 0.05], wood, { bevel: 0.008 });
  for (const x of [-1, 1]) { s.box([x * W - 0.04, 0, D - 0.08], [x * W + 0.04, H, D], wood, { bevel: 0.006 }); s.box([x * W - 0.02, 0, 0], [x * W + 0.02, 0.62, D - 0.08], { ...P.planks, tint: [0.36, 0.72, 0.62] }); s.tube([[x * W * 0.86, -0.1, D - 0.1], [x * W * 0.86, -0.6, 0.02]], 0.03, IRON, 6); }
  s.quad([-W, 0, 0.02], [W, 0, 0.02], [W, H, 0.02], [-W, H, 0.02], { scan: 'plain', tint: [1, 0.62, 0.3], glow: 0.75 }, { normal: [0, 0, 1] });
  for (let i = 0; i <= 5; i++) s.tube([[0.12 + i * 0.13, 0, 0.12], [0.12 + i * 0.13, 1.02 - Math.abs(i - 2.5) * 0.035, 0.12]], i % 5 ? 0.008 : 0.017, IRON, 6); s.tube([[0.12, 0.94, 0.12], [0.44, 1.04, 0.12], [0.77, 0.94, 0.12]], 0.017, IRON, 7); // the head of their bed
  s.tube([[-0.5, H, 0.34], [-0.5, H - 0.3, 0.34]], 0.006, IRON, 4); s.tube([[-0.5, H - 0.42, 0.34], [-0.5, H - 0.3, 0.34]], 0.1, { ...P.red, glow: 0.4 }, 12, true);
}
/** over their door; `lit`: somebody is at home */
export const doorLamp = (lit: boolean) => (s: Shape): void => { s.tube([[0, 0.24, 0], [0, 0.3, 0.12], [0, 0.22, 0.24]], 0.012, IRON, 6); s.tube([[0, 0.12, 0.24], [0, 0.23, 0.24]], 0.12, { scan: 'metal-green', tint: [0.9, 1.1, 0.95], grime: 0.4 }, 14, true); s.tube([[0, 0.03, 0.24], [0, 0.13, 0.24]], 0.055, lit ? { scan: 'plain', tint: [1, 0.8, 0.46], glow: 1 } : plain([0.2, 0.19, 0.16], { wet: 0.6 }), 12, true); };
/** boards over a window of theirs, nailed by somebody in a hurry, and the number they have for it */
export function boards(s: Shape): void {
  for (let i = 0; i < 5; i++) { const y = 0.12 + i * 0.3, lean = (hash2(i, 5) - 0.5) * 0.16; s.quad([-0.78, y - lean, 0.06], [0.78, y + lean, 0.06], [0.78, y + lean + 0.22, 0.06], [-0.78, y - lean + 0.22, 0.06], { ...OLD, tint: [0.85 + hash2(i, 6) * 0.4, 0.68, 0.5] }, { normal: [0, 0, 1] }); for (const x of [-0.7, 0.7]) s.box([x - 0.012, y + 0.1 + (x > 0 ? lean : -lean), 0.06], [x + 0.012, y + 0.124 + (x > 0 ? lean : -lean), 0.07], IRON); }
}
/** three figures in chalk, 0.3 m high */
export function number(s: Shape): void {
  const chalk: Paint = { scan: 'plain', tint: [0.6, 0.59, 0.55], wet: 0 }, stroke = (x: number, line: readonly (readonly [number, number])[]): void => { s.tube(line.map(([u, v]) => [x + u * 0.17, v * 0.3, 0.012] as V3), 0.0095, chalk, 4); };
  stroke(-0.3, [[0.7, 0], [0.7, 1], [0, 0.35], [1, 0.36]]); stroke(-0.06, [[0.1, 0.95], [0.8, 1], [0.95, 0.78], [0.45, 0.55], [0.95, 0.32], [0.75, 0.02], [0.05, 0.08]]); stroke(0.18, [[0.1, 1], [0.95, 0.98], [0.4, 0]]);
}
