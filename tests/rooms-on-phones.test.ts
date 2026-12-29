// A real street stops at the front. The district supplies both threshold and
// room floor. Test both directions on both tiers with the player's own body.
// market-rooms-city also joins this geometry to the complete loaded city.
import { expect, it } from 'vitest';
import type { Solid } from '../src/core/place';
import { shapes as square } from '../src/districts/dragon-gate/shapes';
import { insides as squareInsides } from '../src/districts/dragon-gate/rooms-open';
import { insides as wellInsides, streetRooms, tenants } from '../src/districts/the-well/rooms-open';
import { shapes as well } from '../src/districts/the-well/shapes';
import { turnOf } from '../src/zone/rooms/open/card-room';
import { approach, districtSolids, enter, type Threshold } from './v3/market-rooms-walk';

const street = ({ foot: [x, y, z], turn }: Threshold): Solid => {
  const a = turn * Math.PI / 180;
  return { tone: 'floor', x: x + Math.sin(a) * 2, y: y - .5, z: z + Math.cos(a) * 2, hx: 5, hy: .5, hz: 2,
    rot: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) } };
};

it('opens all 51 ring houses on phone and desktop with the same actions, people and return path', async () => {
  const houses = streetRooms().filter(q => q.made.line.kind !== 'card');
  const wrong: string[] = [];
  expect(houses).toHaveLength(51);
  for (const phone of [true, false]) {
    const all = await districtSolids('the-well', well, phone);
    for (const q of houses) {
      const { most, out, lift } = await enter([street(q), ...all], q, approach(q.made.line.id));
      if (most <= .8 || out < 1 || lift > .15) wrong.push(`${q.made.line.id} phone=${phone} in ${most.toFixed(2)} out ${out.toFixed(2)} height ${lift.toFixed(2)}`);
    }
  }
  expect(wrong).toEqual([]);
  const shops = wellInsides().filter(i => !i.card);
  expect(shops).toHaveLength(houses.length);
  expect(shops.filter(q => 'painted' in q && q.painted)).toEqual([]);
  const who = tenants();
  expect(who).toHaveLength(houses.length);
  expect(who.filter(people => !people.length || people.some(p => p.desk))).toEqual([]);
}, 100_000);

it('keeps the two card rooms open in both directions, with the temple serving counters separate', async () => {
  const eyes = squareInsides().find(q => q.card?.id === 'black-eyes')!.card!;
  expect(squareInsides().filter(q => !q.card)).toHaveLength(2);
  const rope = streetRooms().find(q => q.made.line.kind === 'card')!;
  expect(wellInsides().find(q => q.card)?.card?.id).toBe('rope-burn');
  for (const phone of [true, false]) {
    for (const [area, shapes, q] of [['the-well', well, rope], ['dragon-gate', square, { foot: eyes.door.at, turn: turnOf(eyes) }]] as const) {
      const all = await districtSolids(area, shapes, phone);
      const { most, out, lift } = await enter([street(q), ...all], q);
      expect(most, area).toBeGreaterThan(1.5);
      expect(out, area).toBeGreaterThan(1);
      expect(lift, area).toBeLessThan(.15);
    }
  }
}, 100_000);
