// The Polite Man, by its own feet and buttons: the talk in the queue, up and in, the people who go out, the fight until he is down, the talk on the chair, and what
// comes of either answer; and what is there a week later, or for somebody who comes too late.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { AT, mark } from '../../src/districts/white-wards/where';
import { Mmo } from '../../src/mmo/state';
import { story as is } from '../../src/one/stories/white-wards/the-polite-man';
import { Haul } from '../../src/zone/haul';
import { type Base, Open } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const ID = 'the-polite-man', FLOOR = AT.y - 11.9, QUEUE = mark(3, 0.1, 1.9, 0, 0).at, DOOR = mark(5, -1, -4.6, 0, 0).at, O = { x: AT.x - 3.5, z: AT.z };
const slab = (p: { x: number; y: number; z: number }) => ({ x: p.x, y: p.y - 0.5, z: p.z, hx: 2.5, hy: 0.5, hz: 2.5 });
/** a piece of the stair and one before the door, and nothing else: whatever carries him inside is the story's own */
async function place(done: Record<string, unknown> = {}) {
  const m = new Map<string, string>(), s: Shelf = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }, visit = new Visit(new City(s), s), { quests } = visit; Object.assign(quests.save, done);
  const r = await ring({ level: 15, boxes: [slab(QUEUE), slab(DOOR)], at: { ...QUEUE, y: QUEUE.y + 0.05 } }), talks: string[] = [], cues: string[] = [], sounds: string[] = [], hold = { on: false }, { hero } = r, haul = new Haul(visit, quests.book.get('m3')!); let run!: Run;
  const game = { id: 'city', sound: (id: string) => void sounds.push(id), scene: new THREE.Scene(), hero, fight: r.fight, camera: new THREE.PerspectiveCamera(), extras: new Set(), light: {}, armed: true, line: null, cam: { yaw: 0, kick() {} }, marks: {}, hand: { isHeld: () => hold.on }, wears() {}, enter() {}, said: () => true, cue: (c: string) => cues.push(c), talk: (id: string) => { talks.push(id); let n = 0; return { hands: 'none', tick: () => (n++ ? 'done' : 'on'), stop() {} }; }, put: (w: { at: { x: number; y: number; z: number }; facing: number }) => hero.teleport(w.at, w.facing) } as unknown as Game;
  const base = { place: 'x', game, visit, fight: r.fight, input: {}, clock: visit.city.clock, mmo: new Mmo(), haul, ground: { name: 'White Wards' }, soon: () => visit.keep() } as unknown as Base;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, { ...is, roles: Object.fromEntries(Object.entries(is.roles).map(([w, role]) => [w, { ...role, face: undefined }])) }); await run.begin(); return { tick: (dt) => { run.tick(dt); o.offers(run.offers()); }, end: () => run.end() }; } }]);
  const go = async (secs: number): Promise<void> => { for (let i = 0; i < secs * 60; i++) { zone.tick(1 / 60); r.tick(); for (const e of game.extras) e.tick?.(1 / 60); if (i % 30 === 0) await Promise.resolve(); } };
  const use = async (word: string): Promise<void> => { const u = zone.playing.use?.(); expect(u?.word).toBe(word); (u as { press(): void }).press(); await go(0.3); };
  const walk = async (x: number, z: number): Promise<void> => { for (let i = 0; i < 600; i++) { const dx = x - hero.pos.x, dz = z - hero.pos.z; if (Math.hypot(dx, dz) < 0.25) break; r.look.yaw = Math.atan2(dx, dz) + Math.PI; r.hand.move.y = 1; zone.tick(1 / 60); r.tick(); for (const e of game.extras) e.tick?.(1 / 60); } r.hand.move.y = 0; await go(0.3); };
  await go(0.3); return { hold, visit, quests, run, zone, hero, go, use, walk, talks, cues, sounds, game };
}
const M15 = { over: Array.from({ length: 15 }, (_, i) => ({ id: `m${i + 1}`, how: 'done' })) };
type Place = Awaited<ReturnType<typeof place>>;
const before = ({ hero }: Place): void => hero.teleport({ ...DOOR, y: DOOR.y + 0.05 }, 0), WAITING = ['waits-1', 'waits-2', 'waits-3', 'waits-4'];
/** he beats him as often as he gets his breath back */
async function beats({ go, game, hero }: Place): Promise<number> {
  const { fight } = game; let fell = 0; for (let i = 0; i < 400; i++) { fight.fighter.hp = fight.fighter.maxHp; const f = fight.foes.find((x) => x.alive && !x.yielded); if (f) { expect(Math.abs(f.pos.x - O.x)).toBeLessThan(5.6); expect(Math.abs(f.pos.z - O.z)).toBeLessThan(8.1); expect(f.pos.y).toBeGreaterThan(FLOOR - 0.2); if (i % 8 === 7) { f.hp = Math.min(f.hp, f.maxHp * 0.26); await go(0.1); if (f.hp <= f.maxHp * 0.27 && i % 16 === 15) { fell++; f.hp = 0; (f as unknown as { die(by: string): void }).die('hero'); } } } else if (fell) break; await go(0.25); } void hero; return fell;
}

