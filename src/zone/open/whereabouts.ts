// Where he is in the big city, kept in the save: he closes the page on a roof and stands on that roof when he opens it again, in a new build of the
// city too. Only if something stands there now he is put beside it, and only without any good floor there at the nearest place with a name (src/zone/comeback.ts).
// Whoever travels to a place by its name comes there, and not where he was.
import now from '../../../pages/city/now.json';
import type { Vec } from '../../core/hook';
import { findOpenGround, isOpenGround, onPlatform } from '../../core/safe-ground';
import { comeBack } from '../comeback';
import type { Part } from '../open';

/** s between two looks at where he is */
const EVERY = 1;
export default {
  id: 'whereabouts', places: ['city'],
  async begin({ game, fight, visit, soon }) {
    const { hero } = game, { phys, nav } = fight, { came, nearest } = await import('../city/marks'), { cityNow, comesTo } = await import('../city/now'), { CARDS } = await import('../city/district'), { Edge } = await import('../city/edge');
    if (!came.byName && visit.spot.on === 'city') {
      const open = new Edge(CARDS), spot = { ...visit.spot, at: { ...visit.spot.at } }, home = nearest(spot.at).at, /* (the floors of cells far off aren't in: there the way isn't asked) */ asks = Math.hypot(home.x - spot.at.x, home.y - spot.at.y, home.z - spot.at.z) < 50, good = (p: Vec): boolean => open.inside(p) && !!nav.nearest(p, 1.5) && (!asks || !!nav.path(p, home, 60_000));
      /** his own spot, or else the nearest one by it. (Not into a box without a way out, and not behind a shut gate: from there the felt floors lead nowhere) */
      const floor = (p: Vec, r: number): Vec | null => { if (isOpenGround(phys, p.x, p.y, p.z)) return p; for (let from = 0; from < r; from += 3) { const q = findOpenGround(phys, p.x, p.y, p.z, Math.min(r, from + 3), from); if (q && Math.abs(q.y - p.y) < 2 && (r < 2 || good(q))) return q; } return null; };
      await cityNow()?.round(spot.at); phys.refreshQueries();
      const near = nearest(spot.at), back = comeBack(spot, { place: () => near.at, shape: () => now.city, floor: (p, r) => (open.inside(p) ? floor(p, r) : null), ride: () => null, start: near.at });
      await comesTo(back.at); game.put({ at: back.at, facing: back.how === 'there' ? hero.facing : near.facing });
    }
    /* (he came by a spot's name: he stands there already) */ else await comesTo({ ...hero.pos });
    came.byName = false; let t = 0;
    return { tick(dt) {
      if ((t += dt) < EVERY) return; t = 0; const p = hero.pos;
      if (hero.dead || !hero.grounded || fight.fighting || onPlatform(phys, p.x, p.y, p.z)) return;
      const far = Math.hypot(p.x - visit.spot.at.x, p.y - visit.spot.at.y, p.z - visit.spot.at.z) > 15 || visit.spot.on !== 'city'; visit.stands('city', p, now.city); if (far) soon();
    } };
  },
} satisfies Part;
