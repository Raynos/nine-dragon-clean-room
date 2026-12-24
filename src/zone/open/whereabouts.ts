// Where he is in the big city, kept in the save: he closes the page on a roof and stands on that roof when he opens it again, in a new build of the
// city too. Only if something stands there now he is put beside it, and only without any good floor there at the nearest place with a name (src/zone/comeback.ts).
// Whoever travels to a place by its name comes there, and not where he was.
import now from '../../../pages/city/now.json';
import type { Vec } from '../../core/hook';
import { findOpenGround, onPlatform, sameSpot } from '../../core/safe-ground';
import { comeBack } from '../comeback';
import type { Part } from '../open';

/** s between two looks at where he is; in a fight, where the floors are asked too, it is seldom. (Once a second everywhere: who closed the page as he ran stood 4.5 m behind) */
const EVERY = .1, FIGHTS = 1;
/** m: a fight that has carried him so far from his last calm step has a place of its own, and so far from the men he stands there when he opens the page again */
const CARRIED = 25, CLEAR = 8;
const apart = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** Where he will stand when he opens the page again, or null: where it was. His last calm step is best, for the men stand at their posts again then. But whoever is chased through
 *  half a district and closes the page stood at the stop he had come by, 194 m off. `men`: those awake; `beside`: good floor by it, so far from there at least */
export function keptAt(p: Vec, last: Vec | null, men: readonly Vec[], beside: (p: Vec, from: number) => Vec | null): Vec | null {
  if (!men.length) return p; if (last && apart(p, last) <= CARRIED) return null;
  return men.some((m) => apart(m, p) < CLEAR) ? beside(p, CLEAR) ?? p : p;
}
export default {
  id: 'whereabouts', places: ['city'],
  async begin({ game, fight, visit, soon }) {
    const { hero } = game, { phys, nav } = fight, { came, nearest } = await import('../city/marks'), { cityNow, comesTo } = await import('../city/now'), { CARDS } = await import('../city/district'), { Edge } = await import('../city/edge');
    if (!came.byName && visit.spot.on === 'city') {
      const open = new Edge(CARDS), spot = { ...visit.spot, at: { ...visit.spot.at } }, home = nearest(spot.at).at, /* (the floors of cells far off aren't in: there the way isn't asked) */ asks = Math.hypot(home.x - spot.at.x, home.y - spot.at.y, home.z - spot.at.z) < 50, good = (p: Vec): boolean => open.inside(p) && !!nav.nearest(p, 1.5) && (!asks || !!nav.path(p, home, 60_000));
      /** his own spot, or else the nearest one by it. (Not into a box without a way out, and not behind a shut gate: from there the felt floors lead nowhere) */
      const floor = (p: Vec, r: number): Vec | null => { const same = sameSpot(phys, p); if (same) return same; for (let from = 0; from < r; from += 3) { const q = findOpenGround(phys, p.x, p.y, p.z, Math.min(r, from + 3), from); if (q && Math.abs(q.y - p.y) < 2 && (r < 2 || good(q))) return q; } return null; };
      await cityNow()?.round(spot.at); phys.refreshQueries();
      const near = nearest(spot.at), back = comeBack(spot, { place: () => near.at, shape: () => now.city, floor, ride: () => null, start: near.at });
      await comesTo(back.at); game.put({ at: back.at, facing: back.how === 'there' ? spot.facing ?? hero.facing : near.facing });
    }
    /* (he came by a spot's name: he stands there already) */ else await comesTo({ ...hero.pos });
    came.byName = false; let t = 0;
    return { tick(dt) {
      /* (and at once wherever a journey has set him down: whoever closed the page in the first second stood where he had left) */
      const p = hero.pos, last = visit.spot.on === 'city' ? visit.spot.at : null; if ((t += dt) < (fight.fighting ? FIGHTS : EVERY) && last && apart(p, last) <= CARRIED) return; t = 0;
      if (hero.dead || !hero.grounded || onPlatform(phys, p.x, p.y, p.z)) return;
      const men = fight.fighting ? fight.foes.filter((f) => f.alive && f.awake).map((f) => f.pos) : [];
      const at = keptAt(p, last, men, (q, from) => { const by = findOpenGround(phys, q.x, q.y, q.z, from + 6, from); return by && Math.abs(by.y - q.y) < 2 && nav.path(by, q, 20_000) ? { x: by.x, y: by.y, z: by.z } : null; }); if (!at) return;
      const far = !last || apart(at, last) > 15; visit.stands('city', at, now.city, null, hero.facing); if (far) soon();
    } };
  },
} satisfies Part;
