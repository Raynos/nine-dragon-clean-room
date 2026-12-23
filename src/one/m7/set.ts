// What the street has put up before the hill by the evening (mission 7, "8. The frame"): Kang's red door in its frame, with no wall on either side, and behind it the crew's
// table under the theatre's curtain. One could walk round it. In the hill's own frame (gap.ts).
import type { Matrix4 } from 'three/webgpu';
import type { Solid } from '../../core/place';
import { block } from '../../kit/grey';
import type { Paint, Shape as Drawn, V3 } from '../../look/parts/shape';
import { Shape } from '../../look/parts/shape';

export const FRAME = { x: 0, z: 22.4, half: 0.8, high: 2.24 } as const;
export const TABLE = { x: 0, z: 19.4, hx: 1.15, hz: 0.45, high: 0.76 } as const;
/** how far the door is open: 0 shut, 1 wide; and as it was a tick ago */
export const leaf = { open: 0, was: 0 };
const RED: Paint = { scan: 'metal-flaking', tint: [1.5, 0.2, 0.13], grime: 0.4 }, BRASS: Paint = { scan: 'plain', tint: [0.72, 0.5, 0.2], metal: 1 }, WOOD: Paint = { scan: 'wood-planks', tint: [0.72, 0.5, 0.34], grime: 0.5 }, POLE: Paint = { scan: 'metal-flaking', tint: [0.6, 0.55, 0.48], grime: 0.6 }, CLOTH: Paint = { scan: 'plain', tint: [0.42, 0.05, 0.05] }, STEEL: Paint = { scan: 'metal-sheet', tint: [0.7, 0.72, 0.74] }, PAPER: Paint = { scan: 'plain', tint: [0.86, 0.8, 0.64] }, LIT: Paint = { scan: 'plain', tint: [1, 0.78, 0.46], glow: 1 };
const { x: X, z: Z, half: W, high: H } = FRAME, T = TABLE;
/** the frame's two posts and the table. The leaf is the beat's (frame.ts): it is only in the way while it is shut */
export const STANDS: readonly Solid[] = [block(X - W - 0.1, X - W + 0.02, 0, H, Z - 0.14, Z + 0.14), block(X + W - 0.02, X + W + 0.1, 0, H, Z - 0.14, Z + 0.14), block(T.x - T.hx, T.x + T.hx, 0, T.high, T.z - T.hz, T.z + T.hz)];
export const SHUT: Solid = block(X - W, X + W, 0, H, Z - 0.05, Z + 0.05);

/** draws it into `s`; what comes back is the leaf, which turns on its hinge */
export function frameUp(s: Drawn): { shape: Drawn; at: (time: number, m: Matrix4) => void }[] {
  s.box([X - W, 0, Z - 0.22], [X + W, 0.035, Z + 0.22], BRASS); for (const e of [-1, 1]) { s.box([X + e * (W + 0.04) - 0.06, 0, Z - 0.14], [X + e * (W + 0.04) + 0.06, H, Z + 0.14], RED); s.tube([[X + e * (W + 0.04), H - 0.3, Z - 0.1], [X + e * (W + 0.5), 0, Z - 1.1]], 0.03, WOOD, 6); } s.box([X - W - 0.1, H, Z - 0.14], [X + W + 0.1, H + 0.14, Z + 0.14], RED);
  s.tube([[X, H + 0.3, Z + 0.2], [X, H + 0.14, Z + 0.2]], 0.015, POLE, 5); s.tube([[X, H + 0.16, Z + 0.24], [X, H + 0.42, Z + 0.24]], 0.12, LIT, 12, true); s.lamp({ at: [X, H + 0.1, Z + 0.7], colour: [1, 0.6, 0.34], power: 34, reach: 8, kind: 'lamp' });
  // the table: a door on two trestles, with the bar, the page, the slip and the drone on it; crates to sit on
  s.box([T.x - T.hx, T.high - 0.05, T.z - T.hz], [T.x + T.hx, T.high, T.z + T.hz], WOOD); for (const e of [-0.8, 0.8]) for (const z of [-0.34, 0.34]) s.tube([[T.x + e, T.high - 0.05, T.z + z * 0.4], [T.x + e, 0, T.z + z]], 0.025, WOOD, 5);
  s.tube([[T.x - 0.8, T.high + 0.02, T.z + 0.24], [T.x - 0.1, T.high + 0.02, T.z + 0.3]], 0.016, STEEL, 8, true); s.box([T.x + 0.08, T.high, T.z + 0.06], [T.x + 0.3, T.high + 0.004, T.z + 0.36], PAPER); s.box([T.x + 0.42, T.high, T.z + 0.2], [T.x + 0.5, T.high + 0.003, T.z + 0.34], PAPER);
  s.box([T.x - 0.62, T.high + 0.03, T.z - 0.2], [T.x - 0.34, T.high + 0.12, T.z + 0.04], STEEL, { bevel: 0.03 }); for (const a of [0.8, 2.3, 3.9, 5.4]) { const x = T.x - 0.48 + 0.26 * Math.cos(a), z = T.z - 0.08 + 0.26 * Math.sin(a); s.tube([[T.x - 0.48, T.high + 0.08, T.z - 0.08], [x, T.high + 0.09, z]], 0.012, STEEL, 5); s.tube([[x, T.high + 0.09, z], [x, T.high + 0.12, z]], 0.07, STEEL, 12, true); }
  s.tube([[T.x + 0.8, T.high, T.z - 0.1], [T.x + 0.8, T.high + 0.24, T.z - 0.1]], 0.08, LIT, 12, true); s.lamp({ at: [T.x + 0.7, T.high + 0.75, T.z + 0.1], colour: [1, 0.72, 0.42], power: 22, reach: 6, kind: 'lamp' });
  // the curtain over it, tied to four poles, hanging through in the middle
  const cx = 2.1, z0 = T.z - 1.5, z1 = T.z + 1.35, N = 8, at = (i: number, j: number): V3 => { const u = (i / N) * 2 - 1, v = (j / N) * 2 - 1; return [T.x + u * cx, 2.72 - 0.34 * (1 - u * u) * (1 - v * v * 0.6) - 0.12 * (v + 1), ((z0 + z1) / 2) + (v * (z1 - z0)) / 2]; };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = at(i, j + 1), b = at(i + 1, j + 1), c = at(i + 1, j), d = at(i, j); s.quad(a, b, c, d, CLOTH); s.quad(d, c, b, a, CLOTH); }
  for (const x of [-cx, cx]) for (const z of [z0, z1]) s.tube([[T.x + x, 0, z], [T.x + x, 2.85, z]], 0.03, POLE, 6);
  const d = new Shape(); d.box([0, 0.04, -0.05], [2 * W, H - 0.02, 0.05], RED, { bevel: 0.01 }); for (const f of [-1, 1]) for (const [a, b] of [[0.18, 0.94], [1.14, 2.04]] as const) for (const x of [0.14, 0.86]) d.box([x, a, f > 0 ? 0.04 : -0.075], [x + 0.6, b, f > 0 ? 0.075 : -0.04], RED, { bevel: 0.012 }); d.box([1.42, 1.02, 0.05], [1.5, 1.09, 0.13], BRASS); d.box([1.42, 1.02, -0.13], [1.5, 1.09, -0.05], BRASS);
  return [{ shape: d, at(between, m) { m.makeRotationY((leaf.was + (leaf.open - leaf.was) * between) * 1.75); m.setPosition(X - W, 0, Z); } }];
}
