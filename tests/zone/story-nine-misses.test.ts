// Nine Misses, by its own feet and buttons on the real roofs: the shot into the post, the three roofs between two rifles, the old man's rifle, both answers; and what is there later.
import * as THREE from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Fight } from '../../src/combat/fight';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { BEHIND, HIS, POST, ROOF, ROUND } from '../../src/districts/kite-roofs/nine';
import { solidsOf } from '../../src/districts/kite-roofs/solid';
import { bodies } from '../../src/districts/kite-roofs/things';
import { HOUSES, STREET } from '../../src/districts/kite-roofs/where';
import { GridNav } from '../../src/foes/nav';
import { Carrier } from '../../src/kit/carry';
import { Mmo } from '../../src/mmo/state';
import { DATA, story as is } from '../../src/one/stories/kite-roofs/nine-misses';
import { GAMES } from '../../src/side/kinds';
import { Haul } from '../../src/zone/haul';
import { type Base, Open } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { Ring } from '../combat/ring';

vi.mock('../../src/zone/stories/gets-up', () => ({ GetsUp: class { tick() { return false; } stop() {} } }));
const ID = 'nine-misses', SHE = 'ngai', HE = 'ngais-teacher', over = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `m${i + 1}`, how: 'done' }));
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Solid => ({ tone: 'floor', x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
async function place(save: Record<string, unknown>, at: { x: number; y: number; z: number } = POST) {
  const m = new Map<string, string>(), s: Shelf = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }, visit = new Visit(new City(s), s), { quests } = visit; Object.assign(quests.save, save);
  const phys = await Physics.create(), spawn = { ...at, y: at.y + .05 }, solids = [box(166, 174, STREET - 1, STREET, -178, -98), box(174, 206, 394, 395, -178, -98), ...HOUSES.map((h) => box(h.x - h.hx, h.x + h.hx, 395, h.top, h.z - h.hz, h.z + h.hz)), ...solidsOf(), ...bodies()];
  const ground = new Place(phys, { solids, anchors: [], updrafts: [], labels: [], spawn }), hero = new Carrier(ground, spawn);
  const r = new Ring(new Fight({ level: 17, seed: 7, place: ground, hero, nav: new GridNav(phys, { min: { x: at.x - 9, y: at.y - 1, z: at.z - 9 }, max: { x: at.x + 9, y: at.y + 5, z: at.z + 9 } }) })), talks: string[] = [], cues: string[] = [], scenes: (string | null)[] = [];
  const game = { id: 'city', sound() {}, scene: new THREE.Scene(), hero, fight: r.fight, camera: new THREE.PerspectiveCamera(), extras: new Set(), light: {}, armed: true, line: null, cam: { yaw: 0, pitch: 0, kick() {} }, marks: {}, him: { group: new THREE.Group() }, hand: r.hand, enter: (id: string | null) => void scenes.push(id), cue: (n: string) => void cues.push(n), said: () => true,
    put: (p: { at: { x: number; y: number; z: number }; facing: number }) => hero.teleport({ ...p.at }, p.facing), talk: (id: string) => { talks.push(id); let n = 0; return { hands: 'none', tick: () => (++n > 5 ? 'done' : 'on'), stop() {} }; } } as unknown as Game;
  const base = { place: 'city', game, visit, fight: r.fight, input: { consume: () => false, letGo() {}, move: { x: 0, y: 0 } }, clock: visit.city.clock, mmo: new Mmo(), haul: new Haul(visit, quests.book.get('m3')!), ground: { name: 'The city' }, soon: () => visit.keep() } as unknown as Base; let run!: Run;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, is); await run.begin(); return { tick: (dt) => { run.tick(dt); o.offers(run.offers()); }, end: () => run.end() }; } }]);
  let time = 0; const tick = (): void => { time += 1 / 60; zone.tick(1 / 60); r.tick(); for (const e of game.extras) { e.tick?.(1 / 60); (e as { draw?(dt: number): void }).draw?.(1 / 60); } }, go = async (secs: number): Promise<void> => { for (let i = 0; i < secs * 60; i++) { tick(); if (i % 15 === 0) await new Promise((q) => { setTimeout(q, i % 60 ? 0 : 4); }); } };
  const till = async (yes: () => boolean, secs: number, what = ''): Promise<void> => { for (let i = 0; i < secs * 4 && !yes(); i++) await go(.25); expect(yes(), `${what}; he is at ${JSON.stringify(hero.pos)}`).toBe(true); }, offer = () => zone.playing.use?.() ?? null, word = (): string | null => offer()?.word ?? zone.playing.prompt?.text ?? null;
  const use = async (w: string): Promise<void> => { expect(word()).toBe(w); (offer() as { press(): void }).press(); await go(.3); };
  /** by the stick, straight there; false when he is put back on the way */
  const walks = async (x: number, z: number, secs = 6): Promise<boolean> => { let was = { ...hero.pos }; for (let i = 0; i < secs * 60; i++) { const dx = x - hero.pos.x, dz = z - hero.pos.z, d = Math.hypot(dx, dz); if (d < .25) break; r.hand.move.x = dx / d; r.hand.move.y = -dz / d; tick(); if (Math.hypot(hero.pos.x - was.x, hero.pos.z - was.z) > 1.5) { r.hand.move.x = r.hand.move.y = 0; return false; } was = { ...hero.pos }; } r.hand.move.x = r.hand.move.y = 0; tick(); return true; };
  await go(.3); return { quests, run, hero, go, till, use, word, talks, cues, scenes, game, visit, r, walks, tick, time: () => time };
}
const at = (step: string, past: readonly string[], answer?: string) => ({ over: over(17), on: { [ID]: step }, past: { [ID]: [...past] }, chose: answer ? { [`${ID}.rifle`]: answer } : {} });

