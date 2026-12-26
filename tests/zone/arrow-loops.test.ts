// The net under the arrow: something stands in the way that the walking floors know nothing of, and by the arrow alone he would run at it for ever. On the landing of the swallow walk's bridge, with his real body:
// a wall across half of it, and he gets round it; one across all of it, and nothing stays struck out, for there is no other way.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import type { Vec } from '../../src/core/hook';
import { Place } from '../../src/core/place';
import { M } from '../../src/metrics';
import { Mmo } from '../../src/mmo/state';
import { Wide } from '../../src/ways/wide';
import { OVER } from '../../src/districts/swallow-walk/where';
import { columns, OPEN, standing } from '../../src/zone/city/bake';
import part from '../../src/zone/open/road';
import { Bot } from '../bot';
import { nav, spot, ways } from './follows';

const DIR = '.vite/films', film = existsSync(DIR) ? readdirSync(DIR).find((f) => f.startsWith(`${now.city}-`) && f.endsWith('.city.gz')) : undefined, WALL = 133.6;
/** he follows the arrow from the landing's southern end, with a wall from x0 to x1 across it, for so many s: how far north he got, and how often something was struck out and given back */
async function goes(x0: number, x1: number, secs: number, stands = false, /** and a wall along it at x1, back to where he came from: a pocket */ deep = 0): Promise<{ north: number; shut: number; open: number; arrow: boolean }> {
  const goal = spot('red-door', 'stop'), want = columns([{ min: { x: 150, y: 180, z: 60 }, max: { x: 215, y: 200, z: 160 } }]), phys = await standing(JSON.parse(gunzipSync(readFileSync(`${DIR}/${film}`)).toString()), OPEN.filter((c) => want.some((w) => w.i === c.i && w.k === c.k)));
  phys.addStatic([{ x: (x0 + x1) / 2, y: OVER.y + 1.5, z: WALL, hx: (x1 - x0) / 2, hy: 1.5, hz: 0.1 }, ...(deep ? [{ x: x1, y: OVER.y + 1.5, z: WALL + deep / 2, hx: 0.1, hy: 1.5, hz: deep / 2 }] : [])]); phys.refreshQueries();
  const from: Vec = { x: 190.4, y: OVER.y + 0.05, z: 136.6 }, place = new Place(phys, { solids: [], anchors: [], updrafts: [], labels: [], spawn: from }), bot = new Bot(place, from), { hero } = bot, mmo = new Mmo(); mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at: goal }]);
  const round = new Wide(nav, ways); while (!round.tick(hero.pos)); const its = nav.far ?? nav, close = its.close.bind(its), opens = its.open.bind(its); let shut = 0, open = 0, north = hero.pos.z;
  its.close = (...a) => { shut++; return close(...a); }; its.open = (by) => { open++; opens(by); };
  try {
    const run = await part.begin({ game: { hero }, mmo, fight: { nav, phys }, visit: { quests: { done: () => false } } } as never);
    for (let i = 0; i < secs / M.tick && hero.pos.z > 122; i++) {
      round.tick(hero.pos); run!.tick!(M.tick); const [r] = mmo.roads, x = r ? r.at.x - hero.pos.x : 0, z = r ? r.at.z - hero.pos.z : 0;
      if (!stands && Math.hypot(x, z) > 0.3) { bot.look.yaw = Math.atan2(-x, -z); bot.pad.push(0, 1); } else bot.pad.push(0, 0); bot.tick(); north = Math.min(north, hero.pos.z);
    }
    const arrow = mmo.roads.length > 0; run!.end!(); return { north, shut, open, arrow };
  } finally { its.close = close; its.open = opens; bot.remove(); for (const id of [...nav.loaded]) nav.drop(id); }
}
describe.skipIf(!film)('he runs to and fro under the arrow', () => {
  it('no more: he is led round a wall that the floors know nothing of', async () => { const { north, shut } = await goes(OVER.x0 - 0.2, 191.5, 30); expect({ north: north < 123, shut }).toEqual({ north: true, shut: 0 }); }, 200_000);
  it('in a pocket of such walls, and is led out of it', async () => { const { north, shut } = await goes(OVER.x0 - 0.2, 191.6, 90, false, 3.6); expect({ north: north < 123 || north, shut: shut > 0 }).toEqual({ north: true, shut: true }); }, 200_000);
  it('and where there is no other way it stays, and so does the arrow', async () => { const { north, shut, open, arrow } = await goes(OVER.x0 - 0.6, OVER.x1 + 0.6, 60); expect(north).toBeGreaterThan(WALL); expect(open).toBeGreaterThanOrEqual(Math.min(1, shut)); expect(arrow).toBe(true); }, 200_000);
  it('but whoever only stands there has nothing struck out', async () => { const { shut } = await goes(OVER.x0 - 0.2, 191.5, 30, true); expect(shut).toBe(0); }, 200_000);
});
