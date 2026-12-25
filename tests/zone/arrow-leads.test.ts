// Somebody who only does what the arrow says, with his real body in the city's real solids, at the speed he really runs: after 60 m he has to be clearly nearer. From travel stops, from
// the main tower's stair, and from places the floors' file had cut off. (road.test.ts and road-all.test.ts walk over the floors themselves, from stops: neither ever stood on that stair.)
// ONLY="tower stair" for some of them, LOUD=1 for all it finds.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import type { Vec } from '../../src/core/hook';
import { Place } from '../../src/core/place';
import { M } from '../../src/metrics';
import { Mmo } from '../../src/mmo/state';
import { Wide } from '../../src/ways/wide';
import { columns, OPEN, standing } from '../../src/zone/city/bake';
import { CARDS } from '../../src/zone/city/district';
import part from '../../src/zone/open/road';
import { Bot } from '../bot';
import { all as floors, nav, spot, ways } from './follows';

const DIR = '.vite/films', film = existsSync(DIR) ? readdirSync(DIR).find((f) => f.startsWith(`${now.city}-`) && f.endsWith('.city.gz')) : undefined, EACH = Number(process.env.EVERY ?? (process.env.CI ? 1 : 4));
/** m he walks; m nearer he has to be; s he has at most, the arrow's first answer included */ const WALKS = 60, NEARER = 30, SECONDS = 45;
/** mission 1's car, where every new player goes; and for whoever is there already, Red Door */ const CAR: Vec = { x: -8.9, y: 249.05, z: 74.7 }, DOOR = spot('red-door', Object.keys(CARDS.find((c) => c.id === 'red-door')!.stops ?? {})[0]!);
const SOME: readonly (readonly [string, Vec])[] = [
  ['the tower stair, its middle', { x: -18.7, y: 129.05, z: 27.5 }], ['the tower stair, higher', { x: -25.4, y: 134.7, z: 19.4 }], ['the tower stair, its foot', { x: -5, y: 120.05, z: 34.5 }], ['the tower stair, its head', { x: -28.5, y: 140.05, z: 10 }],
];
const all = [...SOME, ...CARDS.filter((c) => c.open && !c.story).flatMap((c) => Object.keys(c.stops ?? {}).filter((n) => c.spots[n]).map((n) => [`${c.id}, ${n}`, spot(c.id, n)] as const))].filter(([n], i) => (process.env.ONLY ? n.includes(process.env.ONLY) : i < SOME.length || i % EACH === 0));
/** m on foot that are left, corner by corner over all floors of the city. (The tracker's metres go from gate to gate as the crow flies: from the tower's stair the way first leads away from where it ends) */
const left = (a: Vec, b: Vec): number => { const p = floors.nearest(a, 2), q = floors.nearest(b, 4), way = p && q ? floors.path(p, q, 4e6, true) : null; let l = 0, at = p; for (const c of way ?? []) { l += Math.hypot(c.x - at!.x, c.y - at!.y, c.z - at!.z); at = c; } return way ? l : Infinity; };
const gap = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/* (till the floors of the whole city are felt anew it runs only when asked: LEADS=1) */ it.skipIf(!film || !process.env.LEADS)('whoever follows the arrow for 60 m is at least 30 m nearer', { timeout: 1_500_000 }, async () => {
  const boxes = all.map(([, p]) => ({ min: { x: p.x - 64, y: p.y, z: p.z - 64 }, max: { x: p.x + 64, y: p.y, z: p.z + 64 } })), want = columns(boxes), phys = await standing(JSON.parse(gunzipSync(readFileSync(`${DIR}/${film}`)).toString()), OPEN.filter((c) => want.some((w) => w.i === c.i && w.k === c.k)));
  const place = new Place(phys, { solids: [], anchors: [], updrafts: [], labels: [], spawn: CAR }), wrong: string[] = [], told: string[] = [];
  for (const [name, from] of all) {
    const goal = gap(from, CAR) < 90 ? DOOR : CAR, bot = new Bot(place, { ...from, y: from.y + 0.05 }), { hero } = bot, mmo = new Mmo(); mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at: goal }]);
    const round = new Wide(nav, ways); while (!round.tick(hero.pos)); const run = await part.begin({ game: { hero }, mmo, fight: { nav, phys }, visit: { quests: { done: () => false } } } as never);
    let first: number | null = null, last = Infinity, walked = 0, deepest = 0, was = { ...hero.pos };
    for (let i = 0; i < SECONDS / M.tick && walked < WALKS && gap(hero.pos, goal) > 4; i++) {
      round.tick(hero.pos); run!.tick!(M.tick); const [r] = mmo.roads;
      if (r) { first ??= r.long; last = r.long; if (hero.grounded) deepest = Math.max(deepest, Math.hypot(r.at.x - hero.pos.x, r.at.z - hero.pos.z) < 4 ? hero.pos.y - r.at.y : 0); const x = r.at.x - hero.pos.x, z = r.at.z - hero.pos.z; if (Math.hypot(x, z) > 0.3) { bot.look.yaw = Math.atan2(-x, -z); bot.pad.push(0, 1); } else bot.pad.push(0, 0); } else bot.pad.push(0, 0);
      bot.tick(); walked += Math.hypot(hero.pos.x - was.x, hero.pos.z - was.z); was = { ...hero.pos };
    }
    const begun = left(from, goal), ends = left(hero.pos, goal), byFloors = Number.isFinite(begun) && Number.isFinite(ends), nearer = byFloors ? begun - ends : (first ?? 0) - last, there = gap(hero.pos, goal) <= 4, says = `${name}: ${first === null ? 'no arrow' : `${first.toFixed(0)} m by the tracker, ${byFloors ? `${begun.toFixed(0)} m over the floors` : `no way over the floors ${Number.isFinite(begun) ? 'any more' : ''}`}, ${nearer.toFixed(0)} m nearer after ${walked.toFixed(0)} m`}${deepest > 2 ? `, arrow ${deepest.toFixed(1)} m under his feet` : ''}, from ${[from.x, from.y, from.z].map((v) => v.toFixed(1)).join(' ')} to ${[hero.pos.x, hero.pos.y, hero.pos.z].map((v) => v.toFixed(1)).join(' ')}`;
    told.push(says); if (!there && !(nearer >= NEARER)) wrong.push(says); bot.remove(); for (const id of [...nav.loaded]) nav.drop(id);
  }
  if (process.env.LOUD) console.info(told.join('\n')); expect(wrong).toEqual([]);
});
