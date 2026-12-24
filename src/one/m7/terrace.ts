// What mission 7 brings on to Red Door's terrace: the crates and the plank over its rail, from which he jumps on to the lift, and the post of the street's screen.
import { type BoxCol, turn } from '../../core/physics';
import { block } from '../../kit/grey';
import type { Paint, Shape } from '../../look/parts/shape';
import { SCREEN } from './call';
import { HEAP, PLANK } from './where';

const WOOD: Paint = { scan: 'wood-planks', tint: [0.8, 0.62, 0.46], grime: 0.6 }, CRATE: Paint = { scan: 'wood-planks', tint: [0.62, 0.42, 0.28], grime: 0.6 }, IRON: Paint = { scan: 'metal-flaking', tint: [0.6, 0.55, 0.48], grime: 0.6 };
const { x: X, half: W, z0: A, z1: B, z2: C, high: H } = PLANK, N = 4, DEEP = (B - A) / N;
/** four steps of crates, and the plank from the top one over the rail (the heap's metres) */
export function drawPlank(s: Shape): void {
  for (let i = 0; i < N; i++) { const z = A + i * DEEP, y = ((i + 1) * H) / N; s.box([X - W, 0, z], [X + W, y - 0.03, z + DEEP + 0.02], CRATE, { shift: i, bevel: 0.015 }); s.box([X - W - 0.03, y - 0.04, z - 0.03], [X + W + 0.03, y, z + DEEP], WOOD, { shift: i }); }
  for (const e of [-1, 0, 1]) s.box([X + e * 0.33 - 0.155, H - 0.07, B - 0.25], [X + e * 0.33 + 0.155, H, C + 0.06 * e], WOOD, { shift: e + 2, bevel: 0.008 }); for (const z of [B + 0.1, C - 0.35]) s.box([X - W, H - 0.13, z - 0.06], [X + W, H - 0.07, z + 0.06], CRATE);
}
export const plankSolids = (): BoxCol[] => [...Array.from({ length: N }, (_, i) => block(X - W, X + W, 0, ((i + 1) * H) / N, A + i * DEEP, A + (i + 1) * DEEP)), block(X - W, X + W, H - 0.13, H, B - 0.05, C)].map(({ x, y, z, hx, hy, hz }) => ({ ...HEAP.to(x, y, z), hx, hy, hz, rot: turn('y', HEAP.out) }));
/** the screen's post (the line's metres) */
export function drawPost(s: Shape): void { const { x, y, z } = SCREEN; s.box([x - 0.05, 0, z - 0.2], [x + 0.05, y + 0.7, z - 0.1], IRON); for (const a of [-0.6, 0.6]) s.tube([[x + a, 0.02, z - 0.55], [x, 1.5, z - 0.15]], 0.025, IRON, 5); s.box([x - 0.9, y - 0.06, z - 0.14], [x + 0.9, y + 0.06, z - 0.08], IRON); }
