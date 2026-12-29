import { expect, it } from 'vitest';
import { Shape } from '../../src/look/parts/shape';
import { cutRooms, opened } from '../../src/zone/city/cut';
import { FRONT, WALL, faults, makeRoom } from '../../src/zone/rooms/open/room';
import { assembleRooms, type RoomSite } from '../../src/zone/rooms/open/sites';
import { streetLight } from '../../src/zone/rooms/open/street-light';

const home = {
  id: 'tea-under-the-stair', owner: 'the-well', area: 'the-well-west', purpose: 'trade', foot: [12, 15, 18], turn: 90,
  hole: { wide: 2, high: 2.55 }, wide: 5.5, deep: 3.5, high: 2.9, aside: -.6, kind: 'teahouse', seed: 3,
} as const;

it('applies the local origin exactly once, keeping the cut, occupants, actions and spill in the city', () => {
  const local = assembleRooms(home.area, [home], [10, 15, 12])[0]!, city = assembleRooms(home.area, [home])[0]!;
  expect(local.foot).toEqual(home.foot);
  expect(local.cut).toEqual(city.cut);
  expect(local.cut.group).toBe(home.area);
  expect(local.cut.id).toBe(home.id);
  expect(local.cut.box.x).toBeCloseTo(12 - (FRONT + home.deep + WALL) / 2);
  expect(local.cut.box.z).toBeCloseTo(18 - home.aside);
  expect(local.cut.box.hy).toBeCloseTo((home.high + WALL) / 2);
  expect(local.inside).toEqual(city.inside);
  expect(local.inside?.word).toBeTruthy();
  expect(local.people).toEqual(city.people);
  expect(local.people[0]!.at.y).toBeCloseTo(15.03);
  expect(streetLight([local])).toEqual(streetLight([city]));
  expect(faults(local.made)).toEqual([]);
  expect(local.solids[0]!.y).toBeCloseTo(city.solids[0]!.y - 15);
  expect(local.shade[1]!.x).toBeCloseTo(city.shade[1]!.x - 10);
  for (const phone of [false, true]) {
    const a = new Shape(), b = new Shape(), near = new Shape();
    local.draw(a, phone, near); city.draw(b, phone);
    expect(a.triangles).toBeGreaterThan(0);
    expect(near.triangles).toBeGreaterThan(0);
    expect(a.lamps[0]!.at[2]).toBeCloseTo(b.lamps[0]!.at[2] - 12);
  }
});

it('leaves the support below and the house above a real opening', () => {
  const q = assembleRooms(home.area, [home])[0]!, b = q.cut.box;
  const blocks = [{ ...b, hy: b.hy + 3, hx: b.hx + 1 }];
  expect(cutRooms(blocks, [q.cut])).toMatchObject({ cut: 1, pieces: 4, left: [] });
  const left = opened(blocks);
  expect(left).toHaveLength(4);
  expect(left.some(p => Math.abs(p.y + p.hy - home.foot[1]) < 1e-6)).toBe(true);
  expect(left.some(p => Math.abs(p.y - p.hy - (home.foot[1] + home.high + WALL)) < 1e-6)).toBe(true);
});

it('keeps one owner per threshold and refuses a counter or changed cut as a walk-in', () => {
  const make = (site: RoomSite) => makeRoom({ ...site, kind: 'teahouse', seed: 3, deep: 4 });
  expect(() => assembleRooms(home.owner, [home])).toThrow(/area/);
  expect(() => assembleRooms(home.area, [home, home])).toThrow(/duplicate/);
  expect(() => assembleRooms(home.area, [home, { ...home, id: 'copy', turn: 87 }])).toThrow(/overlap/);
  expect(() => assembleRooms(home.area, [{ ...home, aside: 1.9 }])).toThrow(/opening/);
  expect(() => assembleRooms(home.area, [{ ...home, deep: 1 }])).toThrow(/walk-in/);
  expect(() => assembleRooms(home.area, [{ ...home, make }])).toThrow(/dimensions/);
  expect(assembleRooms(home.area, [home, { ...home, id: 'above', foot: [12, 18.6, 18] }])).toHaveLength(2);
});
