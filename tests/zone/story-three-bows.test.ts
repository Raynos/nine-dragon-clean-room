// Three Bows, by its own feet and buttons: up to the landing, the talk, down again and up again; and what is found there afterwards, by what he chose.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Mmo } from '../../src/mmo/state';
import { story as is } from '../../src/one/stories/dragon-gate/three-bows';
import { Haul } from '../../src/zone/haul';
import { type Base, Open } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { GAMES, make } from '../../src/side/kinds';
import type { World } from '../../src/side/game';
import { ring } from '../combat/ring';

const ID = 'three-bows', FLOOR = 268.5, STREET = 250.05;
/** the street before the house, and nothing else: whatever carries him upstairs is the story's own */
async function place(done: Record<string, unknown> = {}) {
  const m = new Map<string, string>(), s: Shelf = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }, visit = new Visit(new City(s), s), { quests } = visit; Object.assign(quests.save, done);
  const r = await ring({ level: 9, boxes: [{ x: -16, y: STREET - 0.5, z: 126, hx: 5, hy: 0.5, hz: 6 }], at: { x: -17.6, y: STREET + 0.05, z: 125.7 } }), talks: string[] = [], cues: string[] = [], sounds: string[] = [], hold = { on: false }, { hero } = r, haul = new Haul(visit, quests.book.get('m3')!); let run!: Run;
  const game = { id: 'city', sound: (id: string) => void sounds.push(id), scene: new THREE.Scene(), hero, fight: r.fight, camera: new THREE.PerspectiveCamera(), extras: new Set(), light: {}, armed: true, line: null, cam: { yaw: 0, kick() {} }, marks: {}, hand: { isHeld: () => hold.on }, wears() {}, enter() {}, said: () => true, cue: (c: string) => cues.push(c), talk: (id: string) => { talks.push(id); let n = 0; return { hands: 'none', tick: () => (n++ ? 'done' : 'on'), stop() {} }; }, put: (w: { at: { x: number; y: number; z: number }; facing: number }) => hero.teleport(w.at, w.facing) } as unknown as Game;
  const base = { place: 'x', game, visit, fight: r.fight, input: {}, clock: visit.city.clock, mmo: new Mmo(), haul, ground: { name: 'Dragon Gate Square' }, soon: () => visit.keep() } as unknown as Base;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, { ...is, roles: Object.fromEntries(Object.entries(is.roles).map(([w, role]) => [w, { ...role, face: undefined }])) }); await run.begin(); return { tick: (dt) => { run.tick(dt); o.offers(run.offers()); }, end: () => run.end() }; } }]);
  const go = async (secs: number): Promise<void> => { for (let i = 0; i < secs * 60; i++) { zone.tick(1 / 60); r.tick(); for (const e of game.extras) e.tick?.(1 / 60); if (i % 30 === 0) await Promise.resolve(); } };
  const use = async (word: string): Promise<void> => { const u = zone.playing.use?.(); expect(u?.word).toBe(word); (u as { press(): void }).press(); await go(0.3); };
  const walk = async (x: number, z: number): Promise<void> => { for (let i = 0; i < 600; i++) { const dx = x - hero.pos.x, dz = z - hero.pos.z; if (Math.hypot(dx, dz) < 0.25) break; r.look.yaw = Math.atan2(dx, dz) + Math.PI; r.hand.move.y = 1; zone.tick(1 / 60); r.tick(); for (const e of game.extras) e.tick?.(1 / 60); } r.hand.move.y = 0; await go(0.3); };
  await go(0.3); return { hold, visit, quests, run, zone, hero, go, use, walk, talks, cues, sounds, game };
}
const M9 = { over: ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9'].map((id) => ({ id, how: 'done' })) };

it('is open between two missions, and nothing of it stands in the sky before he goes up', async () => {
  const { run, zone, hero, use, walk, talks, quests, go } = await place(structuredClone(M9)); expect(run.open).toBe(true); expect(run.cast.has('brides-mother')).toBe(false); expect(run.mark?.at.y).toBeCloseTo(STREET, 1);
  await use('Go up'); expect(hero.pos.y).toBeCloseTo(FLOOR, 0); expect(run.cast.has('brides-mother')).toBe(true);
  // the landing holds him: its walls, the shut door, and the stair down to its foot
  await walk(1, 114); await walk(1, 118.8); expect(hero.pos.y).toBeLessThan(FLOOR - 1.2); expect(hero.pos.y).toBeGreaterThan(FLOOR - 1.6); await walk(1, 115); expect(hero.pos.y).toBeCloseTo(FLOOR, 0); await walk(1, 102); expect(hero.pos.z).toBeGreaterThan(106.9);
  await walk(2, 108.6); await use('Talk'); await go(1); expect(talks).toEqual([`${ID}/landing`]); expect(quests.step(ID)?.id).toBe('door');
  zone.end(); expect(run.cast.has('brides-mother')).toBe(false);
}, 30000);

it('takes him down into the street again, and the landing goes with him', async () => {
  const { run, hero, use, walk, game } = await place(structuredClone(M9)); await use('Go up'); await walk(1, 116.3); await use('Go down'); expect(hero.pos.y).toBeCloseTo(STREET, 0); expect(run.cast.has('brides-mother')).toBe(false);
  await use('Go up'); expect(hero.pos.y).toBeCloseTo(FLOOR, 0); /* (he falls in there and stands up elsewhere) */ game.put({ at: { x: -17.6, y: STREET + 0.05, z: 125.7 }, facing: 0 }); await walk(-17.4, 126); expect(run.cast.has('brides-mother')).toBe(false); await use('Go up'); expect(hero.pos.y).toBeCloseTo(FLOOR, 0);
}, 30000);

for (const [how, cue, stays] of [['open', 'they-see-him', 'sergeant'], ['shut', 'ties-up-his-arm', 'sergeant']] as const) it(`shows him what came of it, and then only the red paper: ${how}`, async () => {
  const { run, quests, hero, use, walk, cues, go } = await place({ ...structuredClone(M9), on: { [ID]: 'door' }, past: { [ID]: ['landing'] } }); hero.teleport({ x: 1, y: FLOOR + 0.05, z: 109 }, 0); hero.teleport({ x: -17.6, y: STREET + 0.05, z: 125.7 }, 0); await go(0.2);
  // (he has chosen, however it came to it)
  await use('Go up'); quests.choose(ID, 'door', how); await go(0.5); expect(quests.done(ID)).toBe(true); expect(run.cast.has(stays)).toBe(true); expect(run.cast.has('bride')).toBe(true); await go(24); expect(cues).toContain(cue);
  await walk(1, 116.3); await use('Go down'); expect(run.cast.has('bride')).toBe(false); await use('Go up'); expect(run.cast.has('bride')).toBe(false); expect(run.cast.has('brides-mother')).toBe(false);
}, 30000);

for (const how of ['open', 'shut'] as const) it(`is fought on the landing by those who come up the stair, until he answers: ${how}`, async () => {
  const { hold, run, quests, visit, hero, use, zone, cues, sounds, go, game } = await place({ ...structuredClone(M9), on: { [ID]: 'door' }, past: { [ID]: ['landing'] } }), { fight } = game; await go(0.2); await use('Go up'); hero.teleport({ x: 1, y: FLOOR + 0.05, z: 108.6 }, 0);
  let near = Infinity, low = Infinity, most = 0; const on = async (secs: number): Promise<void> => { for (let i = 0; i < secs * 4; i++) { fight.fighter.hp = fight.fighter.maxHp; await go(0.25); const all = fight.foes.filter((f) => f.alive); most = Math.max(most, all.length); for (const f of all) { near = Math.min(near, Math.hypot(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z)); low = Math.min(low, f.pos.y); } } };
  await on(12); expect(most).toBe(3); expect(low).toBeGreaterThan(FLOOR - 1.7); expect(near, 'they come up to him').toBeLessThan(2.5); expect(cues).toContain('winds-up-the-squad'); expect(run.cast.has('brides-mother')).toBe(false);
  if (how === 'open') { hero.teleport({ x: 1, y: FLOOR + 0.05, z: 107.6 }, 0); await go(0.1); expect(zone.playing.prompt?.text).toBe('Open it'); hold.on = true; for (let i = 0; i < 8 && !run.cast.has('bride'); i++) { hero.teleport({ x: 1, y: FLOOR + 0.05, z: 107.6 }, 0); await on(0.25); } hold.on = false; } else { await on(38); expect(sounds, 'one of them throws his own helmet').toContain('swing'); expect(sounds).toContain('clang'); }
  expect(fight.foes.filter((f) => f.alive)).toEqual([]); expect(run.cast.has('sergeant')).toBe(true); expect(run.cast.has('bride')).toBe(true); await on(4); expect(quests.done(ID)).toBe(true); expect(quests.chose(ID, 'door')).toBe(how); expect(visit.earner.person.xp + visit.earner.total).toBeGreaterThan(0);
  await go(24); expect(cues).toContain(how === 'open' ? 'they-see-him' : 'ties-up-his-arm'); expect(run.cast.has('sergeant')).toBe(true);
}, 60000);

for (const how of ['open', 'shut'] as const) it(`has somebody at the street door when he comes back: ${how}`, async () => {
  const over = [...M9.over, { id: ID, how: 'done' }], { run, cues, hero, use, walk, go } = await place({ over: structuredClone(over), chose: { [`${ID}.door`]: how } }), who = how === 'open' ? 'brides-mother' : 'groom-cooks';
  await walk(-17.4, 124.6); await go(0.5); expect(run.cast.has(who)).toBe(true); expect(run.cast.get(who).pos.y).toBeCloseTo(STREET, 1); if (how === 'shut') expect(run.cast.get('groom').pos.y).toBeCloseTo(STREET, 1); expect(run.cast.has(how === 'open' ? 'groom-cooks' : 'brides-mother')).toBe(false); expect(cues).toContain('passing-by');
  await walk(-17.6, 125.7); await use('Go up'); expect(hero.pos.y).toBeCloseTo(FLOOR, 0); expect(run.cast.has(who)).toBe(false); expect(run.cast.has('bride')).toBe(false);
}, 30000);

it('lets nobody wait on an empty landing: the next wave comes 2.5 s after the last man is down, and every bow is still called', () => {
  const play = (quick: number): { sent: number[]; heard: [string, number][]; end: number } => {
    const game = make(GAMES[`${ID}/door`]!.parts[0]!, Math.random as never), sent: number[] = [], heard: [string, number][] = []; let t = 0, left = 0, down = Infinity;
    const w = { dt: 1 / 60, him: { x: 0, y: 0, z: 2 }, speed: 0, hands: { held: () => false, hit: () => false }, cue: (c: string) => heard.push([c, t]), sound() {}, put() {}, hurt() {}, send: (all: unknown[]) => { sent.push(t); left += all.length; down = t + quick; }, left: () => left, landed: () => 0, chose: () => null, foes: () => [] } as unknown as World;
    for (; t < 90 && !game.over; t += w.dt) { if (t >= down) { left = 0; down = Infinity; } game.tick(w); } return { sent, heard, end: t };
  };
  const quick = play(5), slow = play(40); expect(quick.sent).toHaveLength(3); for (const i of [1, 2]) expect(quick.sent[i]! - quick.sent[i - 1]! - 5).toBeCloseTo(2.5, 0); expect(quick.end - quick.sent[2]! - 5).toBeLessThan(4.5);
  // (whoever is slower than the bows gets the next wave on top, as before)
  expect(slow.sent.map(Math.round)).toEqual([1, 17, 33]); for (const p of [quick, slow]) expect(p.heard.map(([c]) => c)).toEqual(['winds-up-the-squad', 'first-bow', 'second-bow', 'third-bow']);
});
