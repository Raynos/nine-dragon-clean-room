// The public route is the outside stair. The lift boards and the Governor's gate belong to the dungeon.
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import type { Vec } from '../../src/core/hook';
import { stops } from '../../src/districts/engine-watch/site';
import { card as tower } from '../../src/districts/last-roof/card';
import { EVERY } from '../../src/zone/city/district';
import { standing, type RoofRow } from '../../src/zone/city/roofs';
import { all as nav } from '../zone/follows';

it('the Last Roof exterior keeps the occupied landings and their fittings', () => {
  const rows = JSON.parse(readFileSync(`src/zone/city/roofs/${now.city}.json`, 'utf8')) as RoofRow[];
  const here = rows.filter(([, x, y, z]) => x > -221 && x < -178 && y > 390 && z > -137 && z < -114);
  const before = EVERY.map(c => c.id === tower.id ? { ...c, walk: c.walk!.filter(b => b.max.z < -130) } : c);
  expect(standing(here, EVERY)).toEqual(standing(here, before));
});

it('the Last Roof exterior joins both public approaches without taking a dungeon lift', () => {
  const start = tower.joins![0].at;
  const near = (p: Vec) => nav.nearestId(p, 1.2);
  const inside = (p: Vec) => [tower.box, ...tower.walk!].some(({ min, max }) =>
    p.x > min.x - 4 && p.x < max.x + 4 && p.y > min.y - 4 && p.y < max.y + 4 && p.z > min.z - 4 && p.z < max.z + 4);
  for (const [a, b] of [[start, stops.join], [stops.join, start]]) {
    const q = [near(a)], seen = new Set(q);
    for (let i = 0; i < q.length && !seen.has(near(b)); i++) for (const k of nav.beside(q[i])) {
      if (k < 0 || seen.has(k)) continue;
      const p = nav.point(k);
      // The top flight opens onto the flat roof. Only the rooms below its slab are the dungeon.
      if (!inside(p) || (p.y > 401 && p.y < 489.9 && p.z < -132.5)) continue;
      q.push(k);
      seen.add(k);
    }
    expect(seen.has(near(b)), 'from ' + a.y + ', visited ' + seen.size).toBe(true);
  }
  expect(nav.path(tower.spots.roof!.at, stops.join)).not.toBeNull();
  expect(nav.path(stops.join, tower.spots.roof!.at)).not.toBeNull();
});

it('calls the near board first inside Last Roof and never through the tower wall', () => {
  const deck = (key: string) => tower.spots[key]!.at;
  const [first, last] = tower.rides!;
  expect(tower.board!(deck('stove'), deck('door'))).toEqual(last![1]);
  expect(tower.board!(deck('rams'), deck('stove'))).toEqual(last![0]);
  expect(tower.board!(deck('door'), deck('rams'))).toEqual(first![0]);
  expect(tower.board!(deck('bunks'), deck('belts'))).toEqual(first![1]);
  expect(tower.board!(deck('lockers'), deck('rams'))).toEqual(deck('rams'));
  for (const [from, to] of [[tower.joins![0]!.at, stops.join], [stops.join, tower.joins![0]!.at]]) {
    expect(tower.board!(from!, to!)).toEqual(to);
  }
  for (const pair of tower.rides!) for (const landing of pair) {
    const p = nav.nearest(landing, .55);
    expect(p, JSON.stringify(landing)).toBeTruthy();
    expect(Math.abs(p!.y - landing.y)).toBeLessThan(.11);
  }
});
