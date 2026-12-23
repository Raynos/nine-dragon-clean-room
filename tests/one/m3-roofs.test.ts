import { describe, expect, it } from 'vitest';
import { Dash, IDLE, medalOf, nextOf } from '../../src/life/dash';
import { CodePad } from '../../src/move/climb-bot';
import { hooksOf, leads } from '../../src/life/race-posts';
import { COURSE, RACE, STANDS } from '../../src/one/m3/roof-race';
import { Clock } from '../../src/zone/clock';
import { Earner } from '../../src/zone/earn';
import personPart from '../../src/zone/parts/person';
import racesPart from '../../src/zone/parts/races';
import { body, runs, WAY } from './roof-runner';

describe('the race over the stair street', () => {
  it('is run from the start to gold by somebody with a pad, and to a medal by one who stops at every turn', async () => {
    const quick = await runs(); expect(quick.stuck).toBeNull(); expect(quick.dash.over).toMatchObject({ medal: 'gold', best: true, fresh: ['bronze', 'silver', 'gold'] });
    const slow = await runs(WAY, 1.6); expect(slow.stuck).toBeNull(); expect(slow.dash.over!.medal).toBe('bronze');
  });
  it('has no hoop round anything solid, and a floor under every hoop that stands', async () => {
    const { place } = await body(); for (const [i, g] of COURSE.gates.entries()) {
      for (let a = 0; a < 8; a++) for (const r of [0.2, 0.7, 1.3]) { const x = g.at.x + Math.cos(g.yaw) * Math.cos(a * Math.PI / 4) * r, z = g.at.z - Math.sin(g.yaw) * Math.cos(a * Math.PI / 4) * r, y = g.at.y + Math.sin(a * Math.PI / 4) * r; expect([i, a, r, place.phys.cast(x, y, z - 0.25, 0, 0, 1, 0.5) === null]).toEqual([i, a, r, true]); }
      if (!g.flown) { const down = place.phys.cast(g.at.x, g.at.y, g.at.z, 0, -1, 0, 3); expect([i, down && Math.abs(down.t - STANDS) < 0.1]).toEqual([i, true]); }
    }
  });
  it('gives him the hook to the next hoop at every hoop, wherever his body points, and not another that is near too', async () => {
    const h = await body(), pad = new CodePad();
    for (const [i, by] of RACE.by.entries()) {
      if (!i || !by || by === 'foot') continue; const from = COURSE.gates[i - 1]!.at, post = hooksOf(RACE).find((q) => q.id === `race ${by}`)!;
      for (const [dx, dz] of [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]] as const) {
        h.teleport({ x: from.x + dx, y: from.y - STANDS + 0.05, z: from.z + dz }); leads(RACE, by); const look = { yaw: 0, pitch: 0.3 };
        for (let t = 0; t < 30; t++) { look.yaw = Math.atan2(-(post.x - h.pos.x), -(post.z - h.pos.z)); h.tick(pad, look); h.place.phys.step(); } expect([i, dx, dz, h.hook?.id]).toEqual([i, dx, dz, post.id]);
      }
    }
    leads(RACE, null); expect(hooksOf(RACE).some((q) => q.first)).toBe(false);
  });
  it('is over by itself when he does something else for half a minute, before the first hoop and after it', () => {
    const go = (): Dash => new Dash(COURSE, racesPart.fresh(), new Earner(personPart.fresh()), new Clock({ t: 0, seed: 1 } as never)), away = { x: 0, y: -2, z: 6 }, d = go(), e = go();
    d.tick(IDLE - 1, away); expect(d.left).toBe(false); d.tick(2, away); expect(d.left).toBe(true); expect(d.over).toBeNull();
    const a = COURSE.gates[0]!; e.tick(20, { ...a.at, y: a.at.y - 0.95 }); e.tick(20, away); expect(e.left).toBe(false); e.tick(11, away); expect(e.left).toBe(true);
  });
  it('goes on when he flies past a hoop, and takes three seconds for it', () => {
    const d = new Dash(COURSE, racesPart.fresh(), new Earner(personPart.fresh()), new Clock({ t: 0, seed: 1 } as never)), [a, b, c] = COURSE.gates; d.tick(0.1, { ...a!.at, y: a!.at.y - 0.95 });
    expect(d.tick(0.1, { x: 0, y: -2, z: b!.at.z + 1 })).toBeNull(); expect(d.tick(0.1, { x: 0, y: -2, z: b!.at.z + 3 })).toBe('miss'); expect(d.t).toBeCloseTo(3.3); expect(d.missed).toBe(1); expect(d.gate).toBe(c);
  });
  it('pays each medal once, keeps the best time and its splits, and has no clock before he moves off', () => {
    const saved = racesPart.fresh(), earner = new Earner(personPart.fresh()), clock = new Clock({ t: 0, seed: 1 } as never), go = (step: number) => {
      const d = new Dash(COURSE, saved, earner, clock); for (let i = 0; i < 20; i++) d.tick(1, COURSE.start); expect(d.t).toBe(0); d.tick(0.01, { x: 0, y: 50, z: 0 }); for (const g of COURSE.gates) d.tick(step, { ...g.at, y: g.at.y - 0.95 }); return d.over!;
    };
    const n = COURSE.gates.length, first = go(30 / n); expect(first).toMatchObject({ medal: 'silver', fresh: ['bronze', 'silver'], best: true }); expect(first.coins).toBeGreaterThan(0);
    expect(go(50 / n)).toMatchObject({ medal: 'bronze', fresh: [], best: false, coins: 0 }); expect(go(20 / n)).toMatchObject({ medal: 'gold', fresh: ['gold'], best: true });
    expect(saved.splits[COURSE.id]).toHaveLength(n); expect(racesPart.read(JSON.parse(JSON.stringify(saved)))).toEqual(saved); expect(medalOf(COURSE, 999)).toBeNull(); expect(nextOf(COURSE, COURSE.medals.gold + 1)).toEqual({ medal: 'gold', time: COURSE.medals.gold });
  });
});
