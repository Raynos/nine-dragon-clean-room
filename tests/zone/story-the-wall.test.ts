// The Wall, its first part: from the yard to the roof, every wire that goes to a window, the one that doesn't, the ledge, and the voice behind the bricks.
import { Scene } from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game, Playing } from '../../pages/one/types';
import { AERIALS, FACE, GAP, LEDGE, ROOF, TURN, UP, endSolids, gable } from '../../src/districts/riverside/end-wall';
import { story } from '../../src/one/stories/riverside/the-wall';
import { Mmo } from '../../src/mmo/state';
import { anchorOf } from '../../src/zone/hooks';
import { Haul } from '../../src/zone/haul';
import { Open, type Base } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { ring } from '../combat/ring';

const ID = 'the-wall', shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
async function open(s: Shelf, over: readonly string[] = [], level = 7) {
  const visit = new Visit(new City(s), s), { quests } = visit; for (const id of over) if (!quests.done(id)) quests.save.over.push({ id, how: 'done' });
  const r = await ring({ level: 8 }), haul = new Haul(visit, quests.book.get('m3')!), heard: string[] = [], eyes: Vec[] = []; let held = false; haul.free = true; visit.earner.person.level = level; quests.rises(level); haul.joins(r.fight);
  const talk = (id: string): Playing => { let n = 0; return { hands: 'none', tick: () => (++n > 5 ? 'done' : 'on'), stop() { heard.push(id); } }; };
  const game = { scene: new Scene(), hero: r.hero, fight: r.fight, camera: { aspect: 1.6, position: { x: 0, y: 0, z: 0 } }, cam: { yaw: 0 }, extras: new Set(), light: {}, armed: true, line: null, talk, enter() {}, cue() {}, said: () => true, put(m: { at: object }) { Object.assign(r.hero.pos, m.at); }, sound() {}, hand: { isHeld: () => held } } as unknown as Game;
  const base = { place: 'x', game, visit, fight: r.fight, input: { move: { x: 0, y: 0 } }, clock: visit.city.clock, mmo: new Mmo(), haul, ground: { name: 'Somewhere' }, soon: () => visit.keep() } as unknown as Base; let run!: Run;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, story); await run.begin(); return { tick(dt) { run.tick(dt); o.offers(run.offers()); }, end: () => run.end() }; } }]);
  let at: Vec = { ...r.hero.pos }; const go = (secs: number): void => { for (let i = 0; i < secs * 60; i++) { Object.assign(r.hero.pos, at); zone.tick(1 / 60); const seen = zone.playing.lens?.(1 / 60); if (seen) eyes.push(seen.eye); } }, stands = (p: Vec): void => { at = { ...p }; go(0.3); };
  return { hero: r.hero, quests, heard, eyes, run, go, stands, coins: () => visit.earner.person.coins, says: () => zone.playing.prompt?.text ?? null, hold: () => { held = true; go(1.3); held = false; go(0.2); }, step: () => quests.step(ID)?.id ?? null, end() { visit.keep(); zone.end(); } };
}
const YARD = gable(7.35, 5, 64), HERE = gable(GAP.u + 0.4, 0.9, LEDGE), wireAt = (i: number): Vec => { const { over, at } = AERIALS[i]!, d = Math.hypot(over.x - at.x, over.z - at.z); return { x: over.x - ((over.x - at.x) / d) * 0.7, y: ROOF, z: over.z - ((over.z - at.z) / d) * 0.7 }; };

