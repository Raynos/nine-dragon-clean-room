// Stairs that fold back on themselves, flight over flight: the arrow shows him their own points, one after the other, and not the corners it finds over the felt floors. There the flight over his head, or
// the one behind the rope, lay as near as his own: on 24 December 2026 everybody who was sent up or down the Hanging Village's lost a minute or two at its landings.
import type { Vec } from '../core/hook';
import { FOLDS as VILLAGE } from '../districts/hanging-village/folds';
import { FLIGHTS as YARD } from '../districts/yard-stair/where';

/** a stair's points from its foot to its head */ export type Fold = readonly Vec[];
/** m from a flight's end that he stands on the landing before it */ const STANDS = 0.5;
/** each flight by its x, its two z and its two heights, the lowest first */
const stair = (flights: readonly { x: number; from: number; to: number; y0: number; y1: number }[]): Fold => flights.flatMap(({ x, from, to, y0, y1 }) => { const out = Math.sign(to - from) * STANDS; return [{ x, y: y0, z: from - out }, { x, y: y1, z: to + out }]; });
const LANE = 395, RISE = (412 - LANE) / 3;
/** the gardeners' stair (FLIGHTS of cloud-gardens/climb.ts, which brings its looks with it) */
export const GARDENERS = stair([[203.55, -139.7, -130.5], [204.95, -130.5, -139.7], [203.55, -139.7, -130.5]].map(([x, from, to], i) => ({ x: x!, from: from!, to: to!, y0: LANE + RISE * i, y1: LANE + RISE * (i + 1) })));
/** the end of the stair up the cliff to the Kite Roofs (CLIFF of kite-roofs/stair.ts): under its middle landing lies the net, and whoever is in it goes round to the foot of the last flight but one */
export const CLIFF: Fold = [[165.453, 389.61, -131.8], [165.453, 392.33, -126.6], [167.029, 392.33, -126.6], [167.029, 395.055, -131.8]].map(([x, y, z]) => ({ x: x!, y: y!, z: z! }));
/** The narrow ones, one body wide, whose flights lie closer together than the felt floors can tell */
export const FOLDS: readonly Fold[] = [...VILLAGE, stair(YARD), GARDENERS, CLIFF];
/** where somebody is on it: m along from its foot, and m off its line (up and down counts three times: the next flight hangs 3 m over this one) */
export interface On { p: Vec; fold: Fold; s: number; off: number }
/** m off its line: so near somebody is on the stair; so near a corner of the floors is one of its own; m of it that are worth its own points */
const NEAR = 1.6, ITS = 1.3, SHORT = 2, /** m: a point so near is behind him */ PASSED = 0.3;
const last = <T>(all: readonly T[], is: (t: T) => boolean): number => { let i = all.length - 1; while (i >= 0 && !is(all[i]!)) i--; return i; };
const gap = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** m along to each of its points */
const longs = new Map<Fold, readonly number[]>(), alongs = (f: Fold): readonly number[] => { let l = longs.get(f); if (!l) longs.set(f, l = f.reduce<number[]>((all, p, i) => [...all, i ? all[i - 1]! + gap(f[i - 1]!, p) : 0], [])); return l; };
export function on(fold: Fold, p: Vec): On {
  const at = alongs(fold); let s = 0, off = Infinity;
  for (let i = 1; i < fold.length; i++) { const a = fold[i - 1]!, b = fold[i]!, l = gap(a, b) || 1, k = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y) + (p.z - a.z) * (b.z - a.z)) / (l * l))), d = Math.hypot(p.x - a.x - (b.x - a.x) * k, 3 * (p.y - a.y - (b.y - a.y) * k), p.z - a.z - (b.z - a.z) * k); if (d < off) { off = d; s = at[i - 1]! + l * k; } }
  return { p, fold, s, off };
}
/** the stair he is on */
export const onFold = (p: Vec, near = NEAR, all: readonly Fold[] = FOLDS): On | null => { let best: On | null = null; for (const f of all) { const [a, b] = [f[0]!, f.at(-1)!]; if (p.y < a.y - 2 || p.y > b.y + 2 || Math.hypot(p.x - a.x, p.z - a.z) > 40) continue; const o = on(f, p); if (o.off < near && (!best || o.off < best.off)) best = o; } return best; };
/** a point of such a stair on the way */ export type Step = Vec & { readonly fold?: true };
/** The way over the floors, but on such a stair by its own points */
export function folded(path: readonly Vec[], all: readonly Fold[] = FOLDS): Step[] {
  let out: Step[] = [...path];
  for (const f of all) {
    const its = out.map((p) => on(f, p)), i = its.findIndex((o) => o.off < ITS), j = last(its, (o) => o.off < ITS); if (i < 0 || j <= i) continue; const a = its[i]!.s, b = its[j]!.s; if (Math.abs(b - a) < SHORT) continue;
    const at = alongs(f), between = f.flatMap((p, k): Step[] => (at[k]! > Math.min(a, b) - PASSED && at[k]! < Math.max(a, b) + PASSED && (i > 0 || gap(p, out[0]!) > PASSED) ? [{ ...p, fold: true }] : [])); if (b < a) between.reverse();
    /* (a corner of the floors that lies at one of its points goes: a hand's breadth beside the flight's middle he runs along its rail, and at the rail's end he hung for 143 s) */ const same = (k: number): boolean => k > 0 && k < out.length - 1 && between.some((p) => gap(p, out[k]!) <= PASSED);
    out = [...out.slice(0, same(i) ? i : i + 1), ...between, ...out.slice(same(j) ? j + 1 : j)];
  }
  return out;
}
/** The next point of the stair he is on, upwards or downwards; null at its end. One that he only stands beside, on the landing, is still before him: from there he ran at the next flight through its rope */
export function next({ p, fold, s }: On, up: boolean): Step | null { const at = alongs(fold), ahead = (l: number, k: number): boolean => (up ? l > s + PASSED : l < s - PASSED) || (Math.abs(l - s) <= PASSED && gap(p, fold[k]!) > PASSED), k = up ? at.findIndex(ahead) : last(at.map((l, i) => ahead(l, i)), (is) => is); return k < 0 ? null : { ...fold[k]!, fold: true }; }
/** `q` lies up or down such a stair that he isn't on: the point on his own height where he gets on to it. Null: it lies on none, or he is on it, or none of its landings is at his height */
export function enters(p: Vec, q: Vec): Step | null {
  const it = onFold(q); if (!it || Math.abs(q.y - p.y) < 1.2 || onFold(p)?.fold === it.fold) return null; let best: Vec | null = null;
  for (const v of it.fold) if (Math.abs(v.y - p.y) < 1.2 && (!best || gap(v, p) < gap(best, p))) best = v; return best && gap(best, p) > PASSED ? { ...best, fold: true } : null;
}
/** m along it from where he is to its foot and to its head */
export const ends = ({ fold, s }: On): readonly [down: number, up: number] => [s, alongs(fold).at(-1)! - s];
