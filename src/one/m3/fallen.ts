// The upper end of the stair street after mission 6 has brought the Red Door down: a hill where the theatre stood, and what ran down over the steps as far
// as the landing. It is as high as in that mission's last picture (src/one/m6/ground.ts, RUBBLE): 5.7 m where the wall was, 10.4 m behind. There it lies on
// a level terrace; here it lies on a stair, so it comes down in one slope, and he can walk up it. People dig: lamps, a work light, sheets over what they
// found. What they carried out stands on the landing (by-hand.ts, 'stair-fallen').
import { Euler, Quaternion } from 'three/webgpu';
import { turn } from '../../core/physics';
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import { block } from '../../kit/grey';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { groundAt } from './stair';

/** its height where the wall was and at its top, how far back that is, where it ends; how steep it is on the stair and on the hill (m for each metre); where its foot begins and ends */
export const HEAP = { wall: 5.7, top: 10.4, back: -8, end: -13, wide: 9.6, down: 10.4 / 13.4, up: 4.7 / 8, foot: 13.4, out: 14.6, landing: -5.1 } as const;
const W = 4.4, { wall, top, back, end, wide, down, up, foot, out, landing } = HEAP;
/** how high it is at `z`, without what lies on it */
export const heapAt = (z: number): number => (z > foot ? wall - down * foot + (landing - 0.06 - wall + down * foot) * Math.min(1, (z - foot) / (out - foot)) : z > 0 ? wall - down * z : Math.min(top, wall - up * z));

/** The way they dug through it, down to the old steps: from the landing up to the door beside the theatre, where the way to the Night Market goes. Boards hold the hill back on both
 *  sides, with a prop across every other step or so */
export const DUG = { x0: 0.85, x1: 2.95, end: 0.2 } as const;
const inDug = (x: number, z: number, off = 0): boolean => z > DUG.end - 0.5 && x > DUG.x0 - off && x < DUG.x1 + off;

const DARK: Paint = { scan: 'concrete-dark', tint: [1.1, 1.05, 1], grime: 0.9, wet: 0.7 }, OLD: Paint = { scan: 'concrete-stained', tint: [0.95, 0.84, 0.72], grime: 0.8, wet: 0.7 }, BRICK: Paint = { scan: 'tile-brown', tint: [1.1, 0.72, 0.58], grime: 0.8, wet: 0.6 }, WOOD: Paint = { scan: 'wood-planks', tint: [0.8, 0.6, 0.45], grime: 0.6, wet: 0.5 };
const PLASTER: Paint = { scan: 'plaster-pink', tint: [0.8, 0.3, 0.24], grime: 0.6, wet: 0.5 }, RED: Paint = { scan: 'wood-planks', tint: [1.5, 0.09, 0.06], wet: 0.4, grime: 0.4 }, IRON: Paint = { scan: 'metal-flaking', tint: [0.6, 0.42, 0.34], grime: 0.8, wet: 0.6 }, TIN: Paint = { scan: 'metal-sheet', tint: [0.42, 0.12, 0.09], wet: 0.8, grime: 0.8 }, SHEET: Paint = { scan: 'plain', tint: [0.4, 0.39, 0.36], wet: 0.35, grime: 0.5 };
const rough = (x: number, z: number): number => { const i = Math.floor(x * 1.1), k = Math.floor(z * 1.1); return hash2(i * 7 + 31, k * 13 + 5) * 0.42 - 0.24; };

