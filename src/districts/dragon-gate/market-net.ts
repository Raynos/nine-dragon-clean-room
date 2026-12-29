// In the light well the cords hang under the galleries at the height
// of the first turn in the stairs. The extra corner covers the low end of the first flight,
// stopping short where a person coming up would brush it with their head.
import type { Matrix4 } from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { Soft } from '../../move/catches';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';

export const TURN = 231.55;
const RUNS = [[-7.5, 8.12, 105.5, 120.72], [8.12, 9.5, 105.5, 115.1]] as const;
export const marketNets = (): Soft[] => RUNS.map(([x0, x1, z0, z1], i) => ({
  id: `dragon-gate market net ${i}`, kind: 'net', x: (x0 + x1) / 2, y: TURN - .07, z: (z0 + z1) / 2,
  hx: (x1 - x0) / 2, hy: .07, hz: (z1 - z0) / 2,
}));

const RUST: Paint = { scan: 'plain', tint: [.47, .105, .035], wet: .38, grime: .25 };
const CORD: Paint = { scan: 'plain', tint: [.45, .31, .19], wet: .1, grime: .34 };
const TEAL: Paint = { scan: 'plain', tint: [.05, .21, .18], wet: .22, grime: .25 };
const THREAD: Paint = { scan: 'plain', tint: [.9, .62, .24], glow: .14 };
const IRON: Paint = { scan: 'metal-green', tint: [.35, .5, .45], wet: .8, grime: .6 };

/** Anchors and crossbars below the net. The northern arm leaves over 2.4 m above the stair. */
export function hangNet(s: Shape): void {
  for (const [x0, x1, z0, z1] of RUNS) {
    for (const x of [x0, x1]) s.tube([[x, TURN - .12, z0], [x, TURN - .12, z1]], .064, IRON, 6);
    for (const z of [z0, z1]) s.tube([[x0, TURN - .12, z], [x1, TURN - .12, z]], .064, IRON, 6);
  }
  // The first turn is the only way out on foot. Two red stays and a brass arrow mark it.
  for (const [x, z] of [[-7.5, 105.5], [-7.5, 120.72], [9.5, 105.5], [9.5, 115.1], [6.6, 120.72], [8.12, 120.72]] as const) {
    s.tube([[x, TURN - .12, z], [x, 237.12, z]], .04, IRON, 6, true);
    s.tube([[x, TURN, z], [x, TURN + 1.15, z]], .055, RUST, 6);
    s.tube([[x, TURN + 1.15, z], [x, TURN + 1.3, z]], .06, THREAD, 6);
  }
  s.tube([[7.35, TURN + .04, 119], [7.35, TURN + .04, 120.22]], .035, THREAD, 5);
  s.tube([[7, TURN + .04, 119.8], [7.35, TURN + .04, 120.22], [7.7, TURN + .04, 119.8]], .035, THREAD, 5);
}

/** A taut web and its weatherproof canvas path. One moving shape for all the cords and patches.
 *  It yields briefly under an impact. Ordinary steps on the fabric do not start it moving. */
export class MarketNet {
  readonly shape = new Shape();
  private was = 0;
  private rings = 0;
  private out = 0;

  constructor() {
    const s = this.shape;
    for (const [x0, x1, z0, z1] of RUNS) {
      for (const along of [false, true]) {
        const n = Math.ceil((along ? x1 - x0 : z1 - z0) / .245);
        for (let i = 0; i <= n; i++) {
          const at = (t: number): V3 => [x0 + (along ? i / n : t) * (x1 - x0),
            TURN - .02 - .055 * Math.sin(Math.PI * t) * Math.sin(Math.PI * i / n), z0 + (along ? t : i / n) * (z1 - z0)];
          s.tube([at(0), at(.5), at(1)], i % 8 ? .013 : .022, i % 8 ? CORD : RUST, 3);
        }
      }
    }
    // Waxed runners, with the repairs stitched across instead of along the grain.
    for (let k = 0; k < 9; k++) {
      const z = 105.55 + k * 1.68;
      s.box([6.6, TURN - .055, z], [8.05, TURN + .008, z + 1.675], k === 3 || k === 8 ? RUST : TEAL);
      for (let i = 0; i < 8; i++) s.box([6.66 + i * .17, TURN + .008, z + .09], [6.75 + i * .17, TURN + .014, z + .11], CORD);
    }
    for (const x of [6.64, 8]) s.tube([[x, TURN + .012, 105.56], [x, TURN + .012, 120.65]], .021, THREAD, 5);
  }
  tick(p: Vec, grounded: boolean, dt: number): boolean {
    const hit = grounded && this.was > TURN + .35 && Math.abs(p.y - TURN) < .1 &&
        RUNS.some(([x0, x1, z0, z1]) => p.x >= x0 && p.x <= x1 && p.z >= z0 && p.z <= z1);
    if (hit) this.rings = 1.35;
    this.was = grounded ? p.y : Math.max(this.was, p.y);
    this.rings = Math.max(0, this.rings - dt);
    this.out = -.065 * (this.rings / 1.35) ** 2 * Math.sin((1.35 - this.rings) * 17);
    return hit;
  }
  readonly at = (_: number, m: Matrix4): void => { m.makeTranslation(0, this.out, 0); };
}