it('begins in the queue, and takes him in through the door at the top', async () => {
  const p = await place(structuredClone(M15)), { run, use, talks, quests, hero, cues, go } = p; expect(run.open).toBe(true); expect(run.cast.has('mr-suen')).toBe(true); expect(run.cast.has('pay-clerk')).toBe(false);
  await use('Talk'); await go(0.5); expect(talks).toEqual([`${ID}/queue`]); expect(quests.step(ID)?.id).toBe('room'); before(p); await go(0.2); await use('Go in'); expect(hero.pos.y).toBeCloseTo(FLOOR, 0); expect(quests.step(ID)?.id).toBe('duel');
  for (const w of [...WAITING, 'mr-suen', 'pay-clerk']) expect(run.cast.has(w), w).toBe(true); await go(1); expect(cues).toContain('opens-the-door'); await go(14); for (const w of WAITING) expect(run.cast.has(w), w).toBe(false);
  expect(p.game.fight.foes.filter((f) => f.alive)).toHaveLength(1);
}, 60000);

it('holds him: the walls, the glass, the pay window, the door and the rows of chairs', async () => {
  const p = await place({ ...structuredClone(M15), on: { [ID]: 'suen' }, past: { [ID]: ['queue', 'room', 'duel'] } }), { walk, use, hero, go } = p; before(p); await go(0.2); await use('Go in');
  for (const [x, z] of [[9, 0], [0, -12], [-9, 0], [0, 12], [9, -12], [-9, 12]] as const) { await walk(O.x, O.z + 1); await walk(O.x + x, O.z + z); expect(Math.abs(hero.pos.x - O.x)).toBeLessThan(5.5); expect(Math.abs(hero.pos.z - O.z)).toBeLessThan(8); expect(hero.pos.y).toBeCloseTo(FLOOR, 0); }
}, 60000);

for (const how of ['finish', 'go'] as const) it(`is fought until he is down, and ends by the answer: ${how}`, async () => {
  const p = await place({ ...structuredClone(M15), on: { [ID]: 'duel' }, past: { [ID]: ['queue', 'room'] } }), { run, use, talks, quests, visit, cues, sounds, go, walk, hero } = p; before(p); await go(0.2); await use('Go in'); await go(14); expect(await beats(p)).toBeGreaterThan(0);
  for (let i = 0; i < 60 && quests.step(ID)?.id === 'duel'; i++) await go(0.5); expect(cues).toContain('drags-a-foot'); expect(quests.step(ID)?.id).toBe('suen'); expect(run.cast.has('suen-shirt')).toBe(true); expect(run.cast.get('suen-shirt').st.mode).toBe('sit');
  await walk(O.x - 2.6, O.z - 0.8); await go(1); expect(talks).toContain(`${ID}/forty-seven`); quests.choose(ID, 'suen', how); await go(0.5);
  if (how === 'go') { expect(quests.step(ID)?.id).toBe('paid'); await walk(O.x + 1.4, O.z - 5.2); await go(26); expect(talks).toContain(`${ID}/paid`); expect(quests.done(ID)).toBe(true); expect(run.cast.has('mr-suen')).toBe(true); }
  else { expect(quests.done(ID)).toBe(true); await new Promise((r) => { setTimeout(r, 1800); }); await go(8); expect(sounds).toContain('steel_snap'); expect(run.cast.get('mr-suen').st.mode).toBe('sit'); expect(cues).toContain('let-in-again'); expect(run.cast.has('waits-1')).toBe(true); }
  expect(visit.earner.person.xp + visit.earner.total).toBeGreaterThan(0); await walk(O.x, O.z + 6.4); await use('Go out'); expect(hero.pos.y).toBeCloseTo(DOOR.y, 0); expect(run.cast.has('mr-suen')).toBe(how === 'go'); expect(run.cast.has('pay-clerk')).toBe(false);
}, 120000);

it('begins anew with the two of them alone when he was beaten and comes in again', async () => {
  const p = await place({ ...structuredClone(M15), on: { [ID]: 'duel' }, past: { [ID]: ['queue', 'room'] } }), { run, use, go, game } = p; before(p); await go(0.2); await use('Go in'); await go(16); expect(game.fight.foes.filter((f) => f.alive)).toHaveLength(1);
  before(p); await go(1); expect(game.fight.foes.filter((f) => f.alive)).toHaveLength(0); expect(run.cast.has('pay-clerk')).toBe(false); await use('Go in'); expect(run.cast.has('waits-1')).toBe(false); await go(4); expect(game.fight.foes.filter((f) => f.alive)).toHaveLength(1);
}, 60000);

it('has him on the stair a week later if he lives, and somebody new in the bed if not', async () => {
  const over = [...M15.over, { id: ID, how: 'done' }], lives = await place({ over: structuredClone(over), chose: { [`${ID}.suen`]: 'go' } }); expect(lives.run.cast.has('mr-suen')).toBe(true); lives.hero.teleport({ ...mark(4, 0.1, 1.9, 0, 0.1).at }, 0); await lives.go(0.1); expect(lives.cues).toContain('passing-by');
  const dead = await place({ over: structuredClone(over), chose: { [`${ID}.suen`]: 'finish' } }); expect(dead.run.cast.has('mr-suen')).toBe(false); before(dead); await dead.go(0.2); await dead.use('Go in'); expect(dead.run.cast.has('mr-suen')).toBe(false); expect(dead.cues).toEqual([]); await dead.walk(O.x, O.z - 5); await dead.go(0.3); expect(dead.cues).toContain('passing-by');
}, 60000);
