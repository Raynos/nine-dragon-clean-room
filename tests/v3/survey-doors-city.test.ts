import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import now from '../../pages/city/now.json';
import { Place } from '../../src/core/place';
import { step } from './survey-walk';
import type { Packed } from '../../src/page/city-file';
import { columns, SHAPES, standing } from '../../src/zone/city/bake';
import { whose } from '../../src/zone/city/district';
import { edgesOf } from '../../src/zone/city/edges';
import { atSite } from '../../src/zone/rooms/street/plan';
import { Bot } from '../bot';
import { solids as gate, walks } from '../../src/districts/new-tower/foot';
import { lidSolid, makSolids } from '../../src/districts/new-tower/mak';
import { fitters, lower, railway, streets, village, walkA } from './survey-doors';

const film = process.env.CITY ?? '.vite/films/' + now.file.split('/').pop()!;

for (const [name, names] of [['Walk A', walkA], ['low streets', lower], ['Station Road', railway], ['Hanging Village', village],
  ['New Tower shut', fitters], ['New Tower open', fitters]] as const)
test.runIf(existsSync(film))(name + ' enter from real city pavement and return on foot through each opening, including back gates', async () => {
  const groups = await streets(names);
  const cols = columns(groups.flatMap(b => b.card.walk!));
  const file = JSON.parse(gunzipSync(readFileSync(film)).toString()) as Packed;
  const physics = await standing(file, cols), place = new Place(physics), failed: string[] = [];
  try {
    physics.addStatic(await edgesOf(now.city));
    const areas = new Set(groups.flatMap(({ card }) => [card.id, card.partOf, ...(card.joins ?? []).map(j => j.to)]));
    for (const [file, make] of Object.entries(SHAPES)) {
      if (!make || !areas.has(file.split('/').at(-2))) continue;
      const { ground, at } = make({ phone: true });
      physics.addStatic(ground.solids.filter(b => b.edge).map(b => at ?
        { ...b, x: b.x + at.x, y: b.y + at.y, z: b.z + at.z } : b));
    }
    if (names === fitters) physics.addStatic([...gate(name === 'New Tower shut', walks()), ...makSolids(), lidSolid()]);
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
