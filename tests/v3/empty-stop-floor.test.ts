import { existsSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { HANDS } from '../../src/districts/kitchen-line/empty-stop-rail';
import { TRACK } from '../../src/rides/city-train';
import { M } from '../../src/metrics';
import { bowlAt, followBowl } from '../../src/zone/neighbourhood/kitchen-line/cord';
import { stops } from '../../src/zone/neighbourhood/kitchen-line/places';
import { film, loadCity, type Scene } from '../../tools/v3/edges-city';
import { Walk } from '../../tools/v3/edges-walk';

describe.runIf(existsSync(film))('The Empty Stop in the packed street', () => {
  let scene: Scene;
  beforeAll(async () => { scene = await (await loadCity())(stops.cord, 65); }, 90000);
  afterAll(() => { scene?.place.phys.world.free(); });

  test('the street, clock, yard and two roofs have unoccupied, supported feet', () => {
    for (const [name, p] of Object.entries(stops)) {
      if (p === stops.returns) continue;
      const walk = new Walk(scene, p, false);
      try {
        walk.stand();
        expect(walk.safe && walk.h.grounded, name).toBe(true);
        expect(Math.hypot(walk.pos.x - p.x, walk.pos.y - p.y, walk.pos.z - p.z), name).toBeLessThan(.055);
      } finally { walk.end(); }
    }
  });

  for (const tall of [false, true]) test('the eye and tray clear the steel from start to finish, tall=' + tall, () => {
    const { phys } = scene.place;
    let far = false, near = false;
    for (let i = 0; i <= 400; i++) {
      const up = Math.min(1, i / 200), through = Math.max(0, (i - 200) / 200);
      const { eye } = followBowl(up, through, tall), bowl = bowlAt(up, through);
      const dx = bowl.x - eye.x, dy = bowl.y - eye.y, dz = bowl.z - eye.z;
      const length = Math.hypot(dx, dy, dz);
      if (phys.holds(M.lensRadius, eye)) throw Error('Lens inside the beam at ' + i);
      if (phys.holds(.156, bowl)) throw Error('Bowl inside the parapet at ' + i);
      if (phys.cast(eye.x, eye.y, eye.z, dx / length, dy / length, dz / length, length - .1))
        throw Error('Lost the bowl behind steel at ' + i);
      // The story train does not supply a floor here. Both openings on the
      // nine-car background train are physical gaps in its painted body.
      for (const dir of [-1, 1]) if (Math.abs(bowl.z - TRACK.z - dir * 1.7) <= .23) {
        if (dir < 0) near = true; else far = true;
        expect(Math.abs(bowl.x - HANDS)).toBeLessThan(.15);
        expect(bowl.y - .156).toBeGreaterThan(TRACK.y + .03 + 2.485);
        expect(bowl.y + .156).toBeLessThan(TRACK.y + .03 + 3.45);
      }
    }
    expect(near && far).toBe(true);
  });
});
