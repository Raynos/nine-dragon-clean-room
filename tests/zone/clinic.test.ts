import { expect, it } from 'vitest';
import { people } from '../../src/districts/dragon-gate/people';
import { Crowd, type World } from '../../src/town/crowd';
import type { Spot } from '../../src/town/plan';
import { planOf } from '../../src/zone/people';

it('turns to follow the procession without leaving a clinic post or walking through a counter', () => {
  const { plan } = planOf(people, 'dragon-gate');
  const doctor = plan.residents.find(a => a.id === 'dragon-gate/black-eyes-0')!;
  const home = doctor.stops[0].spot;
  expect(home.snug).toBe(true);
  const world: World = {
    hero: { x: 18.55, y: 250.03, z: 118.1 }, vel: { x: 0, y: 0, z: 0 },
    danger: [], keep: [], rain: 0, ready: () => true, feel: () => home.y,
  };
  // Same place, temperament and sightline. Out in the open and
  // off duty she can come closer. At work she stays with the patient.
  for (const where of ['clinic', 'counter', 'room', 'street']) {
    const crowd = new Crowd(), vendor = where === 'counter' || where === 'clinic';
    const spot: Spot = { ...home, snug: where === 'clinic' || where === 'room' ? true : undefined, kind: vendor ? 'vendor' : 'stand' };
    crowd.add({ ...plan, residents: [{ ...doctor, role: vendor ? 'vendor' : 'watcher', stops: [{ spot, secs: 1e9 }] }] });
    const p = { x: -12.21, y: 250.03, z: 140.49 };
    crowd.tick(1 / 60, world);
    crowd.notice(p, 10);
    let off = 0, turned = false;
    for (let i = 0; i < 720; i++) {
      p.z -= .04;
      crowd.tick(1 / 60, world);
      const a = [...crowd.awake][0];
      off = Math.max(off, Math.hypot(a.pos.x - home.x, a.pos.z - home.z));
      turned ||= a.look === p;
    }
    expect(turned).toBe(true);
    if (where === 'street') expect(off).toBeGreaterThan(1);
    else expect(off, where).toBeLessThan(.01);
  }
});