/** `leaf` draws one leaf of the door, its hinge side at the origin's left, as it hung */
export function drawHeap(s: Shape, leaf: (s: Shape) => void): void {
  const cell = 0.8, y = (x: number, z: number): number => heapAt(z) + (z > foot || z < end + 0.1 ? 0 : rough(x, z));
  const skin = (x0: number, x1: number, z0: number, z1: number): void => {
    const n = Math.round((x1 - x0) / cell), m = Math.round((z1 - z0) / cell), X = (i: number): number => x0 + (x1 - x0) * i / n, Z = (k: number): number => z0 + (z1 - z0) * k / m;
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const a = X(i), b = X(i + 1), c = Z(k), d = Z(k + 1), q = hash2(i + 3, k + 41); s.quad([a, y(a, d), d], [b, y(b, d), d], [b, y(b, c), c], [a, y(a, c), c], q < 0.72 ? DARK : OLD, { u0: a, v0: -d }); }
  };
  skin(-W, DUG.x0, 0.3, out); skin(DUG.x1, W, 0.3, out); skin(-wide, wide, end, 0.3); dug(s);
  // its far sides, where nobody goes: down to the ground, so that it is a hill and no table
  for (const a of [-1, 1]) for (let k = 0; k < 16; k++) { const z0 = end + (0.3 - end) * k / 16, z1 = end + (0.3 - end) * (k + 1) / 16, near = a * wide, far = a * (wide + 7), q: V3[] = [[near, y(near, z1), z1], [far, -4, z1], [far, -4, z0], [near, y(near, z0), z0]]; s.quad(...((a > 0 ? q : [q[1], q[0], q[3], q[2]]) as [V3, V3, V3, V3]), DARK, { u0: z0 }); }
  s.quad([wide, top, end], [-wide, top, end], [-wide - 7, -4, end - 9], [wide + 7, -4, end - 9], DARK);
  // slabs, bricks, planks and plaster over all of it
  for (let i = 0; i < 360; i++) {
    const z = i < 210 ? 0.4 + 13.4 * hash2(i, 2) : end + 0.6 + 12.6 * hash2(i, 2), x = (2 * hash2(i, 1) - 1) * (z > 0.3 ? W - 0.3 : wide - 0.4), small = z > 9 ? 0.55 : 1, w = (0.16 + 1.05 * hash2(i, 4) ** 2) * small, h = 0.05 + 0.11 * hash2(i, 6), d = (0.14 + 0.6 * hash2(i, 7)) * small;
    if (inDug(x, z, w * 0.8)) continue;
    s.at([x, y(x, z) + 0.02, z], 360 * hash2(i, 5), () => s.box([-w, -h, -d], [w, h, d], i % 6 === 0 ? BRICK : i % 7 === 0 ? WOOD : i % 11 === 0 ? PLASTER : i % 3 ? DARK : OLD, { shift: i }), new Quaternion().setFromEuler(new Euler(0.6 + (hash2(i, 8) - 0.5) * 1.1, 0, (hash2(i, 9) - 0.5) * 1)));
  }
  // and what is between them: bricks and crumbs, thickest at its foot
  for (let i = 0; i < 520; i++) {
    const z = i < 380 ? out + 0.7 - 13.6 * hash2(i, 12) ** 1.5 : end + 0.6 + 12.6 * hash2(i, 12), x = (2 * hash2(i, 11) - 1) * (z > 0.3 ? W - 0.2 : wide - 0.4), w = 0.05 + 0.13 * hash2(i, 14) ** 2, h = 0.03 + 0.05 * hash2(i, 16), base = z > out ? landing : y(x, z);
    if (inDug(x, z, 0.05)) continue;
    s.at([x, base + h * 0.7, z], 360 * hash2(i, 15), () => s.box([-w, -h, -w * 0.6], [w, h, w * 0.6], i % 3 === 0 ? BRICK : i % 5 === 0 ? PLASTER : i % 2 ? DARK : OLD, { shift: i }), new Quaternion().setFromEuler(new Euler((hash2(i, 18) - 0.5) * 0.9, 0, (hash2(i, 19) - 0.5) * 0.9)));
  }
  // posts and beams that stick out of it, with their iron
  for (const [x, z, yaw, tip, long] of [[-3.1, 4.4, 30, 0.75, 2.4], [3.75, 6.1, -50, 1, 2.1], [0, 1.2, 10, 0.55, 2.8], [-6.4, -4, 70, 0.8, 3.2], [5.6, -6.5, -20, 0.5, 3], [-1.8, -9.5, 140, 0.7, 2.6], [3.8, 9.6, 80, 1.15, 1.5]] as const) s.at([x, heapAt(z) + 0.1, z], yaw, () => {
    s.box([-0.2, -long, -0.2], [0.2, long * 0.5, 0.2], OLD, { bevel: 0.03 }); for (const [a, b] of [[-0.12, -0.12], [0.12, -0.1], [0.1, 0.13]] as const) s.tube([[a, long * 0.5 - 0.05, b], [a * 1.4, long * 0.5 + 0.35, b * 1.2], [a * 3.2, long * 0.5 + 0.6, b * 2.6]], 0.012, IRON, 5, true);
  }, new Quaternion().setFromEuler(new Euler(tip, 0, 0.25)));
  // what one knows it by: a leaf of the red door, half the canopy with its dead bulbs, a piece of the board with its name painted out by the rain
  s.at([-1.5, heapAt(7.6) + 0.34, 7.6], 24, () => leaf(s), new Quaternion().setFromEuler(new Euler(-0.98, 0, 0.12)));
  s.at([-1.3, heapAt(2.8) + 0.5, 2.8], -18, () => { s.box([-1.6, -0.09, -1.2], [1.6, 0.09, 1.2], TIN, { bevel: 0.02 }); s.box([-1.66, -0.2, 1.14], [1.66, 0.3, 1.28], RED, { bevel: 0.02 }); for (let i = 0; i < 12; i++) if (i % 5 !== 3) s.box([-1.5 + i * 0.27 - 0.026, -0.14, 1.28], [-1.5 + i * 0.27 + 0.026, -0.09, 1.33], { scan: 'plain', tint: [0.3, 0.27, 0.22], wet: 0.8 }, { bevel: 0.01 }); }, new Quaternion().setFromEuler(new Euler(0.86, 0, -0.14)));
  s.at([-0.6, heapAt(11.6) + 0.2, 11.6], 35, () => s.box([-0.95, -0.47, -0.04], [0.95, 0.47, 0.04], RED, { bevel: 0.02 }), new Quaternion().setFromEuler(new Euler(-0.75, 0, 0.3)));
  // sheets over what they found, each with bricks on its corners
  for (const [x, z, w, d, yaw, high] of [[-3.1, 15.7, 1.7, 1.1, 8, 0.42], [3.25, 17.7, 1.5, 1.2, -12, 0.5]] as const) s.at([x, landing, z], yaw, () => {
    const n = 8, at = (i: number, k: number): V3 => { const u = i / n * 2 - 1, v = k / n * 2 - 1, r = Math.max(Math.abs(u), Math.abs(v)); return [u * w / 2, 0.012 + high * Math.min(1, (1 - r) * 2.6) * (0.72 + 0.28 * hash2(i * 3 + 1, k * 5 + Math.round(z))), v * d / 2]; };
    for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) s.quad(at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), at(i, k), SHEET); for (const [a, b] of [[-1, 1], [1, 1], [1, -1]] as const) s.box([a * w / 2 - 0.1, 0.01, b * d / 2 - 0.06], [a * w / 2 + 0.1, 0.08, b * d / 2 + 0.06], BRICK, { bevel: 0.01 });
  });
  // the light they dig by: two lamps on a post, turned up the hill; and lanterns put down on the way up
  s.at([3.55, landing, 15.3], 0, () => { for (const [a, b] of [[-0.4, 0.3], [0.4, 0.3], [0, -0.45]] as const) s.tube([[a, 0, b], [0, 1.1, 0]], 0.02, IRON, 6, true); s.tube([[0, 1, 0], [0, 2.5, 0]], 0.026, IRON, 6, true); for (const a of [-0.24, 0.24]) { s.box([a - 0.17, 2.4, -0.12], [a + 0.17, 2.64, 0.08], IRON, { bevel: 0.02 }); s.box([a - 0.14, 2.43, -0.135], [a + 0.14, 2.61, -0.118], { scan: 'plain', tint: [1, 0.93, 0.78], glow: 1 }); } });
  s.lamp({ at: [3.1, landing + 2.6, 14.5], colour: [1, 0.88, 0.68], power: 58, reach: 15, kind: 'lamp' }); s.lamp({ at: [0, heapAt(2) + 3.4, 2.2], colour: [1, 0.72, 0.46], power: 30, reach: 13, kind: 'lamp' }); s.lamp({ at: [0, top + 3.2, -6], colour: [0.42, 0.56, 1], power: 60, reach: 15, kind: 'lamp' });
  for (const [x, z] of LANTERNS) s.lamp({ at: [x, heapAt(z) + 0.75, z], colour: [1, 0.6, 0.3], power: 13, reach: 6, kind: 'lamp' });
}
const LIT: Paint = { scan: 'plain', tint: [1, 0.86, 0.62], glow: 1 };
/** its boards, posts and props, the wall at its end with the door in it, and four lamps on a wire */
function dug(s: Shape): void {
  const { x0, x1, end: back } = DUG, mid = (x0 + x1) / 2, N = Math.round((out - back) / 0.24);
  for (const [x, a] of [[x0, -1], [x1, 1]] as const) {
    for (let i = 0; i < N; i++) { const z = back + (out - back) * i / N, low = groundAt(z + 0.24), high = Math.max(low + 0.35, heapAt(z) + 0.12 + 0.22 * hash2(i, a + 60)); s.box([x + a * 0.02 - 0.03, low - 0.1, z + 0.005], [x + a * (0.02 + 0.02 * hash2(i, a + 61)) + 0.03, high, z + 0.235], i % 5 === 1 ? OLD : WOOD, { shift: i }); }
    for (let z = back + 0.5; z < out - 1; z += 1.7) { const low = groundAt(z + 0.1); s.box([x - a * 0.1 - 0.05, low - 0.1, z], [x - a * 0.1 + 0.05, heapAt(z) + 0.3, z + 0.11], WOOD, { bevel: 0.012 }); }
    // (two long planks along each side, behind the posts)
    for (const up of [0.7, 1.75]) for (let z = back; z < out - 1.2; z += 1.7) { const h = groundAt(z + 1.7) + up; if (h + 0.2 < heapAt(z + 1.7)) s.box([x - a * 0.045 - 0.02, h, z], [x - a * 0.045 + 0.02, h + 0.2, z + 1.69], WOOD, { shift: up }); }
  }
  for (let z = back + 0.5, i = 0; z < out - 1; z += 1.7, i++) { const low = groundAt(z + 0.1); for (const up of [2.45, 4.1]) if (low + up < heapAt(z) + 0.1) s.box([x0 + 0.05, low + up, z], [x1 - 0.05, low + up + 0.12, z + 0.11], WOOD, { bevel: 0.012, shift: i }); }
  // the end: planks up to the hill's top, and the door
  for (let i = 0; i < 9; i++) { const x = x0 + (x1 - x0) * i / 9, over = x + 0.23 > 1.4 && x < 2.4; s.box([x + 0.005, over ? 2.2 : -0.05, back - 0.04], [x + (x1 - x0) / 9 - 0.005, wall + 0.15 + 0.25 * hash2(i, 77), back + 0.02], i % 4 === 2 ? OLD : WOOD, { shift: i }); }
  for (const x of [1.36, 2.44]) s.box([x - 0.06, -0.05, back - 0.02], [x + 0.06, 2.2, back + 0.1], DARK, { bevel: 0.01 }); s.box([1.3, 2.14, back - 0.02], [2.5, 2.27, back + 0.1], DARK, { bevel: 0.01 });
  s.box([1.42, 0, back - 0.05], [2.38, 2.14, back], RED); s.box([1.5, 1.2, back], [2.3, 1.95, back + 0.012], { scan: 'plain', tint: [1, 0.72, 0.42], glow: 0.7 }); for (const x of [1.76, 2.02]) s.box([x, 1.2, back + 0.01], [x + 0.03, 1.95, back + 0.025], RED); s.tube([[2.28, 0.95, back + 0.02], [2.28, 1.1, back + 0.07]], 0.014, IRON, 6);
  // the light they left on for whoever has to pass
  for (const z of [1.2, 4.6, 8, 11.4]) { const y0 = groundAt(z) + 2.5; s.tube([[mid, y0 + 0.02, z], [mid, y0 - 0.16, z]], 0.008, IRON, 4); s.box([mid - 0.05, y0 - 0.3, z - 0.05], [mid + 0.05, y0 - 0.16, z + 0.05], LIT, { bevel: 0.03 }); s.lamp({ at: [mid, y0 - 0.36, z], colour: [1, 0.74, 0.46], /* (the one before the door shows that it is one) */ power: z < 2 ? 46 : 18, reach: 6, kind: 'lamp' }); }
  // planks over what still lies on the landing before it
  for (let i = 0; i < 4; i++) s.box([x0 + 0.1 + i * 0.49, landing - 0.02, out - 0.9], [x0 + 0.1 + i * 0.49 + 0.44, landing + 0.045, out + 1.3 + 0.2 * hash2(i, 79)], WOOD, { bevel: 0.01, shift: i });
}
/** where lanterns stand on it; the lanterns themselves are of the catalogue */
export const LANTERNS: readonly (readonly [number, number])[] = [[-2.3, 14.9], [0.4, 14.9], [-3.5, 10.4], [0.2, 6.2], [3.6, 1.8], [-2.6, -1.5], [1.2, -8.6]];

