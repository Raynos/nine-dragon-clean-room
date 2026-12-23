import { describe, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { solidsOf } from '../../src/districts/west-market/look';
import { PORTERS, WAY } from '../../src/districts/west-market/porters';
import { ROAD } from '../../src/districts/west-market/where';
import { Carrier } from '../../src/kit/carry';
import { medalOf } from '../../src/life/dash';
import { HEAVY, Pole } from '../../src/life/porter';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Solids } from '../../src/zone/city/hooks-bake';

const { course, load } = PORTERS, all = new Solids(solidsOf().map(({ yaw, ...b }) => ({ ...b, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } })));
/** somebody runs it on a flat floor, from gate to gate. `hurry`: he sprints; `eases`: he slows down before each gate, this much (0 to 1) */
async function runs(hurry: boolean, eases: number): Promise<{ t: number; left: number; swing: number }> {
  const { start } = course, place = new Place(await Physics.create(), { solids: [{ x: start.x, y: start.y - 1.05, z: start.z, hx: 90, hy: 1, hz: 90 }] as never, anchors: [], updrafts: [], labels: [], spawn: start }); place.phys.step(); place.phys.refreshQueries();
  const h = new Carrier(place, start, course.facing), pad = new CodePad(), look = { yaw: 0, pitch: 0 }, pole = new Pole(load!); h.corner = { how: 'corner', heavy: HEAVY, tired: 0 }; let n = 0, t = 0, swing = 0;
  for (let i = 0; i < 40; i++) { h.tick(pad, look); place.phys.step(); }
  while (n < WAY.length && t < 90) {
    const g = course.gates[n]!, dx = g.at.x - h.pos.x, dz = g.at.z - h.pos.z, d = Math.hypot(dx, dz), k = d < 3 ? 1 - eases * 0.5 : 1; look.yaw = Math.atan2(-dx, -dz); pad.now += M.tick; pad.world(dx / d * k, dz / d * k, look); if (hurry && d > 3) pad.press('sprint'); else pad.release('sprint');
    h.tick(pad, look); place.phys.step(); t += M.tick; pole.tick(M.tick, h.pos, h.facing); swing = Math.max(swing, pole.swing); if (d < 1.2) n++;
  }
  return { t: t + (load!.each * 2 - pole.left) * load!.lost, left: pole.left, swing };
}
describe("the porters' race", () => {
  it('has free road at every gate, and from each to the next', () => {
    const way = [course.start, ...course.gates.map((g) => g.at)]; const bad: string[] = [];
    for (let i = 1; i < way.length; i++) for (let k = 0; k <= 20; k++) { const a = way[i - 1]!, b = way[i]!, x = a.x + (b.x - a.x) * k / 20, z = a.z + (b.z - a.z) * k / 20; if (all.full(x, z, ROAD + 0.35, ROAD + 1.9, 0.75)) bad.push(`${i} ${k}: ${x.toFixed(1)} ${z.toFixed(1)}`); }
    expect(bad).toEqual([]);
  });
  it('is won by a smooth run, and not by a wild one', async () => {
    const calm = await runs(false, 1), runsIt = await runs(false, 0), wild = await runs(true, 0); console.log(JSON.stringify({ calm, runsIt, wild, medals: [calm, runsIt, wild].map((r) => medalOf(course, r.t)) }));
    expect(calm.left).toBeGreaterThanOrEqual(wild.left);
  });
});
