import { bag, latest, num, times, type Part } from '../saves';

/** some of a camp are down and the rest still stand: from the first blow until it is full again, and who, by their places */
export interface Thinned { from: number; until: number; down: number[] }
/** when each camp was last beaten, and each rare last taken, by the city's clock; and the camps that are half beaten */
export interface Camps { beaten: Record<string, number>; rares: Record<string, number>; thinned: Record<string, Thinned> }

const places = (raw: unknown): number[] => (Array.isArray(raw) ? [...new Set(raw.filter((n): n is number => Number.isInteger(n) && n >= 0))] : []);
/** what was done before the camp was beaten is over */
const open = (thinned: Record<string, Thinned>, beaten: Record<string, number>): Record<string, Thinned> => Object.fromEntries(Object.entries(thinned).filter(([id, t]) => t.down.length > 0 && !((beaten[id] ?? -Infinity) >= t.from)));
/** two pages thinned the same camp: together, if it was never full in between; else what is newer */
function both(a: Record<string, Thinned>, b: Record<string, Thinned>): Record<string, Thinned> {
  const out = { ...a };
  for (const [id, y] of Object.entries(b)) {
    const x = out[id];
    out[id] = !x ? y : x.from < y.until && y.from < x.until ? { from: Math.min(x.from, y.from), until: Math.max(x.until, y.until), down: [...new Set([...x.down, ...y.down])].sort((m, n) => m - n) } : x.until > y.until ? x : y;
  }
  return out;
}
const part: Part<Camps> = {
  id: 'camps', of: 'city',
  fresh: () => ({ beaten: {}, rares: {}, thinned: {} }),
  read: (raw) => {
    const o = bag(raw), beaten = times(o.beaten);
    return { beaten, rares: times(o.rares), thinned: open(Object.fromEntries(Object.entries(bag(o.thinned)).map(([id, x]) => { const t = bag(x); return [id, { from: num(t.from, 0, 1e12, 0), until: num(t.until, 0, 1e12, 0), down: places(t.down) }]; })), beaten) };
  },
  merge: (a, b) => { const beaten = latest(a.beaten, b.beaten); return { beaten, rares: latest(a.rares, b.rares), thinned: open(both(a.thinned, b.thinned), beaten) }; },
};
export default part;