/** a slope for his feet, from `x0` to `x1`, from `z0`, `y0` down to `z1`, `y1` */
function slope(x0: number, x1: number, z0: number, y0: number, z1: number, y1: number): Solid {
  const a = Math.atan2(y0 - y1, z1 - z0), thick = 1.6; return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 - Math.cos(a) * thick, z: (z0 + z1) / 2 - Math.sin(a) * thick, hx: (x1 - x0) / 2, hy: thick, hz: Math.hypot(z1 - z0, y0 - y1) / 2, rot: turn('x', a), tone: 'floor' };
}
/** what holds the hill back on both sides of the way through it, metre by metre, and its end */
const boards = (): Solid[] => [...Array.from({ length: Math.floor(foot - DUG.end) }, (_, i) => DUG.end + i).flatMap((z) => [[DUG.x0 - 0.5, DUG.x0], [DUG.x1, DUG.x1 + 0.5]].map(([a, b]) => block(a!, b!, groundAt(z + 1) - 0.5, Math.max(heapAt(z + 1) - 0.02, groundAt(z + 1)), z, z + 1))), block(DUG.x0 - 0.5, DUG.x1 + 0.5, -0.5, wall - 0.05, DUG.end - 0.6, DUG.end)];
/** the hill as his feet meet it. Behind and beside it stands air that nobody walks through */
export const heapSolids = (): Solid[] => [
  ...([[-W, DUG.x0], [DUG.x1, W]] as const).flatMap(([a, b]) => [slope(a, b, 0, wall, foot, wall - down * foot), slope(a, b, foot, wall - down * foot, out, landing)]), slope(-wide, wide, back, top, 0.3, wall - up * 0.3), block(-wide, wide, 8, top, end, back, 'floor'), ...boards(),
  block(-wide - 1, -wide, 0, 30, end - 1, 0.3, 'pass'), block(wide, wide + 1, 0, 30, end - 1, 0.3, 'pass'), block(-wide - 1, wide + 1, 0, 30, end - 1, end, 'pass'),
];
