import type { Solid } from '../../core/place';
import { awning, awningFrame, lieOf, rafters, type Awning } from '../../look/green/awning';
import type { Block } from '../../look/kit/block';
import { awningOf } from '../../look/kit/wreck';
import type { Paint, Shape } from '../../look/parts/shape';
import { peg } from '../../zone/neighbourhood/dragon-gate/kite-stall';
import { panelStop } from './eaves';
import { FLOOR, KIOSKS } from './plan';

const HIGH = 3;
function sheet(i: number, side: number): Awning {
  // Pull the corner of the angled kiosk back from the approach to the stairs.
  const reach = i === 9 && !side ? 1.5 : 1.7;
  return { ...awningOf({ seed: 5 + i * 7, wide: 3.3, reach }), taut: true };
}

export function cover(b: Block, i: number, side: number): void {
  const [x, z, turn] = KIOSKS[i], cloth = sheet(i, side);
  b.at([x, FLOOR + HIGH, z], turn + side, () => {
    awning(b.awnings, cloth);
    awningFrame(b.walls, { ...cloth, high: HIGH });
    if (i === 1 && side === 180) kiteHooks(b.walls);
  });
}

/** Two bent brass hooks, bound to the wooden front rail with matching
 * silk. The empty loop of colour tells whose kite is missing. */
export function kiteHooks(s: Pick<Shape, 'tube'>): void {
  const [x, z] = KIOSKS[1], cloth = sheet(1, 180), bar = lieOf(cloth).bar;
  const brass: Paint = { scan: 'plain', metal: .72, tint: [.64, .39, .11], wet: .62, grime: .14 };
  for (const c of ['red', 'jade'] as const) {
    const { at } = peg[c], u = z - at.z, h = at.y - FLOOR - HIGH, d = at.x - x;
    const root = bar(u / cloth.wide + .5);
    s.tube([root, [u, root[1] + .025, d - .036], [u, h + .026, d - .025],
      [u, h, d], [u, h + .008, d + .036], [u, h + .052, d + .04]], .009, brass, 6, true);
    const thread: Paint = { scan: 'plain', tint: c === 'red' ? [.8, .04, .015] : [.025, .49, .28], wet: .44 };
    for (const offset of [0, .018]) {
      const y = h + .06 + offset;
      s.tube([[u, y, d - .047], [u, y, d - .014], [u, y - .02, d + .029],
        [u, y - .094 - offset, d + .068]], .008, thread, 5, true);
    }
  }
}

/** The crossbar, the sag midway and the ridge. Follow the tension
 * between the poles while the little folds stay free to move. */
export function canvasStops(): Solid[] {
  const out: Solid[] = [];
  KIOSKS.forEach(([x, z, turn], i) => {
    for (const side of [0, 180]) {
      const yaw = (turn + side) * Math.PI / 180;
      const cloth = sheet(i, side), lie = lieOf(cloth), run = cloth.out / 2;
      const span = { x, z, dx: Math.sin(yaw), dz: Math.cos(yaw), wide: cloth.wide, out: cloth.out };
      // Let the raised welt stand proud of the board at the ridge.
      // Support the middle of the two bays, down to the low points of the hem.
      const heights = rafters(lie);
      for (let k = 0; k < 2; k++) {
        const before = heights[k], after = heights[k + 1], d = (k + .5) * run;
        const panel = panelStop({
          at: [x + span.dx * d, FLOOR + HIGH + (before + after) / 2, z + span.dz * d],
          yaw, run, wide: cloth.wide, depth: .085, drop: before - after, floor: 'wood',
        });
        panel.canvasSpan = span;
        out.push(panel);
      }
    }
  });
  return out;
}
