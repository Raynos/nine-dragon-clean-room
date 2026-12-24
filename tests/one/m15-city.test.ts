// Supper in the city, as far as numbers can say: its steps are done in their order, over its three stretches, and its places are where they should be. How it plays is for the walk by
// keys (tools/walks/supper.mjs); its beats by themselves: m15-beats, m15-sze, m15-dining.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import { INSIDE } from '../../pages/one/missions';
import type { Playing } from '../../pages/one/types';
import type { Solid } from '../../src/core/place';
import { M15 } from '../../src/one/m15/beats';
import { PALACE } from '../../src/one/m15/palace';
import { WAY } from '../../src/one/m15/path';
import { ANCHOR, TOP } from '../../src/one/m15/under';
import { ANCHOR_AT, BACK_AT, LEDGE_AT, PALACE_AT, PATH_AT } from '../../src/one/m15/where';
import type { Doorway } from '../../src/one/m3/where';
import { parts, story } from '../../src/one/stories/city/supper';
import { builtCity, type Packed } from '../../src/page/city-file';
import { story as book } from '../../src/zone/book';
import { undress } from '../../src/zone/city/undress';
import { Beats } from '../../src/zone/stories/beats';
import type { Tools } from '../../src/zone/stories/story';
import { finishes, ticks } from '../../src/zone/stories/ticks';
import { City, Visit } from '../../src/zone/visit';

const ID = 'm15', begun = (): Visit => { const visit = new Visit(new City(null), null), { quests } = visit; for (let i = 1; i < 15; i++) quests.save.over.push({ id: `m${i}`, how: 'done' }); expect(quests.start(ID)).toBe(true); return visit; };

it('played from its first beat to its last every step is done in its turn', () => {
  const visit = begun(), { quests } = visit, done: string[] = [], beats: string[] = [];
  for (const stretch of ['square', 'path', 'supper'] as const) {
    const all = parts({ o: { visit, game: {} }, scene() {} } as unknown as Tools, {} as never, stretch); beats.push(...all.map((p) => p.id));
    const b = new Beats(all.map((p) => ({ ...p, start: () => ({ tick: () => 'done', stop() {} }) as unknown as Playing })), { done: (s) => { expect(quests.step(ID)!.id).toBe(s); expect(ticks(visit, ID, s), s).toBe(true); done.push(s); } });
    let is = 'on'; for (let i = 0; i < 99 && is === 'on'; i++) is = b.playing.tick(1 / 60); expect(is).toBe('done');
  }
  expect(beats).toEqual(M15.map((b) => b.id)); expect(done).toEqual(book().get(ID)!.steps.map((s) => s.id)); expect(quests.done(ID)).toBe(true);
});
it('whoever comes in at its end has it done all the same', () => { const visit = begun(); expect(finishes(visit, ID)).toBe(true); expect(visit.quests.done(ID)).toBe(true); });
it('has an act for every step', () => { expect(Object.keys(story.acts!).sort()).toEqual(book().get(ID)!.steps.map((s) => s.id).sort()); for (const p of Object.values(BACK_AT)) for (const v of [p.x, p.y, p.z]) expect(Number.isFinite(v)).toBe(true); });
const path = `.vite/films/${now.file.split('/').pop()!}`;
it.skipIf(!existsSync(path))('its path, its anchor, its palace and its ledge stand in free air', () => {
  const file = JSON.parse(gunzipSync(readFileSync(path)).toString()) as Packed; undress(file); const all = builtCity(file, places as never).geo.solids as Solid[];
  /** what of the city reaches into that box of a place; whatever lies turned is measured as it lies */
  const near = (d: Doorway, a: readonly [number, number, number], b: readonly [number, number, number]): string[] => {
    const at = d.to((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), [x, y, z] = [0, 1, 2].map((i) => Math.abs(b[i]! - a[i]!) / 2) as [number, number, number], abs = Math.abs;
    return all.filter((s) => { const w = s.rot ? 2 * Math.atan2(s.rot.y, s.rot.w) : 0, c = Math.cos(w), n = Math.sin(w), dx = s.x - at.x, dz = s.z - at.z; return abs(s.y - at.y) < s.hy + y && abs(dx) < x + s.hx * abs(c) + s.hz * abs(n) && abs(dz) < z + s.hx * abs(n) + s.hz * abs(c) && abs(dx * c - dz * n) < s.hx + x * abs(c) + z * abs(n) && abs(dx * n + dz * c) < s.hz + x * abs(n) + z * abs(c); }).map((s) => [s.x, s.y, s.z, s.hx, s.hy, s.hz].map((v) => v.toFixed(1)).join());
  };
  const { hx, front, kitchen, ledge } = PALACE, { his, tail } = ANCHOR;
  const big = (l: string[]): string[] => l.filter((t) => { const [, , , a, , b] = t.split(',').map(Number); return a! > 0.35 && b! > 0.35; });
  expect(near(PATH_AT, [0.05, 0.1, WAY.to], [1.5, 2.2, WAY.from]), 'the path').toEqual([]); /* (on the lip lie the city's own small things) */ expect(big(near(ANCHOR_AT, [-7.6, TOP + 0.2, tail.z - 1.2], [-2, TOP + 2.2, his.z + 1.4])), 'the anchor').toEqual([]);
  expect(near(PALACE_AT, [-hx, -0.2, kitchen.far - 3], [hx, 4, front]), 'the palace').toEqual([]); expect(near(LEDGE_AT, [ledge.x0 + 0.05, 0.1, ledge.end - 1], [ledge.x1, 2.4, kitchen.far - 0.4]), 'the ledge').toEqual([]);
}, 60_000);
it('is shut until the missions before it play in the city', () => { if (!Array.from({ length: 14 }, (_, i) => `m${i + 1}`).every((m) => INSIDE.includes(m))) { expect(story.untried).toBe(true); expect(INSIDE).not.toContain(ID); } });
