import { bag, latest, num, times, type Part } from '../saves';

/** some of a camp are down and the rest still stand: from the first blow until it is full again, and who, by their places.
 *  `hurt`: what health the others have, 0 to 1, where it is not all of it; `seen`: when that was so */
export interface Thinned { from: number; until: number; down: number[]; hurt: Record<number, number>; seen: number }
/** when each camp was last beaten, and each rare last taken, by the city's clock; and the camps that are half beaten */
export interface Camps { beaten: Record<string, number>; rares: Record<string, number>; thinned: Record<string, Thinned> }

const places = (raw: unknown): number[] => (Array.isArray(raw) ? [...new Set(raw.filter((n): n is number => Number.isInteger(n) && n >= 0))] : []);
/** health by place, of those who are not down */
const shares = (raw: unknown, down: readonly number[]): Record<number, number> => Object.fromEntries(Object.entries(bag(raw)).filter((e): e is [string, number] => /^\d+$/.test(e[0]) && !down.includes(Number(e[0])) && typeof e[1] === 'number' && e[1] > 0 && e[1] < 1));
/** what was done before the camp was beaten is over */
const open = (thinned: Record<string, Thinned>, beaten: Record<string, number>): Record<string, Thinned> => Object.fromEntries(Object.entries(thinned).filter(([id, t]) => t.down.length > 0 && !((beaten[id] ?? -Infinity) >= t.from)));
/** two pages thinned the same camp: together, if it was never full in between; else what is newer. Health goes up as well as
 *  down (he falls, and they are whole again), so of that the later word counts */
function both(a: Record<string, Thinned>, b: Record<string, Thinned>): Record<string, Thinned> {
  const out = { ...a };
  for (const [id, y] of Object.entries(b)) {
    const x = out[id];
    if (x && x.from < y.until && y.from < x.until) {
      const down = [...new Set([...x.down, ...y.down])].sort((m, n) => m - n), last = x.seen >= y.seen ? x : y;
      out[id] = { from: Math.min(x.from, y.from), until: Math.max(x.until, y.until), down, hurt: shares(last.hurt, down), seen: last.seen };
    } else out[id] = x && x.until > y.until ? x : y;
  }
  return out;
}
function thinnedOf(raw: unknown): Thinned {
  const t = bag(raw), down = places(t.down);
  return { from: num(t.from, 0, 1e12, 0), until: num(t.until, 0, 1e12, 0), down, hurt: shares(t.hurt, down), seen: num(t.seen, 0, 1e12, 0) };
}
const part: Part<Camps> = {
  id: 'camps', of: 'city',
  fresh: () => ({ beaten: {}, rares: {}, thinned: {} }),
  read: (raw) => {
    const o = bag(raw), beaten = times(o.beaten);
    return { beaten, rares: times(o.rares), thinned: open(Object.fromEntries(Object.entries(bag(o.thinned)).map(([id, x]) => [id, thinnedOf(x)])), beaten) };
  },
  merge: (a, b) => { const beaten = latest(a.beaten, b.beaten); return { beaten, rares: latest(a.rares, b.rares), thinned: open(both(a.thinned, b.thinned), beaten) }; },
};
export default part;
