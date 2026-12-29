import { expect, test } from 'vitest';
import { ROOMS } from '../../src/zone/city/cuts-now';
import { rowOf } from '../../src/zone/city/cuts';
import { CARDS, whose } from '../../src/zone/city/district';
import { thingsOf } from '../../src/zone/city/beside';
import { faults } from '../../src/zone/rooms/open/room';
import type { Address } from '../../src/zone/rooms/street/actions';
import { boresWall, opening, atSite } from '../../src/zone/rooms/street/plan';
import { SHEETS } from '../../src/mmo/hud/city-map';
import { fitters, lower, railway, streets, village, walkA } from './survey-doors';

test.each([
  { names: walkA, walls: 102, number: 138, counts: { fight: 29, route: 19, secret: 18, home: 41, trade: 31 } },
  { names: railway, walls: 15, number: 19, counts: { fight: 3, route: 2, secret: 1, home: 6, trade: 7 } },
  { names: fitters, walls: 10, number: 10, counts: { secret: 2, trade: 8 } },
  { names: village, walls: 35, number: 80, counts: { fight: 14, route: 20, secret: 12, home: 18, trade: 16 } },
  { names: lower, walls: 74, number: 87, counts: { fight: 14, route: 20, secret: 12, home: 25, trade: 16 } },
])('builds $walls exact surveyed wall openings in $number houses, including both mouths of every shortcut', async sample => {
  const all = await streets(sample.names), seen = new Set<string>(), expected = ROOMS.filter(r => sample.names.includes(r.group));
  const counts: Record<string, number> = {};
  for (const { rooms, work, houses, card } of all) for (const [i, site] of rooms.entries()) {
    const cut = opening(site), match = expected.find(row => row.id === site.id);
    expect(seen.has(site.id)).toBe(false); seen.add(site.id);
    counts[site.purpose] = (counts[site.purpose] ?? 0) + 1;
    expect(!!cut).toBe(boresWall(site));
    expect(match && rowOf(match), site.id).toEqual(cut && rowOf(cut));
    expect(houses[i].site.id).toBe(site.id);
    expect(work[i].id).toBe(site.id);
    expect(!!work[i].back).toBe(site.purpose === 'route');
    expect(card.interiors?.length).toBe(rooms.length);
    expect(houses[i].made.front).not.toBe('counter');
    if (houses[i].inside) expect(faults(houses[i].made), site.id).toEqual([]);
  }
  expect(expected).toHaveLength(sample.walls);
  expect(seen.size).toBe(sample.number);
  expect(counts).toEqual(sample.counts);
});

test('the landed sill opens the room on the measured heading and changes no existing street above or below', async () => {
  const streetsOnly = CARDS.filter(c => !c.interiors);
  let newApproaches = 0;
  for (const { rooms, work, card, zone } of await streets([...walkA, ...lower, ...railway, ...village, ...fitters])) for (const [i, s] of rooms.entries()) {
    const w = work[i], previous = whose(w.door, null, streetsOnly);
    expect(whose(w.door, card.id)?.id, s.id).toBe(previous?.id ?? card.partOf);
    expect(whose(w.at, null)?.id, s.id).toBe(card.id);
    if (!previous) newApproaches++;
    expect(thingsOf(card, zone).some(p => Math.hypot(p.x - w.door.x, p.y - w.door.y, p.z - w.door.z) < .001)).toBe(true);
    for (const dy of [-.6, .7]) {
      const p = { ...w.door, y: w.door.y + dy };
      expect(whose(p, null, [card, ...streetsOnly])?.id, s.id).toBe(whose(p, null, streetsOnly)?.id);
    }
    const [x, y, z] = atSite(s, 0, .06, -.46);
    expect(whose({ x, y, z }, previous?.id ?? null)?.id).toBe(card.id);
  }
  expect(newApproaches).toBeGreaterThan(0);
});

test('all trades, speakers and puzzles have reachable counters and return receipts only on paid tasks', async () => {
  const keys = new Set<string>(), words = new Set<string>();
  let hands = 0, conversations = 0, menus = 0;
  for (const { zone, card, rooms, houses } of await streets([...walkA, ...lower, ...railway, ...village, ...fitters])) {
    expect(zone.fixed, card.id).toBe(SHEETS[card.partOf!].fixed);
    const offers: readonly Address[] = zone.inside ?? [];
    expect(offers.length).toBe(rooms.filter(s => s.purpose !== 'route' && s.purpose !== 'fight').length);
    for (const q of offers) {
      expect(whose(q.at, null)?.id, q.id).toBe(card.id);
      if (!q.card) { menus++; expect(houses.find(r => r.site.id === q.id)?.people.length).toBeGreaterThan(0); continue; }
      const [action] = q.card.does;
      expect(words.has(q.word), q.word).toBe(false); words.add(q.word);
      expect(action.says).toHaveLength(2);
      if (action.hands) {
        hands++;
        expect(action.coins).toBe(1);
        expect(q.delivered?.key).toBe(card.id + '/' + q.id + '.' + action.id);
        expect(keys.has(q.delivered!.key)).toBe(false);
        keys.add(q.delivered!.key);
      } else {
        conversations++;
        expect(q.card.lives?.length, q.id).toBeGreaterThan(0);
        expect(q.delivered).toBeUndefined();
        expect(action.coins).toBeUndefined();
      }
    }
  }
  expect(hands).toBe(18 + 12 + 1 + 12 + 2);
  expect(menus + conversations).toBe(72 + 41 + 13 + 34 + 8);
});

test('phone and desktop share every wall, the contact shadows and a real light in each house', async () => {
  for (const { card, shapes, houses } of await streets([...walkA, ...lower, ...railway, ...village, ...fitters])) {
    const a = shapes({ phone: false }), b = shapes({ phone: true });
    expect(b.ground.solids).toEqual(a.ground.solids);
    expect(b.solids).toEqual(a.solids);
    for (const tier of [a, b]) {
      expect(tier.look.shapes[card.id]?.triangles).toBeGreaterThan(0);
      if (card.partOf === 'black-streets') {
        expect(tier.lamps.length).toBe(houses.length);
        for (const l of tier.lamps) {
          expect(l.kind).toBe('lamp');
          expect(houses.some(({ site }) => Math.abs(l.at[1] - site.foot[1] - .281) < .002)).toBe(true);
        }
      } else expect(tier.lamps.filter(l => l.kind === 'room').length).toBeGreaterThanOrEqual(houses.length);
    }
  }
}, 60000);
