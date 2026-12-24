// What lies in a district belongs to it, and is there for whoever stands before it, whichever district's box he is in: a box says the name on the
// map, what is loaded and what is heard, and no more. A chest 4 m outside its district's box once offered nothing, and so did what lay in a neighbour's.
import type { Vec } from '../../core/hook';
import type { Ground } from '../grounds';
import type { Card } from './district';

/** m from one of its own things: nearer than `comes` a district counts beside the one he is in. Further than `goes` it still does for `stays` seconds, unless he is further than `gone`: whoever
 *  walked to and fro over such a line had its keeper, its finds and their lights made anew on every pass, some 48 things to draw (24 December 2026) */
export const BESIDE = { comes: 12, goes: 16, stays: 20, gone: 45 } as const;
/** where he stands for what it has to give: its spots (counters, finds and views among them), and the finds, views and the board that say their place themselves */
export const thingsOf = ({ spots }: Pick<Card, 'spots'>, zone: Pick<Ground, 'spots' | 'finds' | 'board'>): Vec[] =>
  [...Object.values({ ...spots, ...zone.spots }).map((m) => m.at), ...[...(zone.finds?.hidden ?? []), ...(zone.finds?.views ?? [])].flatMap((f) => (f.on ? [f.on.at] : [])), ...(zone.board ? [zone.board] : [])];

/** The districts one of whose things is near him, the one he is in among them. One that is still shut has nothing to give */
export class Beside {
  private readonly things = new WeakMap<Ground, readonly Vec[]>(); /** when each of them was last within `goes` */ private was: ReadonlyMap<string, number> = new Map();
  /** `all`: those that are in, with their cards. `time`: s, the city's own; without it nobody stays longer */
  at(p: Vec, all: readonly { card: Card; zone: Ground }[], shut = (c: Card): boolean => !c.open, time?: number): Ground[] {
    const since = new Map<string, number>(), now = all.filter(({ card, zone }) => {
      if (shut(card)) return false; let of = this.things.get(zone); if (!of) this.things.set(zone, (of = thingsOf(card, zone)));
      let d = Infinity; for (const q of of) d = Math.min(d, Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z)); const last = this.was.get(zone.id);
      if (d < (last === undefined ? BESIDE.comes : BESIDE.goes)) { since.set(zone.id, time ?? 0); return true; } if (last === undefined || time === undefined || d > BESIDE.gone || time - last > BESIDE.stays) return false; since.set(zone.id, last); return true;
    }).map((x) => x.zone); this.was = since; return now;
  }
}
