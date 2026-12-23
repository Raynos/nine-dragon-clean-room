// The rope chandler's shop, the one trade every house of The Well needs: a plank counter with coils and hooks on it, hanks of rope on a bar behind him, blocks
// and hooks over the counter. Drawn round the middle of the opening's foot, front to +z, with real floor behind the counter (`stand`, house.ts).
import { hash2 } from '../../core/rng';
import { ROOMS } from '../../look/parts/panes';
import { WARM } from '../../look/parts/parts';
import type { Shape, V3 } from '../../look/parts/shape';
import { P, type Paint } from '../../look/hall/paints';

const HEMP: readonly Paint[] = ([[0.4, 0.27, 0.14], [0.3, 0.2, 0.11], [0.09, 0.15, 0.23], [0.32, 0.08, 0.05], [0.46, 0.36, 0.21]] as const).map((tint) => ({ ...P.cloth, tint }));
/** one turn of a coil that lies flat */
function turn(s: Shape, [x, y, z]: V3, r: number, thick: number, paint: Paint): void { s.tube(Array.from({ length: 15 }, (_, i): V3 => { const a = (i / 14) * Math.PI * 2; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; }), thick, paint, 5); }
/** a hank on a peg: five strands that hang from one point, wide at the bottom, tied round a hand's width under the peg */
function hank(s: Shape, [x, y, z]: V3, long: number, paint: Paint, tie: Paint): void {
  for (let k = 0; k < 5; k++) { const w = 0.03 + k * 0.017, deep = long - k * 0.022, out = (k % 2) * 0.03; s.tube([[x, y, z], [x - w * 0.55, y - deep * 0.2, z + out], [x - w * 0.6, y - deep * 0.34, z + out], [x - w * 1.1, y - deep * 0.75, z + out], [x - w * 0.7, y - deep * 0.95, z + out], [x, y - deep, z + out], [x + w * 0.7, y - deep * 0.95, z + out], [x + w * 1.1, y - deep * 0.75, z + out], [x + w * 0.6, y - deep * 0.34, z + out], [x + w * 0.55, y - deep * 0.2, z + out], [x, y, z]], 0.013, paint, 4); }
  s.tube([[x, y - long * 0.24, z + 0.015], [x, y - long * 0.33, z + 0.015]], 0.062, tie, 8, true);
}
export function chandler(s: Shape, { wide, high, stand }: { wide: number; high: number; stand: number }): void {
  const w = wide / 2, back = -0.52 - stand, r = w - 0.85, wood: Paint = { ...P.wood, tint: [0.62, 0.46, 0.34] };
  s.quad([-w, 0.01, 0.02], [w, 0.01, 0.02], [w, 0.01, back], [-w, 0.01, back], P.planks); s.pane({ at: [-w, 0, back], wide, tall: high, room: ROOMS.repairs, lit: 0.7 });
  for (const x of [-w, w - 0.09]) s.box([x, 0, -0.14], [x + 0.09, high, 0.02], wood, { bevel: 0.012, skip: 'y' }); s.box([-w, high - 0.16, -0.14], [w, high, 0.02], wood, { bevel: 0.012 });
  // the counter of old deck planks, a way in at its right end
  for (let k = 0; k < 5; k++) s.box([-w + 0.09, 0.02 + k * 0.18, -0.42], [r, 0.19 + k * 0.18, 0.05 - (k % 2) * 0.012], { ...P.planks, tint: k % 3 === 1 ? [0.62, 0.9, 0.82] : [0.95, 0.76, 0.58] }, { skip: 'z' }); s.box([-w + 0.05, 0.92, -0.52], [r + 0.05, 0.97, 0.12], wood, { bevel: 0.014 });
  // on it: three coils of different rope, one with its end over the edge; and a tray of hooks
  for (const [i, x] of [-1.75, -1.2, 0.95].entries()) for (let k = 0; k < 4 - i; k++) turn(s, [x, 1 + k * 0.05, -0.2], 0.17 - k * 0.008, 0.028, HEMP[[0, 4, 3][i]!]!);
  s.tube([[-1.03, 1, -0.2], [-0.98, 0.99, 0.08], [-0.97, 0.9, 0.14], [-0.99, 0.62, 0.13]], 0.024, HEMP[4]!, 5);
  s.box([-0.3, 0.97, -0.38], [0.35, 1, -0.06], P.iron); for (let k = 0; k < 5; k++) { const x = -0.22 + k * 0.12; s.tube([[x, 1.02, -0.32], [x, 1.02, -0.17], [x + 0.03, 1.02, -0.12], [x + 0.06, 1.02, -0.17]], 0.012, k % 2 ? P.brass : P.iron, 5); }
  // over it, on the beam: blocks and hooks, higher than his hat
  for (let k = 0; k < 6; k++) { const x = -w + 0.5 + k * ((wide - 1) / 5), y = high - 0.2; s.tube([[x, y, -0.06], [x, y - 0.16, -0.06]], 0.008, P.black, 4); if (k % 2) s.tube([[x - 0.035, y - 0.23, -0.06], [x + 0.035, y - 0.23, -0.06]], 0.075, P.wood, 10, true); else s.tube([[x, y - 0.14, -0.06], [x, y - 0.25, -0.06], [x + 0.045, y - 0.3, -0.06], [x + 0.09, y - 0.24, -0.06]], 0.014, P.iron, 5); }
  // behind him a bar with hanks
  s.tube([[-w + 0.06, 2.12, back + 0.3], [w - 0.06, 2.12, back + 0.3]], 0.025, P.iron, 6); for (let k = 0; k < 11; k++) hank(s, [-w + 0.3 + k * ((wide - 0.6) / 10), 2.12, back + 0.32], 0.62 + hash2(k, 5) * 0.34, HEMP[[0, 1, 4, 2, 0, 3, 1, 0, 4, 2, 1][k]!]!, HEMP[k % 3 ? 3 : 1]!);
  s.lamp({ at: [0, 1.95, -0.36], colour: WARM, power: 16, reach: 4, kind: 'room' });
  for (const x of [-1.15, 1.15]) { const y = high - 0.62; s.tube([[x, high - 0.16, -0.24], [x, y + 0.1, -0.24]], 0.006, P.black, 4); s.box([x - 0.15, y + 0.06, -0.39], [x + 0.15, y + 0.1, -0.09], P.black); s.box([x - 0.045, y - 0.03, -0.285], [x + 0.045, y + 0.06, -0.195], { scan: 'plain', tint: WARM, glow: 0.9 }, { bevel: 0.02 }); }
  s.lamp({ at: [0, high - 0.75, 0], colour: WARM, power: 34, reach: 7.5, kind: 'room' });
}
