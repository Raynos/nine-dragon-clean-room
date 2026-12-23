// What a Hat Is For, by its own feet and buttons on the street's real bodies: the talk, the third knock, the run over the roofs, both answers; and what is there later.
import * as THREE from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Fight } from '../../src/combat/fight';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { PLANKS, ROOM, TENTH, ground as street, solids as solids_, spot } from '../../src/districts/hatless-street/where';
import { GridNav } from '../../src/foes/nav';
import { Carrier } from '../../src/kit/carry';
import { Mmo } from '../../src/mmo/state';
import { RUNS, story as is, under } from '../../src/one/stories/hatless-street/what-a-hat-is-for';
import { Haul } from '../../src/zone/haul';
import { type Base, Open } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { Ring } from '../combat/ring';

const on = (s: number, t: number, up = street(s)): { x: number; y: number; z: number } => { const [x, y, z] = spot(s, t, up); return { x, y, z }; }, HERS = on(TENTH.s - .4, -.4);
vi.mock('../../src/zone/stories/gets-up', () => ({ GetsUp: class { tick() { return false; } stop() {} } }));
const ID = 'what-a-hat-is-for', SHE = 'step-woman', HE = 'tak', over = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `m${i + 1}`, how: 'done' }));
async function place(save: Record<string, unknown>, at: { x: number; y: number; z: number } = HERS) {
  const m = new Map<string, string>(), s: Shelf = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }, visit = new Visit(new City(s), s), { quests } = visit; Object.assign(quests.save, save);
  const phys = await Physics.create(), spawn = { ...at, y: at.y + .05 }, solids = solids_();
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
  await go(.3); return { quests, run, hero, go, till, use, word, talks, cues, scenes, game, visit, r, walks, tick, zone, time: () => time };
}

const at = (step: string | null, past: readonly string[], answer?: string) => ({ over: over(18), on: { m19: 'streets', ...(step && { [ID]: step }) }, past: { [ID]: [...past] }, chose: answer ? { [`${ID}.tak`]: answer } : {} }), done = (n: number, answer: string) => ({ over: [...over(n), { id: ID, how: 'done' }], chose: { [`${ID}.tak`]: answer } });

it('she takes the hat down, and sends him into the tenth', async () => {
  const p = await place(at(null, [])), { quests, till, run } = p; expect(run.cast.has(SHE)).toBe(true); expect(run.mark).toMatchObject({ id: ID, kind: 'giver' }); await p.use('Talk'); await till(() => quests.step(ID)?.id === 'dark', 6, 'she has told him'); expect(p.talks).toEqual([`${ID}/step`]); run.end();
}, 120000);

it('in the dark: whoever answers the third knock is after him, and not whoever answers a tap', async () => {
  const p = await place(at('dark', ['step']), on(TENTH.s + .1, -4.7, ROOM.up)), { quests, till, cues } = p; await p.go(.3); await p.use('Sit down'); await p.go(4); (p.zone.playing.use?.() as { press(): void }).press(); await p.go(1); expect(quests.step(ID)?.id).toBe('dark');
  await till(() => cues.includes('third-knock'), 30, 'three knocks'); (p.zone.playing.use?.() as { press(): void }).press(); await till(() => quests.step(ID)?.id === 'chase', 6, 'he answers'); p.run.end();
}, 120000);

it('over the roofs: he is caught where he turns back for the pan', async () => {
  const p = await place(at('chase', ['step', 'dark']), on(ROOM.chair.s, ROOM.chair.t, ROOM.up)), { quests, hero, run } = p; await p.go(.2);
  const way = [[TENTH.s, -4], [TENTH.s, -1.4], [44, -1.7], ...RUNS] as const; let highest = 0;
  for (const [s, t] of way) { if (quests.step(ID)?.id !== 'chase') break; const q = on(s, t); expect((await p.walks(q.x, q.z, 5)) || quests.step(ID)?.id === 'tak', `on to ${s}, ${t}: he is at ${JSON.stringify(hero.pos)}`).toBe(true); if (quests.step(ID)?.id === 'chase' && s < 40) expect(hero.pos.y - 180, `at ${s}, ${t}`).toBeGreaterThan(under(s, t) - .6); highest = Math.max(highest, hero.pos.y); }
  await p.till(() => quests.step(ID)?.id === 'tak', 3, 'he has him'); expect(highest).toBeGreaterThan(188); expect(p.run.cast.has(HE)).toBe(true); run.end();
}, 120000);
it('nobody catches him from the street below', async () => {
  const p = await place(at('chase', ['step', 'dark']), on(PLANKS.s, 0)), { quests, hero } = p; hero.teleport(on(37, 2), 0); await p.go(.5); hero.teleport(on(PLANKS.s + 1, 0), 0); await p.go(12); expect(quests.step(ID)?.id).toBe('chase'); p.run.end();
}, 120000);

const hero_ = (p: { hero: { pos: unknown }; run: Run }): string => JSON.stringify([p.hero.pos, p.run.cast.has(HE) && p.run.cast.get(HE).pos, p.run.offers().map((o) => o.word)]);
it.each(['take', 'keep'])('on the ridge: %s', async (answer) => {
  const p = await place(at('tak', ['step', 'dark', 'chase']), on(23, -3.8, under(23, -3.8))), { quests, till, run, cues } = p; await p.go(.5); expect(p.word(), hero_(p)).toBe('Talk'); await p.use('Talk'); await till(() => p.talks.includes(`${ID}/sack`), 6, 'the talk'); quests.choose(ID, 'tak', answer);
  if (answer === 'take') { await till(() => p.talks.includes(`${ID}/soup`), 12, 'down there'); await till(() => quests.done(ID), 8, 'it was good soup'); await till(() => cues.includes('knocks-at-the-first'), 25, 'who is it'); }
  else { await till(() => quests.done(ID), 8, 'he keeps it'); await p.go(14); p.hero.teleport(HERS, 0); await till(() => cues.includes('ten-minutes-later'), 8, 'she has no blankets'); expect(run.cast.has(HE)).toBe(false); }
  run.end();
}, 120000);

it('what becomes of the street', async () => {
  const a = await place(done(20, 'take'), on(26.5, .6)); await a.till(() => a.cues.includes('passing-by'), 5, 'he mends a step'); a.run.end();
  const b = await place(done(19, 'keep'), on(19, 0)); await b.till(() => b.cues.includes('storm-breaks'), 6, 'he brings it all back'); b.run.end();
  const c = await place(done(20, 'keep'), on(14.5, 1)); await c.till(() => c.cues.includes('passing-by'), 6, 'kettles'); c.run.end();
}, 120000);
it('too late: hats, blankets, and nobody', async () => { const p = await place({ over: over(19), past: { m19: ['valves'] } }); await p.go(1); expect(p.quests.late(ID)).toBe(true); expect(p.run.cast.has(SHE) || p.run.cast.has(HE)).toBe(false); expect(p.word()).toBe(null); p.run.end(); }, 60000);
