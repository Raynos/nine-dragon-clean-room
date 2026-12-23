// Complaint Number One, by its own feet and buttons: her desk, the tap he may not touch, back to her, the oldest or the worst, the sign on its rope; and who is there a week later.
import * as THREE from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Fight } from '../../src/combat/fight';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import * as C from '../../src/districts/dragon-gate/complaints';
import { GridNav } from '../../src/foes/nav';
import { Carrier } from '../../src/kit/carry';
import { Mmo } from '../../src/mmo/state';
import { story as is } from '../../src/one/stories/city/complaint-number-one';
import { Haul } from '../../src/zone/haul';
import { type Base, Open } from '../../src/zone/open';
import { goesOut, holds, placeIn, type RoomCard } from '../../src/zone/rooms/card';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { Ring } from '../combat/ring';

vi.mock('../../src/zone/stories/gets-up', () => ({ GetsUp: class { tick() { return false; } stop() {} } }));
const ID = 'complaint-number-one', SHE = 'miss-ngan', over = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `m${i + 1}`, how: 'done' })), HALL = goesOut(C.HALL).at, GREEN = goesOut(C.ORCHIDS).at;
/** the ground before both doors, the landing, and the ground before the sign and the list */
const floor = (p: { x: number; y: number; z: number }) => ({ tone: 'floor' as const, x: p.x, y: p.y - .5, z: p.z, hx: 5, hy: .5, hz: 5 });
async function place(save: Record<string, unknown>, at: { x: number; y: number; z: number } = HALL) {
  const m = new Map<string, string>(), s: Shelf = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }, visit = new Visit(new City(s), s), { quests } = visit; Object.assign(quests.save, save);
  const phys = await Physics.create(), spawn = { ...at, y: at.y + .05 }, ground = new Place(phys, { solids: [floor(HALL), floor(GREEN), floor({ ...C.RAIL_AT.at, z: 89 }), floor({ ...C.HAULS.at, z: 91 })], anchors: [], updrafts: [], labels: [], spawn }), hero = new Carrier(ground, spawn);
  const r = new Ring(new Fight({ level: 20, seed: 7, place: ground, hero, nav: new GridNav(phys, { min: { x: at.x - 9, y: at.y - 1, z: at.z - 9 }, max: { x: at.x + 9, y: at.y + 5, z: at.z + 9 } }) })), talks: string[] = [], cues: string[] = [], scenes: (string | null)[] = []; 
  const game = { id: 'city', sound() {}, scene: new THREE.Scene(), hero, fight: r.fight, camera: new THREE.PerspectiveCamera(), extras: new Set(), light: {}, armed: true, line: null, cam: { yaw: 0, pitch: 0, kick() {} }, marks: {}, him: { group: new THREE.Group() }, hand: r.hand, enter: (id: string | null) => void scenes.push(id), cue: (n: string) => void cues.push(n), said: () => true,
    put: (p: { at: { x: number; y: number; z: number }; facing: number }) => hero.teleport({ ...p.at }, p.facing), talk: (id: string) => { talks.push(id); let n = 0; return { hands: 'none', tick: () => (++n > 5 ? 'done' : 'on'), stop() {} }; } } as unknown as Game;
  const input = { consume: () => false, letGo() {}, move: { x: 0, y: 0 } }, base = { place: 'city', game, visit, fight: r.fight, input, clock: visit.city.clock, mmo: new Mmo(), haul: new Haul(visit, quests.book.get('m3')!), ground: { name: 'The city' }, soon: () => visit.keep() } as unknown as Base; let run!: Run;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, is); await run.begin(); return { tick: (dt) => { run.tick(dt); o.offers(run.offers()); }, end: () => run.end() }; } }]);
  const tick = (): void => { zone.tick(1 / 60); r.tick(); for (const e of game.extras) { e.tick?.(1 / 60); (e as { draw?(dt: number): void }).draw?.(1 / 60); } }, go = async (secs: number): Promise<void> => { for (let i = 0; i < secs * 60; i++) { tick(); if (i % 15 === 0) await new Promise((q) => { setTimeout(q, i % 60 ? 0 : 4); }); } };
  const till = async (yes: () => boolean, secs: number, what = ''): Promise<void> => { for (let i = 0; i < secs * 4 && !yes(); i++) await go(.25); expect(yes(), what).toBe(true); }, word = (): string | null => zone.playing.use?.()?.word ?? zone.playing.prompt?.text ?? null, inside = (w: RoomCard): boolean => holds(w, hero.pos);
  const use = async (w: string): Promise<void> => { expect(word()).toBe(w); (zone.playing.use!()! as { press(): void }).press(); await go(.3); }, stands = async (p: { x: number; y: number; z: number }): Promise<void> => { hero.teleport({ ...p, y: p.y + .05 }, 0); await go(.4); };
  await go(.3); return { quests, run, hero, go, till, use, word, stands, inside, talks, cues, scenes, game, visit, r };
}
const PAST = ['desk', 'tap', 'back', 'first'], at = (step: string, past: readonly string[], answer?: string) => ({ over: over(20), on: { [ID]: step }, past: { [ID]: [...past] }, chose: answer ? { [`${ID}.first`]: answer } : {} });

