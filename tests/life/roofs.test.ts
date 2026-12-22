import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { M } from '../../src/metrics';
import { Climber } from '../../src/move/climber';
import { Race, raceFaults } from '../../src/life/race';
import { CROSS, race, record, RoofBot, SOLIDS, START } from '../../src/life/roofs';
import { Clock } from '../../src/zone/clock';
import { Earner } from '../../src/zone/earn';
import personPart from '../../src/zone/parts/person';
import racesPart from '../../src/zone/parts/races';

const runner = async () => { const phys = await Physics.create(), place = new Place(phys, { solids: SOLIDS, anchors: [], updrafts: [], labels: [], spawn: START }); const h = new Climber(place, START); h.umbrella = false; return h; };

it('the other runner runs it himself, over real gaps, and someone faster beats him to the end', async () => {
  const rec = record(await runner()), data = race(rec.times, rec.path);
  expect(raceFaults(data)).toEqual([]);
  expect(CROSS.map((c) => Math.round(c.gap * 10) / 10)).toEqual([4.5, 7, 6.5, 7.5, 7.5, 9, 8, 7]);
  const ride = async (flatOut: boolean) => {
    const hero = await runner(), bot = new RoofBot(hero, flatOut), look = { yaw: 0, pitch: 0 }, e = new Earner(personPart.fresh()), r = new Race(data, racesPart.fresh(), e, new Clock({ t: 0, seed: 1 }));
    let low = Infinity;
    while (!r.over) { bot.think(look); hero.tick(bot.pad, look); hero.place.phys.step(); r.tick(M.tick, hero.pos); low = Math.min(low, hero.pos.y); }
    return { r, low, e };
  };
  const fast = await ride(true), same = await ride(false);
  console.info(`nine roofs: the other runner ${rec.times.at(-1)!.toFixed(1)} s, someone who sprints all the way ${fast.r.over!.time.toFixed(1)} s`);
  expect(fast.low, 'he never fell').toBeGreaterThan(11);
  expect(fast.r.over).toMatchObject({ won: true, best: true }); expect(fast.e.person.coins).toBeGreaterThan(0);
  expect(Math.abs(same.r.over!.time - rec.times.at(-1)!), 'the same run again').toBeLessThan(0.05);
  // where he is seen is where he was: on a roof or over a gap, never through one
  for (let t = 0; t < rec.times.at(-1)!; t += 0.05) expect(fast.r.rival(t).y).toBeGreaterThan(11);
});
