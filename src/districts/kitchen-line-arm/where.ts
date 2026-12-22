// Where the cooks of the long tables stand and their guests sit: for what stands there (look.ts) and for who does (people.ts).
import type { KitchenName } from '../../look/catalogue/kitchen-line';
import type { V3 } from '../../look/parts/shape';
import { beside, TERRACE } from './card';

const DEG = 180 / Math.PI;
/** a row across the terrace every so many metres along the walk; the last part stays free, for whoever makes trouble there */
export const ROWS = [14, 24, 34, 44, 54] as const, /** the terrace's far edge */ EDGE = 19.6;
const /** the stalls' middles, metres from the walk's */ ACROSS = [8.6, 13.2, 17.4] as const;
export interface Stand { along: number; at: V3; turn: number; wide: number; seed: number; cooks: readonly KitchenName[] }
const COOKS: readonly (readonly KitchenName[])[] = [['boiler', 'steamer'], ['wok-rail', 'boiler'], ['steamer', 'steamer'], ['wok-rack'], ['boiler', 'boiler']];
export const STANDS: readonly Stand[] = ROWS.flatMap((s, r) => ACROSS.map((out, i): Stand => { const p = beside(s, out), back = (r + i) % 2 === 0; return { along: s, at: [p.x, TERRACE, p.z], turn: p.turn * DEG + (back ? 180 : 0), wide: 3.1, seed: 200 + r * 17 + i * 5, cooks: COOKS[(r * 2 + i) % 5]! }; }));
/** tables between the rows, each with three or four stools and now and then an umbrella */
export const TABLES = ROWS.slice(0, -1).flatMap((s, r) => [7.6, 10.6, 13.8, 17].flatMap((out, i) => { const p = beside(s + 5 + ((r + i) % 2 ? 0.9 : -0.9), out); return [{ along: s + 5, x: p.x, z: p.z, seed: r * 7 + i * 3, umbrella: (r + i) % 3 === 0 }]; }));
export const out = (s: Stand, a: number, o: number, up = 0): V3 => { const t = s.turn / DEG; return [s.at[0] + Math.cos(t) * a + Math.sin(t) * o, s.at[1] + up, s.at[2] - Math.sin(t) * a + Math.cos(t) * o]; };
/** the stools round a table: x, z, and the angle at which each stands from its middle */
export const stoolsOf = (q: { x: number; z: number; seed: number }): [x: number, z: number, a: number][] => { const n = 3 + q.seed % 2; return Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + q.seed, r = 0.78 + (i * q.seed % 3) * 0.08; return [q.x + Math.cos(a) * r, q.z + Math.sin(a) * r, a]; }); };
