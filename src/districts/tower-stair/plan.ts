// The stair from the Night Market's square up to the walk round the New Tower: four flights, one behind the other in one straight line, and beside its landings three terraces that hang
// from it, a tea house, a kite maker's and a yard. City metres.
import type { Solid } from '../../core/place';
import { UP } from '../tower-walk/plan';
import { BELOW } from './stands';

/** the square below, and the letter walk above */ export const LOW = 226, HIGH = UP;
/** from side to side. It lies outside the lantern wall at the square's eastern end, and so clear of it */ export const X0 = 63, X1 = 69, MID = 66, WIDE = X1 - X0;
/** m: a flight's length, how much it climbs, how many steps, how long a landing is */ export const RUN = 9.4, RISE = (HIGH - LOW) / 4, STEPS = 34, REST = 4;
/** where one comes on to it from the square: the way in goes west to the square's edge */ export const FOOT = { x0: BELOW.x, z0: BELOW.z0, z1: BELOW.z1 } as const;
/** flight `i` begins here */ export const from = (i: number): number => FOOT.z1 + i * (RUN + REST);
/** the last landing, and where it lies beside the letter walk (x 69.3 to 69.7) */ export const TOP = { z0: from(3) + RUN, z1: 136.3, east: 69.9 } as const;
/** how high the way lies at that z */
export function high(z: number): number { for (let i = 0; i < 4; i++) { if (z < from(i)) return LOW + i * RISE; if (z < from(i) + RUN) return LOW + (i + (z - from(i)) / RUN) * RISE; } return HIGH; }
/** The terraces: which landing (1 to 3), which side, and their ground. One goes on to each over the whole length of its landing */
export const TERRACES = {
  tea: { on: 1, side: -1, x0: 51, x1: X0, z0: 87, z1: 98 }, kites: { on: 2, side: 1, x0: X1, x1: 79, z0: 98.5, z1: 109 }, yard: { on: 3, side: -1, x0: 50, x1: X0, z0: 112.5, z1: 124.5 },
} as const;
export type Terrace = keyof typeof TERRACES;
export const levelOf = (t: Terrace): number => LOW + TERRACES[t].on * RISE; export const landing = (n: number): readonly [number, number] => [from(n - 1) + RUN, from(n)];
/** the tea counter and the kite maker's bench: x, z, and which way whoever stands behind it looks (degrees) */ export const TEA = [53.4, 92.6, 90] as const, KITES = [77, 103.8, -90] as const;
/** low tables with their stools */ export const TABLES: readonly (readonly [x: number, z: number])[] = [[56.4, 89.4], [59.6, 89.6], [56.6, 95.4], [60, 95.2]];
/** what is in the way in the yard: stacks of crates, x, z, and how far out the carton stands beside them */ export const STACKS: readonly (readonly [x: number, z: number, half: number, high: number])[] = [[51.6, 114, 0.9, 1.6], [51.4, 122.8, 0.8, 1.2], [60.8, 123.4, 0.8, 1.2]];
/** m: its parapet, and how thick a floor is */ export const RAIL = 1.05, THICK = 0.35;

