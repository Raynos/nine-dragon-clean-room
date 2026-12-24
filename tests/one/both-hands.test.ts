// Both Hands in the city, as far as numbers can say: its steps are done in their order whichever way he chooses, its places are where they should be, and nobody is lost who leaps
// off the stair or the roof. How it plays is for the walk by keys (tools/walks/both-hands.mjs); the beats themselves are in m20-beats.test.ts.
import { expect, it, vi } from 'vitest';
import { INSIDE } from '../../pages/one/missions';
import type { Playing } from '../../pages/one/types';
import { ROAD } from '../../src/districts/engine-row-last/where';
import { BOARDS } from '../../src/districts/last-stair/plan';
import { TOP as HIGHEST } from '../../src/districts/new-tower/plan';
import { Set4 } from '../../src/look/hall/build';
import { Shape } from '../../src/look/parts/shape';
import { M20 } from '../../src/one/m20/beats';
import { OwnWays } from '../../src/one/m20/city';
import { PAIR } from '../../src/one/m20/seniors';
import { flights, STAIR, WIDE } from '../../src/one/m20/stairs';
import { CLEARED, LANE, LAST_MARKS, STAIRS, SUN, TOP, TOWERS } from '../../src/one/m20/where';
import { parts, passes, story } from '../../src/one/stories/city/both-hands';
import { ROOF } from '../../src/one/roof/roof';
import { CARDS, EVERY } from '../../src/zone/city/district';
import now from '../../pages/city/now.json';
import { roofSolids, type RoofRow } from '../../src/zone/city/roofs';
import { Beats } from '../../src/zone/stories/beats';
import type { Tools } from '../../src/zone/stories/story';
import { City, Visit } from '../../src/zone/visit';

vi.mock('../../src/zone/city/files', () => ({ folder: () => '', waysFile: () => null, landFile: () => null, raisedIn: () => null, roofsFile: () => null }));
const ROWS = import.meta.glob<readonly RoofRow[]>('../../src/zone/city/roofs/*.json', { eager: true, import: 'default' });
const ID = 'm20', tools = (visit: Visit): Tools => ({ o: { visit, game: {} }, scene() {} }) as unknown as Tools, box = (id: string) => CARDS.find((c) => c.id === id)!.box;
const begun = (): Visit => { const visit = new Visit(new City(null), null), { quests } = visit; for (let i = 1; i < 20; i++) quests.save.over.push({ id: `m${i}`, how: 'done' }); expect(quests.start(ID)).toBe(true); return visit; };

