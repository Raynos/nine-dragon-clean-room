import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import type { Vec } from '../../src/core/hook';
import { Place } from '../../src/core/place';
import { M } from '../../src/metrics';
import type { Packed } from '../../src/page/city-file';
import { columns, standing } from '../../src/zone/city/bake';
import { whose } from '../../src/zone/city/district';
import { edgesOf } from '../../src/zone/city/edges';
import { atSite } from '../../src/zone/rooms/street/plan';
import { Bot } from '../bot';
import { streets } from './survey-doors';

const film = process.env.CITY ?? '.vite/films/' + now.file.split('/').pop()!;
function step(agent: Bot, to: Vec, tolerance = .155): void {
  const p = agent.hero.pos;
  for (let k = 0; k < 4 / M.tick; k++) {
    const x = to.x - p.x, z = to.z - p.z, d = Math.hypot(x, z);
    if (d < tolerance) {
      agent.stick(0, 0); agent.run(.21);
      if (!agent.hero.grounded || Math.abs(p.y - to.y) > .29) throw new Error('No landing ' + JSON.stringify(p));
      return;
    }
    const gain = Math.min(.62 / d, 1.18);
    agent.stick(x * gain, z * gain);
    agent.tick();
  }
  throw new Error('Blocked at ' + JSON.stringify(p) + ' going to ' + JSON.stringify(to));
}

test.runIf(existsSync(film))('enter from real city pavement and return on foot through each opening, including back gates', async () => {
  const groups = await streets();
  const cols = columns(groups.flatMap(b => b.card.walk!));
  const file = JSON.parse(gunzipSync(readFileSync(film)).toString()) as Packed;
  const physics = await standing(file, cols), place = new Place(physics), failed: string[] = [];
  try {
    physics.addStatic(await edgesOf(now.city));
    physics.refreshQueries();
    for (const b of groups) for (const [i, q] of b.rooms.entries()) {
      const w = b.work[i], use = b.zone.inside?.find(a => a.id === q.id);
      const agent = new Bot(place, { ...w.door }, w.facing);
      try {
        agent.run(.28);
        if (Math.abs(agent.hero.pos.y - w.door.y) > .255 || !agent.hero.grounded) throw new Error('Missing exterior landing');
        const [x, y, z] = atSite(q, 0, .05, -.71);
        step(agent, { x, y, z });
        step(agent, use?.at ?? w.at, use ? .595 : .16);
        if (whose(agent.hero.pos, null)?.id !== b.card.id) throw new Error('Missing room on arrival');
        if (w.back) {
          step(agent, w.back);
          if (whose(agent.hero.pos, null)?.id === b.card.id) throw new Error('Rear exits into the same room');
          step(agent, w.at);
        }
        step(agent, { x, y, z });
        step(agent, w.door);
        if (whose(agent.hero.pos, b.card.id)?.id === b.card.id) throw new Error('Left in the room');
      } catch (e) { failed.push(q.id + ' ' + String(e)); }
      finally { agent.remove(); }
    }
  } finally { physics.world.free(); }
  expect(failed).toEqual([]);
}, 150000);
