import type { Solid } from '../../core/place';
import { awning, awningFrame, lieOf, rafters, type Awning } from '../../look/green/awning';
import type { Block } from '../../look/kit/block';
import { awningOf } from '../../look/kit/wreck';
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
  });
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