it('begins with a shot into the post beside him, and the talk on the roof goes on into the crossing', async () => {
  const p = await place({ over: over(17) }), { quests, till, run, hero } = p; expect(run.cast.has(SHE)).toBe(false); expect(run.mark).toMatchObject({ id: ID, kind: 'giver' }); await p.use('Read the note'); expect(quests.step(ID)?.id).toBe('rings'); expect(p.scenes).toContain(`${ID}/post`);
  hero.teleport({ x: 178.4, y: ROOF + .05, z: -155.6 }, 0); await till(() => quests.step(ID)?.id === 'blanket', 8, 'she has told him'); expect(p.talks).toEqual([`${ID}/tank`]); expect(run.cast.has(SHE) && run.cast.has(HE)).toBe(true); run.end();
}, 120000);

/** from chimney to chimney, over the two planks */ const LEGS: readonly (readonly (readonly [number, number])[])[] = [
  [[180.6, -155.4], [182.2, -152.6], [185.6, -152.6], [186.1, -156.1]], [[186.1, -154.2], [190.9, -154.2], [191, -153.5]], [[191, -155.6], [192.9, -156.4], [196.1, -156.4], [195.9, -153.6], [197.3, -153.75]], [[199.1, -153.9], [199.3, -156.6], [198.4, -158.6], [198.6, -160.5]],
];
it('is crossed from chimney to chimney, always when she has shot; and hits whoever stands in the open', async () => {
  const p = await place(at('blanket', ['rings', 'tank']), BEHIND), { quests, till, hero, r } = p; await p.go(.5);
  // (in the open, still: hit within two shots, and back where he was covered)
  await p.walks(180.6, -155.4); await p.walks(182.2, -152.6); const hp = r.fight.fighter.hp; await till(() => r.fight.fighter.hp < hp, 9, 'he is hit'); await p.go(.1); expect(Math.hypot(hero.pos.x - BEHIND.x, hero.pos.z - BEHIND.z)).toBeLessThan(1.5);
  const calm = (): boolean => run.cast.get(HE).bears === 'shows', { run } = p; for (const [i, leg] of LEGS.entries()) { await till(() => !calm(), 6); await till(calm, 16, `leg ${i + 1}: she shoots`); for (const [x, z] of leg) { if (quests.step(ID)?.id !== 'blanket') break; expect(await p.walks(x, z), `leg ${i + 1}: on to ${x}, ${z}`).toBe(true); expect(hero.pos.y).toBeGreaterThan(ROOF - .5); } }
  await till(() => quests.step(ID)?.id === 'teacher', 6, 'he is round the blanket'); expect(p.cues.filter((c) => c === 'her-shot-lands')).toHaveLength(1); run.end();
}, 120000);

