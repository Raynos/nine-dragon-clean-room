// At the altitude of the cable car a float32 has little room for the last
// few micrometres. A real change of floor height must still reach the feet.
import { expect, it } from 'vitest';
import { Fight } from '../../src/combat/fight';
import { turn } from '../../src/core/physics';
import { Rides, toCar } from '../../src/core/rides';
import { CAGE } from '../../src/course/cars';
import { M } from '../../src/metrics';
import { Climber } from '../../src/move/climber';
import { AHEAD, CityTrain, TRACK } from '../../src/rides/city-train';
import { CAR, CARS, NINE } from '../../src/rides/train';
import { Ring } from '../combat/ring';
import { box, floor, Hands, yard } from '../move/hands';

it('runs uphill and downhill across the 256 m boundary', async () => {
  const a = Math.PI / 9, top = (z: number) => 256 + z * Math.tan(a);
  const p = await yard([{ ...box(0, 256 - .2 * Math.cos(a), .2 * Math.sin(a), 3, .2, 15), rot: turn('x', -a) }]);
  const b = new Hands(p, { x: 0, y: top(-6) + .06, z: -6 });
  try {
    for (const sign of [1, -1]) {
      const start = b.hero.pos.y;
      let gap = 0;
      b.stick(0, sign);
      expect(b.run(5, () => {
        gap = Math.max(gap, Math.abs(b.hero.pos.y - top(b.hero.pos.z)));
        return sign * b.hero.pos.z > 6;
      })).toBe(true);
      expect(sign * (b.hero.pos.y - start)).toBeGreaterThan(4);
      expect(gap).toBeLessThan(.09);
      expect(b.hero.grounded).toBe(true);
    }
  } finally { p.phys.world.free(); }
});

it('jumps away from a high floor and lands back on it', async () => {
  const y = 255.95, p = await yard([floor(y)]);
  const b = new Hands(p, { x: 0, y: y + M.bodySkin, z: 0 });
  try {
    b.pad.press('jump');
    expect(b.run(.5, () => !b.hero.grounded && b.hero.pos.y > y + 1)).toBe(true);
    b.pad.release('jump');
    expect(b.run(2, () => b.hero.grounded)).toBe(true);
    expect(b.hero.pos.y - y).toBeCloseTo(M.bodySkin, 2);
  } finally { p.phys.world.free(); }
});

it('steps from a landing to a rising lift and walks off onto the upper floor', async () => {
  const foot = { x: 0, y: 249.14, z: 0 }, top = { x: 0, y: 269, z: 0 };
  const p = await yard([floor(249), box(-11.6, 259, 0, 10, 10, 6)]);
  const b = new Hands(p, { x: 0, y: 249.03, z: 5 });
  const rides = new Rides(p.phys, [{
    id: 'cage', kind: 'lift', car: CAGE, yaw: Math.PI, corners: [foot, top],
    stops: [{ id: 'foot', at: foot, doors: [0] }, { id: 'top', at: top, doors: [2] }],
  }]);
  const ride = rides.get('cage'), { hero, pad, look } = b;
  const tick = (): void => {
    hero.tick(pad, look);
    look.yaw += rides.tick(hero);
    p.phys.step();
    pad.now += M.tick;
  };
  try {
    b.stick(0, -1);
    for (let i = 0; i < 180 && hero.pos.z > .2; i++) tick();
    expect(ride.aboard).toBe(0);
    b.stick(0, 0);
    let air = 0, gap = 0;
    for (let i = 0; i < 1200 && ride.at !== 1; i++) {
      tick();
      if (!hero.grounded) air++;
      gap = Math.max(gap, Math.abs(toCar(ride.cars[0]!.pose, hero.pos).y - M.bodySkin));
    }
    expect(ride.at).toBe(1);
    expect(air).toBe(0);
    expect(gap).toBeLessThan(.03);
    b.stick(-1, 0);
    for (let i = 0; i < 90; i++) tick();
    expect(ride.aboard).toBeNull();
    expect(hero.pos.x).toBeLessThan(-3);
    b.stick(0, 0);
    for (let i = 0; i < 60; i++) tick();
    expect(hero.grounded).toBe(true);
    const settled = hero.pos.y;
    for (let i = 0; i < 1200; i++) tick();
    console.log({ gap, air, settled, body: hero.cap.body.translation().y - hero.cap.halfH - hero.cap.radius, standing: hero.pos.y });
    expect(hero.pos.y).toBeCloseTo(settled, 4);
    expect(hero.pos.y).toBeCloseTo(top.y + M.bodySkin, 2);
  } finally { p.phys.world.free(); }
});

it.each([false, true])('changes support at each coupling both ways on the moving 6:10 (rails %s)', async railed => {
  const place = await yard([floor(TRACK.y - .05, 260)]), rides = new Rides(place.phys, []);
  const y = TRACK.y + CAR.rails + CAR.roof;
  const hero = new Climber(place, { x: AHEAD, y: y + .05, z: TRACK.z }, -Math.PI / 2);
  const fight: Fight = new Fight({
    place, hero, level: 2, seed: 'one city',
    nav: { nearest: () => null, path: () => null, lineClear: () => false },
    aboard: (): boolean => train.aboard, moved: () => { rides.tick(hero); train.moved(); },
  });
  const train = new CityTrain(place.phys, rides, fight, 0, railed), ring = new Ring(fight);
  try {
    ring.run(.5);
    expect(train.ride.aboard).toBe(0);
    for (const sign of [-1, 1]) {
      const to = sign < 0 ? NINE : 0, seen = [train.ride.aboard];
      let gap = 0, air = 0, stopped = 0;
      train.goes(sign < 0 ? 'west' : 'east', 2);
      ring.hand.move.x = sign;
      const across = ring.run(40, () => {
        gap = Math.max(gap, Math.abs(hero.pos.y - (y + M.bodySkin)));
        if (!hero.grounded) air++;
        if (train.ride.aboard !== seen.at(-1)) {
          if (train.v < .5) stopped++;
          seen.push(train.ride.aboard);
        }
        return sign * (hero.pos.x - train.roofs.point(to, 0, 0).x) >= 0;
      });
      expect(seen).toEqual(Array.from({ length: CARS }, (_, i) => sign < 0 ? i : NINE - i));
      expect(across).toBe(true);
      expect(stopped).toBe(0);
      expect(air).toBe(0);
      expect(gap).toBeLessThan(.03);
      ring.hand.move.x = 0;
      train.halts();
      ring.run(2);
    }
  } finally { train.end(); place.phys.world.free(); }
});
