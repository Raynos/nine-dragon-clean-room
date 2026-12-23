// The way to Szeto's gantry: out through the rail at the north end of the street, thirty steel steps down along its edge, and through a flap in her tarpaulin
// (szeto.ts). In the street's own metres (where.ts): x south along it, y over its floor, z out to the drop.
import type { Solid } from '../../core/place';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { DARK, IRON, RED, beam, rod, tin } from './steel';
import { HALF, OUT, spot } from './where';

const RAD = Math.PI / 180;
/** where the rail of the street is open, and the flap below: from and to along the street */
export const OPEN = { from: 1.4, to: 2.7 } as const, FLAP = { from: 8.7, to: 10.3, high: 2.4 } as const;
/** the steps: from where, how many, how deep and high each; their two sides; the lower landing: how far it goes along the street and out to her deck */
const DOWN = 6, STEPS = 30, FROM = 2.75, RUN = 7.7 / STEPS, RISE = DOWN / STEPS, IN = 2.95, OUTER = 4.2, END = FROM + (STEPS - 1) * RUN, LOW = { from: 8.4, to: 11.7, far: 7 } as const, /** where the tarpaulin hangs */ CLOTH = 6.5, TOP = 1.3;
const PLATE: Paint = { ...IRON, tint: [0.5, 0.48, 0.47] }, EDGE: Paint = { scan: 'plain', tint: [0.75, 0.5, 0.06], grime: 0.5 };
/** a box of the street's own metres; `turn`: degrees more, for one that looks along the street */
export const solid = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, more: Partial<Solid> = {}): Solid => { const [x, y, z] = spot((x0 + x1) / 2, (z0 + z1) / 2, (y0 + y1) / 2), half = (OUT * RAD) / 2; return { tone: 'wall', x, y, z, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, rot: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) }, ...more }; };
/** An unseen edge across the street's way. (One holds only from one side of its own z: the drop has to lie on the other one: 1 to the south, -1 to the north) */
export const across = (x: number, y0: number, y1: number, z0: number, z1: number, edge: 1 | -1): Solid => { const half = ((OUT + 90) * RAD) / 2; return { ...solid(x - 0.04, x + 0.04, y0, y1, z0, z1), hx: (z1 - z0) / 2, hz: 0.04, rot: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) }, edge }; };
/** how high over the street's floor one stands on step i, and where that begins */
const step = (i: number): { x: number; y: number } => ({ x: FROM + i * RUN, y: -(i + 1) * RISE });