/** its railings, each from one place to the next: x, y, z */
export type Run = readonly (readonly [x: number, y: number, z: number])[];
export function rails(): Run[] {
  const out: Run[] = [[[FOOT.x0 + 0.2, LOW, FOOT.z0], [X1, LOW, FOOT.z0], [X1, LOW, FOOT.z1], ...([0, 1] as const).flatMap((i) => [[X1, LOW + i * RISE, from(i)], [X1, LOW + (i + 1) * RISE, from(i) + RUN]] as const)], [[FOOT.x0 + 0.2, LOW, FOOT.z1 + 0.1], [X0, LOW, FOOT.z1 + 0.1], [X0, LOW + RISE, from(0) + RUN]]];
  // (beside a landing with a terrace there is none: it goes from landing to landing on that side)
  out.push([[X0, LOW + RISE, from(1)], [X0, LOW + 2 * RISE, from(1) + RUN], [X0, LOW + 2 * RISE, from(2)], [X0, LOW + 3 * RISE, from(2) + RUN]], [[X1, LOW + 2 * RISE, from(2)], [X1, LOW + 3 * RISE, from(2) + RUN], [X1, LOW + 3 * RISE, from(3)], [X1, HIGH, TOP.z0], [TOP.east, HIGH, TOP.z0]], [[X0, LOW + 3 * RISE, from(3)], [X0, HIGH, TOP.z0], [X0, HIGH, TOP.z1], [TOP.east - 0.9, HIGH, TOP.z1]]);
  for (const t of Object.keys(TERRACES) as Terrace[]) { const { on, side, x0, x1, z0, z1 } = TERRACES[t], y = levelOf(t), [a, b] = landing(on), inn = side < 0 ? x1 : x0, far = side < 0 ? x0 : x1; out.push([[inn, y, b], [inn, y, z1], [far, y, z1], [far, y, z0], [inn, y, z0], [inn, y, a]]); }
  return out;
}
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tone: Solid['tone'] = 'wall'): Solid => ({ tone, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: Math.abs(x1 - x0) / 2, hy: (y1 - y0) / 2, hz: Math.abs(z1 - z0) / 2 });
/** a board from one place to the next that rises along z, its upper face there */
const slope = (x0: number, x1: number, z0: number, y0: number, z1: number, y1: number, thick: number, tone: Solid['tone'], over = 0): Solid => { const long = Math.hypot(z1 - z0, y1 - y0), a = -Math.atan2(y1 - y0, z1 - z0); return { tone, x: (x0 + x1) / 2, y: (y0 + y1) / 2 + over - thick / 2 / Math.cos(a), z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: thick / 2, hz: long / 2, rot: { x: Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) } }; };
/** what one stands on and what is in the way */
export function solids(): Solid[] {
  const out: Solid[] = [box(FOOT.x0, X1, LOW - THICK, LOW, FOOT.z0, FOOT.z1, 'floor'), box(X0, TOP.east, HIGH - THICK, HIGH, TOP.z0, TOP.z1, 'floor')];
  for (let i = 0; i < 4; i++) { out.push(slope(X0, X1, from(i), LOW + i * RISE, from(i) + RUN, LOW + (i + 1) * RISE, 0.3, 'floor')); if (i < 3) out.push(box(X0, X1, LOW + (i + 1) * RISE - THICK, LOW + (i + 1) * RISE, from(i) + RUN, from(i + 1), 'floor')); }
  for (const t of Object.keys(TERRACES) as Terrace[]) { const { x0, x1, z0, z1 } = TERRACES[t], y = levelOf(t); out.push(box(x0, x1, y - THICK, y, z0, z1, 'floor')); }
  for (const run of rails()) run.slice(1).forEach(([bx, by, bz], i) => {
    const [ax, ay, az] = run[i]!, w = 0.07; if (Math.abs(by - ay) > 0.1) { const s = slope(ax - w, ax + w, Math.min(az, bz), Math.min(ay, by), Math.max(az, bz), Math.max(ay, by), 1.5, 'wall', RAIL); out.push(s); return; }
    out.push(box(Math.min(ax, bx) - w, Math.max(ax, bx) + w, ay - 0.3, ay + RAIL, Math.min(az, bz) - w, Math.max(az, bz) + w));
  });
  const tea = levelOf('tea'), kites = levelOf('kites'), yard = levelOf('yard');
  out.push(box(TEA[0] - 0.45, TEA[0] + 0.45, tea, tea + 1.05, TEA[1] - 1.9, TEA[1] + 1.9), box(KITES[0] - 0.45, KITES[0] + 0.45, kites, kites + 1, KITES[1] - 1.8, KITES[1] + 1.8));
  for (const [x, z] of TABLES) out.push(box(x - 0.4, x + 0.4, tea, tea + 0.72, z - 0.4, z + 0.4)); 
  // (the crates, and the carton that leans on them: each as wide as it is drawn, shapes.ts)
  for (const [x, z, h, up] of STACKS) { const [a, b] = x < 55 ? [[-0.3, 0.3], [-0.6, 0.65]] as const : [[-0.7, 0.05], [-0.35, 0.25]] as const, cx = x + h * 0.5, cz = z + h * 0.6; out.push(box(x + a[0], x + a[1], yard, yard + up, z + b[0], z + b[1]), box(cx - 0.33, cx + 0.33, yard, yard + 0.6, cz - 0.33, cz + 0.33)); }
  // the red posts of the gate below and of the tea house's roof
  for (const x of [X0 + 0.3, X1 - 0.3]) out.push(box(x - 0.2, x + 0.2, LOW, LOW + 4.6, FOOT.z1 - 0.5, FOOT.z1 - 0.1)); for (const x of [52, 61.6]) for (const z of [88, 97]) out.push(box(x - 0.13, x + 0.13, tea, tea + 3, z - 0.13, z + 0.13));
  return out;
}
