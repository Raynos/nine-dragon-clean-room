// The Rail King on firm ground (his rules: src/rides/king.ts; his body: src/one/m2/rail-king.ts): the same slow blade, three metres of rail, the same three parts of the fight, and no
// roof, no signals and nothing that goes by.
import { kingBody } from '../../one/m2/rail-king';
import { RAIL_KING } from '../../one/m2/folk';
import { RIDE } from '../../rides/city-king';
import { KING, kingKind, kingOf, type Ground, type Under } from '../../rides/king';
import type { Head } from '../world-boss';

const STILL = { due: () => null } as unknown as Under;
export default {
  id: 'again-rail-king', name: 'The Rail King', body: RAIL_KING, ring: 4, left: { m: 16, s: 4 }, level: (o) => o.haul.level,
  learns: { slash: 'Get through under the rail as it comes, and he is spent.', backhand: 'It comes back. Wait for the second one.' },
  stands({ o: { game, fight }, mark, tries, level, parts, nav, beaten }) {
    const share = (): number => foe.hp / foe.maxHp, part = (): Ground['part'] => (share() <= KING.least.second + 0.004 ? 'third' : share() <= KING.least.first + 0.004 ? 'second' : 'first');
    const ground = (): Ground => { const now = part(); return { part: now, withBeams: false, twice: now === 'third', high: 0, firm: true }; };
    const foe = fight.spawn('red_pole', level, { ...mark.at }, { nav, facing: mark.facing, committed: true, own: kingKind(level, STILL, ground, () => tries, RIDE.hp, RIDE.eases) }), mind = kingOf(foe)!; let up: number | null = null, told = false;
    const wears = kingBody(game, { foe, mind, fight, way: 'west', firm: true, get up() { return up; }, train: { get v() { return Math.hypot(foe.vel.x, foe.vel.z); } } }, parts);
    return { foe, wears, tick(dt) { if (up !== null) up += dt; if (foe.yielded && !told) { told = true; beaten(); } }, up() { up = 0; } };
  },
} satisfies Head;
