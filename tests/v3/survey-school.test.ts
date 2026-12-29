import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import type { Vec } from '../../src/core/hook';
import { Place } from '../../src/core/place';
import { card } from '../../src/districts/bell-school/card';
import { houses } from '../../src/districts/bell-school/rooms';
import { shapes } from '../../src/districts/bell-school/shapes';
import { area, bell, gates, local, plan, rooms, window, work } from '../../src/districts/bell-school/site';
import { shapes as parent } from '../../src/districts/the-well/shapes';
import type { Packed } from '../../src/page/city-file';
import { columns, standing } from '../../src/zone/city/bake';
import { whose } from '../../src/zone/city/district';
import { edgesOf } from '../../src/zone/city/edges';
import { gallery, STOREY } from '../../src/zone/rooms/street/gallery';
import { Bot } from '../bot';
import { step } from './survey-walk';

const film = process.env.CITY ?? '.vite/films/' + now.file.split('/').pop()!;
test('there is a real window next to the second upper door, looking in from the ring', () => {
  const built = houses();
  expect(built).toHaveLength(10);
  const q = built[6]!;
  expect(q.site.id).toBe(window.id);
  for (const hull of [q.made.solids, q.made.shade]) {
    const clear = (x: number, y: number) => hull.every(({ at: [i, j, k], half: [a, b, c] }) =>
      Math.abs(x - i) > a || Math.abs(y - j) > b || Math.abs(-.15 - k) > c);
    expect(clear(window.x, window.low - .014)).toBe(false);
    expect(clear(window.x, window.high + .014)).toBe(false);
    expect(clear(window.x, window.low + .24)).toBe(true);
    expect(clear(window.x + window.half + .012, window.low + .24)).toBe(false);
  }
  for (const q of [bell.room, bell.stand, bell.air, ...work.flatMap(w => [w.at, w.door, w.back!])])
    expect(whose(q, null)?.id).toBe(area);
  for (const q of [bell.stair, bell.planks, { x: 34.5, y: 211.02, z: 7.5 }]) expect(whose(q, null)?.id).toBe('the-well');
  expect(rooms.every(q => q.rear)).toBe(true);
});
test('the phone retains the classrooms, both approaches and the full silhouette of the school', () => {
  const desktop = shapes({ phone: false }), touch = shapes({ phone: true });
  expect(touch.ground).toEqual(desktop.ground);
  expect(touch.solids).toEqual(desktop.solids);
  expect(touch.lamps).toEqual(desktop.lamps);
});
test('the moving canvas clears the upper windows, stair, roof and rail at full gust', () => {
  // Use the animated triangles separately from the static hems and ropes.
  // leaf-material.ts bounds motion by aWind.x times these two offsets.
  // At any time storm.ts can supply at most a 1 + .35 + .2 gust.
  const swing = 6 * 1.55 * (.6 + .28 + .35) * .045, lift = 4 * .004;
  const c = Math.cos(plan.turn * Math.PI / 180), s = Math.sin(plan.turn * Math.PI / 180);
  const limit = gallery(plan).limit;
  for (const phone of [false, true]) {
    const { at, look } = parent({ phone });
    const mesh = look.sails!.build(), position = mesh.getAttribute('position'), wind = mesh.getAttribute('aWind');
    const index = mesh.index!;
    let checked = 0, moving = 0, room = Infinity, roof = Infinity;
    for (let i = 0; i < index.count; i += 3) {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, bottom = Infinity, top = -Infinity, bend = 0;
      for (let j = 0; j < 3; j++) {
        const k = index.getX(i + j), x = at!.x + position.getX(k) - plan.at[0], y = at!.y + position.getY(k) - plan.at[1];
        const z = at!.z + position.getZ(k) - plan.at[2], u = c * x - s * z, v = s * x + c * z;
        bend = Math.max(bend, wind.getX(k));
        x0 = Math.min(x0, u); x1 = Math.max(x1, u);
        z0 = Math.min(z0, v); z1 = Math.max(z1, v);
        bottom = Math.min(bottom, y); top = Math.max(top, y);
      }
      const meets = (l: number, r: number, a: number, b: number) =>
        x0 - swing * bend < r && x1 + swing * bend > l && z0 - swing * bend < b && z1 + swing * bend > a;
      if (top + lift * bend < -1.5) continue;
      if (meets(-limit, limit, -plan.depth - plan.walk, plan.walk) || meets(-8.13, -4.8, 2.7, 9.92)) {
        checked++;
        if (bend > .06) moving++;
        room = Math.min(room, bottom - lift * bend);
      }
      if (meets(-9.26, 9.26, -plan.depth - .22, .22)) roof = Math.min(roof, bottom - lift * bend);
    }
    mesh.dispose();
    expect(checked).toBeGreaterThan(50);
    expect(moving).toBeGreaterThan(10);
    expect(room).toBeGreaterThan(STOREY + 2.4);
    expect(roof).toBeGreaterThan(2 * STOREY + 2.3);
  }
});
test.runIf(existsSync(film))('cross both ring rails, both school stairs, ten passages and reach the bell on foot both ways', async () => {
  const file = JSON.parse(gunzipSync(readFileSync(film)).toString()) as Packed;
  const physics = await standing(file, columns([card.box])), place = new Place(physics);
  const missed: string[] = [];
  try {
    physics.addStatic(await edgesOf(now.city));
    // standing() intentionally omits every one-way guard, including those
    // at the old and new rails. The city has them all when a player walks.
    for (const { ground, at } of [shapes({ phone: true }), parent({ phone: true })]) {
      physics.addStatic(ground.solids.filter(b => b.edge).map(b => at ?
        { ...b, x: b.x + at.x, y: b.y + at.y, z: b.z + at.z } : b));
    }
    physics.refreshQueries();
    const round = (id: string, path: Vec[]) => {
      const bot = new Bot(place, { ...path[0]! });
      try {
        bot.run(.25);
        for (const to of [...path.slice(1), ...path.slice(0, -1).reverse()]) step(bot, to);
      } catch (e) { missed.push(id + ' ' + String(e)); }
      finally { bot.remove(); }
    };
    for (const q of work) round(q.id, [q.door, q.at, q.back!]);
    const g = gallery(plan);
    for (let i = 0; i < g.flights.length; i += 2) {
      const a = g.flights[i]!, b = g.flights[i + 1]!, line = Math.sign(a.high[2] - a.low[2]);
      const mark = ([x, y, z]: readonly number[], by: number) => local(x!, y! + .05, z! + line * by);
      round('return stair ' + i, [mark(a.low, -.91), mark(a.high, .84), mark(b.low, .84), mark(b.high, -.91)]);
    }
    const u = gates[0]!.centre, v = gates[1]!.centre;
    round('bell', [bell.stair, local(u, .04, 9.31), local(u, STOREY + .04, 1.61), bell.stand, work[6]!.door, bell.room, bell.air]);
    round('plank', [bell.planks, local(v, .04, 8.31), local(v, .04, 1.38), work[4]!.door, work[4]!.at, work[4]!.back!]);
    // Two one-way guards used to extend from this old, lower stair
    // through the new one. Its own steps and landing must still be safe.
    round('under the stair', [
      { x: 32.54, y: 207.51, z: -3.76 }, { x: 32.94, y: 208.05, z: -2.15 },
      { x: 33.28, y: 209.53, z: .86 },
    ]);
    for (const [x, foot, z, angle] of [[31.72, 208, -1.91, -78.8], [32.03, 208.84, -.07, -84.4]] as const) {
      const ox = Math.sin(angle * Math.PI / 180), oz = Math.cos(angle * Math.PI / 180);
      for (const twice of [false, true]) {
        const from = { x: x - 1.33 * ox, y: foot + .1, z: z - 1.33 * oz };
        const bot = new Bot(place, { ...from });
        let advance = -1.33;
        try {
          bot.run(.35);
          if (!bot.hero.grounded || Math.abs(bot.hero.pos.y - foot) > .32)
            missed.push('missing lower floor at ' + JSON.stringify(bot.hero.pos));
          bot.stick(ox, oz);
          for (let k = 0; k < 135; k++) {
            if (k === 4 || (twice && k === 22)) bot.pad.tap('jump');
            bot.tick();
            const p = bot.hero.pos;
            advance = Math.max(advance, (p.x - x) * ox + (p.z - z) * oz);
          }
          if (advance > .27 || advance < -.93 || bot.hero.pos.y < foot - .55)
            missed.push('lower stair leap at ' + x + ' advanced ' + advance + ' to ' + JSON.stringify(bot.hero.pos));
        } finally { bot.remove(); }
      }
    }
  } finally { physics.world.free(); }
  expect(missed).toEqual([]);
}, 90000);
