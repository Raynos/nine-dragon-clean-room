// The dark stair of Who's on the Stairs, walked with his own feet: in by the house door, five floors up, a light on the way, and the second light at the
// top finds the caretaker. Then down with him to the third stair, and out again.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Mmo } from '../../src/mmo/state';
import { story as is } from '../../src/one/stories/hum-street/whos-on-the-stairs';
import { Haul } from '../../src/zone/haul';
import { type Base, Open } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const DEEP = 2.1, Y = 211.15, ID = 'whos-on-the-stairs';
it('takes him up in the dark, and down again to her', async () => {
  const m = new Map<string, string>(), s: Shelf = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }, visit = new Visit(new City(s), s), { quests } = visit;
  quests.save.on[ID] = 'up'; quests.save.past[ID] = ['shop', 'listen'];
  const r = await ring({ level: 2, boxes: [{ x: 74, y: 214.58, z: -166, hx: 5, hy: 0.5, hz: 6 }], at: { x: 75.8, y: 215.1, z: -165.8 } }), haul = new Haul(visit, quests.book.get('m3')!), talks: string[] = [], hero = r.hero;
  const game = { id: 'city', scene: new THREE.Scene(), hero, fight: r.fight, camera: new THREE.PerspectiveCamera(), extras: new Set(), light: {}, armed: true, line: null, cam: { yaw: 0, kick() {} }, talk: (id: string) => { talks.push(id); let n = 0; return { hands: 'none', tick: () => { if (id.endsWith('third-stair')) quests.choose(ID, 'kiu', 'tell'); return n++ ? 'done' : 'on'; }, stop() {} }; }, enter() {}, cue() {}, said: () => true, sound() {}, put: (to: { at: { x: number; y: number; z: number } }) => hero.teleport({ ...to.at }) } as unknown as Game;
  const base = { place: 'x', game, visit, fight: r.fight, input: {}, clock: visit.city.clock, mmo: new Mmo(), haul, ground: { name: 'Hum Street' }, soon: () => visit.keep() } as unknown as Base;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { const run = new Run(o, { ...is, roles: Object.fromEntries(Object.entries(is.roles).map(([w, role]) => [w, { ...role, face: undefined }])) }); await run.begin(); return { tick: (dt) => { run.tick(dt); o.offers(run.offers()); } }; } }]);
  const go = async (secs: number): Promise<void> => { for (let i = 0; i < secs * 60; i++) { zone.tick(1 / 60); r.tick(); for (const e of game.extras) e.tick?.(1 / 60); if (i % 30 === 0) await Promise.resolve(); } }, use = async (word: string): Promise<void> => { const u = zone.playing.use?.(); expect(u?.word).toBe(word); (u as { press(): void }).press(); await go(0.2); };
  const walk = async (x: number, z: number): Promise<void> => { for (let i = 0; i < 600; i++) { const dx = x - hero.pos.x, dz = z - hero.pos.z; if (Math.hypot(dx, dz) < 0.25) break; r.look.yaw = Math.atan2(dx, dz) + Math.PI; r.hand.move.y = 1; zone.tick(1 / 60); r.tick(); } r.hand.move.y = 0; await go(0.2); expect(Math.hypot(x - hero.pos.x, z - hero.pos.z), `to ${x}, ${z} from ${hero.pos.x.toFixed(1)}, ${hero.pos.y.toFixed(1)}, ${hero.pos.z.toFixed(1)}`).toBeLessThan(0.6); };
  await go(0.3); await use('Go up'); expect(hero.pos.x).toBeGreaterThan(82);
  for (let n = 0; n < 5; n++) {
    expect(hero.pos.y).toBeCloseTo(Y + n * 2.5, 0); await walk(DEEP + 82.9, -164.6); if (n !== 4) await use('Light'); await walk(DEEP + 81.1, -165.2); await walk(DEEP + 81.1, -169.6); await walk(DEEP + 83.1, -169.6); await walk(DEEP + 83.1, -165.1);
  }
  expect(hero.pos.y).toBeCloseTo(Y + 12.5, 0); await walk(DEEP + 82.9, -164.6); await use('Light'); expect(quests.step(ID)?.id).toBe('up'); await go(17); await use('Light'); expect(quests.step(ID)?.id).toBe('wah');
  await go(3); expect(talks).toEqual([`${ID}/wah`]); expect(quests.step(ID)?.id).toBe('kiu'); await go(9); expect(talks[1]).toBe(`${ID}/third-stair`); expect(hero.pos.y).toBeLessThan(217); expect(talks.at(-1)).toBe(`${ID}/told`); await go(1); expect(quests.done(ID)).toBe(true);
}, 30000);
