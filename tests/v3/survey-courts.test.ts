import { expect, test } from 'vitest';
import { owner as well, rooms as school } from '../../src/districts/bell-school/site';
import { owner as towers, rooms as linen } from '../../src/districts/linen-walk/site';
import { BOARD, FLOORS, GALLERY, LIFTS, PLATES, RAMS, x, z } from '../../src/districts/last-roof/where';
import { whose, type Box } from '../../src/zone/city/district';
import type { Address } from '../../src/zone/rooms/street/actions';
import { courts, houses } from './survey-courts';
import { streets } from './survey-doors';

test('all 280 Walk A rooms have individual addresses and a purpose in the right district', async () => {
  const names = new Set<string>(), purposes: Record<string, Record<string, number>> = {};
  const add = (id: string, purpose: string, district: string) => {
    expect(names.has(id), id).toBe(false);
    names.add(id);
    const row = purposes[district] ??= {};
    row[purpose] = (row[purpose] ?? 0) + 1;
  };
  for (const { card, rooms } of [...await streets(), ...courts]) {
    for (const { id, purpose } of rooms) add(id, purpose, card.partOf!);
  }
  for (const q of school) add(q.id, q.purpose, well);
  for (const q of linen) add(q.id, q.purpose, towers);
  expect(names.size).toBe(280);
  expect(Object.keys(purposes)).toHaveLength(6);
  for (const [key, counts] of Object.entries(purposes)) {
    const n = key === towers ? 2 : 1;
    expect(counts, key).toEqual({ route: 10 * n, home: 9 * n, trade: 8 * n, secret: 6 * n, fight: 7 * n });
  }
});

test('each clerk, resident or parcel has an address, with one coin on a task and a receipt at the door', () => {
  let uses = 0, counters = 0, coins = 0;
  const keys = new Set<string>();
  for (const { card, work, zone, bridges } of courts) {
    for (const { arrival, road, target } of bridges) {
      expect(whose(arrival, null)?.id).toBe(card.id);
      expect(whose(road, null)?.id, card.id).toBe(target ?? card.id);
    }
    for (const q of work) {
      for (const p of [q.door, q.at, ...q.back ? [q.back] : []]) expect(whose(p, null)?.id, q.id).toBe(card.id);
      const use: Address | undefined = zone.inside?.find(o => o.id === q.id);
      if (q.purpose === 'route' || q.purpose === 'fight') {
        expect(use).toBeUndefined();
        continue;
      }
      uses++;
      expect(whose(use!.at, null)?.id, q.id).toBe(card.id);
      if (!use!.card) { counters++; continue; }
      const [action] = use!.card!.does;
      expect(action!.says).toHaveLength(2);
      if (q.purpose === 'secret') {
        coins++;
        expect(action!.coins).toBe(1);
        expect(action!.hands).toBeDefined();
        expect(use!.delivered!.key).toBe(card.id + '/' + q.id + '.' + action!.id);
        expect(keys.has(use!.delivered!.key)).toBe(false);
        keys.add(use!.delivered!.key);
      } else {
        expect(action!.coins).toBeUndefined();
        expect(use!.card!.lives?.length).toBeGreaterThan(0);
      }
    }
  }
  expect({ uses, counters, coins }).toEqual({ uses: 25, counters: 5, coins: 12 });
});

test('the phone keeps the same floors, lamps, rails and doors in the new wings', () => {
  for (const { shapes } of courts) {
    const desktop = shapes({ phone: false }), touch = shapes({ phone: true });
    expect(touch.ground).toEqual(desktop.ground);
    expect(touch.solids).toEqual(desktop.solids);
    expect(touch.lamps).toEqual(desktop.lamps);
  }
});

test('the moving lifts, traversing plates and rams retain their full sweep including room for a standing rider', () => {
  const lane = (a: number, c: readonly number[], y: number, h: number, w: number, d: number): Box => ({
    min: { x: x(a) - w, y: y - .24, z: z(Math.min(...c)) - d },
    max: { x: x(a) + w, y: h + 2.05, z: z(Math.max(...c)) + d },
  });
  const swept = [
    ...LIFTS.map(l => lane(l.a, [l.c], l.low, l.high, BOARD, BOARD)),
    ...PLATES.a.map(a => lane(a, PLATES.c, GALLERY.y, GALLERY.y, PLATES.half, PLATES.half)),
    ...RAMS.a.map(a => lane(a, RAMS.c, FLOORS[6], FLOORS[6] + RAMS.high, RAMS.hx, RAMS.hz)),
  ];
  const overlaps = (a: Box, b: Box) => (['x', 'y', 'z'] as const).every(k => a.min[k] < b.max[k] && a.max[k] > b.min[k]);
  expect(swept).toHaveLength(8);
  // Keep this check sensitive to the original location on the moving floor.
  const old = { min: { x: -208.13, y: 446.5, z: -150 }, max: { x: -202.5, y: 449, z: -145 } };
  expect(swept.some(b => overlaps(b, old))).toBe(true);
  for (const { card } of houses) for (const walk of card.walk!)
    expect(swept.some(b => overlaps(b, walk)), card.id).toBe(false);
});
