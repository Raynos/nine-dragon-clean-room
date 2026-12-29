import type { Running, Zone } from '../open';
import { comes } from '../comes';
import type { Lane } from './lanes';
import type { Scenery } from './scenery';
import { streetLife } from '../street-life';

/** Leave a gap between arrival and departure so looking through a shutter cannot keep
 * reallocating the room. A late import never puts scenery in a discarded world. */
export function nearby(o: Zone, lanes: readonly Lane[]): Running {
  const life = streetLife(o.visit);
  let elapsed = 0, ended = false;
  const places = lanes.filter((l) => l.scene).map((lane) => ({
    lane, points: Object.values(lane.stops), staged: null as Scenery | null, busy: false, wanted: false,
  }));
  function refresh(): void {
    for (const site of places) {
      const { lane } = site, distance = site.staged ? 74 : 52;
      site.wanted = (!lane.open || lane.open()) && site.points.some((p) => o.near(p, distance));
      if (!site.wanted && site.staged) { site.staged.end(); site.staged = null; }
      if (!site.wanted || site.staged || site.busy) continue;
      site.busy = true;
      void comes(() => Promise.all([import('./scenery'), lane.scene!()])).then(([{ Scenery }, { show }]) => {
        if (ended || !site.wanted) return;
        const street = site.staged = new Scenery(o, life);
        show(street);
        return street.ready();
      }).catch((e: unknown) => {
        site.staged?.end(); site.staged = null;
        if (!ended) console.warn('Preparing ' + lane.name, e);
      }).finally(() => { site.busy = false; });
    }
  }
  function draw(): void { for (const site of places) site.staged?.draw(); }
  refresh();
  return {
    tick(dt) { elapsed += dt; if (elapsed >= .48) { elapsed = 0; refresh(); } },
    early: draw, draw,
    end() {
      ended = true;
      for (const site of places) { site.staged?.end(); site.staged = null; }
    },
  };
}
