import { expect, it } from 'vitest';
import { turnOf } from '../../src/look/street/plan';
import { indoors } from '../../src/districts/west-market/indoors';
import { KITCHENS, POTS } from '../../src/districts/west-market/kitchens';
import { priceOf } from '../../src/life/meal';
import { Mmo } from '../../src/mmo/state';
import type { Offer, Zone } from '../../src/zone/open';
import openRooms from '../../src/zone/open/open-rooms';
import { faults } from '../../src/zone/rooms/open/room';
import { mealOf } from '../../src/zone/shops/food';
import { SaveShelf } from './saves/shelf';
import { PLAN } from '../../src/districts/west-market/plan';
import { zone } from '../../src/districts/west-market/zone';
import { shapes } from '../../src/districts/west-market/shapes';
import { districtSolids, enter } from './market-rooms-walk';

const fronts = PLAN.fronts.filter(f => f.id.startsWith('yard '));
it('cuts a real street entrance for each yard kitchen and keeps every old transfer', () => {
  expect(fronts).toHaveLength(3);
  expect(indoors.map(c => c.id).sort()).toEqual(['cloth', 'crickets', 'darkroom', 'weights']);
  expect(indoors.every(c => !c.street)).toBe(true);
  const transfers = PLAN.fronts.flatMap(f => f.doors.filter(d => !d.through && d.open).map(d => d.to));
  expect(transfers.sort()).toEqual(indoors.map(c => c.id).sort());
  const ids = new Set(zone.inside?.map(q => q.id));
  for (const f of fronts) {
    expect(f.doors, f.id).toHaveLength(1);
    expect(f.doors[0]!.through).toBe(true);
    expect(ids.has(f.doors[0]!.to!)).toBe(true);
  }
});

it('crosses each kitchen sill in both directions on foot, with the existing yard stalls in place', async () => {
  const wrong: string[] = [];
  for (const phone of [false, true]) {
    const all = await districtSolids('west-market', shapes, phone);
    for (const f of fronts) {
      const foot = [(f.left[0] + f.right[0]) / 2, f.foot[0], (f.left[1] + f.right[1]) / 2] as const;
      const turn = turnOf(f), a = turn * Math.PI / 180;
      // The public deck ends at the outside face of the threshold.
      const [x, y, z] = foot;
      const result = await enter([...all, { x: x + Math.sin(a) * 2, y: y - .5, z: z + Math.cos(a) * 2,
        hx: 6, hy: .5, hz: 2, tone: 'floor', rot: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) } }], { foot, turn });
      if (result.most < 1.5 || result.out < 1 || result.lift > .15) wrong.push([f.id, phone, result].map(q => JSON.stringify(q)).join(' '));
    }
  }
  expect(wrong).toEqual([]);
}, 60_000);

it('keeps a real cook and a free stool, serves the advertised meal once and saves its actual price', () => {
  expect(POTS).toHaveLength(3);
  for (const [i, q] of KITCHENS.entries()) {
    const inside = q.inside!, { at, by } = inside;
    expect(faults(q.made), q.site.id).toEqual([]);
    expect(q.people.some(p => p.role === 'vendor' && !p.desk)).toBe(true);
    expect(inside.seats, q.site.id).toHaveLength(1);
    const shelf = new SaveShelf('square'), visit = shelf.visit(), mmo = new Mmo();
    const cam = { yaw: Math.atan2(at.x - by.x, at.z - by.z) + Math.PI, cut() {} };
    let offered: Offer[] = [], saves = 0;
    const run = openRooms.begin({
      visit, mmo, game: { hero: { pos: { ...at } }, cam }, ground: zone,
      offers(rows: Offer[]) { offered = rows; }, soon() { saves++; },
    } as unknown as Zone)!;
    run.tick!(1 / 60);
    expect(offered.some(p => p.id === inside.id)).toBe(false);
    cam.yaw -= Math.PI;
    run.tick!(1 / 60);
    const choice = offered.find(p => p.id === inside.id)!;
    expect(choice.word).toBe(inside.word);
    choice.press();
    const shop = mmo.shop!, meal = ['steamed-buns', 'rice-porridge', 'herbal-tea'][i]!;
    const cost = priceOf(meal, visit.earner.person.level), coins = visit.earner.person.coins;
    expect(shop.stock.find(d => d.id === meal)?.price).toBe(cost);
    expect(shop.buy(meal)).toBe(true);
    expect(shop.buy(meal)).toBe(false);
    expect(saves).toBe(1);
    expect(visit.keep()).toBe('kept');
    const back = shelf.visit();
    expect(mealOf(back).dish).toBe(meal);
    expect(back.earner.person.coins).toBe(coins - cost);
    run.end!();
  }
});
