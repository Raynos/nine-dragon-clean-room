// Tower Yard. The salvage roof can be fought across in either direction.
// The old western stair (t16) ends a metre above it. Keep both approaches.
import { SQUARE_Y, world } from '../../ground/atlas';
import type { Build } from '../build';

export const YARD = {
  ground: 5, top: 10,
  stair: [84, 88],
  foot: 41.7, edge: 32.63,
  dispatch: [72, 5, 44],
} as const;

export function yardFight(b: Build): void {
  const f = SQUARE_Y + YARD.ground, h = SQUARE_Y + YARD.top;
  b.box('metal', [78, 91.69], [h - 0.34, h], [26.24, YARD.edge]);
  b.stair('x', 76, 78, h + 1, h, [26.5, 29.5], { shade: 'metal', railShade: 'red' });
  b.stair('z', YARD.foot, YARD.edge, f, h, YARD.stair, { shade: 'metal', railShade: 'red' });
  b.rail([78.06, h, 26.31], [91.6, h, 26.31], { shade: 'red' });
  b.rail([91.6, h, 26.31], [91.6, h, YARD.edge], { shade: 'red' });
  for (const [a, c] of [[78, 79.02], [82.03, 84], [88, 91.6]]) {
    b.rail([a, h, YARD.edge - 0.05], [c, h, YARD.edge - 0.05], { shade: 'red', high: 0.92 });
  }
  b.hook('salvage-roof', world([80.5, 10.23, 32.88]), world([80.5, 10, 31.16]));
}
