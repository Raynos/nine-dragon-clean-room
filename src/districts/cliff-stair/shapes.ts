// The shapes of the public stair under the Hanging Village, for a worker (src/zone/city/shapes.ts): worn concrete, tiles and iron, a lamp over every landing, and at its head the ledge.
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { streetShapes } from '../../look/street/look';
import type { StreetPlan } from '../../look/street/plan';
import { painted } from '../../look/things/make';
import type { Shapes } from '../../zone/city/shapes';
import { yardLamp } from '../station-road/along';
import { lampOver } from '../station-road/road';
import { stair } from '../station-road/stair';
import { BRINK, CORNER, CRATES, FENCE, FENCE_HIGH, FLIGHTS, HIGH, LANDINGS, MORE, POSTS, SLIT, solids } from './plan';
import { TOP } from './where';

export const PLAN: StreetPlan = { id: 'cliff-stair', seed: 1602, bare: true, way: [{ at: [-177, TOP, -58], free: 3 }, { at: [-178.4, TOP, -66], free: 3 }], fronts: [] };
const GROUND: Paint = { scan: 'concrete-stained', tint: [.5, .44, .36], wet: .75, grime: .9 }, SLAB: Paint = { scan: 'paving-slabs', tint: [.72, .68, .62], wet: .8, grime: .6 }, DARK: Paint = { scan: 'wood-dark', tint: [1, .82, .68], wet: .3, grime: .5 }, IRON = painted([.05, .13, .1], { wet: .7, grime: .8 });
const luck = (n: number): number => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
/** the ledge's floor round the deck's end, as far as the village's own begins: corner by corner, against the clock as seen from above */
const FLOOR: readonly (readonly (readonly [number, number])[])[] = [
  [[-186.5, -55.8], [-178.2, -55.8], [-180.2, -58.1], [-180.2, -62.1], [-186.5, -62.1]], [[-180.2, -58.1], [-177.2, -60.7], [-177.2, -62.1], [-180.2, -62.1]], [[-174.9, -58.05], [-172.9, -58.9], [-170.9, -60.9], [-169.9, -62.1], [-177.2, -62.1], [-177.2, -60.7]],
];
function ledge(s: Shape): void {
  const y = TOP + .1; for (const way of FLOOR) for (let i = 1; i + 1 < way.length; i += 2) { const c = [way[0]!, way[i]!, way[i + 1]!, way[i + 2] ?? way[i + 1]!], [a, b, d, e] = c.map(([x, z]): V3 => [x, y, z]); s.quad(a!, b!, d!, e!, GROUND, { uv: c.map(([x, z]) => [x, -z] as const), normal: [0, 1, 0] }); }
  // a row of slabs from the deck over the ledge into the yards
  for (let i = 0; i < 26; i++) { const z = -60.6 - i * 1.05, x = -178.6 + Math.max(0, Math.min(10, i - 6)) * .42; s.at([x + luck(i) * .14, y, z], (luck(i + 50) - .5) * 5, () => s.box([-.46, 0, -.49], [.46, .045, .49], SLAB, { skip: 'y' })); }
  // crates that somebody has stacked there: boards in a frame
  for (const [i, [cx, cy, cz, l, h, w, turn]] of CRATES.entries()) s.at([cx, cy, cz], turn, () => {
    const a = l / 2, b = h / 2, c = w / 2, n = Math.max(3, Math.round(h / .2)); for (let k = 0; k < n; k++) { const v = luck(i * 11 + k), y0 = -b + k * h / n; s.box([-a + .02, y0 + .008, -c + .02], [a - .02, y0 + h / n - .008, c - .02], { scan: 'wood-planks', tint: [.95 + v * .4, .8 + v * .32, .6 + v * .22], wet: .3, grime: .6 }, { skip: k === n - 1 ? 'y' : 'yY' }); }
    for (const x of [-a, a]) for (const z of [-c, c]) s.box([x - .035, -b, z - .035], [x + .035, b + .01, z + .035], DARK); for (const z of [-c, c]) for (const v of [-b + .04, b - .03]) s.box([-a, v - .035, z - .03], [a, v + .035, z + .03], DARK); });
}
/** a railing as the city's own: posts, a handrail and two bars */
function rail(s: Shape, way: readonly (readonly [number, number])[], y = TOP): void {
  for (let i = 0; i + 1 < way.length; i++) { const [ax, az] = way[i]!, [bx, bz] = way[i + 1]!, n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 1.1)), at = (t: number, up: number): V3 => [ax + (bx - ax) * t, y + up, az + (bz - az) * t]; s.tube([at(0, HIGH), at(1, HIGH)], .03, IRON, 6); for (const up of [.42, .74]) s.tube([at(0, up), at(1, up)], .014, IRON, 4); for (let k = 0; k <= n; k++) s.tube([at(k / n, -.1), at(k / n, HIGH)], .02, IRON, 5); }
}
/** old doors, tin and boards on posts: nobody has asked for a way through here since the street was left empty */
function fence(s: Shape): void {
  const LOOKS: readonly Paint[] = [{ scan: 'wood-planks', tint: [1.1, .95, .75], wet: .35, grime: .7 }, { scan: 'metal-sheet', tint: [.5, .64, .6], wet: .5, grime: .85 }, { scan: 'wood-planks', tint: [.5, .74, .7], wet: .35, grime: .75 }, { scan: 'metal-sheet', tint: [.6, .4, .32], wet: .5, grime: .9 }];
  for (let i = 0; i + 1 < FENCE.length; i++) { const [ax, az] = FENCE[i]!, [bx, bz] = FENCE[i + 1]!, l = Math.hypot(bx - ax, bz - az), turn = Math.atan2(-(bz - az), bx - ax) * 180 / Math.PI; s.at([ax, TOP, az], turn, () => {
    let x = 0, k = i * 9; while (x < l - .02) { const w = Math.min(.8 + luck(k) * .5, l - x), h = FENCE_HIGH - luck(k + 20) * .35; s.box([x + .01, .02, -.03], [x + w - .01, h, .03 + luck(k + 40) * .02], LOOKS[Math.floor(luck(k + 60) * 4)]!, { bevel: .008 }); s.box([x - .05, -.1, -.13], [x + .05, FENCE_HIGH + .06, -.03], DARK); x += w; k++; }
    for (const y of [.5, 1.7]) s.box([0, y, -.09], [l, y + .09, -.03], DARK); s.box([l - .05, -.1, -.13], [l + .05, FENCE_HIGH + .06, -.03], DARK); }); }
}
export const shapes: Shapes = () => {
  const climb = new Shape(); stair(climb, FLIGHTS); for (const [x, y, z, top] of LANDINGS) lampOver(climb, [x, y, z], top); for (const [y, way] of MORE) rail(climb, way, y);
  const { look, solids: more, lamps, prints } = streetShapes(PLAN, ({ walls: s }) => { ledge(s); rail(s, BRINK); rail(s, SLIT); rail(s, CORNER); fence(s); for (const [x, y, z, turn] of POSTS) s.at([x, y, z], turn, () => yardLamp(s)); });
  look.shapes['the public stair to the village'] = climb;
  return { look, prints, solids: more, lamps: [...lamps, ...climb.lamps], ground: { solids: [...more.map((q) => ({ ...q, tone: 'wall' as const })), ...solids()] } };
};