it('down in the lane nobody can hit him, and up there it begins again', async () => {
  const p = await place(at('blanket', ['rings', 'tank']), BEHIND), { hero, r, run } = p; await p.go(1); hero.teleport({ x: 184, y: 395.1, z: -154 }, 0); const { hp } = r.fight.fighter; await p.go(14); expect(r.fight.fighter.hp).toBe(hp); expect(run.mark!.at.y).toBeLessThan(ROOF + 1); hero.teleport({ ...BEHIND, y: ROOF + .05 }, 0); await p.go(1); expect(p.quests.step(ID)?.id).toBe('blanket'); run.end();
}, 120000);

it.each(['break', 'keep'])('behind the blanket: %s', async (answer) => {
  const p = await place(at('teacher', ['rings', 'tank', 'blanket']), { ...ROUND, y: ROOF }), { quests, till, run, cues } = p; await p.go(.5); await p.use('Take his rifle'); await till(() => p.talks.includes(`${ID}/blanket`), 6, 'the talk'); quests.choose(ID, 'rifle', answer);
  if (answer === 'break') { await till(() => cues.includes('takes-the-bolt-out'), 8, 'hold that end'); expect(p.word()).toBe('Hold the barrel'); run.offers().find((o) => o.word === 'Hold the barrel')!.press(); await till(() => quests.done(ID), 6, 'the bolt is down'); await till(() => cues.includes('looks-without-it'), 4, 'she looks'); }
  else { await till(() => quests.done(ID), 8, 'she keeps it'); await till(() => cues.includes('straps-it-on'), 4, 'a window'); }
  await till(() => !run.cast.has(SHE), 16, 'she has gone'); expect(run.cast.has(HE)).toBe(true); run.end();
}, 120000);

it('a week later: an orange in each hand, or a bullet on the sill', async () => {
  const late = (answer: string) => ({ over: [...over(18), { id: ID, how: 'done' }], chose: { [`${ID}.rifle`]: answer } }), a = await place(late('break'), { x: 171.6, y: STREET, z: -144 }); await a.till(() => a.cues.includes('passing-by'), 5, 'she speaks'); expect(a.run.cast.has(SHE)).toBe(true); a.run.end();
  const b = await place(late('keep'), { x: 178.6, y: ROOF, z: -156.6 }); await b.go(1); expect(b.scenes).toContain(`${ID}/week-later`); expect(b.run.cast.has(SHE)).toBe(false); b.run.end();
}, 60000);
it('too late: a rifle and nine cases, and nobody', async () => { const p = await place({ over: over(19) }, HIS); await p.go(2); expect(p.quests.late(ID)).toBe(true); expect(p.run.cast.has(SHE) || p.run.cast.has(HE)).toBe(false); expect(p.word()).toBe(null); p.run.end(); }, 60000);
it('stands where the rules let it', () => { const part = GAMES['between-two-rifles']!.parts[0]!, far = [DATA.start, ...DATA.cover.map(([x, z]) => [x, z] as const), DATA.to].map(([x, z], i, all) => (i ? Math.hypot(x - all[i - 1]![0], z - all[i - 1]![1]) : 0)); expect(part).toMatchObject({ every: 4, wipes: 3 }); expect(Math.max(...far)).toBeLessThan(12); });
