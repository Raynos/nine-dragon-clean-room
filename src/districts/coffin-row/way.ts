// What the two roads of Coffin Row are built of: planks on two logs to a plate, a strut under each log out of the rock, and a railing.
import { hash2 } from '../../core/rng';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { boards, DEEP, HIGH, LOW, onPlate, type Plate } from './roads';

type RGB = readonly [number, number, number];
const PLANKS: readonly RGB[] = [[1.02, .8, .62], [1.18, .95, .76], [.86, .7, .58], [1.3, 1.08, .86]], LOG: Paint = { scan: 'wood-dark', tint: [1.35, 1.02, .78], wet: .3, grime: .5 }, HAND: Paint = { scan: 'wood-planks', tint: [1.3, .98, .7], wet: .25, grime: .3 }, IRON: Paint = { scan: 'metal-flaking', tint: [.6, .54, .5], wet: .4, grime: .5 };
const plank = (n: number): Paint => ({ scan: 'wood-planks', tint: PLANKS[Math.floor(hash2(n, 7) * 4)]!, wet: .35, grime: .5 });
/** in a plate's own frame here: x to the south, z towards the rock, so the gorge is at -z */
const HALF = DEEP / 2;
function deck(s: Shape, p: Plate, seed: number): void {
  const [x, z, top, long, turn] = p, n = Math.round(long / .21);
  s.at([x, top, z], turn, () => {
    for (let i = 0; i < n; i++) { const a = -long / 2 + long * i / n, e = .05 * hash2(i, seed), up = .006 + .01 * hash2(i, seed + 9); s.box([a + .006, -.055, -HALF - e], [a + long / n - .006, up, HALF], plank(i + seed * 31), { bevel: .008, shift: i * .37 + seed }); }
    for (const k of [-2.1, 2.1]) { s.tube([[k, -.24, HALF + .3], [k, -.24, -HALF - .22]], .185, LOG, 9, true); s.tube([[k, -4.3, HALF + .1], [k, -.42, -HALF + .75]], .15, LOG, 8, true); s.tube([[k, -.1, -HALF + .7], [k, -.5, -HALF + .7]], .21, IRON, 9); }
    for (const q of [-1.4, .2, 1.7]) s.box([-long / 2, -.15, q], [long / 2, -.055, q + .12], LOG);
  });
}
/** the railing of one plate from s0 to s1 along it: posts, two bars, and boards at the foot so that no shoe goes over */
export function rails(s: Shape, p: Plate, spans: readonly (readonly [number, number])[]): void {
  s.at([p[0], p[2], p[1]], p[4], () => { const z = -HALF + .06; for (const [a, b] of spans) { const n = Math.max(1, Math.round((b - a) / 1.45)); for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; s.box([x - .04, -.1, z - .04], [x + .04, 1.1, z + .04], LOG, { bevel: .01 }); }
    s.box([a - .05, 1.02, z - .05], [b + .05, 1.08, z + .05], HAND, { bevel: .012 }); s.tube([[a, .58, z], [b, .58, z]], .02, IRON, 6); s.box([a, .012, z - .015], [b, .16, z + .015], HAND); } });
}
/** (the climb comes up between 0.1 and 1.75 south of the middle of the plate at z -91.67) */
export const GAP = [0.05, 1.85] as const;
export const spansOf = (p: Plate): (readonly [number, number])[] => { const e = p[3] / 2 + .08; return p[2] > 155 && p[1] === -91.67 ? [[-e, GAP[0]], [GAP[1], e]] : [[-e, e]]; };
export function roads(s: Shape): void {
  [LOW, HIGH].forEach((road, k) => road.forEach((p, i) => { deck(s, p, i + k * 20); rails(s, p, spansOf(p)); }));
  boards().forEach(({ at, long, thick, turn }, j) => s.at(at, turn, () => { const n = Math.max(2, Math.round(long / .17)); for (let i = 0; i < n; i++) s.box([-long / 2 + long * i / n + .006, -thick + .024, -HALF + .02 * (i % 3)], [-long / 2 + long * (i + 1) / n - .006, .024, HALF - .03 * (i % 2)], plank(i + j * 7 + 900), { bevel: .006, shift: i }); }));
}
