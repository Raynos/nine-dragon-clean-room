// Over the swallow walk's truss bridge to Red Door, with his real body and the real arrow, from twenty places on its landing and at both its edges. On 25 December 2026 a walk ran to and fro up there
// for a quarter of an hour: near the edge the arrow said by turns "straight on" and "back".  LOUD=1 prints every turn of the arrow's.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import type { Vec } from '../../src/core/hook';
import { Place } from '../../src/core/place';
import { M } from '../../src/metrics';
import { Mmo } from '../../src/mmo/state';
import { Wide } from '../../src/ways/wide';
import { shapes as redDoor } from '../../src/districts/red-door/shapes';
import { OVER } from '../../src/districts/swallow-walk/where';
import { columns, OPEN, standing } from '../../src/zone/city/bake';
import { shuts } from '../../src/zone/city/edge';
import part from '../../src/zone/open/road';
import { Bot } from '../bot';
import { nav, spot, ways } from './follows';

const DIR = '.vite/films', film = existsSync(DIR) ? readdirSync(DIR).find((f) => f.startsWith(`${now.city}-`) && f.endsWith('.city.gz')) : undefined;
/** m he may turn back; s he has; the way runs north, z falls, as far as Red Door's gate; m: from there on he is there */ const BACK = 2, SECONDS = 60, GATE = 75, THERE = 4;
/** along the landing, and across it: at both edges, where a body still stands, and in between */
const ALONG = [OVER.a, 135.4, 133.6, 131.8, OVER.b], ACROSS = [OVER.x0 + 0.45, 190.6, 191.8, OVER.x1 - 0.45], FROM = ALONG.flatMap((z) => ACROSS.map((x): Vec => ({ x, y: OVER.y + 0.05, z })));

/** (the floors were felt in the city alone: under what a district has put up of its own the game shuts them as it comes, zone/city/open.ts) */
for (const b of redDoor({ phone: false }).ground.solids) if (!b.edge) { const { min, max, on, core } = shuts(b); if (max.y > min.y) nav.close(min, max, 'red-door', on, core); }

// (and with eyes that rest on the arrow only every half second, as a thumb follows it: what it takes back at once sends him back for metres. Main turned 4 of 20 back that way)
const CASES: readonly (readonly [string, number, Vec, number])[] = [['Red Door', 0, spot('red-door', 'stop'), 0], ['the middle of Red Door, looking at the arrow every half second', 0.5, { x: 153.4, y: 192.1, z: 32.8 }, 90]];
it.skipIf(!film).each(CASES)('from anywhere on the landing he comes over the bridge to %s, and never turns back', { timeout: 600_000 }, async (_, looks, goal, /** so far north is enough */ enough) => {
  const LATE = Math.max(1, Math.round(looks / M.tick)), want = columns([{ min: { x: 140, y: 180, z: 20 }, max: { x: 215, y: 200, z: 160 } }]), phys = await standing(JSON.parse(gunzipSync(readFileSync(`${DIR}/${film}`)).toString()), OPEN.filter((c) => want.some((w) => w.i === c.i && w.k === c.k)));
  /* (what this machine takes for the arrow's own thinking) */ let most = 0;
  const place = new Place(phys, { solids: [], anchors: [], updrafts: [], labels: [], spawn: goal }), wrong: string[] = [];
  for (const from of FROM) {
    const bot = new Bot(place, { ...from }), { hero } = bot, mmo = new Mmo(), away = (): number => Math.hypot(hero.pos.x - goal.x, hero.pos.y - goal.y, hero.pos.z - goal.z), says = `${from.x.toFixed(1)}, ${from.z.toFixed(1)}`; mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at: goal }]);
    const round = new Wide(nav, ways); while (!round.tick(hero.pos)); const run = await part.begin({ game: { hero }, mmo, fight: { nav, phys }, visit: { quests: { done: () => false } } } as never);
    let least = hero.pos.z, back = 0, at = '', shown = '';
    for (let i = 0; i < SECONDS / M.tick && away() > THERE && hero.pos.z > enough; i++) {
      round.tick(hero.pos); const began = performance.now(); run!.tick!(M.tick); most = Math.max(most, performance.now() - began); const [r] = mmo.roads, x = r ? r.at.x - hero.pos.x : 0, z = r ? r.at.z - hero.pos.z : 0;
      if (r && process.env.LOUD) { const t = [r.at.x, r.at.y, r.at.z].map((v) => v.toFixed(1)).join(' '); if (t !== shown) { shown = t; console.info(`${says}  ${(i * M.tick).toFixed(1)} s at ${[hero.pos.x, hero.pos.y, hero.pos.z].map((v) => v.toFixed(1)).join(' ')} ${hero.st}: arrow ${t}`); } }
      if (i % LATE === 0) { if (Math.hypot(x, z) > 0.3) { bot.look.yaw = Math.atan2(-x, -z); bot.pad.push(0, 1); } else bot.pad.push(0, 0); } bot.tick();
      if (hero.pos.z > GATE) { least = Math.min(least, hero.pos.z); if (hero.pos.z - least > back) { back = hero.pos.z - least; at = [hero.pos.x, hero.pos.y, hero.pos.z].map((v) => v.toFixed(1)).join(' '); } }
    }
    if (away() > THERE && hero.pos.z > enough) wrong.push(`${says}: not there after ${SECONDS} s, ${away().toFixed(0)} m off`); if (back > BACK) wrong.push(`${says}: turned back ${back.toFixed(1)} m, to ${at}`);
    bot.remove(); for (const id of [...nav.loaded]) nav.drop(id);
  }
  if (process.env.LOUD) console.info(`the arrow's longest tick ${most.toFixed(1)} ms`); expect(wrong).toEqual([]);
});
