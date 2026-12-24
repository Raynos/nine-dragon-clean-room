// The Count in the city, as far as numbers can say: its steps are done in their order, and where it stands is where it should. How it plays is for the walk by keys
// (tools/walks/the-count.mjs); the pit, the flame and the iron door by themselves: m11-river.test.ts, m11-drains.test.ts.
import { expect, it } from 'vitest';
import type { Playing } from '../../pages/one/types';
import { INSIDE } from '../../pages/one/missions';
import { Doorway } from '../../src/one/m3/where';
import { M11 } from '../../src/one/m11/beats';
import { RINGS, RUNGS } from '../../src/drains/ground';
import { laid } from '../../src/drains/look';
import { Physics } from '../../src/core/physics';
import { Catches } from '../../src/move/catches';
import { RUNGS_THERE, SUMP_THERE } from '../../src/one/m11/rooms';
import { river } from '../../src/one/m11/river';
import { DRAINS, DRAINS_MARKS, GATE, KNOCK, ROAD, ROAD_MARKS } from '../../src/one/m11/where';
import { parts, story } from '../../src/one/stories/city/the-count';
import { Set4 } from '../../src/look/hall/build';
import { Shape } from '../../src/look/hall/paints';
import { finishes } from '../../src/zone/stories/ticks';
import { story as book } from '../../src/zone/book';
import { CARDS } from '../../src/zone/city/district';
import { Beats } from '../../src/zone/stories/beats';
import type { Tools } from '../../src/zone/stories/story';
import { City, Visit } from '../../src/zone/visit';

const ID = 'm11', tools = (visit: Visit): Tools => ({ o: { visit, game: {} }, scene() {} }) as unknown as Tools; type P = { x: number; y: number; z: number };
const within = (id: string, p: P): boolean => { const { min: a, max: b } = CARDS.find((c) => c.id === id)!.box; return p.x >= a.x && p.x <= b.x && p.y >= a.y && p.y <= b.y && p.z >= a.z && p.z <= b.z; };
const begun = (): Visit => { const visit = new Visit(new City(null), null), { quests } = visit; for (let i = 1; i < 11; i++) quests.save.over.push({ id: `m${i}`, how: 'done' }); expect(quests.start(ID)).toBe(true); return visit; };
/** a closed place as it stands in the city: a box round everything that is solid in it */
interface Box { min: P; max: P }
const boxes = (builds: (s: Set4) => unknown, d: Doorway): Box[] => { const s = new Set4(new Shape()); builds(s); return s.solids.map((b) => { const p = d.to(b.x - b.hx, b.y - b.hy, b.z - b.hz), q = d.to(b.x + b.hx, b.y + b.hy, b.z + b.hz); return { min: { x: Math.min(p.x, q.x), y: p.y, z: Math.min(p.z, q.z) }, max: { x: Math.max(p.x, q.x), y: q.y, z: Math.max(p.z, q.z) } }; }); };
const meet = (a: { min: P; max: P }, b: { min: P; max: P }): boolean => (['x', 'y', 'z'] as const).every((k) => a.min[k] < b.max[k] && a.max[k] > b.min[k]);

it('played from the dark to the warm wall every step is done in its turn, and the quest is over', () => {
  const visit = begun(), { quests } = visit, done: string[] = [], all = parts(tools(visit), {} as never); expect(all.map((p) => p.id)).toEqual(M11.map((b) => b.id));
  const b = new Beats(all.map((p) => ({ ...p, start: () => ({ tick: () => 'done', stop() {} }) as unknown as Playing })), { done: (s) => { expect(quests.step(ID)!.id).toBe(s); expect(quests.came(ID, s), s).toBe(true); done.push(s); } }); let is = 'on'; for (let i = 0; i < 99 && is === 'on'; i++) is = b.playing.tick(1 / 60);
  expect(is).toBe('done'); expect(done).toEqual(book().get(ID)!.steps.map((s) => s.id)); expect(quests.done(ID)).toBe(true);
});
it('whoever comes in at its end has it done all the same', () => { const visit = begun(); finishes(visit, ID); expect(visit.quests.done(ID)).toBe(true); });
it('begins under the Foundry\u2019s gate, and ends where the next mission begins', () => { expect(within('foundry', GATE.at)).toBe(true); expect(within('first-station-wheels', KNOCK.at)).toBe(true); });
it('has both its places in free air, where no district is, and neither in the other', () => {
  const r = boxes(river, ROAD), d = boxes(laid, DRAINS); for (const all of [r, d]) expect(CARDS.filter((c) => all.some((b) => meet(b, c.box))).map((c) => c.id)).toEqual([]); expect(r.some((a) => d.some((b) => meet(a, b)))).toBe(false);
  for (const [all, door, marks] of [[r, ROAD, ROAD_MARKS], [d, DRAINS, DRAINS_MARKS]] as const) for (const [name, m] of Object.entries(marks)) { const p = door.to(m.at.x, m.at.y - 0.3, m.at.z); expect(all.some((b) => meet(b, { min: p, max: p })), `a floor under ${name}`).toBe(true); }
});
it('lets nobody die who slips from the rungs of the shaft, and lets him step off its ledges: the water at its foot is his while he is in there', async () => {
  const s = new Set4(new Shape()); laid(s); const side = Math.abs(Math.sin(DRAINS.out)) > 0.5, phys = await Physics.create(); phys.addStatic(s.solids.map((b) => ({ ...b, ...DRAINS.to(b.x, b.y, b.z), ...(side ? { hx: b.hz, hz: b.hx } : {}) }))); phys.step(); phys.refreshQueries();
  const c = new Catches(phys); c.grips('shaft', [RUNGS_THERE]); expect(c.badSlips(RUNGS_THERE).length).toBeGreaterThan(0); c.floods('shaft', [SUMP_THERE]); expect(c.badSlips(RUNGS_THERE)).toEqual([]);
  for (const { stand } of RINGS) { const p = DRAINS.to(stand.x, stand.y, RUNGS.z); expect(c.deadly(p.x, p.y, p.z), `beside the ledge at ${stand.y}`).toBe(false); } c.floods('shaft', []); expect(c.waters).toHaveLength(0);
});
it('is shut until the missions before it play in the city', () => { if (!Array.from({ length: 10 }, (_, i) => `m${i + 1}`).every((m) => INSIDE.includes(m))) { expect(story.untried).toBe(true); expect(INSIDE).not.toContain(ID); } });
