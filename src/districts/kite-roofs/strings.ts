// The dyers of kite string hang their work over the court beside the engine house: some forty strings from the engine's wall to the first house's, red, and a few gold and teal. Three red ones go on
// from there, over the lanes behind the houses, with a paper lantern wherever they turn: whoever follows them stands before the gardeners' stair (../cloud-gardens/climb.ts).
import { lantern } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { slack } from '../hanging-village/houses';
import { HALL, houseOf } from './where';

const GROUND = 395, CANE: Paint = { scan: 'wood-planks', tint: [1.7, 1.3, .72], wet: .1, grime: .35 }, RED: Paint = { scan: 'plain', tint: [.86, .09, .05], grime: .15, glow: .02 }, GOLD: Paint = { scan: 'plain', tint: [.86, .56, .14], grime: .15, glow: .02 }, TEAL: Paint = { scan: 'plain', tint: [.1, .48, .46], grime: .15, glow: .02 };
const w1 = houseOf('w1'), FROM = HALL.z + HALL.hz, TO = w1.z - w1.hz, UP = 5.35, WEST = w1.x - w1.hx + .4, MANY = 38, STEP = .2;
/** the way of the three: over the court's far side, between the houses, and down to the lantern at the stair's foot */
export const LEADS: readonly V3[] = [[183.4, GROUND + 4.9, -162.6], [188.8, GROUND + 4.3, -160], [194.55, GROUND + 4.2, -159.8], [194.6, GROUND + 4, -154.4], [194.95, GROUND + 3.9, -148.2], [195.75, GROUND + 3.7, -141.4], [199.4, GROUND + 3.4, -140.4], [202.75, GROUND + 3.1, -139.75]];

const lit = (s: Shape, [x, y, z]: V3, size: number, power: number): void => { s.at([x, y - size * 2.4, z], 0, () => { lantern(s, { size, colour: [.9, .3, .08] }); }); s.lamp({ at: [x, y - size * 2.4 - 1.1, z], colour: [1, .66, .36], power, reach: 9, kind: 'lamp' }); };
export function strings(s: Shape): void {
  for (const z of [FROM + .12, TO - .12]) s.tube([[WEST - .3, GROUND + UP, z], [WEST + MANY * STEP + .3, GROUND + UP, z]], .055, CANE, 6, true);
  for (let i = 0; i < MANY; i++) { const x = WEST + (i + .5) * STEP; slack(s, [x, GROUND + UP, FROM + .12], [x, GROUND + UP, TO - .12], .34 + (i * 7 % 5) * .05, .013, i % 13 === 4 || i % 13 === 5 ? GOLD : i % 13 === 9 ? TEAL : RED, 8); }
  // hanks of what is dry, over the cane at both walls
  for (const [z, k] of [[FROM + .16, 0], [TO - .16, 3]] as const) for (let i = 0; i < 7; i++) { const x = WEST + .5 + i * 1.1, by = [RED, RED, GOLD, RED, TEAL][(i + k) % 5]!; for (let j = 0; j < 5; j++) slack(s, [x + j * .035, GROUND + UP + .04, z], [x + .2 + j * .035, GROUND + UP + .04, z], .75 + (i + j) % 3 * .06, .02, by, 7); }
  for (const [x, z] of [[177, -166.4], [181.2, -164], [177.6, -161.2]] as const) lit(s, [x, GROUND + UP - .34, z], .3, 30);
  LEADS.forEach((a, i) => { const b = LEADS[i + 1]; if (b) for (const k of [-1, 0, 1]) slack(s, [a[0], a[1] + k * .09, a[2] + k * .05], [b[0], b[1] + k * .09, b[2] + k * .05], .12 + k * .02, .012, RED, 5); if (i && b) lit(s, a, .2, 22); });
}
