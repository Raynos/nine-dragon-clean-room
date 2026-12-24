// The Man in the Tank after mission 7: up the stair in the cooks' row, round in Kam's room, and Kam with his two buckets. Then it rests until mission 13.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { card } from '../../src/districts/kitchen-line/card';
import { Mmo } from '../../src/mmo/state';
import { story as is } from '../../src/one/stories/kitchen-line/the-man-in-the-tank';
import { BEFORE, DOOR } from '../../src/one/stories/kitchen-line/tank/flat';
import { ASKS, story as register } from '../../src/one/stories/city/kams-register';
import { Haul } from '../../src/zone/haul';
import { type Base, Open } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import type { Story } from '../../src/zone/stories/story';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const ID = 'the-man-in-the-tank', K = card.spots['noodle-wall']!.at;
async function opens(step: string, past: string[], done: readonly string[], more: readonly Story[] = [], at = BEFORE, says = 'told') {
  const m = new Map<string, string>(), s: Shelf = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }, visit = new Visit(new City(s), s), { quests } = visit;
  quests.save.on[ID] = step; quests.save.past[ID] = past; quests.save.over = done.map((id) => ({ id, how: 'done' }) as (typeof quests.save.over)[number]);
  const r = await ring({ level: 7, boxes: [{ x: BEFORE.x, y: 249.5, z: BEFORE.z, hx: 9, hy: 0.5, hz: 9 }, { x: K.x, y: 249.5, z: K.z, hx: 14, hy: 0.5, hz: 7 }, { x: ASKS.x, y: ASKS.y - 0.5, z: ASKS.z, hx: 5, hy: 0.5, hz: 5 }], at: { ...at } }), haul = new Haul(visit, quests.book.get('m3')!), extras = new Set<{ tick?(dt: number): void; draw?(dt: number): void }>(), talks: string[] = [], scenes: string[] = [], { hero } = r;
  const game = { id: 'city', scene: new THREE.Scene(), hero, fight: r.fight, camera: new THREE.PerspectiveCamera(), extras, light: {}, armed: true, line: null, cam: { yaw: 0, kick() {} }, talk: (id: string) => { talks.push(id); let n = 0; return { hands: 'none', tick: () => { if (n === 5 && id.endsWith('/landing')) quests.heard({ [`${ID}.stair`]: says }); return ++n > 5 ? 'done' : 'on'; }, stop() {} }; }, enter: (id: string | null) => { if (id) scenes.push(id); }, cue() {}, said: () => true, sound() {}, wears() {}, put: (to: { at: { x: number; y: number; z: number } }) => hero.teleport({ ...to.at }) } as unknown as Game;
  const base = { place: 'x', game, visit, fight: r.fight, input: {}, clock: visit.city.clock, mmo: new Mmo(), haul, ground: { name: 'Kitchen Line' }, soon: () => visit.keep() } as unknown as Base; let run: Run | null = null; const others: Run[] = [];
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { const q = (run = new Run(o, { ...is, roles: Object.fromEntries(Object.entries(is.roles).map(([who, role]) => [who, { ...role, face: undefined }])) })); await q.begin(); for (const x of more) { const n = new Run(o, x); others.push(n); await n.begin(); } return { tick: (dt) => { q.tick(dt); for (const x of others) x.tick(dt); o.offers([q, ...others].flatMap((x) => x.offers())); }, end: () => { q.end(); for (const x of others) x.end(); } }; } }]);
  const tick = (n = 1): void => { for (let i = 0; i < n; i++) { zone.tick(1 / 60); r.tick(); for (const e of [...extras]) { e.tick?.(1 / 60); e.draw?.(1 / 60); } } };
  return { zone, scenes, others, visit, hero, talks, tick, step: () => quests.step(ID)?.id, word: () => zone.playing.use?.()?.word, press: () => zone.playing.use?.()?.press(), run: () => run!, plays: () => zone.playing.hands };
}
const settles = async (): Promise<void> => { for (let i = 0; i < 6; i++) await Promise.resolve(); };

