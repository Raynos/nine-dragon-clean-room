// Where he is in the big city, kept in the save: he closes the page on a roof and stands on that roof when he opens it again. In another
// build of the city, or if there is no floor any more, he stands at the nearest place with a name (src/zone/comeback.ts has the rules).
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
    const { hero } = game, { phys } = fight, { came, nearest } = await import('../city/marks'), { cityNow, comesTo } = await import('../city/now'), { CARDS } = await import('../city/district'), { Edge } = await import('../city/edge');
    if (!came.byName && visit.spot.on === 'city') {
      const open = new Edge(CARDS), spot = { ...visit.spot, at: { ...visit.spot.at } }, floor = (p: Vec, r: number): Vec | null => (isOpenGround(phys, p.x, p.y, p.z) ? p : findOpenGround(phys, p.x, p.y, p.z, r));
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
