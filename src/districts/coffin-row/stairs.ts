// The two stairs in the rock, dressed: the city gives them as bare concrete. A worn board on every step, a riser before it, planks on the landings, and soot under the
// flights, where the lamps have burned for sixty years. Nothing here is firm: the city's own steps carry him.
import { hash2 } from '../../core/rng';
import type { Paint, Shape } from '../../look/parts/shape';
import { SHAFTS } from './mouths';

/** a flight: how many steps, its middle across the shaft, the first step's middle and top, the last one's, and how deep a step is */
type Flight = readonly [steps: number, z: number, x0: number, y0: number, x1: number, y1: number, deep: number];
/** in each shaft's own frame (mouths.ts), heights from the lower road. Measured in the city's solids: each flight is straight to a millimetre */
export const STAIRS: readonly { landings: readonly (readonly [x: number, y: number])[]; flights: readonly Flight[] }[] = [
  { landings: [[.019, 0], [-5.861, 2.135], [.019, 4.27], [-5.861, 6.405], [.019, 8.54], [-5.861, 11.542], [.019, 14.55]],
    flights: [[15, -1.91, -5.103, -2.344, -.735, -.156, .312], [13, -.6, -.762, .153, -5.082, 1.982, .36], [13, -1.91, -5.079, 2.287, -.759, 4.118, .36], [13, -.6, -.762, 4.423, -5.082, 6.253, .36],
      [13, -1.91, -5.079, 6.558, -.759, 8.388, .36], [18, -.6, -.712, 8.698, -5.132, 11.384, .26], [17, -1.91, -5.129, 11.701, -.969, 14.229, .26]] },
  { landings: [[.031, 0], [-5.849, 2.022], [.031, 4.045], [-5.849, 6.067], [.031, 8.09], [-5.849, 11.205], [.031, 14.32]],
    flights: [[15, -1.9, -5.093, -2.344, -.725, -.156, .312], [12, -.6, -.764, .156, -5.054, 1.867, .39], [12, -1.9, -5.054, 2.178, -.764, 3.889, .39], [12, -.6, -.764, 4.201, -5.054, 5.912, .39],
      [12, -1.9, -5.054, 6.223, -.764, 7.934, .39], [18, -.6, -.698, 8.254, -5.119, 11.041, .26], [16, -1.9, -5.119, 11.369, -1.219, 13.828, .26]] },
];
/** half a flight's width (a finger into the walls on both sides, or a bright line shows beside every board), and how far a board stands over the step it lies on: as much as the planks of the roads */
const HALF = .597, OVER = .016;
const BOARD: Paint = { scan: 'wood-planks', tint: [1.3, 1.02, .78], wet: .1, grime: .55 }, DARK: Paint = { scan: 'wood-dark', tint: [1.5, 1.15, .88], wet: .12, grime: .6 }, SOOT: Paint = { scan: 'plaster-mossy', tint: [.5, .45, .37], wet: .1, grime: .9 };

export function stairs(s: Shape): void {
  for (const [n, h] of SHAFTS.entries()) s.at([h.x, 150, h.z], h.turn, () => {
    const { landings, flights } = STAIRS[n]!;
    for (const [f, [steps, z, x0, y0, x1, y1, deep]] of flights.entries()) {
      const run = (x1 - x0) / (steps - 1), rise = (y1 - y0) / (steps - 1), up = Math.sign(run);
      for (let i = 0; i < steps; i++) {
        const x = x0 + run * i, y = y0 + rise * i, k = f * 20 + i + n * 200, worn = .006 * hash2(k, 3), nose = x - up * (deep / 2 + .034), back = x + up * deep / 2;
        // the board, a finger over the edge of its step; every seventh is a newer one that somebody has put in
        s.box([Math.min(nose, back), y - .012, z - HALF], [Math.max(nose, back), y + OVER - worn, z + HALF], hash2(k, 7) < .14 ? DARK : BOARD, { bevel: .007, shift: k * .37, skip: up > 0 ? 'yzZX' : 'yzZx' });
        const face = x - up * (deep / 2 + .016), q = up > 0 ? 1 : -1; s.quad([face, y - rise + OVER - .01, z - q * HALF], [face, y - rise + OVER - .01, z + q * HALF], [face, y - .01, z + q * HALF], [face, y - .01, z - q * HALF], DARK, { u0: k * .61 });
      }
      // under it: its steps hang out as a saw's teeth, .46 m deep; the plaster goes along their points
      const under = (x: number): number => y0 + (x - x0) * rise / run - .56, a = Math.min(x0, x1) - .16, b = Math.max(x0, x1) + .16;
      s.quad([a, under(a), z - HALF], [b, under(b), z - HALF], [b, under(b), z + HALF], [a, under(a), z + HALF], SOOT, { u0: f + n * 7 });
    }
    for (const [i, [x, y]] of landings.entries()) for (let k = 0; k < 6; k++) { const w = 1.2 / 6; s.box([x - .6 + k * w + .004, y - .01, -2.5], [x - .6 + (k + 1) * w - .004, y + OVER - .005 * hash2(i * 6 + k, 11), -.004], BOARD, { bevel: .005, shift: i * 6 + k + n * 40, skip: 'yzZ' }); }
    // (a landing is a slab of .3 m: boards along the edge that the flights come to, soot below)
    for (const [i, [x, y]] of landings.entries()) {
      const to = x > -2.9 ? -1 : 1, edge = x + to * .6; s.box([Math.min(edge, edge + to * .025), y - .335, -2.5], [Math.max(edge, edge + to * .025), y - .012, -.004], DARK, { bevel: .006, shift: i + n * 9, skip: to < 0 ? 'XYzZ' : 'xYzZ' });
      s.quad([x - .612, y - .312, -2.485], [x + .612, y - .312, -2.485], [x + .612, y - .312, -.015], [x - .612, y - .312, -.015], SOOT, { u0: i * 2 + n });
    }
  });
}
