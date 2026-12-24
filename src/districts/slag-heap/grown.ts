// What came out of the moulds wrong and was never melted down again: wheels with a spoke gone, gears without half their teeth, bells with a crack. They lean on the houses round the heap, chalked with a
// cross, and along the kerb of the street above lies pig iron. (The heap, the crane, the furnace: yard.ts. The pipe and the patterns on the walls: ../foundry-homes/grown.ts.)
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { DRAWN, hung, pipe, SIZE, type Kind } from '../foundry-homes/grown';
import { Y } from './where';

type XZ = readonly [x: number, z: number];
const RUST: Paint = { scan: 'metal-flaking', tint: [.95, .46, .26], wet: .3, grime: .8 }, CAST: Paint = { scan: 'metal-flaking', tint: [.46, .36, .32], wet: .5, grime: .8 }, CHALK: Paint = { scan: 'plain', tint: [.78, .74, .66], grime: .4 }, BLACK: Paint = { scan: 'plain', tint: [.012, .01, .01] };
/** on each wall, from its left end as one sees it: what leans there, m along the wall, and its radius */
type Lean = readonly [kind: 'wheel' | 'gear' | 'bell', x: number, r: number];
const /** the side of the brick house in the gap */ GAP: readonly [XZ, XZ] = [[-118.07, 179.94], [-117.96, 173.15]], /** the house behind the Stoker's yard */ YARD: readonly [XZ, XZ] = [[-128.71, 193.27], [-127.91, 186.78]];
const LEANS: readonly (readonly [wall: readonly [XZ, XZ], what: readonly Lean[]])[] = [[GAP, [['wheel', 1.75, 1.2], ['gear', 3.95, .95], ['bell', 5.6, .55]]], [YARD, [['bell', 1.1, .72], ['gear', 3.1, 1.15], ['wheel', 5.2, .85]]]];
/** the kerb of the raised street, from north to south: what stands at it, and how far along */
const KERBS: readonly (readonly [a: XZ, b: XZ, what: readonly (readonly [Kind, number])[]])[] = [[[-102.13, 170.31], [-106.25, 177.19], [['pigs', 2.6], ['pigs', 3.6], ['barrow', 5.4]]], [[-106.49, 177.28], [-110.57, 184.31], [['coal', 1.9], ['pigs', 3.2], ['pigs', 4.2]]]];
const turnOf = ([[ax, az], [bx, bz]]: readonly [XZ, XZ]): number => Math.atan2(-(bz - az), bx - ax) * 180 / Math.PI, LEAN = .2;

/** a casting of radius `r` that leans on the wall z 0, its foot at x */
function lean(s: Shape, [kind, x, r]: Lean, seed: number): void {
  if (kind === 'bell') {
    // it stands on its mouth, a hand from the wall, and its crack runs up the side one sees
    const z = r + .12; for (const [y0, y1, k] of [[0, .14, 1], [.14, .5, .86], [.5, 1.05, .74], [1.05, 1.4, .6], [1.4, 1.56, .36]] as const) s.tube([[x, y0 * r, z], [x, y1 * r, z]], r * k, y0 === .14 ? RUST : CAST, 20, true); s.tube([[x - .1 * r, 1.56 * r, z], [x, 1.78 * r, z], [x + .1 * r, 1.56 * r, z]], .05 * r, CAST, 6);
    const crack: V3[] = [[x + .1, .02, z + r + .006], [x + .02, .3 * r, z + r * .87], [x + .14, .7 * r, z + r * .745], [x + .05, 1.04 * r, z + r * .745]]; s.tube(crack, .016, BLACK, 4); return;
  }
  const deep = 2 * r * Math.sin(LEAN), at = (a: number, k: number, out = 0): V3 => { const h = r + Math.sin(a) * k; return [x + Math.cos(a) * k, h * Math.cos(LEAN), .1 + deep * (1 - h / (2 * r)) + out]; }, n = kind === 'wheel' ? 6 : 16, gone = 2 + seed % 3;
  if (kind === 'wheel') {
    const rim = Array.from({ length: 25 }, (_, i) => at(i / 24 * Math.PI * 2, r * .92)); s.tube(rim, r * .075, CAST, 7); s.tube(rim.map(([a, b, c]): V3 => [a, b, c + .03]), r * .05, RUST, 6);
    for (let i = 0; i < n; i++) if (i !== gone) { const a = i / n * Math.PI * 2 + .3; s.tube([at(a, r * .15), at(a, r * .9)], r * .06, i % 2 ? RUST : CAST, 6); } s.tube([at(gone / n * Math.PI * 2 + .3, r * .15), at(gone / n * Math.PI * 2 + .34, r * .38)], r * .055, RUST, 6, true);
  } else {
    s.tube([at(0, 0, -.05), at(0, 0, .05)], r * .8, CAST, 24, true); s.tube([at(0, 0, .05), at(0, 0, .09)], r * .5, RUST, 20, true); for (let i = 0; i < n; i++) if (i < 9 || i > 9 + gone) { const a = i / n * Math.PI * 2; s.tube([at(a, r * .74), at(a, r)], r * .085, i % 3 ? CAST : RUST, 5, true); }
  }
  s.tube([at(0, 0, -.08), at(0, 0, .13)], r * .2, CAST, 12, true);
  // the cross of whoever threw it out
  if (kind === 'gear') for (const e of [-1, 1]) s.tube([at(Math.PI / 4 * e + .2, r * .42, .1), at(Math.PI / 4 * e + .2 + Math.PI, r * .42, .1)], .014, CHALK, 4);
}
export function grown(b: Block): void {
  const s = b.walls; for (const [n, [wall, what]] of LEANS.entries()) s.at([wall[0][0], Y, wall[0][1]], turnOf(wall), () => { for (const [i, q] of what.entries()) lean(s, q, n * 5 + i); });
  s.at([GAP[0][0], Y, GAP[0][1]], turnOf(GAP), () => pipe(s, 6.6, 70)); s.at([YARD[0][0], Y, YARD[0][1]], turnOf(YARD), () => hung(s, [[.5, 6, 4.1]], [['gear', 1.2, 3.35, .55], ['valve', 2.1, 3.5, .3], ['wheel', 3.15, 3.25, .62], ['bell', 4.2, 3.3, .36], ['gear', 5.25, 3.35, .5]], 12));
  for (const [n, [a, z, what]] of KERBS.entries()) s.at([a[0], Y, a[1]], turnOf([a, z]), () => { for (const [i, [kind, x]] of what.entries()) s.at([x, 0, .34], 0, () => DRAWN[kind](s, 400 + n * 40 + i * 9)); });
}
const solid = (wall: readonly [XZ, XZ], x: number, z: number, hx: number, high: number, hz: number): Solid => { const t = turnOf(wall) * Math.PI / 180, c = Math.cos(t), n = Math.sin(t), [ax, az] = wall[0]; return { tone: 'wall', x: ax + c * x + n * z, y: Y + high / 2, z: az - n * x + c * z, hx, hy: high / 2, hz, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) } }; };
export const solids = (): Solid[] => [
  ...LEANS.flatMap(([wall, what]) => what.map(([kind, x, r]) => (kind === 'bell' ? solid(wall, x, r + .12, r * .9, r * 1.6, r * .9) : solid(wall, x, .1 + r * Math.sin(LEAN), r * .92, r * 1.9, .1 + r * Math.sin(LEAN))))),
  ...KERBS.flatMap(([a, z, what]) => what.map(([kind, x]) => solid([a, z], x, .34, ...SIZE[kind]))),
];
