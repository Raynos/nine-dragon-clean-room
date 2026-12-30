// Follow the inspection through the moving car and all three speakers. The city's
// light grid only understands the coordinates outside.
import { Group, PerspectiveCamera, Scene } from 'three/webgpu';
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
