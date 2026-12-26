// Pieces of railing that close a gap beside a way: where one railing ended and the next one, or a wall, began a step or two farther on, and he walked out between them (tests/zone/rails-hold.test.ts with
// GAPS=1 finds such places). One list for the whole city, side-rails/<city>.json, whoever's district it is. One sees each of them (painters/side-rails.ts), and each is solid: its bodies lie with the
// district's others in bodies/<city>/<of>.json, written there out of this list by tools/zone/side-rails.mjs, so that the arrow's floors, the tests and the game all have them. Nothing unseen stands over them.
import now from '../../../pages/city/now.json';
import type { Row } from './bodies';

export type V3 = readonly [x: number, y: number, z: number];
/** `of`: the district it comes and goes with, or NOBODYS. `line`: along its foot, on the floor, in the city's metres. `bars`: which of its pieces (0 is the first) get only a body, because the city's own bars are seen there. `on`: a place on his side of it, x and z. `ledge`: where no drop is at once behind it, but a ledge outside the railing as high as the way, off which he falls or where he is stuck (x, z, x, z). `from`: where it stands on a wall, the height he comes from, a bench before it, say. `why`: what was open there, and how deep */
export interface SideRail { of: string; line: readonly V3[]; bars?: readonly number[]; on: readonly [x: number, z: number]; ledge?: readonly [x0: number, z0: number, x1: number, z1: number]; from?: number; slit?: true; paint?: 'iron' | 'red' | 'green'; why: string }
/** on the city's own ground, where no district is: its bodies stand there from the start (open.ts) */ export const NOBODYS = 'city';
const FILES = import.meta.glob<readonly SideRail[]>('./side-rails/*.json', { import: 'default' });
export const sideRails = async (city = now.city): Promise<readonly SideRail[]> => (await FILES[`./side-rails/${city}.json`]?.()) ?? [];

/** m: how high it is; a step lower than a level one's, over steps, which drop away under whoever runs down them, its body goes higher */
export const HIGH = 1.1, STEEP = 1.4, /** half as thick */ THIN = .05, /** its ends reach so far into what stands there */ INTO = .04;
const round = (v: number): number => Math.round(v * 100) / 100;
/** its bodies, one for each straight piece: a box where it is level, and where it climbs the corners of a leaning one with upright ends */
export function bodiesOfRail({ line }: SideRail): Row[] {
  return line.slice(1).map((q, i): Row => {
    const p = line[i]!, flat = Math.hypot(q[0] - p[0], q[2] - p[2]), ux = (q[0] - p[0]) / flat, uz = (q[2] - p[2]) / flat, a: V3 = [p[0] - ux * INTO, p[1], p[2] - uz * INTO], b: V3 = [q[0] + ux * INTO, q[1], q[2] + uz * INTO];
    const up = Math.abs(b[1] - a[1]), high = up < .1 ? HIGH : STEEP, x = (a[0] + b[0]) / 2, y = (a[1] + b[1] + high) / 2, z = (a[2] + b[2]) / 2, box = [round(x), round(y), round(z), round(flat / 2 + INTO), round((high + up) / 2), THIN, round(Math.atan2(-uz, ux) * 180 / Math.PI)] as const; if (up < .1) return box;
    return [...box, [a, b].flatMap((v) => [0, high].flatMap((h) => [1, -1].flatMap((s) => [round(v[0] - uz * THIN * s - x), round(v[1] + h - y), round(v[2] + ux * THIN * s - z)])))];
  });
}
/** what of it is still to be drawn: its line without those pieces */
export const seenOf = ({ line, bars = [] }: SideRail): V3[][] => line.slice(1).reduce<V3[][]>((l, b, i) => { if (bars.includes(i)) return l; const a = line[i]!, last = l.at(-1); if (last && last.at(-1) === a) last.push(b); else l.push([a, b]); return l; }, []);
