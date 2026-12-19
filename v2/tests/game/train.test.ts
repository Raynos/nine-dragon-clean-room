// The monorail of the hand-built city: it goes the whole line and touches nothing of the places, and the quest that
// rides it is played through from the Station by somebody who knows only what the screen shows.
import RAPIER from '@dimforge/rapier3d-compat';
import { describe, expect, it } from 'vitest';
import { G_PLATFORM, G_WORLD, groups } from '../../src/core/physics';
import { fromCar } from '../../src/core/rides';
import { M } from '../../src/metrics';
import { testSave } from '../../src/game/state';
import { LINE_ID } from '../../src/world/open-rides';
import { beginSunny } from './sunny';

describe('the train', () => {
  it('goes from end to end and back and touches nothing', async () => {
    const s = await beginSunny(1), phys = s.game.fight.phys, ride = s.rides.get(LINE_ID), bad = new Map<string, string>(), at = new Set<string>();
    // (the beam's top is the floor's height: from a hand above it, to the roof)
    const shape = new RAPIER.Cuboid(1.55, 1.65, 4.5), far = 400;
    let dir = 0, turns = 0, was = ride.s;
    for (let n = 0; n < 400 * 60 && turns < 2; n++) {
      ride.tick(s.hero);
      if (ride.at !== null) at.add(ride.spec.stops[ride.at].id);
      const d = Math.sign(ride.s - was); was = ride.s;
      if (d && d !== dir) { if (dir) turns++; dir = d; }
      if (n % 3) continue;
      for (const { pose } of ride.cars) {
        const c = fromCar(pose, { x: 0, y: 1.8, z: 0 });
        phys.world.intersectionsWithShape(c, pose.rot, shape, (hit) => { const t = hit.translation(), k = [t.x, t.y, t.z].map((v) => v.toFixed(1)).join(); if (!bad.has(k)) bad.set(k, `${k} meets a car at ${[c.x, c.y, c.z].map((v) => v.toFixed(1)).join()}`); return bad.size < far; }, undefined, groups(G_PLATFORM, G_WORLD));
      }
    }
    expect([...bad.values()]).toEqual([]);
    expect([...at]).toHaveLength(3);
    expect(turns).toBe(2);
  }, 90_000);
});

describe('the third quest', () => {
  it.each(['one', 'two', 'three'])('is played through, train and all (%s)', async (seed) => {
    await beginSunny(1); // (the city stands before the save is made, as on the page)
    const s = await beginSunny(seed, { save: testSave('every-lantern-leans')! }), g = s.game, log: string[] = [];
    let rode = 0, downs = 0, lowest = Infinity;
    g.on((e) => {
      if (e.type === 'step') log.push(`${g.time.toFixed(0)} s ${e.step.text}`);
      if (e.type === 'step_done') log.push(`${g.time.toFixed(0)} s done: ${e.step.text}`);
      if (e.type === 'down') { downs++; log.push(`${g.time.toFixed(0)} s down`); }
    });
    while (g.time < 420 && !g.log.isDone('every-lantern-leans')) { s.tick(); if (g.riding) rode += M.tick; lowest = Math.min(lowest, s.hero.pos.y); }
    const h = s.hero.pos, all = [...log, `${g.time.toFixed(0)} s at ${h.x.toFixed(0)}, ${h.y.toFixed(0)}, ${h.z.toFixed(0)}; rode ${rode.toFixed(0)} s; lost ${JSON.stringify(s.bot.lost)}`].join('\n');
    console.info(all);
    expect(g.log.isDone('every-lantern-leans'), all).toBe(true);
    expect(s.bot.lost, all).toEqual([]);
    expect(rode, all).toBeGreaterThan(8);
    // (the rent collector is the first fight that is meant to be lost now and then: 4 times in 15 by this player. They get up and go on)
    expect(downs, all).toBeLessThan(2);
  }, 120_000);
});
