// The railings of the open stair up to Tower Road. The city has none at the ends of the four large landings, nor at the last piece of their west side: there one
// walked off, up to 80 m down. These close them (and two iron bridges with them, to houses nobody has dressed). Over each railing at the drop stands an unseen
// edge that holds him on foot, and him alone (src/core/physics.ts, `edge`).
import type { Solid } from '../../core/place';
import type { Paint, Shape } from '../../look/parts/shape';
import { painted } from '../../look/things/make';
import type { Flights } from '../station-road/stair';
import told from './stair.json';

const HIGH = 1.1, HOLDS = 4.6, /** a place inside the stair: the drop lies on the other side of a railing */ INSIDE = [116.6, -106] as const;
type Bar = readonly [number, number, number, number, number, number, number, number];
/** at each large landing: along the south end, the last piece in the west, and the north end (x, z to x, z), a hand in from the slab's edge */
const OPEN = [[111.2, -98.5, 116, -99.2], [109.96, -107.05, 109.4, -111.3], [109.4, -111.3, 114.2, -112]] as const;
const MORE: readonly Bar[] = [270, 290, 310, 330].flatMap((y) => OPEN.map(([a, b, c, d]): Bar => [a, y + HIGH / 2, b, c, y + HIGH / 2, d, HIGH, .1]));
const all = told as unknown as Flights;
/** the stair as it is drawn: the city's pieces and these */
export const FLIGHTS: Flights = { ...all, beams: [...all.beams, ...MORE.map((q) => [...q])] };
/** its level railings at the drop, all in the west: on the flights themselves a leap ends on the next one */
const RAILS = (FLIGHTS.beams as unknown as readonly Bar[]).filter(([ax, ay, , bx, by, , high, wide]) => wide < .5 && high === HIGH && Math.abs(ay - by) < .01 && ay > 255 && Math.min(ax, bx) < 115);
/** the city's low walls in line with the last rail, beside the topmost flight and (the second, its top at 330) the landing below it: one leapt over both, 40 m down and more */
const PARAPETS: readonly Bar[] = [[114.2, 330 + HIGH / 2, -112, 120.2, 330 + HIGH / 2, -112.84, HIGH, .1], [120.2, 330 - HIGH / 2, -112.84, 126.7, 330 - HIGH / 2, -113.76, HIGH, .1]];
const upright = ([ax, ay, az, bx, , bz]: Bar, low: number, high: number, more: number): Solid & { rot: NonNullable<Solid['rot']> } => { const t = Math.atan2(-(bz - az), bx - ax) / 2, foot = ay - HIGH / 2; return { tone: 'wall', x: (ax + bx) / 2, y: foot + (low + high) / 2, z: (az + bz) / 2, hx: Math.hypot(bx - ax, bz - az) / 2 + more, hy: (high - low) / 2, hz: .05, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; };
export const solids = (): Solid[] => [...MORE.map((q) => upright(q, -.1, HIGH, .04)), ...[...RAILS, ...PARAPETS].map((q): Solid => { const s = upright(q, HIGH, HIGH + HOLDS, .08), yaw = 2 * Math.atan2(s.rot.y, s.rot.w); return { ...s, edge: (s.x - INSIDE[0]) * Math.sin(yaw) + (s.z - INSIDE[1]) * Math.cos(yaw) > 0 ? 1 : -1 }; })];

type Hung = readonly [number, number, number, number, number, number, number, number];
const HUNG = (told as unknown as { hung: readonly Hung[] }).hung, TREADS = HUNG.filter((q) => !q[7]).sort((a, b) => a[1] - b[1]);
const STONE: Paint = { scan: 'concrete-stained', tint: [.74, .7, .64], wet: .8, grime: 1 }, TILE: Paint = { scan: 'tile-worn', tint: [1.1, 1, .88], wet: .7, grime: .9 }, TIN: Paint = { scan: 'metal-sheet', tint: [.6, .15, .11], wet: .7, grime: 1 }, RUST: Paint = { scan: 'metal-flaking', tint: [.9, .42, .3], wet: .6, grime: 1 }, IRON = painted([.05, .13, .1], { wet: .7, grime: .8 });
/** The covered stair outside on the row of houses, over the city's bare slabs: worn concrete with tiles on it, and red tin for its roofs. Nobody goes up there yet: its foot is caged */
export function hung(s: Shape): void {
  for (const [x, y, z, l, h, w, turn, roof] of HUNG) s.at([x, y, z], turn, () => {
    const a = l / 2 + .012, b = h / 2 + .012, c = w / 2 + .012; if (roof) { s.box([-a, -b, -c], [a, b, c], TIN, { bevel: .015 }); for (let i = 0; i < 6; i++) { const e = -a + .14 + i * (2 * a - .28) / 5; s.box([e - .025, b, -c], [e + .025, b + .035, c], TIN, { skip: 'y' }); } for (const e of [-1, 1]) s.box([-a, -b - .05, e * c - .03], [a, b + .02, e * c + .03], RUST, { bevel: .01 }); return; }
    s.box([-a, -b, -c], [a, b - .05, c], STONE, { bevel: .025 }); s.box([-a - .01, b - .05, -c - .02], [a + .01, b, c + .02], TILE, { bevel: .015, skip: 'y' }); for (const e of [-1, 1]) s.box([-a * .8, -b - .1, e * c * .7 - .06], [a * .8, -b, e * c * .7 + .06], RUST, { skip: 'Y' });
  });
  for (const { at, turn, wide, low, high } of CAGE) s.at(at, turn, () => { for (const y of [low + .1, (low + high) / 2, high - .05]) s.box([-wide / 2, y - .03, -.03], [wide / 2, y + .03, .03], IRON, { bevel: .008 }); for (let i = 0; i <= 11; i++) { const x = -wide / 2 + wide * i / 11; s.box([x - (i % 11 ? .011 : .035), low, i % 11 ? -.011 : -.035], [x + (i % 11 ? .011 : .035), high, i % 11 ? .011 : .035], IRON, { skip: 'yY' }); } });
}
/** the cage: before the second tread, and along the outside of the next four, from the ground up to over a man's reach */
const CAGE = (() => {
  const foot = 250.2, side = TREADS.slice(1, 5).map(([x, y, z, l, , w, turn]) => { const t = turn * Math.PI / 180, out = Math.sin(t) * -1 + Math.cos(t) * 1 > 0 ? 1 : -1; return { at: [x + Math.sin(t) * out * (w / 2 + .08), 0, z + Math.cos(t) * out * (w / 2 + .08)] as const, turn, wide: l + .1, low: foot, high: y + 2.4 }; });
  const [x, y, z, l, , w, turn] = TREADS[1]!, t = turn * Math.PI / 180, before = TREADS[0]!, along = Math.cos(t) * (before[0] - x) - Math.sin(t) * (before[2] - z) > 0 ? 1 : -1; return [...side, { at: [x + Math.cos(t) * along * (l / 2 + .06), 0, z - Math.sin(t) * along * (l / 2 + .06)] as const, turn: turn + 90, wide: w + .2, low: foot, high: y + 2.4 }];
})();
export const cageSolids = (): Solid[] => CAGE.map(({ at: [x, , z], turn, wide, low, high }) => { const t = turn * Math.PI / 360; return { tone: 'wall', x, y: (low + high + 1) / 2, z, hx: wide / 2, hy: (high + 1 - low) / 2, hz: .06, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; });