/** (as if he had held the button long enough) */ const held = (p: Awaited<ReturnType<typeof place>>, word: string): void => { p.run.offers().find((o) => o.word === word)!.press(); };

it('a number from her desk, a tap that is to be left alone, and back to her', async () => {
  const p = await place({ over: over(20) }), { quests, till, run } = p; await p.use('Go in'); await till(() => p.inside(C.HALL), 5, 'he is in'); expect(run.cast.has(SHE)).toBe(true);
  await p.stands(placeIn(C.HALL, C.DESK.his.x, C.DESK.his.z)); await p.use('Talk'); await till(() => quests.step(ID)?.id === 'tap', 8, 'number one'); expect(p.talks).toEqual([`${ID}/desk`]);
  await p.stands(placeIn(C.HALL, 0, C.HALL.size[1] / 2 - .3)); await p.use('Go out'); await till(() => !p.inside(C.HALL), 5, 'he is out'); await p.stands(GREEN); expect(quests.step(ID)?.id).toBe('tap'); await p.use('Knock'); await till(() => p.inside(C.ORCHIDS), 6, 'the green room'); expect(quests.step(ID)?.id).toBe('tap');
  await p.stands(placeIn(C.ORCHIDS, C.GROWS.tao.x, C.GROWS.tao.z)); await p.use('Mend the tap'); await till(() => p.cues.includes('reaches-for-the-tap'), 3, 'he will complain'); await till(() => quests.step(ID)?.id === 'back', 20, 'withdrawn');
  await p.stands(placeIn(C.ORCHIDS, 0, C.ORCHIDS.size[1] / 2 - .3)); await p.use('Go out'); await p.go(1); await p.stands(HALL); expect(quests.step(ID)?.id).toBe('back'); await p.use('Go in'); await till(() => p.talks.includes(`${ID}/withdrawn`), 8, 'she draws her first line'); run.end();
}, 120000);

it.each([['oldest', 'rail', 'last-screw', 'Screw it back', C.RAIL_AT.at], ['worst', 'fan', 'fan-turns', 'Wind it round', C.FAN_AT.at]] as const)('%s: the %s is mended, the sign goes up, and it is paid', async (answer, step, cue, word, where) => {
  const p = await place(at(step, PAST, answer), where), { quests, till, run } = p; await p.go(.3); expect(p.word()).toBe(word); held(p, word); await till(() => p.cues.includes(cue), 3, 'what it was for'); await till(() => quests.step(ID)?.id === 'sign', 18, 'the sign');
  await p.stands(C.HAULS.at); expect(run.cast.has(SHE)).toBe(true); held(p, 'Haul it up'); await till(() => p.talks.includes(`${ID}/hanging`), 8, 'left, left'); await till(() => quests.done(ID), 10, 'done'); run.end();
}, 120000);

it.each(['oldest', 'worst'])('a week later, %s: she stands by her list', async (answer) => {
  const p = await place({ over: [...over(20), { id: ID, how: 'done' }], chose: { [`${ID}.first`]: answer } }, C.HAULS.at); await p.stands({ ...C.READS, x: C.READS.x - 2 }); await p.till(() => p.cues.includes('passing-by'), 6, 'she speaks'); expect(p.run.cast.has('rail-woman')).toBe(answer === 'oldest'); expect(p.run.cast.has('fan-man')).toBe(answer === 'worst'); p.run.end();
}, 60000);

it('before all is over nobody asks him in', async () => { const p = await place({ over: over(19) }); await p.go(2); expect(p.run.offers()).toEqual([]); p.run.end(); }, 60000);
