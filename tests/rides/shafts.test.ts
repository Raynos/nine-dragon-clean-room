// Nobody is locked in under a lift. In a city where one flies and glides, somebody comes down in every shaft while its cage is up: on 24 December 2026 he stood at Temple Yard's foot behind the shut
// gate, the cage that came for him held over his head, and only Unstuck would have got him out. So every lift of a district is asked, with his real body: he stands at its foot, the cage is above, and
// he goes where the lift says the way out is. A new lift is asked by itself, as soon as its district has a ride.ts with a `lift`.
import { expect, it } from 'vitest';
import type { Extra, Game } from '../../pages/one/types';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { CARDS } from '../../src/zone/city/district';

const all = import.meta.glob<{ lift?: () => { begin(game: Game): Extra } }>('../../src/districts/*/ride.ts'), grounds = import.meta.glob<{ ground?: () => Solid[] }>('../../src/districts/*/shapes.ts');
/** they hang over the gorge, and nothing lies under the car at the lower end: nobody can stand in a shaft there */ const OPEN = ['kite-lift', 'village-wheel', 'sky-cable'];
const ids = Object.keys(all).map((k) => k.split('/').at(-2)!);

it('asks every lift', () => { expect(ids).toEqual(expect.arrayContaining(['gorge-lift', 'tower-lift', 'temple-yard', ...OPEN])); });
it.each(ids)('%s: whoever stands at the foot of the shaft with the cage up gets out by himself', async (id) => {
  const { lift } = await all[`../../src/districts/${id}/ride.ts`]!(); if (!lift) return; const { ground } = await grounds[`../../src/districts/${id}/shapes.ts`]!(); expect(ground).toBeTruthy();
  const [low, high] = [...CARDS.find((c) => c.id === id)!.rides![0]!].sort((a, b) => a.y - b.y) as [Vec, Vec];
  // (the page begins with the cage where he is: so first he is above)
  const hero = { pos: { ...high }, grounded: false }, phys = await Physics.create(), /* (where the district has no floor of its own round the foot, the city's lies there, a hand lower) */ solids = [...ground!(), ...(OPEN.includes(id) ? [] : [{ tone: 'floor', x: low.x, y: low.y - .28, z: low.z, hx: 7, hy: .2, hz: 7 } as Solid])], place = new Place(phys, { solids, anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 0 } }), rides = new Rides(phys, []), pad = new CodePad(), look = { yaw: 0, pitch: 0 };
  if (OPEN.includes(id)) { phys.step(); phys.refreshQueries(); const him = new Climber(place, { x: low.x, y: low.y + .1, z: low.z }, 0); for (let t = 0; t < 1.5; t += M.tick) { pad.now += M.tick; pad.world(0, 0, look); him.tick(pad, look); phys.step(); } expect(him.pos.y, 'nothing holds him under the car').toBeLessThan(low.y - 1.5); return; }
  const extra = lift().begin({ fight: { phys }, rides, hero, sound: () => undefined } as unknown as Game), ride = rides.rides[0]!, foot = ride.spec.stops[0]!.at; phys.step(); phys.refreshQueries(); expect(ride.at, 'the cage is above').toBe(1);
  const him = new Climber(place, { x: foot.x, y: foot.y + .1, z: foot.z }, 0);
  const step = (x = 0, z = 0): void => { pad.now += M.tick; if (x || z) { look.yaw = Math.atan2(x, z) + Math.PI; pad.world(x, z, look); } else pad.world(0, 0, look); him.tick(pad, look); rides.tick(him); hero.pos = him.pos; hero.grounded = him.grounded; extra.tick?.(M.tick); phys.step(); };
  // he waits a while, as somebody does who doesn't know: the cage has time to come, and to hold over him
  for (let t = 0; t < 25; t += M.tick) step(); expect(him.grounded).toBe(true); expect(Math.hypot(him.pos.x - foot.x, him.pos.z - foot.z)).toBeLessThan(ride.spec.car.hx); expect(ride.inShaft, 'the lift knows of him').toBe(0); expect(ride.cars[0]!.pose.y, 'the cage stays over his head').toBeGreaterThan(him.pos.y + 1.6);
  const out = ride.wayOut!; expect(out).toBeTruthy(); let t = 0; for (; t < 5 && ride.wayOut; t += M.tick) { const x = out.x - him.pos.x, z = out.z - him.pos.z, d = Math.hypot(x, z) || 1; step(x / d, z / d); }
  expect(ride.wayOut, `he is out: ${JSON.stringify(him.pos)}`).toBe(null); expect(Math.hypot(him.pos.x - foot.x, him.pos.z - foot.z)).toBeGreaterThan(ride.spec.car.hx + .4); expect(Math.abs(him.pos.y - foot.y)).toBeLessThan(.6);
  // and outside nothing is different: the gate is shut again, the cage comes to him, and lets him in
  for (let s = 0; s < 60 && ride.at !== 0; s += M.tick) step(); expect(ride.at).toBe(0); for (let s = 0; s < 1.5; s += M.tick) step(); for (let s = 0; s < 5 && ride.aboard === null; s += M.tick) { const x = foot.x - him.pos.x, z = foot.z - him.pos.z, d = Math.hypot(x, z) || 1; step(x / d * .6, z / d * .6); } expect(ride.aboard, 'he can ride it').toBe(0);
}, 60_000);
