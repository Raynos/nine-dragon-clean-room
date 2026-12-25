// The quicker way to something far off: from any travel stop the map takes him at once to every other one. On a long way on foot the tracker says how near the next one is; the arrow goes on
// leading him on foot. (Between two homes of The Windows Still Dark a player would have walked 1,850 m past three stops, and nothing told him)
import type { Vec } from '../../core/hook';

/** m on foot under which nobody needs telling; of that way, what the two short ones to a stop and from a stop may take together; s the answer stands, so that the line doesn't flicker */
export const LONG = 300, SHARE = 0.5, KEPT = 5;
/** m: so near he stands at it, and the map opens the way (NEAR of ../open/city-chart.ts) */ const HERE = 4;
/** m on foot from one place to another; null if nobody can walk there */
export type OnFoot = (a: Vec, b: Vec) => number | null;
const gap = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** The stop he can walk to soonest, if going by it is so much shorter than the `long` metres on foot. No way on foot is shorter than the straight line, so most stops are never asked about */
export function quicker(him: Vec, goal: Vec, long: number, stops: readonly Vec[], foot: OnFoot): { stop: Vec; far: number } | null {
  if (!(long > LONG) || !Number.isFinite(long)) return null;
  const least = (most: number, way: (s: Vec) => number | null, straight: (s: Vec) => number): { stop: Vec; far: number } | null => {
    let best: { stop: Vec; far: number } | null = null;
    for (const [stop, d] of stops.map((s) => [s, straight(s)] as const).sort((a, b) => a[1] - b[1])) { if (d >= (best?.far ?? most)) break; const far = way(stop); if (far !== null && far < (best?.far ?? most)) best = { stop, far }; }
    return best;
  };
  const most = long * SHARE, to = least(most, (s) => foot(him, s), (s) => gap(him, s)); if (!to) return null;
  const from = least(most - to.far, (s) => foot(s, goal), (s) => gap(s, goal)); return from && from.stop !== to.stop ? to : null;
}
/** what the tracker says of it, so far off on foot */
export const saysOf = (far: number): string => (far <= HERE ? 'Quicker: open the map here' : `Quicker: travel stop, ${far < 10 ? Math.ceil(far) : Math.round(far / 10) * 10} m`);

/** One for each goal: the line or nothing, asked as often as one likes. Which stop it is stands for KEPT seconds, the metres to it are his own each time. `clock` in s; none while a beat plays */
export function keeps(stops: readonly Vec[], foot: OnFoot): ((him: Vec, goal: Vec, long: number, clock: number, played: boolean) => string | undefined) & { /** the stop the line speaks of, while it stands there */ at: Vec | null } {
  let was: { goal: Vec; stop: Vec | null; asked: number; long: number } | null = null;
  const says = (him: Vec, goal: Vec, long: number, clock: number, played: boolean): string | undefined => {
    it.at = null; if (played) { was = null; return undefined; }
    // (he has just travelled: the way is suddenly less than half as long. 'Quicker: travel stop, 870 m' stood there for some seconds, over a goal 50 m off)
    if (!was || gap(was.goal, goal) > 0.5 || clock - was.asked >= KEPT || long < was.long / 2) was = { goal: { ...goal }, stop: quicker(him, goal, long, stops, foot)?.stop ?? null, asked: clock, long };
    const far = was.stop && foot(him, was.stop); if (far === null) return undefined; it.at = was.stop; return saysOf(far);
  }, it = Object.assign(says, { at: null as Vec | null }); return it;
}
