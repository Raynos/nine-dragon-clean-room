import { expect, test } from 'vitest';
import { faults } from '../../src/zone/rooms/open/room';
import { atSite, depthOf } from '../../src/zone/rooms/street/plan';
import { rooms, work, street, turn, lane, rain, dry } from '../../src/districts/rope-lofts/site';
import { dress, houses } from '../../src/districts/rope-lofts/lofts';
import { StreetFrame } from '../../src/zone/rooms/street/build';
import { zone } from '../../src/districts/rope-lofts/zone';

test('the four weaving rooms have two real exits and the three neighbours can serve on the same level', () => {
  expect(rooms).toHaveLength(7);
  expect(rooms.filter(q => q.rear)).toHaveLength(4);
  expect(rooms.filter(q => q.purpose === 'home')).toHaveLength(2);
  expect(zone.inside).toHaveLength(3);
  expect(zone.people.rounds).toHaveLength(2);
  for (const [i, room] of houses().entries()) {
    const site = rooms[i]!, mark = work[i]!;
    expect(room.site.id).toBe(mark.id);
    if (site.rear) {
      const [x, y, z] = atSite(site, 0, .05, -depthOf(site) - 1.2);
      expect(mark.back).toEqual({ x, y, z });
      const inRoom = zone.people.rounds.filter(q => q.along.includes(mark.at));
      expect(inRoom).toHaveLength(1);
      expect(inRoom[0]!.along).toContainEqual(mark.back);
      expect(inRoom[0]!.along).toContainEqual(mark.door);
    } else {
      expect(faults(room.made), mark.id).toEqual([]);
      expect(room.people.length).toBeGreaterThan(0);
      expect(zone.inside?.some(o => o.id === mark.id)).toBe(true);
    }
    for (const point of [rain, dry]) expect(Math.abs(point.z - mark.at.z)).toBeGreaterThan(site.wide / 2 + .57);
  }
  expect(turn.x).toBeLessThan(lane.min.x);
  expect(street.card.joins).toHaveLength(7);
});

test('the seven hanging houses keep their doors, light and work at both detail levels', () => {
  function draw(phone: boolean) {
    const build = new StreetFrame(phone);
    for (const [i, room] of houses().entries()) {
      const q = rooms[i]!;
      build.house(room);
      build.local(q.foot, q.turn, f => dress(f, room, q, i));
    }
    return build;
  }
  const desk = draw(false), touch = draw(true);
  expect(touch.bodies).toEqual(desk.bodies);
  expect(touch.s.lamps).toEqual(desk.s.lamps);
  expect(touch.s.lamps.length).toBeGreaterThanOrEqual(rooms.length);
  expect(touch.s.triangles).toBeGreaterThan(500);
  expect(touch.s.triangles).toBeLessThanOrEqual(desk.s.triangles);
});
