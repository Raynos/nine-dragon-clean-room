// A tower one climbs by steps that turn round a square core, and a deck on top: the crane of the boat builders and the drying tower on the other bank. Drawn and solid out of the same numbers.
import type { Solid } from '../../core/place';
import { rail } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { P } from '../../look/hall/paints';

/** its middle, the paving's height, the half of its core and of the steps round it, and how many flights of so many risers */
export interface Tower { x: number; z: number; y: number; core: number; out: number; flights: number; risers: number; rise: number }
export const topOf = (t: Tower): number => t.y + t.flights * t.risers * t.rise;
/** Its corners in turn, from the south-east round by the north. Flight `i` runs along side i % 4 from one corner to the next */
const SIDES = [[1, 1, 0, -1], [1, -1, -1, 0], [-1, -1, 0, 1], [-1, 1, 1, 0]] as const;
interface Step { x: number; z: number; top: number; hx: number; hz: number }
function treads({ x, z, y, core, out, flights, risers, rise }: Tower): Step[] {
  const all: Step[] = [], mid = (core + out) / 2, half = (out - core) / 2, n = risers - 1, run = core * 2 / n;
  for (let f = 0; f < flights; f++) { const [cx, cz, dx, dz] = SIDES[f % 4]!, low = y + f * risers * rise; for (let i = 0; i < n; i++) { const along = half + (i + .5) * run; all.push({ x: x + cx * mid + dx * along, z: z + cz * mid + dz * along, top: low + (i + 1) * rise, hx: dx ? run / 2 + .02 : half, hz: dz ? run / 2 + .02 : half }); }
    const [ex, ez] = SIDES[(f + 1) % 4]!; all.push({ x: x + ex * mid, z: z + ez * mid, top: low + risers * rise, hx: half, hz: half }); }
  return all;
}
type Rect = readonly [x0: number, x1: number, z0: number, z1: number]; type Run = readonly [ax: number, az: number, bx: number, bz: number];
/** turned with the corner at which the last flight ends: a point of the plan as it is for the corner in the north-west */
const turned = (t: Tower) => { const k = ((t.flights - 2) % 4 + 4) % 4; return (a: number, b: number): readonly [number, number] => { let p: [number, number] = [a, b]; for (let i = 0; i < k; i++) p = [p[1], -p[0]]; return [t.x + p[0], t.z + p[1]]; }; };
/** the deck: the core, and the strip along the side behind the last corner */
const deck = (t: Tower): Rect[] => { const at = turned(t), { core: c, out: o } = t; return ([[-c, -c, c, c], [-o, -c, -c, c]] as const).map(([a, b, d, e]) => { const [x0, z0] = at(a, b), [x1, z1] = at(d, e); return [Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)]; }); };
/** what one holds on to up there: open only where the last step comes up */
const hold = (t: Tower): Run[] => { const at = turned(t), { core: c, out: o } = t; return ([[-c, -o, -o, -o], [-o, -o, -o, c], [-o, c, -c, c], [-c, c, c, c], [c, c, c, -c], [c, -c, -c, -c]] as const).map(([a, b, d, e]) => [...at(a, b), ...at(d, e)]); };
export function drawTower(s: Shape, t: Tower, post: Paint, stone: Paint, wood: Paint, over: number): void {
  const { x, z, y: Y, core, flights, risers, rise } = t, top = topOf(t), storey = risers * rise * 1.5;
  for (const u of [-1, 1]) for (const v of [-1, 1]) { s.box([x + u * core - .13, Y, z + v * core - .13], [x + u * core + .13, top + over, z + v * core + .13], post, { bevel: .02, skip: 'y' }); s.box([x + u * core - .3, Y, z + v * core - .3], [x + u * core + .3, Y + .3, z + v * core + .3], stone, { bevel: .03, skip: 'y' }); }
  for (let y = Y; y < top - 1; y += storey) { const h = Math.min(storey, top - .1 - y); for (const v of [-1, 1]) { s.tube([[x - core, y + .2, z + v * core], [x + core, y + h, z + v * core]], .045, post, 5); s.tube([[x + v * core, y + h, z - core], [x + v * core, y + .2, z + core]], .045, post, 5); for (const q of [[[-core, v * core], [core, v * core]], [[v * core, -core], [v * core, core]]] as const) s.tube(q.map(([a, b]) => [x + a!, y + h, z + b!] as V3), .06, post, 5); } }
  for (const { x: a, z: b, top: up, hx, hz } of treads(t)) s.box([a - hx, up - .07, b - hz], [a + hx, up, b + hz], P.planks, { bevel: .01 });
  // two stringers under each flight
  for (let f = 0; f < flights; f++) { const [cx, cz] = SIDES[f % 4]!, [ex, ez] = SIDES[(f + 1) % 4]!, y = Y + f * risers * rise, long = Math.sign(ex - cx) !== 0; for (const q of [t.out - .08, core + .08]) { const p = (a: number, b: number): readonly [number, number] => (long ? [x + a * core, z + b * q] : [x + a * q, z + b * core]), from = p(cx, cz), to = p(ex, ez); s.tube([[from[0], y + .02, from[1]], [to[0], y + risers * rise - .12, to[1]]], .06, wood, 5); } }
  for (const [x0, x1, z0, z1] of deck(t)) s.box([x0, top - .1, z0], [x1, top, z1], P.planks, { bevel: .02 }); for (const [ax, az, bx, bz] of hold(t)) rail(s, [[ax, top, az], [bx, top, bz]], { high: 1.05, paint: post });
}
export function towerSolids(t: Tower, over: number): Solid[] {
  const top = topOf(t), box = (tone: Solid['tone'], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Solid => ({ tone, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
  return [
    ...treads(t).map((s) => box('floor', s.x - s.hx, s.x + s.hx, s.top - .12, s.top, s.z - s.hz, s.z + s.hz)), ...deck(t).map(([x0, x1, z0, z1]) => box('floor', x0, x1, top - .14, top, z0, z1)),
    ...hold(t).map(([ax, az, bx, bz]) => box('wall', Math.min(ax, bx) - .05, Math.max(ax, bx) + .05, top, top + 1.05, Math.min(az, bz) - .05, Math.max(az, bz) + .05)),
    ...[-1, 1].flatMap((u) => [-1, 1].map((v) => box('wall', t.x + u * t.core - .13, t.x + u * t.core + .13, t.y, top + over, t.z + v * t.core - .13, t.z + v * t.core + .13))),
  ];
}
