// The floors further round him than the ground that is in, for whoever asks the way there: the arrow, on foot, over a whole district (zone/open/road.ts). The enemies keep to the other floors, which
// come and go with the ground: nobody may be put where nothing would hold him. Without these the arrow knew its corners for 64 m, and to a gate 140 m off it pointed through the houses.
import { M } from '../metrics';
import type { Vec } from '../core/hook';
import { cellMid, type CellId } from '../core/space';
import type { Ways } from './bundle';
import type { TileNav } from './nav';

/** m from him: so near a tile is wanted, and so far off it goes again */
export const WIDE = { reach: 170, keep: 220 } as const; /** floors looked at in a tick */ const FLOORS = 800;
export class Wide {
  private readonly ids: readonly CellId[]; private readonly has = new Set<CellId>();
  constructor(readonly nav: TileNav, private readonly ways: Ways, private readonly reach: number = WIDE.reach) { this.ids = ways.ids; }
  /** once a tick: at most one tile comes, the nearest first (0.3 ms). True: all are there */
  tick(p: Vec): boolean {
    let best: CellId | null = null, least = this.reach;
    for (const id of this.ids) {
      const c = cellMid(id), h = M.cellSize / 2, off = (d: number) => Math.max(0, Math.abs(d) - h), d = Math.hypot(off(c.x - p.x), off(c.y - p.y), off(c.z - p.z));
      if (this.has.has(id)) { if (d > this.reach + WIDE.keep - WIDE.reach) { this.nav.drop(id); this.has.delete(id); } } else if (d <= least) { best = id; least = d; }
    }
    if (best) { this.has.add(best); const t = this.ways.tile(best); if (t) this.nav.put(best, t); return false; }
    /* (the arrow waits for it: 1.3 ms, and only while somebody asks) */ this.nav.work(FLOORS); return true;
  }
}
