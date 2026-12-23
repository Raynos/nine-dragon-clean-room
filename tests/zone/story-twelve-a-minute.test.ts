// Twelve a Minute, by its own feet and buttons: the man with the sheet of paper, her door, six squeezes, both answers at the knock, the battery from the ward; and what is there later.
import * as THREE from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Fight } from '../../src/combat/fight';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { GridNav } from '../../src/foes/nav';
import { Carrier } from '../../src/kit/carry';
import { before, DOORS, FLAT, HER_STREET, HIS_STREET } from '../../src/districts/kite-stair/tam-flat';
import { mark } from '../../src/districts/white-wards/where';
import { Mmo } from '../../src/mmo/state';
import { story as is } from '../../src/one/stories/city/twelve-a-minute';
import { Haul } from '../../src/zone/haul';
import { type Base, Open } from '../../src/zone/open';
import { holds, placeIn } from '../../src/zone/rooms/card';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { Ring } from '../combat/ring';

vi.mock('../../src/zone/stories/gets-up', () => ({ GetsUp: class { tick() { return false; } stop() {} } }));
const ID = 'twelve-a-minute', MAN = 'man-downstairs', SHE = 'mrs-tam', over = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `m${i + 1}`, how: 'done' })), DOOR = before(HER_STREET, DOORS, .9), BED = mark(5, -.98, -1.85, 180, .05).at;
/** two streets and the walk before the bed in the ward */
const floor = (p: { x: number; y: number; z: number }) => ({ tone: 'floor' as const, x: p.x, y: p.y - .5, z: p.z, hx: 5, hy: .5, hz: 5 });
async function place(save: Record<string, unknown>, at: { x: number; y: number; z: number } = DOOR) {
  const m = new Map<string, string>(), s: Shelf = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }, visit = new Visit(new City(s), s), { quests } = visit; Object.assign(quests.save, save);
  const phys = await Physics.create(), spawn = { ...at, y: at.y + .05 }, ground = new Place(phys, { solids: [floor(before(HIS_STREET, 0, 3)), floor(before(HER_STREET, 0, 3)), floor(BED)], anchors: [], updrafts: [], labels: [], spawn }), hero = new Carrier(ground, spawn);
  const r = new Ring(new Fight({ level: 18, seed: 7, place: ground, hero, nav: new GridNav(phys, { min: { x: at.x - 9, y: at.y - 1, z: at.z - 9 }, max: { x: at.x + 9, y: at.y + 5, z: at.z + 9 } }) })), talks: string[] = [], cues: string[] = [], scenes: (string | null)[] = []; let pressed = false;
  const game = { id: 'city', sound() {}, scene: new THREE.Scene(), hero, fight: r.fight, camera: new THREE.PerspectiveCamera(), extras: new Set(), light: {}, armed: true, line: null, cam: { yaw: 0, pitch: 0, kick() {} }, marks: {}, him: { group: new THREE.Group() }, hand: r.hand, enter: (id: string | null) => void scenes.push(id), cue: (n: string) => void cues.push(n), said: () => true,
    put: (p: { at: { x: number; y: number; z: number }; facing: number }) => hero.teleport({ ...p.at }, p.facing), talk: (id: string) => { talks.push(id); let n = 0; return { hands: 'none', tick: () => (++n > 5 ? 'done' : 'on'), stop() {} }; } } as unknown as Game;
  const input = { consume: () => { const was = pressed; pressed = false; return was; }, letGo() {}, move: { x: 0, y: 0 } }, base = { place: 'city', game, visit, fight: r.fight, input, clock: visit.city.clock, mmo: new Mmo(), haul: new Haul(visit, quests.book.get('m3')!), ground: { name: 'The city' }, soon: () => visit.keep() } as unknown as Base; let run!: Run;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, is); await run.begin(); return { tick: (dt) => { run.tick(dt); o.offers(run.offers()); }, end: () => run.end() }; } }]);
  const tick = (): void => { zone.tick(1 / 60); r.tick(); for (const e of game.extras) { e.tick?.(1 / 60); (e as { draw?(dt: number): void }).draw?.(1 / 60); } }, go = async (secs: number): Promise<void> => { for (let i = 0; i < secs * 60; i++) { tick(); if (i % 15 === 0) await new Promise((q) => { setTimeout(q, i % 60 ? 0 : 4); }); } };
  const till = async (yes: () => boolean, secs: number, what = ''): Promise<void> => { for (let i = 0; i < secs * 4 && !yes(); i++) await go(.25); expect(yes(), what).toBe(true); }, word = (): string | null => zone.playing.use?.()?.word ?? zone.playing.prompt?.text ?? null, inside = (): boolean => holds(FLAT, hero.pos);
  const use = async (w: string): Promise<void> => { expect(word()).toBe(w); (zone.playing.use!()! as { press(): void }).press(); await go(.3); }, squeeze = async (): Promise<void> => { pressed = true; await go(.1); };
  /** his knock is answered after a moment */ const knocks = async (): Promise<void> => { await use('Knock'); await till(inside, 5, 'he is in'); };
  await go(.3); return { quests, run, hero, go, till, use, word, squeeze, knocks, inside, talks, cues, scenes, game, visit, r };
}
const PAST = ['sheet', 'flat', 'bag', 'door'], at = (step: string, past: readonly string[], answer?: string) => ({ over: over(17), on: { [ID]: step }, past: { [ID]: [...past] }, chose: answer ? { [`${ID}.door`]: answer } : {} });

