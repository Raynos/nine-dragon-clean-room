// A street's open shops throw their light out: a pool of 5 m on the ground before each, and counters that are not burnt out. The same lamps the
// street has anyway (dress.ts hangs one before every open shop), only farther out and stronger, so it costs nothing. A district turns it on in its
// shapes: `lamps: pools(PLAN, lamps)`.
import type { Lamp } from '../parts/shape';
import type { StreetPlan } from './plan';

/** m before the wall: where dress.ts hangs a shop's lamp, and where it hangs with its pool; how much higher it then is */
const FROM = 1.15, TO = 2.3, UP = .25, STRAW = [1, .7, .3] as const;
export function pools(plan: StreetPlan, lamps: readonly Lamp[]): Lamp[] {
  const fronts = plan.fronts.filter((f) => f.ground === 'shops').map(({ left: [ax, az], right: [bx, bz] }) => { const long = Math.hypot(bx - ax, bz - az), u = [(bx - ax) / long, (bz - az) / long] as const; return { ax, az, long, u, out: [-u[1], u[0]] as const }; });
  return lamps.map((l) => {
    if (l.kind !== 'room' || l.power !== 32) return l; const [x, y, z] = l.at;
    const f = fronts.find((q) => { const dx = x - q.ax, dz = z - q.az, along = dx * q.u[0] + dz * q.u[1]; return along > 0 && along < q.long && Math.abs(dx * q.out[0] + dz * q.out[1] - FROM) < .06; }); if (!f) return l;
    // (one shop in three burns yellower than its neighbours; a pink one is weaker, or it paints wall, people and ground in one flat colour)
    const pink = l.colour[1]! < .3, straw = !pink && Math.abs(Math.round(x * 7 + z * 3)) % 3 === 0;
    return { ...l, at: [x + f.out[0] * (TO - FROM), y + UP, z + f.out[1] * (TO - FROM)], colour: straw ? STRAW : l.colour, power: pink ? 26 : 62, reach: pink ? 8 : 9 };
  });
}
