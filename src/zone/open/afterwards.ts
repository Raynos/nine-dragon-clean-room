// A camp is done when something can be seen to be different (story-v2/bosses-and-zone.md, 6): while it lies empty a thing of the place is in another
// state, and when they are back it is as it was. Which thing at which camp stands in the districts' after.json; the place does the showing (Game.show).
import type { Part, Zone } from '../open';

export interface After { place: string; camp: string; /** the camp's own `respawn` (s) */ respawn: number; thing: string; beaten: string; full: string }
const ALL = Object.values(import.meta.glob<readonly After[]>('../../districts/*/after.json', { eager: true, import: 'default' })).flat();

/** Asked every so many seconds. A place that is not built yet, or has no such thing, says no, and is asked again */
const EVERY = 0.5;
export class Seen {
  private readonly is = new Map<string, string>(); private wait = 0;
  constructor(private readonly o: Pick<Zone, 'game' | 'visit'>, private readonly all: readonly After[]) {}
  tick(dt: number): void {
    if ((this.wait -= dt) > 0) return; this.wait = EVERY; const { game, visit: { city } } = this.o;
    for (const a of this.all) { const how = city.campBack(a.camp, a.respawn) > 0 ? a.beaten : a.full; if (this.is.get(a.camp) !== how && game.show(a.thing, how)) this.is.set(a.camp, how); }
  }
}
export default { id: 'afterwards', begin(o) { const all = ALL.filter((a) => a.place === o.place || a.place === o.ground.id); if (!all.length) return; const s = new Seen(o, all); return { tick: (dt) => { s.tick(dt); } }; } } satisfies Part;
