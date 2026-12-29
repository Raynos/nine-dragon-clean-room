import { expect, test } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { Mmo } from '../../src/mmo/state';
import { FLIGHT, LANDING, WAITS } from '../../src/one/m3/landing';
import { TileNav } from '../../src/ways/nav';
import part from '../../src/zone/open/road';

const yun = LANDING.to(WAITS.x, .9 - FLIGHT.rise, WAITS.z);
const street = (x: number, z: number, y = 226): Vec => ({ x, y, z });
// The same M3 approach flickered through Gate, Tower, Gate and Tower within .8 seconds.
// A tenth of a metre of stair height at the fork suffices to change the cheapest route.
const fork = street(13.45, 88), toe = street(13.45, 88, 226.1);
async function tracker(first: Vec, unavailable = false) {
  const hero = { pos: first, grounded: true }, mmo = new Mmo(), nav = new TileNav();
  if (unavailable) {
    nav.nearest = q => ({ ...q });
    nav.ask = (_a, _b, answer) => answer(null);
  }
  const done = (s: string) => s === 'm1' || s === 'm2';
  const run = await part.begin({ game: { hero }, mmo, fight: { nav }, visit: { quests: { done } } } as never);
  return (pos: Vec, at = yun, elapsed = .25) => {
    hero.pos = pos;
    mmo.log('route', [{ id: 'm3', name: 'The door', kind: 'main', state: 'running', lines: [], at }]);
    run!.tick!(elapsed);
    return mmo.roads[0];
  };
}

test('a step on or off the first tread does not turn the M3 tracker around', async () => {
  for (const [a,b,via] of [[fork,toe,'The New Tower'], [toe,fork,'Dragon Gate Square']] as const) {
    const arrow = await tracker(a);
    expect([a,b,a,b].map(p => arrow(p)?.name)).toEqual([via,via,via,via]);
  }
});

test('a deliberate turn can still cross to either stair, and the gate choice keeps the destination height', async () => {
  const arrow = await tracker(fork);
  expect(arrow(fork)?.name).toBe('The New Tower');
  expect(arrow(toe,{ ...yun, y:220 })?.name).toBe('Dragon Gate Square');
  expect(arrow(fork)?.name).toBe('The New Tower');
  for (let z = 88; z <= 92; z++) arrow(street(13.45,z));
  expect(arrow(street(13.45,92))?.name).toBe('Dragon Gate Square');
  for (let z = 92; z >= 83; z--) arrow(street(13.45,z));
  expect(arrow(street(13.45,83))?.name).toBe('The New Tower');
});

test('a different floor, a jump to another street, and a new tracker get a fresh choice', async () => {
  const arrow = await tracker(fork);
  expect(arrow(fork)?.name).toBe('The New Tower');
  expect(arrow(street(13.45,88,227))?.name).toBe('Dragon Gate Square');
  expect(arrow(fork)?.name).toBe('The New Tower');
  expect(arrow(street(2.7,94.6))?.name).toBe('Dragon Gate Square');
  expect(arrow(fork)?.name).toBe('The New Tower');
  expect((await tracker(toe))(toe)?.name).toBe('Dragon Gate Square');
});

test('a failed floor search or an interrupted tracker drops the earlier gate', async () => {
  const missing = await tracker(fork,true);
  expect(missing(fork)?.name).toBe('The New Tower');
  expect(missing(toe)?.name).toBe('Dragon Gate Square');
  const arrow = await tracker(fork);
  expect(arrow(fork)?.name).toBe('The New Tower');
  expect(arrow(toe, yun, 1)?.name).toBe('Dragon Gate Square');
});
