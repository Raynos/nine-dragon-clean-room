// Their Windows in the city, as far as numbers can say: its steps are done in their order, by day and by night, and where it stands there is floor. How it plays is for the
// walk by keys (tools/walks/their-windows.mjs).
import { expect, it } from 'vitest';
import type { Playing } from '../../pages/one/types';
import { INSIDE } from '../../pages/one/missions';
import { M16 } from '../../src/one/m16/beats';
import { DECK, HERS, HIGH, HIS, LIFT, LOW, MARKS, ONTO, onwards, toHer, UNDER, UNDER_HIGH, upTo } from '../../src/one/m16/ridge';
import { hooks } from '../../src/districts/kite-roofs/hooks';
import { DOOR, MARKS as LEDGE } from '../../src/one/m16/ledge';
import { finishes, irons, parts, story } from '../../src/one/stories/city/their-windows';
import { story as book } from '../../src/zone/book';
import { CARDS } from '../../src/zone/city/district';
import { Beats } from '../../src/zone/stories/beats';
import type { Tools } from '../../src/zone/stories/story';
import { City, Visit } from '../../src/zone/visit';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { ridgeRims, ridgeSolids, SPAN } from '../../src/districts/kite-roofs/ridge';
import { rimsOf, solidsOf } from '../../src/districts/kite-roofs/solid';
import { bodies } from '../../src/districts/kite-roofs/things';
import { ENGINE, HOUSES } from '../../src/districts/kite-roofs/where';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { anchorOf } from '../../src/zone/hooks';

const gap = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const ID = 'm16', tools = (visit: Visit): Tools => ({ o: { visit, game: {} }, scene() {} }) as unknown as Tools;
const within = (id: string, p: { x: number; y: number; z: number }): boolean => { const { min: a, max: b } = CARDS.find((c) => c.id === id)!.box; return p.x >= a.x && p.x <= b.x && p.y >= a.y && p.y <= b.y && p.z >= a.z && p.z <= b.z; };
const begun = (): Visit => { const visit = new Visit(new City(null), null), { quests } = visit; for (let i = 1; i < 16; i++) quests.save.over.push({ id: `m${i}`, how: 'done' }); expect(quests.start(ID)).toBe(true); return visit; };

