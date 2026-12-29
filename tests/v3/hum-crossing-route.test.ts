import { expect, test } from 'vitest';
import { card } from '../../src/districts/coil-steps/card';
import { foot, head, work, tender } from '../../src/districts/coil-steps/where';
import { card as houses, work as homes } from '../../src/districts/coil-houses/site';
import { atRoom, whose, CARDS } from '../../src/zone/city/district';
import { doors, road } from '../../src/zone/city/road';
import { onFloor } from '../../src/zone/sparring/floor';
import { all, follows, spot } from '../zone/follows';

const small = homes.find(h => h.id === 'coil-houses-small-hours')!;
const start = { x: foot.x, y: 141, z: -108.8 };
test('the marked approach ends outside Small Hours and leaves the rooms and their doors intact', () => {
  const without = CARDS.filter(c => c.id !== card.id);
  expect(whose(small.door, null, without)?.id).toBe('hum-street');
  expect(whose(small.door, null)).toBe(card);
  expect(atRoom(small.door, houses.interiors!)).toBe('street');
  expect(onFloor(small, small.door)).toBe(false);
  expect(onFloor(small, small.at)).toBe(true);
  for (const home of homes) {
    expect(whose(home.at, null)).toBe(houses);
    expect(whose(home.at, null, without)).toBe(houses);
    if (home !== small) expect(whose(home.door, null)).toBe(whose(home.door, null, without));
  }
  for (const z of [-135.65, -135.3, -134.7]) {
    const p = { ...small.door, z };
    expect(atRoom(p, houses.interiors!)).toBe('street');
    expect(whose(p, card.id)).toBe(card);
    for (const x of [61.79, 64.21]) {
      const side = { ...p, x };
      expect(whose(side, card.id)).toBe(whose(side, null, without));
    }
  }
  expect(whose({ ...small.door, z: -135.69 }, card.id)).toBe(houses);
});
test('the city arrow takes the direct 7 m climb to Small Hours and back', async () => {
  expect(whose(work, null)).toBe(card);
  for (const p of [foot, head, tender, work]) {
    const node = all.nearest(p, .65);
    expect(node, JSON.stringify(p)).not.toBeNull();
    expect(Math.abs(node!.y - p.y)).toBeLessThan(.21);
  }
  for (const [a, b] of [[start, small.door], [small.door, start], [start, small.at], [small.at, start]]) {
    const direct = all.path(a, b, 5000, true);
    expect(direct?.length).toBeGreaterThan(0);
    expect(direct?.length).toBeLessThan(70);
    expect(direct!.every(p => p.y >= 140.95 && p.y < 148.2)).toBe(true);
    const ys: number[] = [];
    const trip = await follows(a, b, b, () => false, p => ys.push(p.y), 4500);
    expect(trip.left, JSON.stringify(trip)).toBeLessThan(3.1);
    expect(trip.steps).toBeLessThan(80);
    expect(Math.min(...ys)).toBeGreaterThan(140.95);
  }
});

test('the arrow follows the public returns to Noodle Yard both ways before any quest', async () => {
  const stop = spot('noodle-yard', 'stop');
  for (const [a, b] of [[stop, work], [work, stop]]) {
    const trip = await follows(a, b, b, () => false, undefined, 4500);
    expect(trip.left, JSON.stringify(trip)).toBeLessThan(3.1);
    expect(trip.steps).toBeLessThan(650);
  }
}, 35000);

test('public stair has a way back into the district graph', () => {
  const gates = doors(CARDS, () => false), stop = spot('hum-street', 'stop');
  expect(gates.get(card.id)?.filter(d => d.to === houses.id)).toEqual([
    { at: small.door, to: houses.id, room: houses.interiors![homes.indexOf(small)] },
  ]);
  for (const home of homes) {
    const path = road(work, home.at, CARDS, gates);
    expect(path?.at(-1)?.at).toEqual(home.door);
    expect(path?.filter(d => d.room), home.id).toHaveLength(1);
    expect(road(home.at, work, CARDS, gates)?.[0]?.at).toEqual(home.door);
  }
  expect(road(work, stop, CARDS, gates)).toBeTruthy();
  expect(road(stop, work, CARDS, gates)).toBeTruthy();
});
