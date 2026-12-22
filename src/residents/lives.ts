// Passers-by, made up: so many of each kind of life (story/lives.json), each with a home, a job and somewhere to go in the evening.
// Whoever lives in a room that somebody designed is written by hand, and does not come from here.
import lives from '../../story/lives.json';
import { Rng } from '../core/rng';
import type { Do } from './doings';
import type { Days, Hour, Place } from './day';
import { paceOf, type Person } from './residents';

interface Life { of: number; voices: readonly string[]; child?: boolean; pace: number; day: readonly { from: number; at: string; do: string; stands?: number }[] }
export const LIVES = lives.lives as unknown as Readonly<Record<string, Life>>;
/** a place, and which of its seats */
interface Seat { p: Place; s: number }
/** They look among so many of the free places nearest to their home, and among fewer each time they have to think again */
const LATE = 0.25, TRIES = 12, NEAR = 24;

/** `n` people for these places, or a few less if there is no room for them. The same ones for the same seed. Whoever could not walk
 *  it all in time is thought of again, somewhere else */
export function passersBy(days: Days, n: number, seed: number | string, kept: readonly Person[] = []): Person[] {
  const places = days.all, rng = new Rng(seed), kinds = Object.entries(LIVES), all = kinds.reduce((s, [, l]) => s + l.of, 0), taken = new Map<string, [number, number][]>(), out: Person[] = [];
  const homes = places.filter((p) => p.tags.includes('home')), long = (a: number, b: number): number => (b - a + 24) % 24 || 24;
  const free = (key: string, from: number, to: number): boolean => !(taken.get(key) ?? []).some(([a, b]) => [-24, 0, 24].some((d) => from + d < b && a < to + d));
  const take = (key: string, from: number, to: number): void => { taken.set(key, [...(taken.get(key) ?? []), [from, to]]); };
  // the places of one kind, the nearest to that home first
  const found = new Map<string, Seat[]>(), { points } = days.ways.net, near = (home: string, tag: string): Seat[] => {
    const key = `${home}>${tag}`; let list = found.get(key); if (list) return list;
    const [hx, hy, hz] = points[home], off = ({ p }: Seat): number => Math.hypot(points[p.id][0] - hx, points[p.id][1] - hy, points[p.id][2] - hz);
    list = places.filter((p) => p.tags.includes(tag)).flatMap((p): Seat[] => (p.inside ? [{ p, s: 0 }] : (p.spots ?? []).map((_, s) => ({ p, s })))).map((x) => ({ x, d: off(x) })).sort((a, b) => a.d - b.d).map(({ x }) => x);
    found.set(key, list); return list;
  };
  for (const p of kept) p.day.forEach((h, i) => take(`${h.at} ${h.spot ?? 0}`, h.from - LATE, h.from + long(h.from, p.day[(i + 1) % p.day.length].from) + LATE));
  for (const [kind, l] of kinds) {
    const many = Math.round((n * l.of) / all);
    for (let i = 0; i < many; i++) for (let again = 0; again < TRIES; again++) {
      const seed = rng.int(1, 2 ** 30), home = rng.pick(homes), day: Hour[] = [], mine: [string, number, number][] = [];
      l.day.forEach((h, k) => {
        const from = h.from, to = from + long(from, l.day[(k + 1) % l.day.length].from);
        if (h.at === 'home') return day.push({ from, at: home.id, do: h.do as Do });
        const some: Seat[] = [], most = Math.max(2, Math.round(NEAR / (1 + again)));
        for (const x of near(home.id, h.at)) { if (x.p.inside || free(`${x.p.id} ${x.s}`, from - LATE, to + LATE)) some.push(x); if (some.length === most) break; }
        // (no room for one more: they stay at home that long)
        if (!some.length) return day.push({ from, at: home.id, do: 'is at home' });
        const { p, s } = rng.pick(some); if (!p.inside) mine.push([`${p.id} ${s}`, from - LATE, to + LATE]);
        day.push({ from, at: p.id, spot: s, do: h.do as Do, ...(h.stands !== undefined && p.round && { stands: h.stands }) });
      });
      const who = { id: `${kind} ${i}`, seed, pace: paceOf(seed, l.pace), voice: (l.child ? null : rng.pick(l.voices)) as Person['voice'], ...(l.child && { kind: 'child' as const }), day };
      if (days.faults([who]).length) continue;
      for (const m of mine) take(...m);
      out.push(who); break;
    }
  }
  return out;
}