it('is nobody\'s before level 7', async () => { const one = await open(shelf(), [], 6); one.stands(YARD); expect(one.run.mark).toBe(null); expect(one.step()).toBe(null); one.end(); }, 60000);
it('goes from the yard over the roof to the voice, is paid there, and then rests', async () => {
  const s = shelf(), one = await open(s), was = one.coins(); one.stands(gable(7.35, 30, 64)); expect(one.run.mark).toMatchObject({ id: ID, kind: 'giver', at: YARD }); expect(one.step()).toBe(null);
  one.stands(YARD); expect(one.step()).toBe('wire'); expect(one.run.log?.lines[0]?.text).toContain('wire'); expect(one.run.offers()).toContainEqual(expect.objectContaining({ by: 'grapple', word: 'Hook' }));
  // up there nothing says which of them it is, and one that goes to a window costs only the walk
  one.stands(gable(6.6, -1.4, ROOF)); expect(one.run.to).toBe(null); for (const i of [1, 2, 3, 4]) { one.stands(wireAt(i)); expect(one.says(), `wire ${i}`).toBe('Listen at it'); one.hold(); expect(one.run.to).toBe(null); }
  one.stands(wireAt(0)); expect(one.says()).toBe('Listen at it'); one.hold(); one.go(1); expect(one.step()).toBe('wire'); expect(one.run.to!.y).toBe(ROOF);
  one.stands(gable(4.6, 0.6, LEDGE)); expect(one.step()).toBe('wire'); expect(one.run.to!.y).toBe(LEDGE); one.stands(HERE); one.go(1); expect(one.heard).toEqual([`${ID}/bricks`]);
  // (the lens hangs in the free air before the wall, and never in it)
  expect(one.eyes.length).toBeGreaterThan(3); const z = gable(0, 0.6, 0).z; expect(one.eyes.every((e) => e.z > z - 0.6)).toBe(true);
  expect(one.step()).toBe('ming'); expect(one.coins()).toBeGreaterThan(was); expect(one.run.log).toBe(null); expect(one.run.mark).toBe(null); one.end();
  const two = await open(s); two.stands(HERE); two.go(1); expect(two.heard).toEqual([]); expect(two.step()).toBe('ming'); expect(two.run.log).toBe(null); two.end();
}, 60000);
it('whoever climbs down to the bricks by himself has followed the wire as well', async () => { const one = await open(shelf()); one.stands(gable(3, -2, ROOF)); expect(one.step()).toBe('wire'); one.stands(HERE); one.go(1); expect(one.heard).toEqual([`${ID}/bricks`]); expect(one.step()).toBe('ming'); one.end(); }, 60000);
it('under the iron he turns to it by himself, so that his line takes it whichever way he came', async () => {
  const one = await open(shelf()), { hero } = one, off = (): number => Math.abs(Math.atan2(Math.sin(Math.atan2(UP.at[0] - hero.pos.x, UP.at[2] - hero.pos.z) - hero.facing), Math.cos(Math.atan2(UP.at[0] - hero.pos.x, UP.at[2] - hero.pos.z) - hero.facing)));
  for (const from of [0, 1.6, -1.6]) { hero.facing = from; hero.vel.x = hero.vel.z = 0; one.stands(YARD); one.go(0.6); expect(off(), `from ${from}`).toBeLessThan(0.6); } one.end();
}, 60000);
it('the iron lands him on the roof, his line reaches it from the yard, and from the edge he comes down into the cage and not past it', () => {
  const { x, y, z, land } = anchorOf(UP, 'riverside'), far = Math.hypot(x - YARD.x, y - YARD.y - 1.5, z - YARD.z); expect(far).toBeGreaterThan(5); expect(far).toBeLessThan(14.2); expect(land.y).toBe(ROOF); expect(land.z).toBeLessThan(gable(7.35, -0.3, 0).z);
  // solid under him all the way from the cage to the bricks, and no gap he could step into
  const on = endSolids(), top = (u: number, v: number): number => { const p = gable(u, v, 0); return Math.max(0, ...on.filter((b) => !b.edge && b.y < LEDGE).filter((b) => { const a = 2 * Math.atan2(b.rot?.y ?? 0, b.rot?.w ?? 1), dx = p.x - b.x, dz = p.z - b.z; return Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) <= b.hx + 1e-6 && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) <= b.hz + 1e-6; }).map((b) => b.y + b.hy)); };
  for (let u = -2.9; u < 6.5; u += 0.1) for (const v of u > 3.1 ? [-0.4, 0.2, 0.9, 1.4] : [0.6, 0.95, 1.35]) expect(top(u, v), `${u.toFixed(1)}, ${v}`).toBeCloseTo(LEDGE);
});
const place = async (): Promise<Place> => {
  const a = TURN * Math.PI / 360, wall = (u0: number, u1: number, y0: number, y1: number, v0: number, v1: number): Solid => ({ tone: 'wall', ...gable((u0 + u1) / 2, (v0 + v1) / 2, (y0 + y1) / 2), hx: (u1 - u0) / 2, hy: (y1 - y0) / 2, hz: (v1 - v0) / 2, rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } });
  // (the house with its roof, set back behind the cage; and the yard)
  return new Place(await Physics.create(), { solids: [wall(-6, 3.02, 64, ROOF, -9, FACE), wall(3.02, 6.7, 64, ROOF, -9, -0.49), wall(-20, 20, 63, 64, -20, 20), ...endSolids().map((b): Solid => ({ tone: 'wall', ...b }))], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 0 } });
}, ALONG = TURN * Math.PI / 180, O = gable(0, 0, 0), own = (h: Climber): { u: number; v: number } => { const x = h.pos.x - O.x, z = h.pos.z - O.z; return { u: x * Math.cos(ALONG) - z * Math.sin(ALONG), v: x * Math.sin(ALONG) + z * Math.cos(ALONG) }; };
/** the hero as he is in the city, where nothing unseen holds him (`roams`): only the bars one sees */
const stands = async (u: number, v: number, y: number): Promise<{ h: Climber; goes(way: number, secs: number, slow?: number): void; letsGo(): void }> => {
  const at = await place(), h = new Climber(at, gable(u, v, y + 0.05), 0), pad = new CodePad(); h.roams = true;
  return { h, goes(way, secs, slow = 1) { const look = { yaw: way + Math.PI, pitch: 0 }; for (let n = 0; n < secs / M.tick; n++) { pad.now += M.tick; pad.world(Math.sin(way) * slow, Math.cos(way) * slow, look); h.tick(pad, look); at.phys.step(); } }, letsGo() { pad.press('dodge'); for (let n = 0; n < 1.2 / M.tick; n++) { pad.now += M.tick; pad.world(0, 0, { yaw: 0, pitch: 0 }); if (n === 5) pad.release('dodge'); h.tick(pad, { yaw: 0, pitch: 0 }); at.phys.step(); } } };
};
const says = (what: string, h: Climber): string => { const { u, v } = own(h); return `${what}: ${h.st}, y ${h.pos.y.toFixed(2)} at u ${u.toFixed(1)}, v ${v.toFixed(1)}`; };
it('whoever walks or runs off the roof over the balcony comes down in its cage, and not in the yard', async () => {
  const bad: string[] = [], FROM = -3.2; /* (before the box on the roof, or he goes round it and leaves the roof somewhere else) */
  for (const u of [3.4, 4.2, 5, 5.6, 6]) for (const slant of [-0.35, 0, 0.35]) for (const slow of [1, 0.4]) {
    const off = u + Math.tan(slant) * (0.5 - FROM); if (off < 3.3 || off > 6.3) continue; /* (past the balcony's ends the roof ends over the ledge, or over the yard) */
    const { h, goes, letsGo } = await stands(u, FROM, ROOF); goes(ALONG + slant, 4, slow); if (h.st === 'hang' && h.pos.y < ROOF - 0.5) letsGo(); /* (he catches the bars from inside, and is told how to let go) */
    if (h.pos.y > ROOF - 0.1) continue; /* (at a walk he may stop at the roof's edge, or hang from it and climb up again) */
    if (Math.abs(h.pos.y - LEDGE) > 0.35 && Math.abs(h.pos.y - 76.4) > 0.1) bad.push(says(`from u ${u}, ${slant}, ${slow}`, h)); /* (76.4: the sheet of tin over half the cage; beside it is the way down) */
  }
  expect(bad).toEqual([]);
}, 60000);
it('in the cage and on the ledge the bars and the rail hold him, as they are drawn', async () => {
  const bad: string[] = []; for (const [u, v] of [[-2.5, 1], [0, 1], [2, 1], [3.6, 0.9], [4.8, 0.9], [6, 1]] as const) for (const turn of [-0.8, 0, 0.8]) { const { h, goes } = await stands(u, v, LEDGE); goes(ALONG + turn, 2.5); if (h.pos.y < LEDGE - 0.3) bad.push(says(`from ${u}, ${turn}`, h)); }
  expect(bad).toEqual([]);
}, 60000);
