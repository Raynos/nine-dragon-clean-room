// Nine O'Clock in the city, as far as numbers can say: its steps are done in their order, over its three stretches, and where it stands is where it should. How it plays is for the
// walk by keys (tools/walks/nine-oclock.mjs); Foreman Wu by herself: m5-wu.test.ts.
import { expect, it } from 'vitest';
import type { Playing } from '../../pages/one/types';
import { INSIDE } from '../../pages/one/missions';
import { floorsOf } from '../../src/districts/new-tower/plan';
import { RED_DOOR } from '../../src/districts/red-door/doorway';
import { M5 } from '../../src/one/m5';
import { LANDS, TOWER, Windows, flight, high } from '../../src/one/m5-roof';
import { HOLE, HOME, HOME_MARKS, PARAPET, ROOF_MARKS5, STEP_MARKS, STREET_DOOR, SWITCH } from '../../src/one/m5-where';
import { parts, story } from '../../src/one/stories/city/nine-oclock';
import { finishes } from '../../src/zone/stories/ticks';
import { story as book } from '../../src/zone/book';
import { CARDS } from '../../src/zone/city/district';
import { Beats } from '../../src/zone/stories/beats';
import type { Tools } from '../../src/zone/stories/story';
import { City, Visit } from '../../src/zone/visit';

const ID = 'm5', tools = (visit: Visit): Tools => ({ o: { visit, game: {} }, scene() {} }) as unknown as Tools;
type P = { x: number; y: number; z: number };
const within = (id: string, p: P): boolean => { const { min: a, max: b } = CARDS.find((c) => c.id === id)!.box; return p.x >= a.x && p.x <= b.x && p.y >= a.y && p.y <= b.y && p.z >= a.z && p.z <= b.z; };
const begun = (): Visit => { const visit = new Visit(new City(null), null), { quests } = visit; for (let i = 1; i < 5; i++) quests.save.over.push({ id: `m${i}`, how: 'done' }); expect(quests.start(ID)).toBe(true); return visit; };

it('played over its three stretches every step is done in its turn, and the quest is over', () => {
  const visit = begun(), { quests } = visit, t = tools(visit), done: string[] = [], all = (['table', 'hall', 'roof'] as const).map((s) => parts(t, {} as never, s)); expect(all.flat().map((p) => p.id)).toEqual(M5.map((b) => b.id));
  for (const some of all) { const b = new Beats(some.map((p) => ({ ...p, start: () => ({ tick: () => 'done', stop() {} }) as unknown as Playing })), { done: (s) => { expect(quests.step(ID)!.id).toBe(s); expect(quests.came(ID, s), s).toBe(true); done.push(s); } }); let is = 'on'; for (let i = 0; i < 99 && is === 'on'; i++) is = b.playing.tick(1 / 60); expect(is).toBe('done'); }
  expect(done).toEqual(book().get(ID)!.steps.map((s) => s.id)); expect(quests.done(ID)).toBe(true);
});
it('whoever comes in at its end has it done all the same', () => { const visit = begun(); finishes(visit, ID); expect(visit.quests.done(ID)).toBe(true); });
it('stands on Red Door\u2019s roof and terrace, and begins at a door of Hum Street', () => {
  for (const [name, m] of Object.entries(HOME_MARKS)) expect(within('red-door', HOME.to(m.at.x, m.at.y, m.at.z)), name).toBe(true); for (const [name, m] of Object.entries(ROOF_MARKS5)) expect(within('red-door', PARAPET.to(m.at.x, m.at.y, m.at.z)), name).toBe(true);
  for (const k of ['kang', 'step']) { const m = STEP_MARKS[k]!; expect(within('red-door', RED_DOOR.to(m.at.x, m.at.y, m.at.z)), k).toBe(true); } expect(within('red-door', LANDS)).toBe(true); expect(within('hum-street', STREET_DOOR)).toBe(true);
  /* (so that the umbrella carries him) */ const long = Math.hypot(HOLE.at.x - LANDS.x, HOLE.at.z - LANDS.z), drop = HOLE.at.y - LANDS.y; expect(drop).toBeGreaterThan(40); expect(long / drop).toBeLessThan(3);
});
it('has the switch hall beside Hum Street and as high, clear of its floor', () => {
  const a = SWITCH.to(-14.5, 0, -56), b = SWITCH.to(14.5, 0, 34.4); expect(Math.max(a.x, b.x)).toBeLessThan(STREET_DOOR.x - 10); expect(Math.abs(a.y - STREET_DOOR.y)).toBeLessThan(5);
});
it('lays its panes on fronts of the New Tower that are as high, and all of them look at the roof', () => {
  for (let k = 0; k < TOWER.fronts; k++) expect(floorsOf((TOWER.first - k + 32) % 32), `${TOWER.first - k}`).toBeGreaterThanOrEqual(TOWER.storeys); const eye = PARAPET.to(0, 1.6, -8);
  for (const w of [1, TOWER.his, TOWER.wide]) { const p = Windows.at(TOWER.storeys - 1, w); expect((p.x - 120) * (eye.x - 120) + (p.z - 140) * (eye.z - 140), `window ${w}`).toBeGreaterThan(0); }
});
it('is shut until the missions before it play in the city', () => { if (!['m2', 'm3', 'm4'].every((m) => INSIDE.includes(m))) { expect(story.untried).toBe(true); expect(INSIDE).not.toContain(ID); } });
it('brings him home by umbrella when he follows nothing but the arrow, and never on foot', () => {
  /* (he looks for it after so many seconds, and turns so many degrees in one) */ for (const [looks, turns] of [[0.6, 140], [1.2, 110], [2, 140], [0.8, 70]] as const) {
    const at = HOLE.to(0, 0, 3.4), hero = { pos: { ...at, y: at.y + 2 }, vel: { x: 0, y: 0, z: 0 }, st: 'glide', grounded: false, umbrella: false, stamina: 100, fold() {} }, put: unknown[] = [], city = { hero, aboard: null, put: (m: unknown) => put.push(m) };
    const f = flight(city as never, () => Promise.resolve(), (work) => { work(); })() as Playing & { to: P & { sees?: true } }; let way = HOLE.out, is: unknown = 'on', t = 0;
    for (; is === 'on' && t < 40; t += 1 / 60) {
      const { pos, vel } = hero, to = f.to, want = Math.atan2(to.x - pos.x, to.z - pos.z), e = Math.atan2(Math.sin(want - way), Math.cos(want - way)); expect(to.sees, 'it is before his eyes').toBe(true); if (t > looks) way += Math.sign(e) * Math.min(Math.abs(e), (turns * Math.PI) / 180 / 60);
      const k = 1 - Math.exp(-2 / 60); vel.x += (Math.sin(way) * 11.5 - vel.x) * k; vel.z += (Math.cos(way) * 11.5 - vel.z) * k; pos.x += vel.x / 60; pos.y += vel.y / 60; pos.z += vel.z / 60; if (high(pos) && pos.x > 88) expect(pos.y, 'over the high roof').toBeGreaterThan(251); if (pos.y <= LANDS.y) { pos.y = LANDS.y; hero.grounded = true; hero.st = 'move'; }
      is = f.tick(1 / 60);
    }
    expect(put, `looks after ${looks} s`).toEqual([]); expect(is).toBe('done'); expect(t).toBeLessThan(26);
  }
});
