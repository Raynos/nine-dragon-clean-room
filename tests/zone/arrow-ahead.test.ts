// At a gate the arrow knows the way behind it before he is there. Asked only at the gate itself the answer came one to six seconds later, and till then the arrow followed the pieces of ground, which know no wall that a district puts up:
// at Drowned Market's gate on the low road it pointed into the yard south-west of the hall, from where only the way back leads on; two walks ran to and fro between the two for two minutes (26 December 2026).
// With his real body, the city's gates between its pieces of ground, and no more floors looked at in a tick than in the page.  LOUD=1 prints every turn of the arrow's.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import type { Vec } from '../../src/core/hook';
import { Place, type Solid } from '../../src/core/place';
import { M } from '../../src/metrics';
import { Mmo } from '../../src/mmo/state';
import { Wide } from '../../src/ways/wide';
import { columns, OPEN, placed, standing } from '../../src/zone/city/bake';
import { shuts } from '../../src/zone/city/edge';
import { edgesOf } from '../../src/zone/city/edges';
import type { Shapes } from '../../src/zone/city/shapes';
import part from '../../src/zone/open/road';
import { Bot } from '../bot';
import { nav, spot, ways } from './follows';

const FILM = `.vite/films/${now.file.split('/').pop()!}`, SHAPES = import.meta.glob<Shapes>('../../src/districts/*/shapes.ts', { import: 'shapes' }), text = (p: Vec): string => [p.x, p.y, p.z].map((v) => v.toFixed(1)).join(' ');
/** the yard south-west of the hall */ const yard = (p: Vec): boolean => p.x > 60 && p.x < 90 && p.z > 105 && p.z < 180 && p.y > 62 && p.y < 68;
const FROM: Vec = { x: 47.5, y: 64.05, z: 83.8 }, /** past the gate, where the street turns: from there on he is on the right way */ ON: Vec = { x: 139.5, y: 64, z: 96.5 };
/** floors are looked at in one tick in so many: on a slow machine the answer comes later. (In the last he is at the gate before it) */ const SLOW = [1, 3, 6];

it.skipIf(!existsSync(FILM))('from the low road to Drowned Market it leads him past the gate, and never into the yard beside the hall', { timeout: 300_000 }, async () => {
  const goal = spot('drowned-market', 'contract'), want = columns([{ min: { x: 20, y: 55, z: 40 }, max: { x: 165, y: 80, z: 160 } }]), here = OPEN.filter((c) => want.some((w) => w.i === c.i && w.k === c.k)), own: Solid[] = [];
  for (const id of ['drowned-market', 'low-road', 'low-road-east', 'ice-yard']) { const made = (await SHAPES[`../../src/districts/${id}/shapes.ts`]?.())?.({ phone: false }); if (made) own.push(...placed(made)); }
  const phys = await standing(JSON.parse(gunzipSync(readFileSync(FILM)).toString()), here), place = new Place(phys, { solids: [], anchors: [], updrafts: [], labels: [], spawn: FROM }); phys.addStatic([...own, ...await edgesOf(now.city)]); phys.step(); phys.refreshQueries();
  for (const q of own) if (!q.edge) { const { min, max, on, core } = shuts(q); if (max.y > min.y) nav.close(min, max, 'theirs', on, core); } for (const id of ways.ids) nav.gates(id, ways.gates(id));
  const wrong: string[] = [];
  for (const slow of SLOW) {
    for (const id of [...nav.loaded]) nav.drop(id); const bot = new Bot(place, { ...FROM }), { hero } = bot, mmo = new Mmo(), round = new Wide(nav, ways); mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at: goal }]); while (!round.tick(hero.pos));
    const run = await part.begin({ game: { hero }, mmo, fight: { nav, phys, fighting: false }, visit: { quests: { done: () => true } } } as never); let t = 0, n = 0, m = 0, inYard = 0, late = 0, shown = '', at: Vec = { ...hero.pos }; const off = (p: Vec): number => Math.hypot(p.x - hero.pos.x, p.z - hero.pos.z);
    for (; t < 60 && off(ON) > 3; t += M.tick, n++) {
      if (n % slow === 0) round.tick(hero.pos); run!.tick!(M.tick); const to = mmo.roads[0]?.at; if (to && yard(to)) inYard += M.tick; if (!to || off(to) < 0.3) late += M.tick;
      if (process.env.LOUD && to && text(to) !== shown) { shown = text(to); console.info(`AHEAD ${slow}: ${t.toFixed(1)} s, at ${text(hero.pos)}: ${shown} ${mmo.roads[0]!.name ?? '-'}${yard(to) ? '  <<< YARD' : ''}`); }
      if (to && off(to) > 0.3) { bot.look.yaw = Math.atan2(hero.pos.x - to.x, hero.pos.z - to.z); bot.pad.push(0, 1); } else bot.pad.push(0, 0); bot.tick(); m += Math.hypot(hero.pos.x - at.x, hero.pos.z - at.z); at = { ...hero.pos };
    }
    const says = `one tick in ${slow}: ${off(ON) <= 3 ? 'past the gate' : `NOT past it, at ${text(hero.pos)}`} after ${t.toFixed(1)} s and ${m.toFixed(0)} m, ${inYard.toFixed(1)} s with the arrow in the yard, ${late.toFixed(1)} s without one`; if (process.env.LOUD) console.info(`AHEAD ${says}`);
    if (off(ON) > 3 || inYard > 0 || m > 125) wrong.push(says); run!.end?.(); bot.remove();
  }
  expect(wrong).toEqual([]);
});
