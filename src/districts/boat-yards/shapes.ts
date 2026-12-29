// The shapes of the boat builders' bank, for a worker (src/zone/city/shapes.ts): all of it is made out of the list in plan.ts.
import type { Paint, Shape } from '../../look/parts/shape';
import { quarter } from '../quarter';
import { QUARTER } from './plan';

// A shoe against the tipping of the scale, on the back of its upright.
// The opposite side stays clear for the pan over the basket of oranges.
const green: Paint = { scan: 'metal-green', tint: [.47, .71, .77], wet: .63 };
const dark: Paint = { scan: 'wood-dark', tint: [1.04, .72, .46], wet: .58 };
const brass: Paint = { scan: 'plain', tint: [.67, .414, .164], metal: .7, wet: .64 };
export function weightRack(s: Shape): void {
  const [, x, z, turn] = QUARTER.things.find(([name]) => name === 'hanging-balance')!;
  s.at([x, QUARTER.y, z], turn, () => {
    s.box([-.166, 0, -.696], [.166, .078, -.074], green, { skip: 'y' });
    for (const e of [-1, 1]) {
      const a = e * .12;
      s.box([a - .023, .077, -.654], [a + .023, .446, -.584], dark);
      s.tube([[a, .074, -.2], [a, .357, -.615]], .018, brass, 5);
    }
    s.box([-.167, .368, -.696], [.167, .424, -.271], green);
    s.box([-.16, .424, -.696], [.16, .505, -.66], dark);
    s.box([-.108, .444, -.699], [.108, .464, -.692], brass);
    for (const [a, b, r] of [[-.072, -.567, .068], [.076, -.569, .052], [.016, -.391, .043]] as const) {
      s.tube([[a, .423, b], [a, .423 + r, b]], r, brass, 8, true);
      s.tube([[a, .423 + r, b], [a, .453 + r, b]], r * .521, brass, 8, true);
    }
  });
}
export const { edge, stood, ground, shapes } = quarter({ ...QUARTER, more(b) {
  QUARTER.more?.(b); weightRack(b.walls);
} });
