// Somebody who only ever goes straight at the next corner the arrow shows, over the floors the enemies walk on (road.test.ts, road-all.test.ts).
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import now from '../../pages/city/now.json';
import type { Vec } from '../../src/core/hook';
import { Mmo } from '../../src/mmo/state';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { CARDS } from '../../src/zone/city/district';
import { closed, gateSolid, locked, shuts } from '../../src/zone/city/edge';
import { shapes as stair } from '../../src/districts/stair-to-red-door/shapes';
import { solids as tower } from '../../src/districts/tower-walk/plan';
import { shapes as north } from '../../src/districts/station-road-north/shapes';
import { CRADLE } from '../../src/districts/the-well/hoist';
import part from '../../src/zone/open/road';
import { Wide, WIDE } from '../../src/ways/wide';

export const all = new TileNav(), ways = new Ways(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/ways/${now.city}.ways`))).buffer); for (const id of ways.ids) { const t = ways.tile(id); if (t) all.put(id, t); }
/** what the arrow knows in the game: the floors round him, that come and go as he goes */ export const nav = new TileNav();
// (the gates that are shut, as the city shuts them)
for (const w of [...closed(CARDS, () => false), ...CARDS.filter((c) => c.open).flatMap((c) => (c.ways ?? []).filter((x) => locked(x, () => false)))]) { const { min, max, on, core } = shuts(gateSolid(w)); for (const n of [all, nav]) n.close(min, max, '', on, core); }
// (and what the parts of the road have put up of their own, railings and walls, and the fan houses behind the New Tower)
for (const q of [...[north({ phone: false }), stair({ phone: false })].flatMap((s) => s.ground.solids), ...tower(), /* (the porters' hoist shuts its own square) */ CRADLE]) if (!q.edge && q.tone !== 'floor') { const { min, max, on, core } = shuts(q); for (const n of [all, nav]) n.close(min, max, '', on, core); }
export const spot = (id: string, name: string): Vec => ({ ...CARDS.find((c) => c.id === id)!.spots[name]!.at }), gap = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const RIDES = CARDS.filter((c) => c.open).flatMap((c) => c.rides ?? []).flatMap(([a, b]) => [[a, b], [b, a]] as const);
const REACH = Number(process.env.REACH ?? WIDE.reach);
/** where he comes to, who starts at `from` and only ever goes straight at the arrow's next corner */
export async function follows(from: Vec, goal: Vec, /** where he stops, if not at the goal itself */ till = goal, /** the missions he has behind him: they open gates */ done: (mission: string) => boolean = () => false, /** told every step where he is */ each: (at: Vec) => void = () => {}, /** so many floors are looked at in a quarter of a second: in the page about 4,500, and the answer comes seconds later */ floors = 1e6): Promise<{ left: number; steps: number; names: string[]; at: Vec }> {
  const hero = { pos: { ...from }, grounded: true }, mmo = new Mmo(), names: string[] = []; mmo.log('test', [{ id: 'q', name: 'Q', kind: 'main', state: 'running', lines: [], at: goal }]);
  const round = new Wide(nav, ways, REACH); while (!round.tick(hero.pos)); const run = await part.begin({ game: { hero }, mmo, fight: { nav }, visit: { quests: { done } } } as never), dt = 0.25; let steps = 0;
  for (; steps < 6000 && gap(hero.pos, till) > 3; steps++) {
    while (!round.tick(hero.pos)); run!.tick!(dt); nav.work(floors); const [r] = mmo.roads; if (r?.name && names.at(-1) !== r.name) names.push(r.name);
    /* (where the arrow leads him into a cage or to a hoist, he rides) */ const ride = RIDES.find(([a]) => r && gap(r.at, a) < .5 && gap(hero.pos, a) < /* (from the terraces' boards to the middle of the lantern car it is 3.3) */ 3.6); if (ride) { hero.pos = { ...all.nearest(ride[1], 3)! }; continue; }
    each(hero.pos); const to = r?.at ?? goal, d = Math.hypot(to.x - hero.pos.x, to.z - hero.pos.z) || 1, go = Math.min(d, .5), p = { x: hero.pos.x + (to.x - hero.pos.x) / d * go, y: hero.pos.y + (to.y - hero.pos.y) / d * go, z: hero.pos.z + (to.z - hero.pos.z) / d * go };
    // (he stands on what is under him there: within a step or two of where he was)
    let on = all.nearest(p, 1.2) ?? all.nearest(p, 2.2); /* (down a steep stair with the arrow far ahead and level, where he stands is a centimetre nearer than the step below: he stood there for ever) */ if (on && gap(on, hero.pos) < .1 && d > .5) on = all.nearest({ ...p, y: p.y - .4 }, 1.2) ?? on;
    /* (and up a step of half a metre, as he takes it: over the corner of a lamp's plinth on Dragon Gate Square, whose top the floors know since 25 December 2026) */ if (on && gap(on, hero.pos) < .1 && d > .5) { const up = all.nearest({ ...p, y: p.y + .45 }, .5); if (up && up.y - hero.pos.y <= .51 && gap(up, hero.pos) > .1) on = up; }
    /* (a corner of the way itself half a metre on he may always take: on the turn of a steep stair the straight line across is none; and so with the next step, where a centimetre in the floors' file decides whether that line is clear) */ if (on && (all.lineClear(hero.pos, on) || (gap(on, to) < .1 && gap(hero.pos, on) < 1) || (gap(hero.pos, on) < 1.2 && (all.path(hero.pos, on)?.length ?? 9) <= 2))) hero.pos = on;
  }
  for (const id of nav.loaded) nav.drop(id);
  return { left: gap(hero.pos, goal), steps, names, at: hero.pos };
}