/** the steps in their order, with that way chosen at the choice */
const played = (way: 'cut' | 'turn' | 'hand' | null): { visit: Visit; done: string[] } => {
  const visit = begun(), { quests } = visit, done: string[] = [], all = parts(tools(visit), {} as never); expect(all.map((p) => p.id)).toEqual(M20.map((b) => b.id));
  const b = new Beats(all.map((p) => ({ ...p, start: () => ({ tick: () => { if (p.id === 'choice' && way) quests.choose(ID, 'zhen', way); return 'done'; }, stop() {} }) as unknown as Playing })), { done: (s) => { passes(visit, s); done.push(s); } });
  let is = 'on'; for (let i = 0; i < 99 && is === 'on'; i++) is = b.playing.tick(1 / 60); expect(is).toBe('done'); return { visit, done };
};
it.each(['cut', 'turn', 'hand'] as const)('played from its first beat to its last it is over, whatever he did with her: %s', (way) => { const { visit: { quests }, done } = played(way); expect(done).toEqual(['street', 'tower', 'lamp', 'paper', 'duel', 'zhen', 'lever', 'home']); expect(quests.chose(ID, 'zhen')).toBe(way); expect(quests.done(ID)).toBe(true); });
it('whoever comes in behind the choice by a save that has none has made one all the same', () => { const { visit: { quests } } = played(null); expect(quests.chose(ID, 'zhen')).toBe('hand'); expect(quests.done(ID)).toBe(true); });
it('begins on the real last street, its twelve doors facing each other from the south to the screen in the north', () => {
  const { min, max } = box('engine-row-last'), zs = LANE.doors.map(([w, e]) => { expect(w.x).toBeLessThan(e.x); for (const p of [w, e]) { expect(p.x).toBeGreaterThan(min.x); expect(p.x).toBeLessThan(max.x); expect(p.z).toBeGreaterThan(min.z); expect(p.z).toBeLessThan(max.z); } return w.z; });
  expect(zs).toHaveLength(6); expect(zs).toEqual([...zs].sort((a, b) => b - a)); expect(LANE.end.z).toBeLessThan(zs.at(-1)!); /* (beside the first pair, with the board wall behind him and room there for the lens) */ expect(LAST_MARKS.start!.at.z).toBeGreaterThan(zs[1]!); expect(LAST_MARKS.start!.at.z).toBeLessThan(BOARDS.z - 4); expect(ROAD).toBeGreaterThan(min.y);
});
it('puts the stair and the roof into free air, and out of each other', () => {
  const foot = STAIRS.to(0, 0, STAIR.foot.z0), top = STAIRS.to(0, STAIR.top.y, STAIR.top.z1), corners = [-1, 1].flatMap((x) => [-1, 1].map((z) => TOP.to(x * ROOF.hx, 0, z * ROOF.hz))); expect(TOP.at.y - HIGHEST).toBeGreaterThan(0); expect(TOP.at.y - HIGHEST).toBeLessThan(0.2);
  for (const { id, box: { min, max } } of CARDS) for (const p of [foot, top, ...corners]) expect(p.x > min.x && p.x < max.x && p.y > min.y && p.y < max.y && p.z > min.z && p.z < max.z, id).toBe(false); for (const p of corners) expect(p.x).toBeGreaterThan(foot.x + 6);
});
it('looks from the roof at the real four towers and at the hole of the steel door, both below it and over its wall', () => {
  const { min, max } = box('four-towers'); expect(TOWERS.x > min.x && TOWERS.x < max.x && TOWERS.z > min.z && TOWERS.z < max.z).toBe(true); const d = box('steel-door'); expect(Math.hypot(SUN.x - d.max.x, SUN.z - (d.min.z + d.max.z) / 2)).toBeLessThan(2);
  for (const p of [TOWERS, SUN]) { const q = TOP.from(p); expect(q.y).toBeLessThan(0); expect(q.z).toBeLessThan(-ROOF.hz); }
});
it('the two seniors have a floor under them by the ways they go by: without one a foe is lost at his first step, and the fight was over before it began', async () => {
  const s = new Set4(new Shape()), { landing } = STAIR, w = WIDE.landing; flights(s); const ways = await OwnWays.of(STAIRS, s.solids, { min: { x: -w, y: landing.y - 1, z: landing.z1 }, max: { x: w, y: landing.y + 3, z: landing.z0 } }), him = STAIRS.to(0, landing.y, landing.z0 - 2);
  for (const e of [-1, 1]) { const p = STAIRS.to(e * PAIR.side, landing.y, landing.z0 - 6.4), n = ways.nearest(p, 0.9); expect(n).not.toBeNull(); expect(Math.abs(n!.y - p.y)).toBeLessThan(0.2); expect(ways.path(p, him)).not.toBeNull(); }
});
it('nothing of the plain city stands on the roof while he is there', () => {
  const rows = ROWS[`../../src/zone/city/roofs/${now.city}.json`]!, on = roofSolids(rows, undefined, EVERY).filter((s) => { const q = TOP.from(s), r = Math.hypot(s.hx, s.hz); return Math.abs(q.x) < ROOF.hx + r && Math.abs(q.z) < ROOF.hz + r && q.y + s.hy > 0 && q.y - s.hy < 12; }), { min, max } = CLEARED; expect(on.length).toBeGreaterThan(5);
  const stays = on.filter((s) => { const r = Math.hypot(s.hx, s.hz); return s.x - r < min.x || s.x + r > max.x || s.z - r < min.z || s.z + r > max.z || s.y - s.hy < min.y || s.y + s.hy > max.y; }); expect(stays.map((s) => [TOP.from(s), s.hx, s.hy, s.hz])).toEqual([]);
});
it('is open, and in its place among the others', () => { expect(story.untried).toBeUndefined(); expect(INSIDE.at(-1)).toBe(ID); });
