import { expect, it } from 'vitest';
import { M } from '../../src/metrics';
import { LanternWind } from '../../src/zone/neighbourhood/dragon-gate/wind';
import { box, floor, Hands, yard } from './hands';
import { holdsWind, rideWind } from '../../src/zone/neighbourhood/dragon-gate/wind-ride';
import type { Game, Playing } from '../../pages/one/types';

async function opening(x = -10.3, z = 117.59) {
  const place = await yard([
    floor(250, 10, -19, 114), box(-9.09, 250.55, 114, .08, .55, 10),
    box(-9.53, 250.78, 117.58, .18, .78, .19), floor(231.55, 8, 1, 114),
    box(-9.5, 252.81, 103.5, .2, 2.81, .2),
  ]);
  const d = new Hands(place, { x, y: 250.04, z });
  return { d, h: d.hero, wind: new LanternWind(d.hero, d.pad) };
}

it.each([[-10.3, 117.4], [-10.84, 117.21], [-9.55, 118.45]])('clears the rail and lands on this side of the well from %s,%s', async (x, z) => {
  const { d, h, wind } = await opening(x, z);
  expect(wind.begin()).toBe(true);
  let top = h.pos.y, east = h.pos.x, over = 0, span = 0, largest = 0;
  for (; span < 16; span += M.tick) {
    const prev = { ...h.pos };
    d.tick();
    top = Math.max(top, h.pos.y); east = Math.max(east, h.pos.x);
    largest = Math.max(largest, Math.hypot(h.pos.x - prev.x, h.pos.y - prev.y, h.pos.z - prev.z));
    if (h.st === 'glide') over += M.tick;
    if (wind.tick(M.tick) !== 'on') break;
  }
  wind.stop();
  // grounded includes the controller's short floor probe. Let the boots
  // settle onto the actual contact offset after control is returned.
  d.run(.15);
  expect(top).toBeGreaterThan(263);
  expect(top).toBeLessThan(269);
  expect(east).toBeGreaterThan(2.7);
  expect(over).toBeGreaterThan(8);
  expect(largest).toBeLessThan(.31);
  expect(span).toBeLessThan(14);
  expect(h.pos.x).toBeLessThan(-9.7);
  expect(h.pos.z).toBeLessThan(115);
  expect(h.pos.y).toBeCloseTo(250, 1);
  expect(h.grounded).toBe(true);
  expect(h.place.rising({ x: h.pos.x, y: 253, z: h.pos.z })).toBe(null);
  d.remove();
});

it('responds to the stick and preserves a voluntary fold while clearing the local column', async () => {
  const ends = [];
  for (const z of [-1, 1]) {
    const { d, h, wind } = await opening();
    wind.begin();
    d.stick(0, z);
    for (let j = 0; j < 160; j++) { d.tick(); wind.tick(M.tick); }
    expect(h.st).toBe('glide');
    expect(h.place.updraft(h.pos)).toBeGreaterThan(0);
    ends.push(h.pos.z);
    h.fold();
    expect(wind.tick(M.tick)).toBe('done');
    wind.stop();
    expect(h.place.rising(h.pos)).toBe(null);
    expect(h.st).toBe('move');
    d.remove();
  }
  expect(ends[1]! - ends[0]!).toBeGreaterThan(4);
});

it('cannot lend him another jump or umbrella and leaves an unrelated column alone', async () => {
  const { d, h, wind } = await opening();
  h.place.setDraft('roof', { x: 1, y0: 250, y1: 260, z: 114, r: 2, lift: 7 });
  expect(h.takeWind(d.pad)).toBe(false);
  h.umbrella = false;
  expect(wind.begin()).toBe(false);
  h.umbrella = true;
  h.toss(8);
  expect(wind.begin()).toBe(false);
  wind.stop();
  expect(h.place.updraft({ x: 1, y: 252, z: 114 })).toBe(7);
  d.remove();
});

it('offers a ride only during the procession with free hands and gives up the view when the player turns', async () => {
  const { d, h } = await opening();
  const hero = Object.assign(h, { rooted: false, busy: false, tied: null, how: null, people: [] });
  const cam = { yaw: 0, handsOff: 2, leads(by: number) { this.yaw += by; } };
  const game = { hero, cam, hand: d.pad, sound() {} } as unknown as Game;
  expect(holdsWind(game.hero, false)).toBe(false);
  expect(holdsWind(game.hero, true)).toBe(true);
  hero.rooted = true;
  expect(holdsWind(game.hero, true)).toBe(false);
  hero.rooted = false;
  expect(rideWind({ game, plays: () => false })).toBe(false);
  expect(h.grounded).toBe(true);
  let ride!: Playing;
  expect(rideWind({ game, plays: p => { ride = p; return true; } })).toBe(true);
  for (let j = 0; j < 90; j++) { d.tick(); ride.tick(M.tick); }
  expect(Math.abs(cam.yaw)).toBeGreaterThan(.23);
  expect(h.st).toBe('glide');
  cam.handsOff = 0;
  const was = cam.yaw;
  for (let j = 0; j < 60; j++) { d.tick(); ride.tick(M.tick); }
  expect(cam.yaw).toBe(was);
  ride.stop();
  expect(h.place.rising(h.pos)).toBe(null);
  d.remove();
});
