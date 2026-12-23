// What lies in a district belongs to it, and is there for whoever stands before it, whichever district's box he is in: a box says the name on the
// map, what is loaded and what is heard, and no more. A chest 4 m outside its district's box once offered nothing, and so did what lay in a neighbour's.
import type { Vec } from '../../core/hook';
import type { Ground } from '../grounds';
import type { Card } from './district';

/** m from one of its own things: nearer than `comes` a district counts beside the one he is in, further than `goes` no more */
export const BESIDE = { comes: 12, goes: 16 } as const;
/** where he stands for what it has to give: its spots (counters, finds and views among them), and the finds, views and the board that say their place themselves */
export const thingsOf = ({ spots }: Pick<Card, 'spots'>, zone: Pick<Ground, 'spots' | 'finds' | 'board'>): Vec[] =>
  [...Object.values({ ...spots, ...zone.spots }).map((m) => m.at), ...[...(zone.finds?.hidden ?? []), ...(zone.finds?.views ?? [])].flatMap((f) => (f.on ? [f.on.at] : [])), ...(zone.board ? [zone.board] : [])];

/** The districts one of whose things is near him, the one he is in among them. One that is still shut has nothing to give */
export class Beside {
  private readonly things = new WeakMap<Ground, readonly Vec[]>(); private was: ReadonlySet<string> = new Set();
  /** `all`: those that are in, with their cards */
  at(p: Vec, all: readonly { card: Card; zone: Ground }[], shut = (c: Card): boolean => !c.open): Ground[] {
    const now = all.filter(({ card, zone }) => {
      if (shut(card)) return false; let of = this.things.get(zone); if (!of) this.things.set(zone, (of = thingsOf(card, zone)));
      const far = this.was.has(zone.id) ? BESIDE.goes : BESIDE.comes; return of.some((q) => Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) < far);
    }).map((x) => x.zone); this.was = new Set(now.map((z) => z.id)); return now;
  }
}
