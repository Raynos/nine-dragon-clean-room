// Which district's name stands over the map: by the boxes on the districts' cards.
import { expect, it } from 'vitest';
import { CARDS, laters, settle, whose, type Box, type Card } from '../../src/zone/city/district';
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
  /* (the middle of a box may lie beside the floor that its card names: the north road bends round gold street) */ const beside = (floor: Card['floor'], x: number, z: number): boolean => !!floor && !floor.reduce((odd, [ax, az], i) => { const [bx, bz] = floor[(i + 1) % floor.length]!; return (az > z) !== (bz > z) && x < ax + (z - az) / (bz - az) * (bx - ax) ? !odd : odd; }, false);
  for (const c of CARDS) {
    const { id, floor, interiors, box: { min, max } } = c;
    if (interiors) {
      // A block of rooms may be split between levels. Try every real
      // centre and both sides of its measured sill, including the gap on
      // leaving. The street keeps its name in the space between houses.
      expect(interiors.length).toBeGreaterThan(0);
      for (const { centre: [x, y, z], sin, cos, deep } of interiors) {
        const at = (t: number) => ({ x: x + sin * t, y: y + .11, z: z + cos * t });
        expect(districtAt(at(0), null, all)?.id).toBe(id);
        expect(districtAt(at(deep - .075), null, all)?.id).toBe(id);
        expect(districtAt(at(deep + .075), c, all)?.id).not.toBe(id);
      }
      const levels = [...interiors].sort((a, b) => a.centre[1] - b.centre[1]);
      for (let i = 1; i < levels.length; i++) {
        const below = levels[i - 1]!, above = levels[i]!;
        const top = below.centre[1] + below.high;
        if (above.centre[1] <= top + .1) continue;
        const [x, , z] = below.centre, y = (top + above.centre[1]) / 2;
        expect(districtAt({ x, y, z }, null, all)?.id, id + ' between levels').not.toBe(id);
      }
    } else if (c.pavementOnly) {
      // A stair can turn back over itself. Each landing and band of
      // treads must name it, while the air in between keeps its street.
      const middle = ({ min: a, max: b }: Box) =>
        ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 });
      // The Receiving Floors have no landings until the gate opens. Test
      // both the empty shaft and the actual floors provided by that mission.
      const unlock = !c.open && !c.walk ? laters(c).find(s => s.card.open && s.card.walk) : undefined;
      const walk = c.walk ?? unlock?.card.walk ?? [], centre = middle(c.box);
      const opened = unlock ? all.map(q => q.id === id ? { ...q, ...unlock.card } : q) : all;
      expect(walk.length, id).toBeGreaterThan(0);
      for (const b of walk) {
        const p = middle(b);
        if (unlock) expect(whose(p, id, CARDS)?.id, id + ' before the mission').not.toBe(id);
        expect(districtAt(p, null, opened)?.id, id + ' at ' + JSON.stringify(p)).toBe(id);
      }
      const on = walk.some(b => (['x', 'y', 'z'] as const).every(k => b.min[k] <= centre[k] && centre[k] <= b.max[k]));
      if (on) expect(districtAt(centre, null, opened)?.id).toBe(id);
      else {
        const street = districtAt(centre, null, opened.filter(q => q.id !== id));
        expect(districtAt(centre, null, opened)?.id, id + ' between landings').toBe(street?.id);
        // The map holds the previous name during flight. The actual
        // street must release the player even when they just left it.
        expect(whose(centre, id, opened)?.id, id + ' leaving the stair').not.toBe(id);
      }
    } else if (!beside(floor, (min.x + max.x) / 2, (min.z + max.z) / 2)) expect(districtAt({ x: (min.x + max.x) / 2, y: (min.y + max.y) / 2, z: (min.z + max.z) / 2 }, null, all)?.id).toBe(id);
  }
});
it('leaves the open market its northern road, though the smaller box of a closed district lies across it', () => {
  const cards = CARDS.map(({ open: _, ...c }): Card => (c.id === 'west-market' ? { ...c, open: true } : c)), market = cards.find((c) => c.open)!;
  for (let s = 40; s <= 98; s += 2) for (const q of [-4, 0, 3]) { const [x, y, z] = spot(s, q); expect(districtAt({ x, y, z }, market, cards)?.id, `${s} m north, ${q} m out`).toBe('west-market'); }
});
it('on the way out of an open district into the next open one no third name is read', () => {
  settle(() => true); /* (those that open only after a mission as well) */ const whole = (c: Card): string => c.partOf ?? c.id, open = CARDS.filter((c) => c.open); let ways = 0;
  for (const c of open) for (const w of c.ways ?? []) {
    const to = open.find((o) => o.id === w.to); if (!to) continue; let is: Card = c; ways++;
    // (until he is out of the next one again, by another of its gates)
    const others = (to.ways ?? []).filter((x) => x.to !== c.id), past = (p: { x: number; y: number; z: number }): boolean => others.some(({ at, facing: f, wide, high }) => { const x = p.x - at.x, z = p.z - at.z, out = x * Math.sin(f) + z * Math.cos(f); return out > 0 && out < 3 && Math.abs(x * Math.cos(f) - z * Math.sin(f)) < wide / 2 + 1 && p.y > at.y - 4 && p.y < at.y + high; });
    /* (and only as far as one can walk in either: a gate may look straight at a railing) */ const ground = [...(to.walk ?? [to.box]), ...(c.walk ?? [c.box])], walked = (p: { x: number; y: number; z: number }): boolean => ground.some(({ min, max }) => p.x >= min.x && p.x <= max.x && p.y >= min.y - 1 && p.y <= max.y && p.z >= min.z && p.z <= max.z);
    for (let m = -4; m <= 60; m++) { const p = { x: w.at.x + Math.sin(w.facing) * m, y: w.at.y + 0.1, z: w.at.z + Math.cos(w.facing) * m }; if (past(p) || (m > 4 && !walked(p))) break; is = districtAt(p, is) ?? is; expect([whole(c), whole(to)], `${c.id} to ${to.id}, ${m} m out`).toContain(whole(is)); }
  }
  settle(() => false); expect(ways).toBeGreaterThan(3);
});
it('on the bridge the name changes where the ground of the next district begins, 100 m west of the start, whichever way he goes', () => {
  const pos = { x: -216, y: 250.2, z: 138 }, mmo = { areas: [], area: null as { name: string } | null }, part = districts.begin({ game: { hero: { pos } }, mmo } as unknown as Parameters<typeof districts.begin>[0]) as { tick(dt: number): void }, at = (x: number, z = 141, twice = true): string | undefined => { pos.x = x; pos.z = z; part.tick(1); if (twice) part.tick(1); return mmo.area?.name; };
  expect(mmo.area?.name).toBe('West Market'); expect(at(-150)).toBe('West Market'); expect(at(-60)).toBe('Dragon Gate Square'); expect(at(-10, 110)).toBe('Dragon Gate Square'); expect(at(-60)).toBe('Dragon Gate Square'); expect(at(-150)).toBe('West Market'); expect(at(-200)).toBe('West Market');
  // (23 December 2026, round Kitchen Line's tables: the name changed for 0.3 s where his way cut a corner of the next district)
  expect(at(-10, 110, false)).toBe('West Market'); expect(at(-200, 141, false)).toBe('West Market'); expect(at(-10, 110, false)).toBe('West Market'); expect(at(-10, 110, false)).toBe('Dragon Gate Square');
});
it('the name stays when the parts of a district end with it and take it along', () => {
  const card = CARDS.find((c) => c.open && !c.partOf)!, { min, max } = card.box, pos = { x: (min.x + max.x) / 2, y: (min.y + max.y) / 2, z: (min.z + max.z) / 2 }, mmo = { areas: [], area: null as { id: string; name: string } | null };
  const part = districts.begin({ game: { hero: { pos } }, mmo } as unknown as Parameters<typeof districts.begin>[0]) as { tick(dt: number): void }, was = mmo.area!.name;
  part.tick(0.02); mmo.area = null; Object.assign(pos, { x: 9000, z: 9000 }); part.tick(0.02); expect(mmo.area!.name).toBe(was);
  mmo.area = { id: 'city', name: 'the whole city' }; part.tick(0.02); expect(mmo.area.name).toBe(was);
  // (and in the picture between: whatever ends after this part's tick clears the name once more)
  mmo.area = null as { id: string; name: string } | null; (part as unknown as { draw(): void }).draw(); expect(mmo.area!.name).toBe(was);
  // (a neighbour that counts its finds just then doesn't get its name on his map)
  const other = CARDS.find((c) => c.open && !c.partOf && c.id !== card.id)!; mmo.area = { id: other.id, name: other.name }; part.tick(0.02); expect(mmo.area.name).toBe(was);
});
// (23 December 2026: whoever walked or travelled from one district into the next read no "Hidden things 2/7" on his map there)
it('what he found in a district is on his map also when its things were near him before he crossed over', () => {
  const card = CARDS.find((c) => c.open && !c.partOf)!, { min, max } = card.box, pos = { x: 9000, y: 0, z: 9000 }, told = { id: card.id, name: card.name, found: [{ word: 'Hidden things', have: 2, of: 7 }] }, mmo = { areas: [told], area: null as unknown };
  const part = districts.begin({ game: { hero: { pos } }, mmo } as unknown as Parameters<typeof districts.begin>[0]) as { tick(dt: number): void };
  Object.assign(pos, { x: (min.x + max.x) / 2, y: (min.y + max.y) / 2, z: (min.z + max.z) / 2 }); mmo.area = told; for (let i = 0; i < 60; i++) part.tick(0.05); expect(mmo.area).toEqual(told);
});
it('a part of a district with finds of its own shows those, also after a journey: the Letter Walk is part of The New Tower', () => {
  const card = CARDS.find((c) => c.id === 'letter-walk')!, own = { id: card.id, name: card.name, found: [{ word: 'Hidden things', have: 0, of: 6 }] }, whole = { id: card.partOf!, name: card.name, found: [] }, pos = { x: 9000, y: 0, z: 9000 }, mmo = { areas: [whole, own], area: null as unknown };
  const part = districts.begin({ game: { hero: { pos } }, mmo } as unknown as Parameters<typeof districts.begin>[0]) as { tick(dt: number): void }; Object.assign(pos, card.spots.stop!.at); mmo.area = own; for (let i = 0; i < 20; i++) part.tick(0.05); expect(mmo.area).toEqual(own);
});
