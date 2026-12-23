// The other car comes to a stand beside his from wherever his own is, also while that still rides out: only then does the plank fall, and nobody comes over
// before it does. (From one place in sixteen it crept on for ever, and the beat with it.)
import { expect, it } from 'vitest';
import { Fight } from '../../src/combat/fight';
import { Rides, type RideSpec } from '../../src/core/rides';
import { CABLE_CAR, cableLine, openingCar } from '../../src/move/cars';
import { Climber } from '../../src/move/climber';
import { farCar, twoCars } from '../../src/move/gap';
import { STOPS } from '../../src/one/m1/line';
import { floor, yard } from './hands';

type P = { x: number; y: number; z: number };
it('from every place of his car', async () => {
  const place = await yard([floor(-250, 900)]), slow: string[] = [], up = (v: P): P => ({ ...v, z: v.z + STOPS.out }), hand = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false } as never;
  for (let from = STOPS.out; from < STOPS.out + 14; from += 0.13) {
    let speed = 2.5; const far = farCar(), at = (z: number): P => ({ x: 0, y: 0, z }), his: RideSpec = { ...cableLine('roof', [at(-20), at(90)], [{ id: 'home', at: at(STOPS.home) }, { id: 'out', at: at(STOPS.out) }]), car: openingCar(), sway: undefined, speed: () => speed };
    const rides = new Rides(place.phys, [his, { ...far, corners: far.corners.map(up), stops: far.stops.map((s) => ({ ...s, at: up(s.at) })) }]), own = rides.get('roof'), hero = new Climber(place, { x: 0, y: CABLE_CAR.roof + 0.05, z: from + 1 }, 0);
    own.place(from + 20, 1); own.to = 1; own.at = null;
    const fight = new Fight({ level: 4, seed: 3, hero, place, nav: { nearest: (p) => p, path: (_, to) => [to], lineClear: () => true }, aboard: () => own.aboard !== null, moved: () => { if (own.at !== null) speed = 0; rides.tick(hero); } }), two = twoCars({ fight, hero, rides, drift: { speed: 0, to: 0 }, lead: 37 } as never);
    two.five(false, () => false); let t = 0; for (; t < 20 && !two.plank; t += 1 / 60) { fight.tick(hand, { yaw: 0, pitch: 0 }); two.tick(); }
    if (!two.plank) slow.push(`${from.toFixed(2)}: ${two.state}`); else expect(Math.abs(rides.get('far').cars[0]!.pose.z - own.cars[0]!.pose.z), `from ${from.toFixed(2)}`).toBeLessThan(0.03);
    for (const r of rides.rides) for (const c of r.cars) place.phys.world.removeRigidBody(c.body);
  }
  expect(slow).toEqual([]);
}, 110_000);
