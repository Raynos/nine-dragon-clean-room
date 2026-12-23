// The climb of The Goddess Wants Duck with his own legs: from the lane over two cages into the net. Whoever only flies past below it has seen nobody.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Mmo } from '../../src/mmo/state';
import { story as is } from '../../src/one/stories/dragon-gate/the-goddess-wants-duck';
import { Haul } from '../../src/zone/haul';
import { type Base, Open } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const ID = 'the-goddess-wants-duck';
it('lets him climb the cages, and counts only what he does in the net', async () => {
  const m = new Map<string, string>(), s: Shelf = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }, visit = new Visit(new City(s), s), { quests } = visit;
  quests.save.on[ID] = 'climb'; quests.save.past[ID] = ['queue'];
  // (the lane, and the house wall that the cages hang on)
  const r = await ring({ level: 5, boxes: [{ x: -4, y: 249.5, z: 140, hx: 14, hy: 0.5, hz: 20 }, { x: -7, y: 256, z: 151.4, hx: 4, hy: 7, hz: 0.3 }], at: { x: -8.7, y: 250.1, z: 147.6 } }), haul = new Haul(visit, quests.book.get('m3')!), hero = r.hero;
  const game = { id: 'city', scene: new THREE.Scene(), hero, fight: r.fight, camera: new THREE.PerspectiveCamera(), extras: new Set(), light: {}, armed: true, line: null, cam: { yaw: 0, kick() {} }, talk: () => ({ hands: 'none', tick: () => 'on', stop() {} }), enter() {}, cue() {}, said: () => true, put() {}, sound() {}, hand: r.hand } as unknown as Game;
  const base = { place: 'x', game, visit, fight: r.fight, input: {}, clock: visit.city.clock, mmo: new Mmo(), haul, ground: { name: 'Dragon Gate Square' }, soon: () => visit.keep() } as unknown as Base;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { const run = new Run(o, { ...is, roles: Object.fromEntries(Object.entries(is.roles).map(([w, role]) => [w, { ...role, face: undefined }])) }); await run.begin(); return { tick: (dt) => { run.tick(dt); o.offers(run.offers()); } }; } }]);
  const step = (): string | undefined => quests.step(ID)?.id, tick = (): void => { zone.tick(1 / 60); r.tick(); }, at = (): string => [hero.pos.x, hero.pos.y, hero.pos.z].map((v) => v.toFixed(2)).join(' ');
  const turns = (x: number, z: number): number => { const dx = x - hero.pos.x, dz = z - hero.pos.z; r.look.yaw = Math.atan2(dx, dz) + Math.PI; return Math.hypot(dx, dz); };
  /** a jump that way, the stick let go once he is there */
  const jumps = (x: number, z: number): void => { r.hand.press('jump'); for (let i = 0; i < 150; i++) { r.hand.move.y = turns(x, z) > 0.35 ? 1 : 0; if (i === 25) r.hand.release('jump'); tick(); } r.hand.move.y = 0; };
  for (let i = 0; i < 30; i++) tick(); expect(hero.pos.y).toBeCloseTo(250, 0);
  // thrown past under the net, and through the air beside it: nothing is seen
  hero.teleport({ x: -2, y: 255, z: 147 }); for (let i = 0; i < 90; i++) tick(); expect(hero.pos.y).toBeCloseTo(250, 0); expect(step()).toBe('climb');
  hero.teleport({ x: -8.7, y: 250.1, z: 148.6 }); for (let i = 0; i < 30; i++) tick();
  jumps(-8.7, 150.4); expect(hero.pos.y, at()).toBeCloseTo(252.35, 0); jumps(-6.3, 150.3); expect(hero.pos.y, at()).toBeCloseTo(254.55, 0); jumps(-3.4, 147);
  expect(hero.pos.y, at()).toBeGreaterThan(256.4); expect(step()).toBe('climb');
  // round the bottles and the springs, to the door on its side
  const walk = (x: number, z: number): void => { for (let i = 0; i < 400 && turns(x, z) > 0.25; i++) { r.hand.move.y = 1; tick(); } r.hand.move.y = 0; tick(); expect(turns(x, z), `to ${x}, ${z} from ${at()}`).toBeLessThan(0.4); };
  for (const [x, z] of [[-1.1, 146.1], [0.8, 146.8], [2.9, 147.6], [4.1, 148.2], [5, 147.4]]) walk(x, z);
  expect(quests.chose(ID, 'noise')).toBeNull(); const use = zone.playing.use?.(); expect(use?.word).toBe('Look behind the door'); (use as { press(): void }).press(); tick(); tick(); expect(quests.chose(ID, 'noise')).toBe('quiet'); expect(step()).toBe('choi');
}, 30000);