/** how high one stands there over the street's floor (negative: below it); null: there is nothing of this stair */
export function footing(x: number, z: number): number | null {
  if (x > TOP && x < FROM && z > HALF && z < OUTER) return 0; if (x >= FROM && x < END && z > IN && z < OUTER) return step(Math.floor((x - FROM) / RUN)).y;
  return (x >= END && x < LOW.to && z > IN && z < LOW.far) || (x > LOW.from && x < LOW.to && z >= OUTER && z < LOW.far) ? -DOWN : null;
}
/** what he stands on, and what holds him on it: a rail on every open side with an unseen edge over it */
export function solidsOfWay(): Solid[] {
  // (floors half a metre deep, whatever is drawn, as the street's is)
  const RAIL = 1.1, HOLDS = 5, out: Solid[] = [], floor = (x0: number, x1: number, y: number, z0: number, z1: number): void => { out.push(solid(x0, x1, y - 0.5, y, z0, z1, { tone: 'floor', floor: 'metal' })); };
  /** a rail along the street, or across it, with the drop on that side */
  const along = (x0: number, x1: number, y: number, z: number, side: 1 | -1): void => { out.push(solid(x0, x1, y, y + RAIL, z - 0.04, z + 0.04), solid(x0, x1, y + RAIL, y + HOLDS, z - 0.04, z + 0.04, { edge: side })); }, over = (x: number, y: number, z0: number, z1: number, side: 1 | -1): void => { out.push(solid(x - 0.04, x + 0.04, y, y + RAIL, z0, z1), across(x, y + RAIL, y + HOLDS, z0, z1, side)); };
  floor(TOP, FROM, 0.014, HALF, OUTER); along(TOP, FROM, 0, OUTER, 1); over(TOP, 0, HALF + 0.05, OUTER, -1); over(FROM, 0, HALF + 0.05, IN, 1);
  for (let i = 0; i < STEPS - 1; i++) { const { x, y } = step(i); floor(x, x + RUN, y, IN, OUTER); along(x, x + RUN, y, IN, -1); along(x, x + RUN, y, OUTER, 1); }
  floor(END, LOW.to, -DOWN, IN, OUTER + 0.05); floor(LOW.from, LOW.to, -DOWN, OUTER + 0.05, LOW.far); along(END, LOW.to, -DOWN, IN, -1); over(LOW.to, -DOWN, IN, LOW.far - 0.08, 1); over(LOW.from, -DOWN, OUTER + 0.05, LOW.far - 0.08, -1); along(LOW.from, END, -DOWN, OUTER + 0.05, -1);
  // (beside the flap hangs the tarpaulin: nobody goes through that from here either)
  along(LOW.from, FLAP.from, -DOWN, CLOTH - 0.05, 1); along(FLAP.to, LOW.to, -DOWN, CLOTH - 0.05, 1);
  return out;
}
/** a flat bar on its edge between two points of any height */
function bar(s: Shape, [x0, y0, z]: V3, [x1, y1]: V3, high: number, wide: number, paint: Paint): void {
  const a = z - wide / 2, b = z + wide / 2; s.quad([x0, y0 - high, b], [x1, y1 - high, b], [x1, y1, b], [x0, y0, b], paint); s.quad([x1, y1 - high, a], [x0, y0 - high, a], [x0, y0, a], [x1, y1, a], paint);
  s.quad([x0, y0, b], [x1, y1, b], [x1, y1, a], [x0, y0, a], paint); s.quad([x0, y0 - high, a], [x1, y1 - high, a], [x1, y1 - high, b], [x0, y0 - high, b], paint);
}
/** (drawn in the street's metres: whoever calls it has turned the shape) */
export function wayDown(s: Shape): void {
  const pipe = (...at: V3[]): void => { for (const h of [0.55, 1.05]) s.tube(at.map(([x, y, z]): V3 => [x, y + h, z]), 0.024, IRON, 7); }, foot = (x: number, y: number, z: number): void => rod(s, x, z, y - 0.05, y + 1.07, 0.024, IRON);
  const deck = (x0: number, x1: number, y: number, z0: number, z1: number): void => { const n = Math.max(1, Math.round((x1 - x0) / 1.1)), m = Math.max(1, Math.round((z1 - z0) / 1.4)); for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const a = x0 + ((x1 - x0) * i) / n, b = z0 + ((z1 - z0) * k) / m; s.box([a + 0.006, y - 0.03, b + 0.006], [a + (x1 - x0) / n - 0.006, y + ((i + k) % 3) * 0.002, b + (z1 - z0) / m - 0.006], PLATE, { bevel: 0.006 }); } };
  // the upper landing on two short beams of the street's girder, and a yellow lip where the street ends
  deck(TOP, FROM, 0.014, HALF + 0.02, OUTER); s.box([OPEN.from, 0.016, HALF - 0.02], [OPEN.to, 0.026, HALF + 0.08], EDGE); for (const x of [TOP + 0.12, FROM - 0.12]) beam(s, [x, -0.03, HALF], [x, -0.03, OUTER + 0.06], 0.26, 0.14, RED); beam(s, [TOP, -0.03, OUTER - 0.07], [FROM, -0.03, OUTER - 0.07], 0.2, 0.12, RED);
  pipe([OPEN.from, 0, HALF - 0.1], [TOP + 0.03, 0, HALF + 0.1], [TOP + 0.03, 0, OUTER - 0.03], [FROM, 0, OUTER - 0.03], [END, -DOWN, OUTER - 0.03]); pipe([OPEN.to, 0, HALF - 0.1], [FROM, 0, IN + 0.03], [END, -DOWN, IN + 0.03], [LOW.to - 0.03, -DOWN, IN + 0.03], [LOW.to - 0.03, -DOWN, LOW.far - 0.2]); pipe([END, -DOWN, OUTER + 0.08], [LOW.from + 0.03, -DOWN, OUTER + 0.08], [LOW.from + 0.03, -DOWN, LOW.far - 0.2]);
  for (const [x, z] of [[OPEN.from, HALF - 0.1], [OPEN.to, HALF - 0.1], [TOP + 0.03, OUTER - 0.03], [FROM, OUTER - 0.03], [FROM, IN + 0.03]] as const) foot(x, 0, z);
  // the steps between two bars
  for (const z of [IN + 0.03, OUTER - 0.03]) bar(s, [FROM - 0.02, 0, z], [END + 0.02, -DOWN + 0.02, z], 0.26, 0.05, RED);
  for (let i = 0; i < STEPS - 1; i++) { const { x, y } = step(i); s.box([x - 0.015, y - 0.035, IN + 0.06], [x + RUN, y, OUTER - 0.06], PLATE, { bevel: 0.005 }); s.box([x - 0.018, y - 0.03, IN + 0.06], [x + 0.03, y + 0.004, OUTER - 0.06], i % 5 ? DARK : EDGE); if (i % 5 === 4) for (const z of [IN + 0.03, OUTER - 0.03]) foot(x + RUN / 2, y, z); }
  // the lower landing, hung from the street and made fast to her deck
  deck(END, LOW.to, -DOWN, IN, OUTER + 0.05); deck(LOW.from, LOW.to, -DOWN, OUTER + 0.05, LOW.far - 0.02); for (const x of [LOW.from + 0.1, END + 0.2, LOW.to - 0.1]) beam(s, [x, -DOWN - 0.03, x < END ? OUTER : IN - 0.05], [x, -DOWN - 0.03, LOW.far + 0.1], 0.26, 0.14, RED);
  for (const [x, z] of [[END, IN + 0.03], [LOW.to - 0.03, IN + 0.03], [LOW.to - 0.03, 4.9], [LOW.to - 0.03, LOW.far - 0.2], [LOW.from + 0.03, OUTER + 0.08], [LOW.from + 0.03, LOW.far - 0.2], [END, OUTER + 0.08]] as const) foot(x, -DOWN, z);
  for (const x of [6, LOW.to - 0.1]) { const y = x < END ? -((x - FROM) / RUN) * RISE - 0.1 : -DOWN; beam(s, [x, -0.62, HALF], [x, -0.62, OUTER + 0.2], 0.24, 0.14, RED); for (const z of [IN - 0.03, OUTER + 0.03]) rod(s, x, z, y, -0.62, 0.018, DARK); }
  // what one finds the way by when it is dark: a tin at the head of the steps, one at the flap
  tin(s, [TOP + 0.2, 0.016, OUTER - 0.25], 12); tin(s, [LOW.to - 0.35, -DOWN + 0.004, CLOTH - 0.45], 26);
}