it('goes up, finds the line and the slip, and Kam comes in with his buckets', async () => {
  const q = await opens('line', ['kettle', 'tank', 'page'], ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7']); q.tick(20);
  // (the mark stands at his door, and he is not in the street)
  expect(q.word()).toBe('Go up'); expect(q.run().mark?.at).toMatchObject({ x: DOOR.x, z: DOOR.z }); q.press(); await settles(); q.tick(20); expect(q.hero.pos.y).toBeGreaterThan(270);
  const at = q.run().mark!.at; expect(at.y).toBeGreaterThan(270); for (let i = 0; i < 2; i++) { const to = q.run().mark!.at; q.hero.teleport({ x: to.x + (i ? 0.3 : 1), y: 276.05, z: to.z + (i ? 0.75 : 0.2) }); q.tick(5); expect(q.word()).toBe('Look'); q.press(); q.tick(60); /* (it stays before his eyes for as long as it takes to read) */ expect(q.plays()).toBe('none'); q.tick(i ? 165 : 180); }
  q.tick(260); expect(q.talks).toEqual([`${ID}/third-floor`]); expect(q.step()).toBe('register'); expect(q.run().mark).toBeNull();
  // (and he gets out again)
  q.hero.teleport({ x: -183, y: 276.05, z: -20.6 }); q.tick(5); expect(q.word()).toBe('Go down'); q.press(); await settles(); q.tick(20); expect(q.hero.pos.y).toBeLessThan(251); expect(q.word()).not.toBe('Go up');
}, 60000);
it('whoever went away before Kam came finds him another time', async () => {
  const q = await opens('kam', ['kettle', 'tank', 'page', 'line'], ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7']); q.tick(20); expect(q.word()).toBe('Go up'); q.press(); await settles(); q.tick(260); expect(q.talks).toEqual([`${ID}/third-floor`]); expect(q.step()).toBe('register');
}, 60000);
const FOUND = ['kettle', 'tank', 'page', 'line', 'kam'], TO_13 = Array.from({ length: 13 }, (_, i) => `m${i + 1}`);
it('after mission 13 the clerk finds them in the book, and only then it goes on up on the stair', async () => {
  const q = await opens('register', FOUND, TO_13, [register], { ...ASKS, x: ASKS.x + 0.6 }); q.tick(20); expect(q.run().log).toBeNull(); expect(q.others[0]!.log?.lines[0]?.text).toContain('register'); expect(q.word()).toBe('Ask for Kam');
  q.press(); q.tick(60 * 5); expect(q.scenes).toContain(`${ID}/register`); expect(q.step()).toBe('stair'); expect(q.others[0]!.log).toBeNull(); expect(q.run().log?.lines[0]?.text).toBe('Go back to the stair with the tank'); expect(q.run().to).toMatchObject({ x: K.x, z: K.z }); q.zone.end();
}, 60000);
it('she is told which door: Kam comes up, says his line to her shut door, and goes', async () => {
  const q = await opens('stair', [...FOUND, 'register'], TO_13, [], { ...K, z: K.z - 1.4 }); q.tick(20); expect(q.run().cast.has('kam')).toBe(false); expect(q.word()).toBe('Talk'); q.press(); q.tick(30); expect(q.talks).toEqual([`${ID}/landing`]);
  expect(q.visit.quests.done(ID)).toBe(true); expect(q.run().cast.has('kam')).toBe(true); q.tick(60 * 9); expect(q.scenes).toContain(`${ID}/told`); expect(q.run().cast.has('kettle-woman')).toBe(false); q.tick(60 * 14); expect(q.run().cast.has('kam')).toBe(false); expect(q.word()).toBeUndefined(); q.zone.end();
}, 60000);
it('or she is not: he waits for Kam, tells him, and Kam goes to look for them', async () => {
  const q = await opens('stair', [...FOUND, 'register'], TO_13, [], { ...K, z: K.z - 1.4 }, 'kept'); q.tick(20); q.press(); q.tick(30); expect(q.step()).toBe('kept'); expect(q.word()).toBeUndefined(); q.tick(60 * 9); expect(q.word()).toBe('Talk'); q.press(); q.tick(30);
  expect(q.talks).toEqual([`${ID}/landing`, `${ID}/kept`]); expect(q.visit.quests.done(ID)).toBe(true); q.tick(60 * 12); expect(q.run().cast.has('kam')).toBe(false); q.zone.end();
}, 60000);
