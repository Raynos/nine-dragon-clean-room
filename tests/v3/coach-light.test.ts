// Follow the inspection through the moving car and all three speakers. The city's
// light grid only understands the coordinates outside.
import { Group, PerspectiveCamera, Scene, Vector3 } from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import type { Extra, Game } from '../../pages/one/types';
import { talkShown } from '../../src/game/talk-view';
import { bucket, FIRST, PLACES } from '../../src/one/cabin';
import { Aisle } from '../../src/one/aisle';
import { keyAt } from '../../src/zone/city/key-light';
import { Frame } from '../../src/zone/stories/as';

vi.mock('../../src/one/crowds', () => ({ passengers: async () => ({ aisle: new Aisle([]), tick() {}, draw() {}, stop() {}, back() {} }) }));
vi.mock('../../src/one/standing', async (load) => ({ ...(await load<object>()), headed: async () => {} }));
vi.mock('../../src/yard/parts', () => ({ partsOf: async () => undefined }));

it('looks under the bamboo brim and keeps the sergeant in frame on a narrow phone', async () => {
  const extras = new Set<Extra>(), camera = new PerspectiveCamera();
  const car = {
    scene: new Scene(), camera, extras, line: 'fit', hero: { pos: { x: 0, y: .03, z: 3.4 } },
    him: { body: { s: 1 }, sockets: { sheath: new Group() } },
    talk: () => ({ tick: () => 'on', stop() {} }),
  };
  const game = car as unknown as Game;
  const beat = await bucket({ game, place: game, fresh: false, tries: 0, other: () => null });
  const set = () => {
    const { eye, look, fov } = beat.lens!(1 / 30)!;
    camera.fov = fov;
    camera.position.copy(eye);
    camera.rotation.set(look.pitch, look.yaw, 0, 'YXZ');
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  };
  try {
    for (const aspect of [390 / 844, 402 / 874, 3 / 4, 16 / 9]) {
      camera.aspect = aspect;
      car.line = 'fit';
      set();
      // Twenty centimetres forward at the rim, clear a 25 mm downward head tilt.
      const eyes = new Vector3(0, 1.56, 3.29);
      const below = eyes.y - eyes.clone().lerp(camera.position, .20 / eyes.distanceTo(camera.position)).y;
      // The pail is still up on the cut. Clear its full rim by the near plane.
      const rim = new Vector3(.27, 1.39, 2.13);
      expect(camera.position.distanceTo(rim)).toBeGreaterThan(.16 + camera.near);
      expect(below).toBeGreaterThan(.025);
      expect(Math.abs(eyes.project(camera).x)).toBeLessThan(.42);
      car.line = 'other';
      set();
      // Both endpoints of the speaker's lean stay close to the left third.
      for (const [x, z] of [[-1.09, .99], [-1.17, 1.13]]) {
        const eye = new Vector3(x, 1.82, z).project(camera);
        expect(eye.x).toBeGreaterThan(-.4);
        expect(eye.x).toBeLessThan(.1);
        expect(eye.y).toBeLessThan(.66);
      }
      expect(new Vector3(-1.45, 1.56, 1.11).project(camera).x).toBeGreaterThan(-.98);
    }
  } finally {
    beat.stop();
    for (const e of extras) e.stop();
  }
});

it('carries the inspection light with the speaker, changes seats and leaves no lamp after a skip', async () => {
  const car = { x: -8.9, y: 249, z: 66.4 };
  const extra = new Set<Extra>(), stop = vi.fn();
  const city = {
    scene: new Scene(), camera: new PerspectiveCamera(), extras: extra, line: 'evening',
    hero: { pos: { x: car.x, y: car.y + .03, z: car.z + 3.4 } },
    him: { body: { s: 1 }, sockets: { sheath: new Group() } },
    talk: () => ({ tick: () => 'on', skip() {}, stop }),
  };
  const frame = new Frame(city as unknown as Game, () => car), game = frame.game;
  frame.follow();
  const beat = await bucket({ game, place: game, fresh: false, tries: 0, other: () => null });
  try {
    expect(talkShown()).toBeNull();
    const aim = (x: number, z: number) => {
      const lens = beat.lens!(1 / 60)!;
      const light = talkShown();
      expect(light).not.toBeNull();
      expect(light!.eye).toEqual({ x: car.x + lens.eye.x, y: car.y + lens.eye.y, z: car.z + lens.eye.z });
      const [face] = light!.faces;
      expect(face.x).toBeCloseTo(car.x + x);
      expect(face.z).toBeCloseTo(car.z + z);
      expect(face.y - car.y).toBeGreaterThan(1.3);
      expect(face.y - car.y).toBeLessThan(2);
      const lamp = keyAt(light!.eye, light!.faces, light!.up);
      expect(Math.hypot(lamp[0] - face.x, lamp[1] - face.y, lamp[2] - face.z)).toBeLessThan(1.4);
      return lamp;
    };
    const ho = aim(PLACES.ho[0].x, PLACES.ho[0].z);
    expect(talkShown()!.eye.z).toBeCloseTo(car.z + FIRST.eye.z);
    car.z -= 7.25;
    city.hero.pos.z -= 7.25;
    frame.follow();
    expect(aim(PLACES.ho[0].x, PLACES.ho[0].z)[2]).toBeCloseTo(ho[2] - 7.25);
    city.line = 'fit';
    aim(0, 3.4);
    city.line = 'other';
    aim(PLACES.sergeant[0].x, PLACES.sergeant[0].z);
    beat.skip!();
  } finally {
    beat.stop();
    for (const e of extra) e.stop();
  }
  expect(talkShown()).toBeNull();
  expect(stop).toHaveBeenCalledOnce();
});
