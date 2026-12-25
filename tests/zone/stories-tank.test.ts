// The Man in the Tank with his own legs: he lifts the lid, jumps in over the rim, is slow in the water, takes the shoe, and three guards drop in after him.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { card } from '../../src/districts/kitchen-line/card';
import { TOPS } from '../../src/districts/kitchen-line/plan';
import { Mmo } from '../../src/mmo/state';
import { story as is } from '../../src/one/stories/kitchen-line/the-man-in-the-tank';
import { Haul } from '../../src/zone/haul';
import { type Base, Open } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const ID = 'the-man-in-the-tank', C = card.spots['gate-roof']!.at, TOP = TOPS.low + 0.02;
it('lifts the lid, wades in, and has the shoe when three guards have been beaten', async () => {
  const m = new Map<string, string>(), s: Shelf = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }, visit = new Visit(new City(s), s), { quests } = visit;
  quests.save.on[ID] = 'tank'; quests.save.past[ID] = ['kettle'];
  const r = await ring({ level: 3, boxes: [{ x: C.x, y: TOP - 0.5, z: C.z, hx: 9, hy: 0.5, hz: 9 }], at: { x: C.x, y: TOP + 0.05, z: C.z + 3.4 } }), haul = new Haul(visit, quests.book.get('m3')!), hero = r.hero, extras = new Set<{ draw?(dt: number): void }>(), said: string[] = [];
  const game = { id: 'city', scene: new THREE.Scene(), hero, fight: r.fight, camera: new THREE.PerspectiveCamera(), extras, light: {}, armed: true, line: null, cam: { yaw: 0, kick() {} }, talk: () => ({ hands: 'none', tick: () => 'on', stop() {} }), enter: (id: string | null) => { if (id) said.push(id); }, cue: (c: string) => { said.push(c); }, said: () => true, put() {}, sound() {}, hand: r.hand } as unknown as Game;
  const base = { place: 'x', game, visit, fight: r.fight, input: {}, clock: visit.city.clock, mmo: new Mmo(), haul, ground: { name: 'Kitchen Line' }, soon: () => visit.keep() } as unknown as Base; let run: Run | null = null;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { const q = (run = new Run(o, is)); await q.begin(); return { tick: (dt) => { q.tick(dt); o.offers(q.offers()); }, end: () => q.end() }; } }]);
  const step = (): string | undefined => quests.step(ID)?.id, tick = (n = 1): void => { for (let i = 0; i < n; i++) { zone.tick(1 / 60); r.tick(); for (const e of extras) e.draw?.(1 / 60); } }, use = (): string | undefined => zone.playing.use?.()?.word, press = (): void => (zone.playing.use!() as { press(): void }).press();
  const turns = (x: number, z: number): number => { const dx = x - hero.pos.x, dz = z - hero.pos.z; r.look.yaw = Math.atan2(dx, dz) + Math.PI; return Math.hypot(dx, dz); };
  const told = (): string | undefined => run!.log?.lines[0]?.text; tick(30); expect(step()).toBe('tank'); expect(use()).toBe('Lift'); expect(told()).toContain('open the lid');
  // (under the iron the key does something only while the line has found a hold; until then the screen says where to look)
  const stood = { ...hero.pos }, word = (): unknown => run!.offers().find((o) => o.by === 'grapple')?.word; Object.assign(hero.pos, { x: -181, y: card.spots['kettle']?.at.y ?? 250.1, z: -14 }); hero.hook = null; expect(word()).toBe('Hook: look at the arrow'); hero.hook = { id: 'x', x: 0, y: 0, z: 0 } as never; expect(word()).toBe('Hook'); hero.hook = null; Object.assign(hero.pos, stood);
  press(); tick(170); expect(step()).toBe('page'); expect(told()).toBe('Jump over the rim, into the tank');
  // over the rim with a jump, and in it he is slow
  r.hand.press('jump'); for (let i = 0; i < 100; i++) { r.hand.move.y = turns(C.x + 0.3, C.z + 0.6) > 0.35 ? 1 : 0; if (i === 25) r.hand.release('jump'); tick(); } r.hand.move.y = 0; tick(10);
  expect(Math.hypot(hero.pos.x - C.x, hero.pos.z - C.z)).toBeLessThan(2.5); expect(hero.pos.y).toBeCloseTo(TOP, 0); expect((hero as unknown as { wade: number }).wade).toBeLessThan(0.7);
  expect(r.fight.foes.length).toBe(0); expect(use()).toBe('Take the shoe'); expect(told()).toBe('Take the shoe'); press(); tick(90); expect(told()).toBe('Beat the guards in the tank'); const men = r.fight.foes.filter((f) => f.den === ID);
  expect(men.length).toBe(3); for (const f of men) { expect(f.alive).toBe(true); expect(Math.hypot(f.pos.x - C.x, f.pos.z - C.z), 'in the tank').toBeLessThan(2.7); expect(f.pos.y).toBeCloseTo(TOP, 0); expect(f.wade).toBeLessThan(0.7); }
  expect(men.some((f) => f.awake)).toBe(true); expect(said).toContain('drops-into-the-water');
  for (const f of men) r.fight.remove(f); visit.fell('tank-guards', 0); visit.fell('tank-guards', 1); visit.fell('tank-guards', 2);
  tick(420); expect(said).toContain('the-blanket'); expect(step()).toBe('line'); expect(quests.past(ID, 'page')).toBe(true);
  // (out of it he is as quick as ever)
  run!.end(); expect((hero as unknown as { wade: number }).wade).toBe(1);
}, 40000);
