// Captain Yip's doors in the wooden wall, between the supper hall and the wheels: two red leaves with a bar across them. Shut they are a wall; open they stand along
// the way in, on the hall's side. How far they are open says RUNS.open (first-station-wheels/runs.ts).
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import { P } from '../../look/hall/paints';
import { Shape } from '../../look/parts/shape';
import { RUNS } from '../first-station-wheels/runs';
import { DOORS, FLOOR as F } from './where';

const { x, half } = DOORS, Z = -58.95, WIDE = half - 0.015, HIGH = 3.34, /** rad: they stand a little past the square */ OPEN = 1.66;
/** a leaf round its hinge; `side` -1: the western one, that reaches to +x */
function leaf(side: 1 | -1): Shape {
  const s = new Shape(), a = side < 0 ? 0 : -WIDE, b = side < 0 ? WIDE : 0, grip = side < 0 ? b - 0.2 : a + 0.2;
  s.box([a, 0.02, -0.07], [b, HIGH, 0.07], P.red, { bevel: 0.02 }); for (const e of [-1, 1]) { for (const y of [0.5, 2.6]) s.box([a + 0.08, y, e > 0 ? 0.07 : -0.12], [b - 0.08, y + 0.2, e > 0 ? 0.12 : -0.07], P.wood, { bevel: 0.015 }); s.box([grip - 0.05, 1, e > 0 ? 0.07 : -0.15], [grip + 0.05, 1.35, e > 0 ? 0.15 : -0.07], P.brass, { bevel: 0.02 }); }
  return s;
}
const bar = (): Shape => { const s = new Shape(); s.box([-1.5, 1.65, 0.12], [1.5, 1.82, 0.26], P.wood, { bevel: 0.02 }); return s; };
export const doors = (): { shape: Shape; at: (t: number, m: THREE.Matrix4) => void }[] => [
  ...([-1, 1] as const).map((side) => ({ shape: leaf(side), at: (_: number, m: THREE.Matrix4): void => { m.makeRotationY(side * RUNS.open * OPEN); m.setPosition(x + side * half, F, Z); } })),
  // (the bar lies on the hall's side, and against the wall once it is off)
  { shape: bar(), at: (_, m) => { if (RUNS.open > 0) { m.makeRotationZ(1.45); m.setPosition(x + half + 2.1, F + 1.5, Z + 0.62); } else m.makeTranslation(x, F, Z); } },
];
/** what stops him while they are shut */
export function shuts({ fight: { phys } }: Game): Extra {
  const body = phys.platform([{ x: 0, y: 0, z: 0, hx: half, hy: 1.7, hz: 0.15 }]); let there: boolean | null = null;
  const lies = (): void => { const now = RUNS.open < 0.5; if (now !== there) { there = now; phys.movePlatform(body, x, now ? F + 1.7 : -900, Z); } }; lies();
  return { tick: lies, stop() { phys.removeBody(body); } };
}
