// The door of a room as the street sees it: it stands open, a cloth hangs in its upper half, and warm light comes out of it. A brass sign is easily walked past; an open door isn't.
// Its foot is at 0, it looks to +z, and it lies on the wall it is put before: nothing of the house is cut for it. What one sees through it is a painted room (look/parts/panes.ts).
import { signBoard } from '../../look/parts/parts';
import type { Paint, Shape } from '../../look/parts/shape';
import { BLACK, BRASS, WOOD, dyed, hung, plain, type RGB } from '../../look/things/make';

/** `sign`: a sign of src/look/signs.ts. `cloth`: the cloth in the door and the paint of its leaf. `light`: what comes out. `lamp`: the lamp over it, which also lights the ground before it. `room`: which painted room one sees.
 *  `hidden`: only for whoever looks: no sign and no cloth, the leaf stands a hand wide open, light falls out through the gap, and somebody has drawn three strokes of chalk on it and tied a rag to its ring */
export interface Front { sign: string; tall?: true; hidden?: true; cloth: RGB; light: RGB; lamp: RGB; room: number }
/** m: how wide and how high the opening is; how far it stands out from the wall */
const HALF = 0.62, HIGH = 2.2, OUT = 0.13;
/** where its lamp burns: before the door and low, so that its light lies on the ground there */ export const LAMP = [-0.25, 1.35, 0.95] as const;
/** candela */ export const POWER = 20;

/** the hidden one */
function ajar(s: Shape, f: Front): void {
  const leaf: Paint = { scan: 'wood-planks', tint: [0.62, 0.55, 0.48], grime: 0.9 }, chalk = plain([0.62, 0.62, 0.58]);
  s.box([-HALF, 0, OUT - 0.04], [HALF, HIGH, OUT - 0.03], /* (a gap, not a lit window) */ plain([f.lamp[0] * 0.2, f.lamp[1] * 0.17, f.lamp[2] * 0.13], { glow: 0.35 }), { skip: 'z' }); for (const k of [-1, 1]) s.box([k * HALF - 0.06, 0, 0], [k * HALF + 0.06, HIGH + 0.1, OUT + 0.03], WOOD, { bevel: 0.012, skip: 'z' }); s.box([-HALF - 0.06, HIGH, 0], [HALF + 0.06, HIGH + 0.1, OUT + 0.03], WOOD, { bevel: 0.012, skip: 'z' });
  // The latch opens towards the street (+z). Swinging inwards put the
  // wood and its chalk strokes behind the lit backing after 22 cm.
  s.at([HALF - 0.06, 0.02, OUT], 188, () => {
    s.box([0, 0, -0.05], [HALF * 2 - 0.2, HIGH - 0.06, 0], leaf, { bevel: 0.008 }); for (const y of [0.35, 1.65]) s.box([0.05, y, -0.075], [HALF * 2 - 0.25, y + 0.12, -0.05], leaf, { bevel: 0.006 });
    // (seen from the street its face looks to -z here)
    for (let i = 0; i < 3; i++) s.at([0.5 + i * 0.1, 1.22 + (i % 2) * 0.02, -0.052], 0, () => { s.box([-0.008, 0, -0.002], [0.008, 0.22 - i * 0.03, 0.001], chalk); }); s.box([0.44, 1.18, -0.054], [0.76, 1.194, -0.051], chalk);
    s.box([0.96, 0.98, -0.08], [1.0, 1.1, -0.05], BRASS); s.at([0.98, 1.0, -0.085], 180, () => { hung(s, [-0.07, 0.06], 0, 0.42, 0, dyed(f.cloth), { folds: 2, seed: 4, deep: 0.02 }); });
  });
}
export function front(s: Shape, f: Front): void {
  if (f.hidden) { ajar(s, f); return; }
  const leaf: Paint = dyed([f.cloth[0] * 0.6 + 0.02, f.cloth[1] * 0.6 + 0.02, f.cloth[2] * 0.6 + 0.02], { wet: 0.3 }), glow = plain(f.lamp, { glow: 0.9 });
  s.pane({ at: [-HALF, 0.1, OUT - 0.03], wide: HALF * 2, tall: HIGH - 0.1, room: f.room, lit: 0.55, colour: f.light });
  for (const k of [-1, 1]) s.box([k * HALF - 0.07, 0, 0], [k * HALF + 0.07, HIGH + 0.12, OUT + 0.05], WOOD, { bevel: 0.012, skip: 'z' }); s.box([-HALF - 0.07, HIGH - 0.02, 0], [HALF + 0.07, HIGH + 0.12, OUT + 0.05], WOOD, { bevel: 0.012, skip: 'z' });
  s.box([-HALF - 0.12, 0, 0], [HALF + 0.12, 0.1, 0.42], { scan: 'concrete-plain', tint: [0.8, 0.78, 0.74], grime: 0.8 }, { bevel: 0.015, skip: 'yz' });
  // (its leaf, thrown wide open against the wall; two panels and a ring)
  s.at([HALF + 0.05, 0.1, OUT + 0.05], -24, () => { s.box([0, 0, 0], [1.05, HIGH - 0.14, 0.045], leaf, { bevel: 0.008 }); for (const [y0, y1] of [[0.14, 0.9], [1.04, 1.9]] as const) s.box([0.14, y0, 0.045], [0.91, y1, 0.062], leaf, { bevel: 0.008, skip: 'z' }); s.box([0.94, 0.9, 0.045], [0.98, 1.06, 0.075], BRASS); });
  // the cloth: two halves, short enough to look in under
  for (const [a, b, i] of [[-HALF + 0.08, -0.02, 1], [0.02, HALF - 0.08, 2]] as const) hung(s, [a, b], HIGH - 0.06, 0.62, OUT + 0.03, dyed(f.cloth), { folds: 3, seed: i, deep: 0.02 });
  // a lamp on an arm on its left, and the sign over it
  s.tube([[-HALF - 0.28, 1.95, 0], [-HALF - 0.28, 2.02, 0.26]], 0.012, BLACK, 5); s.box([-HALF - 0.37, 1.55, 0.17], [-HALF - 0.19, 1.92, 0.35], glow, { bevel: 0.03 }); for (const y of [1.53, 1.91]) s.box([-HALF - 0.39, y, 0.15], [-HALF - 0.17, y + 0.03, 0.37], BLACK, { bevel: 0.006 });
  if (f.tall) s.at([HALF + 0.42, HIGH + 0.2, 0.14], 0, () => { signBoard(s, f.sign, { wide: 0.42, tall: 1.05, glow: 0.8 }); }); else s.at([0, HIGH + 0.24, 0.14], 0, () => { signBoard(s, f.sign, { wide: 1.1, tall: 0.55, glow: 0.8 }); });
}
