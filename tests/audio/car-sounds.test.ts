import { expect, it } from 'vitest';
import { cabinDoor, CabinSounds } from '../../src/rides/car-sounds';
import { RECIPES } from '../../src/audio/sfx';
import { SFX_IDS } from '../../src/audio/types';
import { CABLE_CAR } from '../../src/move/cars';
import type { Vec } from '../../src/core/hook';

it('only catches on reaching the end of a door track, including reversals', () => {
  const crossing = (keys: number[]) => {
    const events: string[] = [];
    for (let i = 1; i < keys.length; i++) cabinDoor(keys[i-1]!, keys[i]!, (id) => events.push(id));
    return events;
  };
  expect(crossing([0, 0, .01, .5, 1, 1, .99, .4, 0, 0])).toEqual([
    'cabin-slide', 'cabin-buffer', 'cabin-slide', 'cabin-seal',
  ]);
  expect(crossing([0, .01, .2, .74, .15, 0])).toEqual(['cabin-slide', 'cabin-seal']);
  expect(crossing([1, 1, 1])).toEqual([]);
});

const car = { x: -8.9, y: 249, z: 66.4 };
const eye = { x: car.x - 1, y: car.y + 1.72, z: car.z + 2.33 };
function listen() {
  const events: { id: string; at: Vec }[] = [];
  const cabin = new CabinSounds((id, at) => events.push({ id, at: { ...at } }));
  return { cabin, events };
}

it('sounds one scuffed roller by distance, not by the picture clock, with no clicks on seeks', () => {
  for (const fps of [25, 60, 97]) {
    const { cabin, events } = listen();
    for (let i = 0; i <= 8 * fps; i++) {
      const d = 2.5 * i / fps;
      cabin.draw(1 / fps, { ...car, z: car.z - d }, { ...eye, z: eye.z - d }, 0);
    }
    const taps = events.filter((e) => e.id === 'cabin-truck');
    expect(taps).toHaveLength(Math.floor(20 / (2 * Math.PI * .4)));
    expect(Math.abs(taps[0]!.at.z - taps.at(-1)!.at.z)).toBeCloseTo(6 * .8 * Math.PI, 0);
    expect(taps[0]!.at.y).toBeGreaterThan(car.y + 2.5);
    const before = events.length;
    cabin.draw(.016, car, eye, 0);
    for (let i = 0; i < 120; i++) cabin.draw(1 / fps, car, eye, 0);
    expect(events).toHaveLength(before);
  }
});

it('scatters rain across the real sheet metal and stops on pause, in dry weather or on leaving', () => {
  const { cabin, events } = listen();
  const wet = (fps: number, here: Vec, rain: number) => {
    for (let i = 0; i < 240; i++) cabin.draw(fps ? 1 / fps : 0, car, here, rain);
  };
  wet(60, eye, 0); wet(0, eye, 1); wet(60, { ...eye, z: eye.z + 40 }, 1);
  expect(events).toEqual([]);
  wet(60, eye, 1.2);
  expect(events.length).toBeGreaterThan(4);
  expect(events.length).toBeLessThan(24);
  expect(new Set(events.map(e => e.at.x)).size).toBeGreaterThan(3);
  for (const { id, at } of events) {
    expect(id).toBe('cabin-rain');
    expect(Math.abs(at.x - car.x)).toBeLessThan(CABLE_CAR.hx);
    expect(Math.abs(at.z - car.z)).toBeLessThan(CABLE_CAR.hz);
    expect(at.y).toBeCloseTo(car.y + CABLE_CAR.roof, 1);
  }
});

it('keeps all the near-car sounds spatial and backed by a fallback on the effects bus', () => {
  for (const id of ['cabin-slide', 'cabin-buffer', 'cabin-seal', 'cabin-truck', 'cabin-rain',
    'cabin-shift', 'cabin-strap', 'cabin-lapel'] as const) {
    expect(SFX_IDS).toContain(id);
    expect(RECIPES[id].ui).toBeFalsy();
    expect(RECIPES[id].fn).toBeTypeOf('function');
  }
});
