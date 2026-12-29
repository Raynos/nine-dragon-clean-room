// The old street survey knows about the half-metre floor. A road can still
// be joined on that grid and stopped by an invisible guard on a human body.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import type { Vec } from '../../src/core/hook';
import type { BoxCol } from '../../src/core/physics';
import { floors } from '../../src/districts/four-towers/floors';
import { edges } from '../../src/districts/four-towers/shapes';
import { approaches } from '../../src/districts/linen-walk/landings';
import { shapes } from '../../src/districts/linen-walk/shapes';
import { wings, work } from '../../src/districts/linen-walk/site';
import { M } from '../../src/metrics';
import { builtCity, type Packed } from '../../src/page/city-file';
import { hollows } from '../../src/zone/city/bodies';
import { edgesOf } from '../../src/zone/city/edges';
import { undress } from '../../src/zone/city/undress';
import { gallery } from '../../src/zone/rooms/street/gallery';
import { place } from '../../src/zone/rooms/street/plan';
import { Bot, rig } from '../bot';

const city = process.env.CITY ?? '.vite/films/' + now.file.split('/').pop()!;

function walk(bot: Bot, to: Vec, label: string): void {
  const { pos } = bot.hero;
  for (let i = 0; i < 8 / M.tick; i++) {
    const dx = to.x - pos.x, dz = to.z - pos.z, d = Math.hypot(dx, dz);
    if (d < .145) {
      bot.stick(0, 0);
      bot.run(.24);
      if (!bot.hero.grounded || Math.abs(pos.y - to.y) > .21)
        throw new Error(label + ' expected ground at ' + JSON.stringify(to) + ', landed ' + JSON.stringify(pos));
      return;
    }
    const k = Math.min(.56 / d, 1.13);
    bot.stick(k * dx, k * dz);
    bot.tick();
  }
  throw new Error(label + ' aiming for ' + JSON.stringify(to) + ', stopped at ' + JSON.stringify(pos));
}
async function rounds(boxes: BoxCol[], paths: readonly { id: string; path: Vec[] }[]): Promise<void> {
  const zone = await rig(boxes), failures: string[] = [];
  try {
    for (const { id, path } of paths) {
      const agent = new Bot(zone, { ...path[0]! });
      try {
        agent.run(.29);
        for (const target of [...path.slice(1), ...path.slice(0, -1).reverse()]) walk(agent, target, id);
      } catch (e) { failures.push((e as Error).message); }
      finally { agent.remove(); }
    }
  } finally { zone.phys.world.free(); }
  expect(failures).toEqual([]);
}

test('walk up and down both stair wells in each wing and through every serving lane', async () => {
  const paths = work.filter(q => q.back).map(q => ({ id: q.id, path: [q.door, q.back!] }));
  for (const plan of wings) {
    const { flights } = gallery(plan);
    for (let i = 0; i < flights.length; i += 2) {
      const climb = flights[i]!, back = flights[i + 1]!, sign = Math.sign(climb.high[2] - climb.low[2]);
      const mark = ([u, v, w]: readonly number[], offset: number): Vec => {
        const [x, y, z] = place(plan.at, plan.turn, [u!, v! + .05, w! + sign * offset]);
        return { x, y, z };
      };
      paths.push({ id: plan.wing + ' flight ' + i,
        path: [mark(climb.low, -.89), mark(climb.high, .85), mark(back.low, .85), mark(back.high, -.89)] });
    }
  }
  await rounds(shapes({ phone: true }).ground.solids, paths);
}, 90000);

test.runIf(existsSync(city))('walk from the joined city across both Tower Road guards and return by the same stair', async () => {
  const file = JSON.parse(gunzipSync(readFileSync(city)).toString()) as Packed;
  undress(file);
  const near = (q: BoxCol): boolean => q.y + q.hy > 328 && q.y - q.hy < 339 && !q.hollow &&
    Math.hypot(q.x - 128, q.z + 191) < Math.hypot(q.hx, q.hz) + 26;
  const town = hollows(builtCity(file, places as never).geo.solids).filter(near);
  const boxes = [...town, ...floors().filter(near), ...edges().filter(near), ...(await edgesOf(now.city)).filter(near),
    ...shapes({ phone: false }).ground.solids.filter(near)];
  const paths = approaches.map(({ low: [x, y, z], high }, i) => {
    const top = { x, y: high[1] + .05, z: high[2] - 1.275 };
    return { id: 'Tower Road stair ' + i, path: [{ x, y: y + .05, z: z + 1.1 }, top, { ...top, x: 124.6 }] };
  });
  await rounds(boxes, paths);
}, 90000);