it('begins with the man downstairs, goes up to her door and into the flat', async () => {
  const p = await place({ over: over(17) }, before(HIS_STREET, .9, 2)), { quests, till, run } = p; expect(run.cast.has(MAN)).toBe(true); await p.use('Talk'); await till(() => quests.step(ID)?.id === 'flat', 6, 'he sends him up'); expect(p.talks).toEqual([`${ID}/sheet`]);
  p.hero.teleport({ ...DOOR, y: DOOR.y + .05 }, 0); await p.go(.5); expect(p.scenes).toContain(`${ID}/door-notes`); await p.knocks(); expect(run.cast.has(SHE) && run.cast.has('hin')).toBe(true); await till(() => quests.step(ID)?.id === 'bag', 8, 'she shows him'); run.end();
}, 120000);

it('lets nobody squeeze too fast, helps whoever waits too long, and ends after six', async () => {
  const p = await place(at('bag', ['sheet', 'flat'])), { quests, till, cues } = p; await p.knocks(); await till(() => p.word() === 'Squeeze', 6, 'the bag'); await p.squeeze(); expect(cues).toContain('squeezes-too-fast'); expect(cues).not.toContain('six-squeezes');
  // (once he does nothing: her hand does it, and that one is not his)
  await p.go(7); for (let n = 0; n < 6; n++) { expect(quests.step(ID)?.id).toBe('bag'); await p.go(3.3); await p.squeeze(); } await till(() => cues.includes('six-squeezes'), 4, 'six'); await till(() => p.talks.includes(`${ID}/knock`), 8, 'somebody knocks'); p.run.end();
}, 120000);

it('open: the man takes the bag, the sheet has six names, and in the dark night the stair is full', async () => {
  const p = await place(at('door', PAST.slice(0, 3))), { quests, till, run } = p; await p.knocks(); await till(() => p.talks.includes(`${ID}/knock`), 6, 'the knock'); quests.choose(ID, 'door', 'open'); await till(() => p.talks.includes(`${ID}/open`), 8, 'they are there'); expect(run.cast.has('on the stair 4')).toBe(true);
  await till(() => quests.done(ID), 6, 'done'); await till(() => p.cues.includes('takes-the-bag'), 12, 'he has it'); await till(() => p.word() === null && run.offers().some((o) => o.word === 'Go out'), 16, 'he may go'); p.hero.teleport(placeIn(FLAT, 0, 1.6, .05), 0); await p.go(.3); await p.use('Go out'); expect(p.inside()).toBe(false); run.end();
  const b = await place({ over: [...over(19), { id: ID, how: 'done' }], on: { m20: 'street' }, chose: { [`${ID}.door`]: 'open' } }); await b.go(1); expect(b.cues).toContain('dark-stair'); expect(b.run.cast.has(MAN) && b.run.cast.has('on the stair 0')).toBe(true); b.run.end();
}, 120000);

it('shut: a battery from under a bed, carried up in both arms', async () => {
  const p = await place(at('shut', PAST, 'shut')), { quests, till, run, hero } = p; await p.knocks(); await till(() => quests.step(ID)?.id === 'clinic', 8, 'to the clinic'); hero.teleport(placeIn(FLAT, 0, 1.6, .05), 0); await p.go(.3); await p.use('Go out');
  hero.teleport({ ...BED, y: BED.y + .05 }, 0); await till(() => p.cues.includes('under-the-bed'), 6, 'the nurse'); await p.use('Lift'); expect(quests.step(ID)?.id).toBe('battery'); await till(() => hero.how === 'front', 3, 'he has it'); hero.teleport({ ...DOOR, y: DOOR.y + .05 }, 0); await p.go(.5); await p.knocks(); expect(hero.how).toBe(null); await till(() => quests.done(ID), 8, 'done'); await till(() => run.offers().some((o) => o.word === 'Go out'), 6, 'he may go'); run.end();
  // whoever opens the page again on the way has it in his arms still
  const b = await place(at('battery', [...PAST, 'shut', 'clinic'], 'shut')); await b.go(1); expect(b.hero.how).toBe('front'); b.run.end(); expect(b.hero.how).toBe(null);
}, 120000);

it.each(['open', 'shut'])('a week later, %s: she says how it is', async (answer) => {
  const p = await place({ over: [...over(18), { id: ID, how: 'done' }], chose: { [`${ID}.door`]: answer } }); await p.till(() => p.cues.includes('passing-by'), 6, 'she speaks'); if (answer === 'shut') await p.till(() => !p.run.cast.has(SHE), 9, 'she shuts it'); p.run.end();
}, 60000);

it('too late: nobody is there, and nothing thumps', async () => { const p = await place({ over: over(20), past: { m20: ['street'] } }); await p.go(6); expect(p.run.cast.has(MAN)).toBe(false); expect(p.run.offers()).toEqual([]); p.run.end(); }, 60000);