it('played by day and by night every step is done in its turn, and the quest is over', () => {
  const visit = begun(), { quests } = visit, t = tools(visit), steps = book().get(ID)!.steps.map((s) => s.id), done: string[] = [], day = parts(t, {} as never, false), night = parts(t, {} as never, true); expect([...day, ...night].map((p) => p.id)).toEqual(M16.map((b) => b.id));
  for (const all of [day, night]) { const b = new Beats(all.map((p) => ({ ...p, start: () => ({ tick: () => 'done', stop() {} }) as unknown as Playing })), { done: (s) => { expect(quests.step(ID)!.id).toBe(s); expect(quests.came(ID, s), s).toBe(true); done.push(s); } }); let is = 'on'; for (let i = 0; i < 99 && is === 'on'; i++) is = b.playing.tick(1 / 60); expect(is).toBe('done'); }
  expect(done).toEqual(steps); expect(quests.done(ID)).toBe(true);
});
it('under the iron the arrow points up, and the screen says Hook, before the shop beside it; on the roof no more', () => {
  const roof = MARKS.start!.at, [iron] = irons(UNDER); expect(iron).toMatchObject({ by: 'grapple', word: 'Hook', first: true }); expect(upTo(UNDER, roof)).toBe(ONTO); /* (past where the iron sets him down, so that nothing calls him back over the edge) */ expect(ONTO.x - 175.9).toBeGreaterThan(2); expect(upTo({ ...UNDER, z: UNDER.z + iron!.reach! + 0.1 }, roof)).toBe(UNDER); expect(irons(roof).every((i) => gap(i.at, roof) > i.reach!)).toBe(true); expect(irons(HERS)).toEqual([]);
});
it('on the last low roof too: under the high iron the arrow stands on the roof over it, and the word is there', () => {
  const at = { x: 199, y: 404.2, z: -150.6 }, [iron] = irons(at), up = onwards(at); expect(iron).toMatchObject({ by: 'grapple', word: 'Hook' }); expect(gap(iron!.at, at)).toBeLessThan(iron!.reach!); expect(toHer(at)).toEqual(up); expect(up.y).toBe(HIGH); expect(hooks.some((h) => h.floor === HIGH && Math.hypot(h.at[0] - up.x, h.at[2] - up.z) < 1.5)).toBe(true); expect(gap(at, up)).toBeLessThan(6.5); expect(onwards({ ...at, z: at.z - 3 })).toEqual(at);
});
it('the high iron sets him down before the footbridge, and whoever follows the arrow from there is up it and beside her', async () => {
  const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number): Solid => ({ tone: 'floor', x, y, z, hx, hy, hz }), place = new Place(await Physics.create(), { solids: [...HOUSES.map((h) => box(h.x, h.top - 0.5, h.z, h.hx, 0.5, h.hz)), box(ENGINE.x, ENGINE.top - 0.5, ENGINE.z, ENGINE.hx, 0.5, ENGINE.hz), /* (the slab between the engine's legs, 1.1 m up and turned as it is drawn: a board leads on to it, and he never leaps) */ { ...box(ENGINE.x + 0.05, DECK - 0.55, ENGINE.z, 4.5, 0.55, 4.5), rot: { x: 0, y: Math.sin(239.308 * Math.PI / 360), z: 0, w: Math.cos(239.308 * Math.PI / 360) } }, ...solidsOf(), ...bodies(), ...rimsOf(), ...ridgeSolids(), ...ridgeRims()], anchors: [], updrafts: [], labels: [], spawn: { ...UNDER_HIGH } }); place.phys.step(); place.phys.refreshQueries();
  const look = { yaw: 0, pitch: 0 }, iron = anchorOf(hooks.find((h) => h.id === 'e3')!, 'kite-roofs'), step = (h: Climber, pad: CodePad): void => { pad.now += M.tick; h.tick(pad, look); place.phys.step(); }, wrong: string[] = [], /* (as in the free city: nothing unseen holds him) */ roaming = (h: Climber): Climber => { h.roams = true; return h; };
  /* (the arrow turns four times a second, and the checker's player dashes at a point that is far off) */ const up = (h: Climber, what: string, dash: boolean): void => {
    const pad = new CodePad(); let t = 0, n = 0, to = toHer(h.pos); for (; t < 20 && gap(h.pos, HIS) > 1.9; t += M.tick, n++) { if (n % 15 === 0) { to = toHer(h.pos); if (h.pos.y > HIGH - 0.5 && !(to as { sees?: true }).sees) wrong.push(`${what}: asked for a way at ${JSON.stringify(h.pos)}`); } const d = Math.hypot(to.x - h.pos.x, to.z - h.pos.z); if (d < 0.4) pad.world(0, 0, look); else pad.world((to.x - h.pos.x) / d, (to.z - h.pos.z) / d, look); if (dash && d > 12 && n % 60 === 20) pad.press('dodge'); else if (n % 60 === 26) pad.release('dodge'); step(h, pad); }
    if (gap(h.pos, HIS) > 1.9) wrong.push(`${what}${dash ? ', with a dash' : ''}: ${JSON.stringify(h.pos)}`); };
  for (const [x, z] of [[0, 0], [-0.8, 0.4], [0.9, 0.3], [0.5, -0.4]] as const) { const h = roaming(new Climber(place, { x: UNDER_HIGH.x + x, y: LOW + 0.1, z: UNDER_HIGH.z + z }, 0)), pad = new CodePad(); for (let i = 0; i < 12; i++) step(h, pad); h.hookTo(iron); for (let i = 0; i < 120; i++) step(h, pad); if (Math.hypot(h.pos.x - iron.land.x, h.pos.y - iron.land.y, h.pos.z - iron.land.z) > 0.6) wrong.push(`the iron from ${x}, ${z}: ${JSON.stringify(h.pos)}`); if (!(Math.cos(h.facing - iron.faces!) > 0.95)) wrong.push(`looks ${h.facing}`); if (Math.hypot(h.vel.x, h.vel.z) > 0.1) wrong.push(`he runs on: ${JSON.stringify(h.vel)}`); up(h, `after the iron from ${x}, ${z}`, x < 0 || z < 0); }
  /* (and from all round there, the place he was set down at before among them) */ for (const [x, z] of [[199, -148.6], [199.3, -148.2], [199.8, -149], [198.7, -148.2], [198.2, -147.6], [197.6, -147.2], [197.1, -147.6], [196.9, -148.4], [201, -146], [198.9, -146.5]] as const) for (const dash of [false, true]) up(roaming(new Climber(place, { x, y: HIGH + 0.1, z }, 0)), `${x}, ${z}`, dash);
  expect(wrong).toEqual([]);
}, 60_000);
it('at nine the arrow leads him from anywhere under the iron, up it, over the roofs and the footbridge, and only on the deck to her side', () => {
  for (const p of [{ x: 177, y: 395, z: -169 }, { x: 171.9, y: 392.3, z: -107.7 }, { x: -175, y: 362.6, z: -154 }, { x: -170, y: 430, z: -150 }]) expect(toHer(p), JSON.stringify(p)).toBe(UNDER);
  expect(toHer(UNDER)).toBe(ONTO); let p: { x: number; y: number; z: number } = { ...MARKS.start!.at }; const way = [p]; for (let i = 0; i < 12 && p !== HIS; i++) { const next = toHer(p); /* (under the iron of the high roof: the hook takes him up) */ p = next; way.push(p); }
  expect(p, JSON.stringify(way)).toBe(HIS); expect(way.length).toBeGreaterThan(4); for (let i = 1; i < way.length; i++) expect(way[i]!.y, JSON.stringify(way)).toBeGreaterThanOrEqual(way[i - 1]!.y - 0.1); expect([LOW, HIGH, DECK].every((y) => way.some((q) => Math.abs(q.y - y) < 0.3))).toBe(true);
});
it('whoever comes in at its end has it done all the same', () => { const { quests } = begun(); finishes(quests); expect(quests.done(ID)).toBe(true); });
it('begins on the Kite Roofs and goes on at the steel door', () => { for (const [name, p] of Object.entries({ hers: HERS, his: HIS, lift: LIFT, start: MARKS.start!.at, ridge: MARKS.ridge!.at, end: MARKS.end!.at })) expect(within('kite-roofs', p), name).toBe(true); for (const [name, m] of Object.entries(LEDGE)) expect(within('steel-door', DOOR.to(m!.at.x, m!.at.y, m!.at.z)), name).toBe(true); for (const p of Object.values(story.places)) expect(within('kite-roofs', p) || within('steel-door', p)).toBe(true); });
it('is shut until the missions before it play in the city', () => { const before = Array.from({ length: 14 }, (_, i) => `m${i + 2}`); if (!before.every((m) => INSIDE.includes(m))) { expect(story.untried).toBe(true); expect(INSIDE).not.toContain(ID); } });
