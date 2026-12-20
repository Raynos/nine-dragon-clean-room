// Tower Yard. The salvage roof can be fought across in either direction.
// The old western stair (t16) ends a metre above it. Keep both approaches.
import { SQUARE_Y, world } from '../../ground/atlas';
import { serviceCage } from './footbridge';
import { flats, line, pendant, pipes, sign, X, Z } from './streets';
import type { Build } from '../build';

export const YARD = {
  ground: 5, top: 10,
  stair: [84, 88],
  foot: 41.7, edge: 32.63,
  dispatch: [72, 5, 44],
} as const;

/** Measured from the front of Dispatch. The register faces north over
 * the weighing platform. Leave the narrow coach aisle for the workshop. */
export const SORTER = {
  height: 3.87, panel: 1.77, pitch: 2.1, depth: 3,
  travel: 1.35, loadFrom: .2, loadUntil: .68,
} as const;

export const SCRAP = [
  [63.21, 46.63, 2], [64.56, 46.64, 1], [63.2, 47.89, 1],
  [71.82, 30.82, 2], [73.18, 30.82, 1],
  [90.96, 51.67, 2], [89.59, 51.68, 1], [90.98, 50.37, 2],
  [90.71, 42.04, 1],
] as const;

// A retired coach doubles as a repair shop. It can be entered through
// the open north doors. A separate hook puts the player on its roof.
function coach(b: Build, f: number) {
  const wall = (l: number, r: number, a: number, c: number, base: number, top: number) =>
    b.box('metal', [l, r], [f + base, f + top], [a, c], { ghost: true });
  wall(72.6, 81.5, 47.95, 51.15, 0, 0.68);
  wall(72.6, 81.5, 47.95, 51.15, 3.76, 4);
  wall(72.6, 72.81, 47.95, 51.15, 0.68, 3.76);
  wall(81.29, 81.5, 47.95, 51.15, 0.68, 3.76);
  wall(72.6, 81.5, 50.96, 51.15, 0.68, 3.76);
  wall(72.6, 75.78, 47.95, 48.12, 0.68, 3.76);
  wall(78.32, 81.5, 47.95, 48.12, 0.68, 3.76);
  wall(75.78, 78.32, 47.95, 48.12, 3.34, 3.76);
  wall(73.16, 80.94, 50.3, 50.96, 0.68, 1.16);
  b.stair('z', 46.94, 47.95, f, f + 0.68, [75.78, 78.32], { rails: 'none', shade: 'metal' });
  b.hook('coach-roof', world([79.73, 9.207, 47.69]), world([79.73, 9, 49.28]));
  for (const x of [74.27, 79.83]) pendant(b, [x, 8.67, 49.41], 'warm', 0.27, 13, 4);
  wall(71.13, 72.81, 45.36, 46.12, 0, 1.85);
}

function occupied(b: Build) {
  // The fighting floor is a shaft open to a second and third generation
  // of station tenements. Leave the actual upper balcony to the north clear.
  // The west return clears the cage at x = 59.75 while the service
  // stair descends below its first occupied floor.
  flats(b, Z(61.81, 1), [26.3, 52.84], 11, ['BCwXwPB','LBwCCwB','BwwTPCw','wBLCCwB'], 448, 3.59, 1.83);
  flats(b, Z(92.18, -1), [26.28, 53.74], 11, ['XwBTCwP','wBLBBwB','BwwTPCw','wBCwBLB'], 451, 3.67);
  flats(b, X(54.25, -1), [62.1, 91.73], 11, ['BwPXwTwC','wCLwwBwB','TLBwCXwB','wBBwwBCw'], 457, 3.68);
  line(b, [62.28, 17.66, 43.45], [90.99, 17.66, 51.31], 2.14, false);
  line(b, [62.41, 19.16, 30.45], [90.97, 19.16, 42.19], 2.12, false);
  line(b, [62.48, 14.71, 49.88], [77.08, 14.71, 53.91], 1.69, false);
  for (const [a, c] of [[26.34, 33.49], [40.82, 52.93]]) pipes(b, Z(91.93, -1), a, c, 5, 6.36);
  pipes(b, Z(62.06, 1), 43.82, 53.66, 5, 6.46);
  sign(b, Z(91.43, -1), 41.36, 7.97, 'kowloon-cyan', 4.42, 0.5);
  sign(b, Z(62.53, 1), 33.14, 8.47, 'kowloon-red', 4.82, 0.51);
}

export const PORTALS = [
  [62.14, 39, Math.PI / 2, 8], [91.86, 37, -Math.PI / 2, 6],
  [69, 53.85, Math.PI, 6], [84, 53.85, Math.PI, 4],
] as const;

export function yardFight(b: Build): void {
  const f = SQUARE_Y + YARD.ground, h = SQUARE_Y + YARD.top;
  // Dispatch display above the console and the four illuminated lintels.
  // The control desk faces north. Include the raised letters on its
  // reverse and the jutting top and bottom trims when looking down.
  const [x,,z] = YARD.dispatch;
  const y = f + SORTER.height, cz = z + SORTER.panel;
  b.screen([x - 3.23, x + 3.23], [y - .99, y + .99], [cz - .28, cz + .22]);
  for (const [x, z, yaw, width] of PORTALS) {
    const alongX = yaw === Math.PI;
    const span = (u: number, v: number, a: number, c: number) => {
      const px = x + (alongX ? u : 0), pz = z + (alongX ? 0 : u);
      const dx = alongX ? v : .317, dz = alongX ? .317 : v;
      b.screen([px - dx, px + dx], [f + a, f + c], [pz - dz, pz + dz]);
    };
    span(0, width / 2 + .689, 3.94, 5.33);
    for (const d of [-1, 1]) span(d * (width / 2 + .238), .219, 0, 4.59);
  }
  serviceCage(b);
  coach(b, f);
  occupied(b);
  for (const [x, z, n] of SCRAP)
    b.box('wood', [x - 0.62, x + 0.62], [f, f + n * 0.96], [z - 0.59, z + 0.59], { ghost: true });
  for (const x of [78.39, 91.26]) for (const z of [26.72, 32.18])
    b.box('metal', [x - 0.18, x + 0.18], [f, h], [z - 0.18, z + 0.18], { ghost: true });
  for (const x of [66.52, 74.02, 81.52, 89.02])
    pendant(b, [x, 15.21, 38.38], 'warm', 1.37, 27, 10);
  for (const x of [80.76, 87.96]) pendant(b, [x, 9.49, 30.86], 'amber', 0.51, 15, 5.8);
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
