import { existsSync } from 'node:fs';
import { film, loadCity } from '../../tools/v3/edges-city';
import type { Vec } from '../../src/core/hook';
import { anchorOf } from '../../src/zone/hooks';
import { BELOW, LOFT_TURN } from '../../src/districts/hanging-village/below';
import { hooks } from '../../src/districts/hanging-village/hooks';
import { shapes } from '../../src/districts/rope-lofts/shapes';
import { columns } from '../../src/zone/city/bake';
import { whose } from '../../src/zone/city/district';
import { Bot } from '../bot';
import { step } from './survey-walk';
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
const walk = (x: number, z: number) => ({ x, y: BELOW + .05, z });
test.runIf(existsSync(film))('walk in from the food terrace, cross all seven rooms and reach the old irons on foot', async () => {
  const tiles = columns(street.card.walk!);
  expect(tiles.map(c => [c.i, c.k]).sort()).toEqual([[1, 1], [1, 2]]);
  const scene = await loadCity(), { place } = await scene(rain, 29), faults: string[] = [];
  try {
    function out(name: string, path: Vec[], use?: Vec) {
      const a = new Bot(place, { ...path[0]! });
      try {
        a.run(.26);
        if (!a.hero.grounded || Math.abs(a.hero.pos.y - path[0]!.y) > .262) throw Error('Missing start');
        step(a, path[1]!);
        if (use) { step(a, use, .585); step(a, path[1]!); }
        for (const p of [...path.slice(2), ...path.slice(0, -1).reverse()]) step(a, p);
      } catch (e) { faults.push(name + ' ' + String(e)); }
      finally { a.remove(); }
    }
    for (const w of work) {
      expect(whose(w.at, null)?.id).toBe(street.card.id);
      out(w.id, [w.door, w.at, ...(w.back ? [w.back] : [])], zone.inside?.find(o => o.id === w.id)?.at);
    }
    for (const q of zone.people.rounds) out(q.id, [...q.along, q.along[0]!]);
    for (const dz of [-.54, -.27, 0, .27, .54]) {
      const z = turn.z + dz;
      out('stair ' + z, [{ ...turn, z }, walk(-169.66, z)]);
    }
    const w = work[0]!, q = work[3]!, g = work[4]!, t = work[6]!;
    out('east gallery from the second row', [turn, walk(-169.66, turn.z), walk(-169.66, -133.947),
      walk(-167.774, -133.947), w.back!, q.door, walk(-167.774, rain.z), rain, walk(g.door.x, rain.z),
      g.door, g.at, g.back!, walk(g.back!.x, dry.z), dry, walk(t.back!.x, dry.z), t.back!, t.at, t.door]);
    out('west gallery from the second row', [turn, walk(-169.782, turn.z), walk(-169.782, -133.943),
      walk(-172.414, -133.943), w.door, q.back!, g.door, t.door, work[5]!.door]);
    const [first, second, last] = hooks.filter(h => h.hangs).map(h => anchorOf(h, 'hanging-village').land);
    out('both handline gaps', [g.door, walk(g.door.x, -115.77), walk(-173.71, -115.77),
      first!, walk(-173.91, -112.5), walk(-173.95, t.door.z), t.door]);
    out('old planks between irons', [first!, walk(-173.9, -112.4), walk(-174.09, -106.1),
      second!, walk(-174.49, -100.95), last!]);
    expect(LOFT_TURN[1] - LOFT_TURN[0]).toBeGreaterThan(2);
    // Run into both remaining pieces of the original terrace rail, along
    // the new stair cheeks and across the full length of both galleries.
    const leap = (x: number, y: number, z: number, ox: number, oz: number, run = .966) => {
      for (const twice of [false, true]) {
        const bot = new Bot(place, { x: x - ox * run, y: y + .108, z: z - oz * run });
        let advance = -run, up = 0;
        try {
          bot.run(.261);
          if (!bot.hero.grounded || Math.abs(bot.hero.pos.y - y) > .27) throw Error('Unstable launch');
          bot.stick(ox, oz);
          for (let i = 0; i < 108; i++) {
            if (i === 4 || twice && i === 22) bot.pad.tap('jump');
            bot.tick();
            const p = bot.hero.pos;
            advance = Math.max(advance, (p.x - x) * ox + (p.z - z) * oz);
            up = Math.max(up, p.y - y);
            if (p.y < y - .43) throw Error('Fell');
          }
          if (up < .075 || advance < -run + .13 || advance > .166) throw Error('Bad approach ' + [advance, up]);
        } catch (e) { faults.push('jump ' + [x, y, z, ox, oz, twice] + ': ' + String(e) + ' at ' + JSON.stringify(bot.hero.pos)); }
        finally { bot.remove(); }
      }
    };
    for (const z of [-139.46, -139.21, -138.98, -138.73, -138.51, -136.19, -135.99, -135.81, -135.54, -135.31])
      leap(-172.35, 331.31, z, 1, 0);
    for (let i = 0; i < 4; i++) for (const side of [-1, 1])
      leap(-172.265 + (i + .5) * .405, BELOW + (3 - i) * .19, turn.z + side * 1.02, 0, side);
    for (const z of [-137.3, -134.85, -130, -127.4, -125.7, -122.7, -120.5]) leap(-167.02, BELOW, z, 1, 0);
    for (const z of [-133.1, -130, -127.4, -124.5, -121.1, -118.1]) leap(-173.13, BELOW, z, -1, 0);
    for (const z of [-118.21, -115.5, -113.3, -111.14]) leap(-166.6, BELOW, z, 1, 0);
    for (const x of [-168.3, -169.76]) leap(x, BELOW, -138.37, 0, -1);
    leap(-172.34, BELOW, -106.14, 0, 1);
    leap(-167.43, BELOW, -109.17, 0, 1);
    expect(faults).toEqual([]);
  } finally { place.phys.world.free(); }
}, 90000);
test('both tiers carry every guard, reserved landings and residents at the same height', () => {
  const full = shapes({ phone: false }), small = shapes({ phone: true });
  expect(small.ground).toEqual(full.ground);
  expect(small.solids).toEqual(full.solids);
  expect(small.lamps).toEqual(full.lamps);
  const rails = full.ground.solids.filter(q => q.edge);
  expect(rails.length).toBeGreaterThanOrEqual(16);
  for (const p of [rain, dry, ...work.flatMap(w => [w.door, ...(w.back ? [w.back] : [])])]) {
    expect(full.ground.solids.some(q => q.tone === 'floor' && !q.rot &&
      Math.abs(q.y + q.hy - BELOW) < .001 && Math.abs(q.x - p.x) < q.hx &&
      Math.abs(q.z - p.z) < q.hz), 'pier at ' + JSON.stringify(p)).toBe(true);
  }
});
