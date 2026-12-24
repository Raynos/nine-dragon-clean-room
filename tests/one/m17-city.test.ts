// The Cut in the city, as far as numbers can say: its steps are done in their order, and its places are where they should be. How it plays is for the walk by keys
// (tools/walks/the-cut.mjs); the dance, the rank and General Mok by themselves: m17-dancer, m17-rank, m17-mok.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import { INSIDE } from '../../pages/one/missions';
import type { Playing } from '../../pages/one/types';
import type { Solid } from '../../src/core/place';
import { M17 } from '../../src/one/m17/beats';
import { CELL_MARKS } from '../../src/one/m17/cells';
import { LEDGE_MARKS } from '../../src/one/m17/ledge';
import { BACK_AT, CELLS_AT, LEDGE_AT } from '../../src/one/m17/where';
import { parts, story } from '../../src/one/stories/city/the-cut';
import { builtCity, type Packed } from '../../src/page/city-file';
import { story as book } from '../../src/zone/book';
import { undress } from '../../src/zone/city/undress';
import { Beats } from '../../src/zone/stories/beats';
import type { Tools } from '../../src/zone/stories/story';
import { finishes, ticks } from '../../src/zone/stories/ticks';
import { City, Visit } from '../../src/zone/visit';

const ID = 'm17', begun = (): Visit => { const visit = new Visit(new City(null), null), { quests } = visit; for (let i = 1; i < 17; i++) quests.save.over.push({ id: `m${i}`, how: 'done' }); expect(quests.start(ID)).toBe(true); return visit; };

it('played from its first beat to its last every step is done in its turn', () => {
  const visit = begun(), { quests } = visit, done: string[] = [], all = parts({ o: { visit, game: {} }, scene() {} } as unknown as Tools, {} as never); expect(all.map((p) => p.id)).toEqual(M17.map((b) => b.id));
  const b = new Beats(all.map((p) => ({ ...p, start: () => ({ tick: () => 'done', stop() {} }) as unknown as Playing })), { done: (s) => { expect(quests.step(ID)!.id).toBe(s); expect(ticks(visit, ID, s), s).toBe(true); done.push(s); } });
  let is = 'on'; for (let i = 0; i < 99 && is === 'on'; i++) is = b.playing.tick(1 / 60); expect(is).toBe('done'); expect(done).toEqual(book().get(ID)!.steps.map((s) => s.id)); expect(quests.done(ID)).toBe(true);
});
it('whoever comes in at its end has it done all the same', () => { const visit = begun(); expect(finishes(visit, ID)).toBe(true); expect(visit.quests.done(ID)).toBe(true); });
it('has an act for every step', () => { expect(Object.keys(story.acts!).sort()).toEqual(book().get(ID)!.steps.map((s) => s.id).sort()); for (const p of Object.values(BACK_AT)) for (const v of [p.x, p.y, p.z]) expect(Number.isFinite(v)).toBe(true); });
const path = `.vite/films/${now.file.split('/').pop()!}`;
it.skipIf(!existsSync(path))('its ledge and its cells stand in free air', () => {
  const file = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed; undress(file); const all = builtCity(file, places as never).geo.solids as Solid[];
  // (whatever lies turned is measured by the circle round it)
  const near = (at: { x: number; y: number; z: number }, x: number, y: number, z: number): string[] => all.filter((b) => { const r = Math.hypot(b.hx, b.hz); return Math.abs(b.x - at.x) < r + x && Math.abs(b.y - at.y) < b.hy + y && Math.abs(b.z - at.z) < r + z; }).map((b) => [b.x, b.y, b.z].map(Math.round).join());
  const l = LEDGE_MARKS.start!.at, w = LEDGE_MARKS.window!.at, c = CELL_MARKS.start!.at, e = CELL_MARKS.long!.at;
  expect(near(LEDGE_AT.to((l.x + w.x) / 2, 4, (l.z + w.z) / 2), 2, 4, Math.abs(l.z - w.z) / 2 + 1)).toEqual([]); expect(near(CELLS_AT.to((c.x + e.x) / 2, 1.5, (c.z + e.z) / 2), 3, 2, Math.abs(c.z - e.z) / 2 + 2)).toEqual([]);
}, 60_000);
it('is shut until the missions before it play in the city', () => { if (!Array.from({ length: 16 }, (_, i) => `m${i + 1}`).every((m) => INSIDE.includes(m))) { expect(story.untried).toBe(true); expect(INSIDE).not.toContain(ID); } });
