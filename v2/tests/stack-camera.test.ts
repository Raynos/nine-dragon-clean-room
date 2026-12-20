import { beforeAll, expect, it } from 'vitest';
import { SpringCamera } from '../src/actors/camera';
import type { Vec } from '../src/core/hook';
import { G_SHELL, G_WORLD, type Physics } from '../src/core/physics';
import { fromCar } from '../src/core/rides';
import { CARS, seats } from '../src/course/car-plan';
import { FLOORS, onFloor } from '../src/ground/atlas';
import { stackRail } from '../src/ground/stack-rail';
import { Skin } from '../src/cityscape/faces';
import { M } from '../src/metrics';
import { walk } from './chapter/walk';

let world: Awaited<ReturnType<typeof walk>>;
beforeAll(async () => { world = await walk('spring'); });
const aspect = [1440 / 900, 844 / 390, 402 / 874];
const skin = new Skin();
const out = { x: 0, y: 0, z: 0 };

function check(phys: Physics, feet: Vec, riding: boolean, name: string) {
  const camera = new SpringCamera(phys);
  camera.riding = riding;
  for (const ratio of aspect) for (const pitch of [-1.22, -.12, .96]) for (let k = 0; k < 8; k++) {
    camera.probe(feet, ratio, k * Math.PI / 4, pitch, out);
    if (skin.inside(out.x, out.y, out.z) || phys.holds(M.lensRadius - .01, out, G_SHELL))
      throw Error(name + ' ' + JSON.stringify({ feet, ratio, pitch, k, eye: out }));
  }
}

it('holds every roof and stair corner in the open city at both ends of the spring', () => {
  const { nav, phys } = world;
  const floors = FLOORS.filter(f => f.roof || f.y[0] !== f.y[1]);
  for (const floor of floors) {
    for (const u of [.12, .88]) for (const v of [.12, .88]) {
      const [x, y, z] = onFloor(floor, u, v);
      const p = nav.nearest({ x, y, z }, 3.5);
      expect(p, floor.id).toBeTruthy();
      check(phys, { ...p!, y: p!.y + .032 }, false, floor.id);
    }
  }
}, 15000);

it('clears the canopy from the roof and the seats of every carriage, without adding an actor collision', () => {
  const { phys, rides } = world;
  const spec = stackRail(), ride = rides.get('monorail')!;
  for (const [index, stop] of spec.stops.entries()) {
    ride.load({ at: stop.id, reached: [], shut: [] });
    phys.step();
    for (const [i, { cab }] of CARS.entries()) {
      const { pose } = ride.cars[i];
      for (const p of [{ x: 0, y: 2.942, z: 0 }, ...seats(cab).map(s => s.at)])
        check(phys, fromCar(pose, p), true, stop.id + ' ' + i);
    }
    const [x, y, z] = spec.platforms[index].wait;
    const shell = phys.cast(x, y + 2, z, 0, 1, 0, 2.5, G_SHELL);
    expect(shell, stop.id).toBeTruthy();
    expect(phys.cast(x, y + 2, z, 0, 1, 0, shell!.t + .01, G_WORLD), stop.id).toBeNull();
  }
});

it('looking down on the station and low decks leaves the player visible below the overhead set', () => {
  const { phys } = world;
  for (const [x, y, z, underside] of [[48.5, 261, 8.5, 265.18], [-18, 248, 67.5, 253.9],
    [-38, 213, -29.5, 218.9], [10, 210, 53, 213.54]]) {
    const feet = { x, y: y + .032, z };
    for (const ratio of aspect) for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const camera = new SpringCamera(phys);
      camera.pitch = -1.3;
      camera.yaw = yaw;
      for (let i = 0; i < 9; i++) camera.update(.08, feet, ratio);
      const label = JSON.stringify({ feet, ratio, yaw, eye: camera.eye });
      expect(camera.eye.y, label).toBeLessThan(underside);
      expect(camera.heroShown, label).toBe(true);
    }
  }
});
