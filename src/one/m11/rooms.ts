// The two closed places of the eleventh mission: the black road with the pump pit, and the drains. What is built: river.ts, src/drains/look.ts. Here is what they have for his hands
// besides, hooks and rungs, and how much of them one sees without a lamp.
import type { Game } from '../../../pages/one/types';
import type { HoldFace, Water } from '../../move/catches';
import { Closed } from '../../drains/closed';
import { BOTTOM, LADDER, RINGS, ROOMS, SHAFT, SUMP, TOP } from '../../drains/ground';
import { laid } from '../../drains/look';
import type { Tools } from '../../zone/stories/story';
import { DRAINS, DRAINS_MARKS, ROAD, ROAD_MARKS } from './where';
import { HOOKS, RIVER, river } from './river';

const grey = (a: number) => ({ sky: [a * 0.8, a * 0.95, a * 1.2] as const, ground: [a * 0.5, a * 0.55, a * 0.62] as const });
/** hooks, rungs and water of a place, in the city while he is in it */
const brings = (city: Game, name: string, hooks: readonly { id: string; x: number; y: number; z: number; land: { x: number; y: number; z: number } }[], rungs: readonly HoldFace[], waters: readonly Water[] = []) => (on: boolean): void => {
  const { fight, hero } = city; fight.place.anchors.removeBuilding(name); hero.catches.loose(name); hero.catches.floods(name, on ? waters : []); if (!on) return; fight.place.anchors.add(hooks.map((a) => ({ ...a, of: name }))); if (rungs.length) hero.catches.grips(name, rungs);
};
/** the rungs of the shaft, in the city's metres */
export const RUNGS_THERE: HoldFace = (() => { const { x, y, z } = DRAINS.to(LADDER.x, 0, LADDER.z), out = DRAINS.dir(LADDER.nx, LADDER.nz); return { ...LADDER, x, z, nx: out.x, nz: out.z, y0: LADDER.y0 + y, y1: LADDER.y1 + y }; })();

/** the water under the rungs, in the city's metres: a slip from high up ends in it. Without it every step off a ledge was a deadly one, and the edge held him */
export const SUMP_THERE: Water = (() => { const a = DRAINS.to(SUMP.x0, SUMP.top, SUMP.z0), b = DRAINS.to(SUMP.x1, SUMP.floor, SUMP.z1); return { id: SUMP.id, x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z), top: a.y, floor: b.y }; })();

export function road(t: Tools, city: Game): Closed {
  const { pit, back, start } = RIVER; return new Closed(t, city, {
    id: 'riverside', door: ROAD, marks: ROAD_MARKS, builds: river, holds: (p) => p.x > -13.5 && p.x < 9.5 && p.y > pit.floor - 4 && p.y < 9 && p.z > back - 1.5 && p.z < start + 1.5, air: () => grey(0.022),
    turned: brings(city, 'm11 pit', HOOKS.map((a) => ({ ...a, ...ROAD.to(a.x, a.y, a.z), land: ROAD.to(a.land.x, a.land.y, a.land.z) })), []),
  });
}
export function drains(t: Tools, city: Game): Closed {
  const { pit, north } = ROOMS; return new Closed(t, city, {
    id: 'drains', door: DRAINS, marks: DRAINS_MARKS, builds: laid, holds: (p) => p.x > pit.x0 - 4 && p.x < 77 && p.y > BOTTOM - 6 && p.y < TOP + 14 && p.z > -16 && p.z < north.z1 + 3,
    // (in the shaft some evening comes down from very far up)
    air: () => { const p = DRAINS.from(city.camera.position); return grey(p.x > SHAFT.x0 - 3 && p.x < SHAFT.x1 + 3 ? 0.05 : 0.02); },
    turned: brings(city, 'm11 shaft', RINGS.map((r, i) => ({ id: `drain-${i}`, ...DRAINS.to(r.at.x + 0.5, r.stand.y + 4, r.at.z), land: DRAINS.to(r.stand.x + 0.2, r.stand.y, r.stand.z) })), [RUNGS_THERE], [SUMP_THERE]),
  });
}
