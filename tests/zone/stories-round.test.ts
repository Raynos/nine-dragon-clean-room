// He Never Used to Write, run with his own feet behind the postman: along the upper road, down the stair in the rock and back along the lower one. Whoever
// falls behind begins again from the last letterbox; whoever has kept up speaks to him, and is up on her mat afterwards.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Mmo } from '../../src/mmo/state';
import { along, ROUND, story as is } from '../../src/one/stories/coffin-row/he-never-used-to-write';
import { Haul } from '../../src/zone/haul';
import { type Base, Open } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const ID = 'he-never-used-to-write', { way } = ROUND;
/** floors under the whole way: a slab under each level leg, treads under each flight */
const boxes = way.slice(1).flatMap((w, i) => {
  const a = way[i].at, b = w.at, n = Math.abs(a.y - b.y) > 1 ? 14 : 1;
  return Array.from({ length: n }, (_, k) => { const [s, e] = [k / n, (k + 1) / n], x = [a.x + (b.x - a.x) * s, a.x + (b.x - a.x) * e], z = [a.z + (b.z - a.z) * s, a.z + (b.z - a.z) * e], top = n > 1 ? a.y + (b.y - a.y) * ((k + 1) / n) : Math.min(a.y, b.y); return { x: (x[0] + x[1]) / 2, y: top - 0.25, z: (z[0] + z[1]) / 2, hx: Math.abs(x[1] - x[0]) / 2 + (n > 1 ? 0.7 : 1.6), hy: 0.2, hz: Math.abs(z[1] - z[0]) / 2 + (n > 1 ? 0.05 : 1.6) }; });
});
boxes.push({ x: -87, y: 158.34, z: -84, hx: 3, hy: 0.2, hz: 8 });
async function begins(step: string | null) {
  const m = new Map<string, string>(), s: Shelf = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }, visit = new Visit(new City(s), s), { quests } = visit;
  for (const id of ['m2', 'm3', 'm4', 'm5', 'm6', 'm7']) quests.save.over.push({ id, how: 'done' } as never); if (step) { quests.save.on[ID] = step; quests.save.past[ID] = ['landing']; }
  const r = await ring({ level: 7, boxes, at: { x: -86.6, y: 158.6, z: -84.4 } }), { hero } = r, haul = new Haul(visit, quests.book.get('m3')!), talks: string[] = [], scenes: (string | null)[] = []; let says = 'tell', lost = 0;
  const game = { id: 'city', scene: new THREE.Scene(), hero, fight: r.fight, camera: new THREE.PerspectiveCamera(), extras: new Set(), light: {}, armed: true, line: null, cam: { yaw: 0, kick() {} }, talk: (id: string) => { talks.push(id); let n = 0; return { hands: 'none', tick: () => { if (id.endsWith('thumb')) quests.choose(ID, 'hui', says); return n++ ? 'done' : 'on'; }, stop() {} }; }, enter: (id: string | null) => void scenes.push(id), cue() {}, said: () => true, says: () => () => undefined, put: (to: { at: { x: number; y: number; z: number }; facing: number }) => { lost++; hero.teleport(to.at, to.facing); } } as unknown as Game;
  const base = { place: 'x', game, visit, fight: r.fight, input: {}, clock: visit.city.clock, mmo: new Mmo(), haul, ground: { name: 'Coffin Row' }, soon: () => visit.keep() } as unknown as Base; let run!: Run;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, is); await run.begin(); return { tick: (dt) => { run.tick(dt); o.offers(run.offers()); }, end: () => run.end() }; } }]);
  const tick = async (secs: number): Promise<void> => { for (let i = 0; i < secs * 60; i++) { zone.tick(1 / 60); r.tick(); for (const e of game.extras) e.tick?.(1 / 60); if (i % 20 === 0) await Promise.resolve(); } };
  /** he runs behind the postman, corner by corner */
  const runs = async (from = 0, until = way.length): Promise<void> => { for (let n = from; n < until; n++) for (let i = 0; i < 900; i++) { const { x, z } = way[n].at, dx = x - hero.pos.x, dz = z - hero.pos.z; if (Math.hypot(dx, dz) < 0.5 || quests.step(ID)?.id !== 'round') break; r.look.yaw = Math.atan2(dx, dz) + Math.PI; r.hand.move.y = 1; await tick(1 / 60); } r.hand.move.y = 0; };
  return { puts: () => lost, quests, hero, talks, scenes, tick, runs, zone, run: () => run, says: (v: string) => { says = v; } };
}
it('the round goes on without a jump, four boxes long, and he is slower than whoever runs', () => {
  expect(way.filter((w) => w.box)).toHaveLength(4); expect(ROUND.long).toBeGreaterThan(110); expect(ROUND.long).toBeLessThan(160); expect(ROUND.pace).toBeLessThan(6);
  let l = 0; for (const [i, w] of way.entries()) { if (i) l += Math.hypot(w.at.x - way[i - 1].at.x, w.at.y - way[i - 1].at.y, w.at.z - way[i - 1].at.z); expect(along(w.at)).toBeCloseTo(l, 0); }
});
it('whoever keeps up speaks to him at the fourth box, and then stands on her mat with him', async () => {
  const g = await begins('round'); await g.tick(0.5); expect(g.run().street).toBe(`${ID}/street-before`); expect(g.run().away).toBeLessThan(5); await g.runs(); expect(g.puts()).toBe(0); await g.tick(16); expect(g.scenes).toContain(`${ID}/round`); expect(g.talks[0]).toBe(`${ID}/thumb`); await g.tick(3);
  expect(g.talks[1]).toBe(`${ID}/tell`); expect(g.hero.pos.y).toBeGreaterThan(158); await g.tick(1); expect(g.quests.step(ID)?.id).toBe('boy'); expect(g.run().street).toBe(`${ID}/street-after`);
  // (her son is asked for after a later mission: until then neither the log nor the screen speaks of a step nobody can take)
  expect(g.run().log).toBeNull(); expect(g.quests.live().map((l) => l.quest.id)).not.toContain(ID); expect(g.quests.tracked()?.quest.id).not.toBe(ID); g.zone.end();
}, 60000);
it('whoever does not run after him begins again at the last box, and leaving gives the patrol its eyes back', async () => {
  const g = await begins('round'); await g.tick(0.5); await g.runs(0, 2); const at = { ...g.hero.pos }; await g.tick(9); expect(Math.abs(g.hero.pos.z - at.z)).toBeLessThan(4); expect(g.quests.step(ID)?.id).toBe('round');
  await g.runs(1); await g.tick(12); expect(g.talks[0]).toBe(`${ID}/thumb`); g.zone.end();
}, 60000);
it('she is not told: he goes up once more, and it is over', async () => {
  const g = await begins('hui'); g.says('write'); g.hero.teleport({ x: -86.1, y: 150.1, z: -86.2 }, 0); await g.tick(0.5); const u = g.zone.playing.use?.() as { word: string; press(): void } | null; expect(u?.word).toBe('Talk'); u!.press(); await g.tick(4);
  expect(g.quests.done(ID)).toBe(true); expect(g.scenes).toContain(`${ID}/writes`); expect(g.hero.pos.y).toBeGreaterThan(158); g.zone.end();
}, 60000);
