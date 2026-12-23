// Which district's name stands over the map: by the boxes on the districts' cards.
import { expect, it } from 'vitest';
import { CARDS, settle, type Card } from '../../src/zone/city/district';
import districts, { districtAt } from '../../src/zone/open/districts';
import { spot } from '../../src/districts/west-market/where';

const card = (id: string, y0: number, y1: number, half = 20): Card => ({ id, number: 1, name: id, box: { min: { x: -half, y: y0, z: -half }, max: { x: half, y: y1, z: half } }, spots: {} });
const low = card('low', 0, 20), high = card('high', 30, 50), yard = card('yard', 0, 10, 5), all = [low, high, yard];

it('two above each other are told apart, and the smaller of two that overlap goes first', () => {
  expect(districtAt({ x: 15, y: 5, z: 0 }, null, all)?.id).toBe('low');
  expect(districtAt({ x: 15, y: 35, z: 0 }, null, all)?.id).toBe('high');
  expect(districtAt({ x: 1, y: 5, z: 1 }, null, all)?.id).toBe('yard');
});
it('a step over the edge keeps the name, a road between two has none', () => {
  expect(districtAt({ x: 22, y: 5, z: 0 }, low, all)?.id).toBe('low');
  expect(districtAt({ x: 22, y: 5, z: 0 }, null, all)).toBeNull();
  expect(districtAt({ x: 30, y: 5, z: 0 }, low, all)).toBeNull();
});
it('every card of the city names its own middle', () => {
  expect(CARDS.length).toBeGreaterThan(1); /* (an open one goes before one that is shut still) */ const all = CARDS.map((c): Card => ({ ...c, open: true }));
  for (const { id, box: { min, max } } of CARDS) expect(districtAt({ x: (min.x + max.x) / 2, y: (min.y + max.y) / 2, z: (min.z + max.z) / 2 }, null, all)?.id).toBe(id);
});
it('leaves the open market its northern road, though the smaller box of a closed district lies across it', () => {
  const cards = CARDS.map(({ open: _, ...c }): Card => (c.id === 'west-market' ? { ...c, open: true } : c)), market = cards.find((c) => c.open)!;
  for (let s = 40; s <= 98; s += 2) for (const q of [-4, 0, 3]) { const [x, y, z] = spot(s, q); expect(districtAt({ x, y, z }, market, cards)?.id, `${s} m north, ${q} m out`).toBe('west-market'); }
});
it('on the way out of an open district into the next open one no third name is read', () => {
  settle(() => true); /* (those that open only after a mission as well) */ const whole = (c: Card): string => c.partOf ?? c.id, open = CARDS.filter((c) => c.open); let ways = 0;
  for (const c of open) for (const w of c.ways ?? []) {
    const to = open.find((o) => o.id === w.to); if (!to) continue; let is: Card = c; ways++;
    for (let m = -4; m <= 60; m++) { is = districtAt({ x: w.at.x + Math.sin(w.facing) * m, y: w.at.y + 0.1, z: w.at.z + Math.cos(w.facing) * m }, is) ?? is; expect([whole(c), whole(to)], `${c.id} to ${to.id}, ${m} m out`).toContain(whole(is)); }
  }
  settle(() => false); expect(ways).toBeGreaterThan(3);
});
it('on the bridge the last name stands until the next district begins', () => {
  const pos = { x: -216, y: 250.2, z: 138 }, mmo = { area: null as { name: string } | null }, part = districts.begin({ game: { hero: { pos } }, mmo } as unknown as Parameters<typeof districts.begin>[0]) as { tick(dt: number): void }, at = (x: number, z = 141): string | undefined => { pos.x = x; pos.z = z; part.tick(1); return mmo.area?.name; };
  expect(mmo.area?.name).toBe('West Market'); expect(at(-150)).toBe('West Market'); expect(at(-60)).toBe('West Market'); expect(at(-10, 110)).toBe('Dragon Gate Square'); expect(at(-60)).toBe('Dragon Gate Square'); expect(at(-150)).toBe('Dragon Gate Square'); expect(at(-200)).toBe('West Market');
});
it('the name stays when the parts of a district end with it and take it along', () => {
  const card = CARDS.find((c) => c.open && !c.partOf)!, { min, max } = card.box, pos = { x: (min.x + max.x) / 2, y: (min.y + max.y) / 2, z: (min.z + max.z) / 2 }, mmo = { area: null as { id: string; name: string } | null };
  const part = districts.begin({ game: { hero: { pos } }, mmo } as unknown as Parameters<typeof districts.begin>[0]) as { tick(dt: number): void }, was = mmo.area!.name;
  part.tick(0.02); mmo.area = null; Object.assign(pos, { x: 9000, z: 9000 }); part.tick(0.02); expect(mmo.area!.name).toBe(was);
  mmo.area = { id: 'city', name: 'the whole city' }; part.tick(0.02); expect(mmo.area.name).toBe(was);
});
