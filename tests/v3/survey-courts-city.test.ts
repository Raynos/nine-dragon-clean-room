import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import type { Vec } from '../../src/core/hook';
import { Place } from '../../src/core/place';
import { Rides } from '../../src/core/rides';
import { shapes as engine } from '../../src/districts/engine-row/shapes';
import { shapes as hum } from '../../src/districts/hum-street/shapes';
import { machines } from '../../src/districts/last-roof/moving';
import { shapes as terrace } from '../../src/districts/radio-lane/shapes';
import type { Packed } from '../../src/page/city-file';
import { columns, standing } from '../../src/zone/city/bake';
import { whose } from '../../src/zone/city/district';
import { edgesOf } from '../../src/zone/city/edges';
import { on } from '../../src/zone/rooms/street/courts';
import { gallery } from '../../src/zone/rooms/street/gallery';
import { Bot } from '../bot';
import { houses } from './survey-courts';
import { step } from './survey-walk';

const film = process.env.CITY ?? '.vite/films/' + now.file.split('/').pop()!;

test.runIf(existsSync(film))('walk in and out through every gate and up and down every new stair under both lift states', async () => {
  const file = JSON.parse(gunzipSync(readFileSync(film)).toString()) as Packed;
  const cols = columns(houses.flatMap(b => b.card.walk!));
  const physics = await standing(file, cols), place = new Place(physics), missed: string[] = [];
  try {
    physics.addStatic(await edgesOf(now.city));
    for (const make of [engine, hum, terrace, ...houses.map(b => b.shapes)]) {
      const { ground, at } = make({ phone: true });
      physics.addStatic(ground.solids.filter(b => b.edge).map(b => at ?
        { ...b, x: b.x + at.x, y: b.y + at.y, z: b.z + at.z } : b));
    }
    const round = (id: string, path: Vec[], claim?: string, use?: Vec) => {
      const bot = new Bot(place, { ...path[0]! });
      try {
        bot.run(.25);
        if (!bot.hero.grounded || Math.abs(bot.hero.pos.y - path[0]!.y) > .29) throw new Error('Missing approach ' + JSON.stringify(bot.hero.pos));
        step(bot, path[1]!);
        if (claim && whose(bot.hero.pos, null)?.id !== claim) throw new Error('No address at ' + JSON.stringify(bot.hero.pos));
        if (use) {
          step(bot, use, .595);
          step(bot, path[1]!);
        }
        for (const to of [...path.slice(2), ...path.slice(0, -1).reverse()]) step(bot, to);
      } catch (e) { missed.push(id + ' ' + String(e)); }
      finally { bot.remove(); }
    };
    for (const high of [false, true]) {
      const fleet = new Rides(physics, []), { lifts, plates, rams, gates } = machines(physics, high);
      fleet.rides.push(...lifts, ...plates, ...rams);
      const gate = physics.addStatic(high ? [] : gates);
      physics.step();
      physics.refreshQueries();
      try {
        expect(lifts.map(l => l.at)).toEqual(high ? [1, 1] : [0, 0]);
        for (const { card, bridges, wings, work, zone } of houses) {
          for (const q of work) round(q.id, [q.door, q.at, ...q.back ? [q.back] : []], card.id,
            zone.inside?.find(use => use.id === q.id)?.at);
          for (const { from, span, turn, road, arrival } of bridges) {
            const x = (span.ends[0]!.x + span.ends[1]!.x) / 2;
            const foot = on({ ...from, turn }, x, .05, span.start + span.run + .41);
            round(card.id + ' bridge ' + x, [road, ...span.steps ? [foot] : [], arrival]);
          }
          for (const wing of wings) {
            const { flights } = gallery(wing);
            for (let i = 0; i < flights.length; i += 2) {
              const a = flights[i]!, b = flights[i + 1]!, line = Math.sign(a.high[2] - a.low[2]);
              const mark = ([x, y, z]: readonly number[], by: number) => on(wing, x!, y! + .05, z! + line * by);
              round(wing.wing + ' stair ' + i, [mark(a.low, -.91), mark(a.high, .84), mark(b.low, .84), mark(b.high, -.91)]);
            }
          }
        }
      } finally {
        for (const ride of [...fleet.rides]) ride.retire(fleet);
        physics.removeBody(gate);
      }
    }
  } finally { physics.world.free(); }
  expect(missed).toEqual([]);
}, 180000);
