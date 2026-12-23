// The Other Pot, by its own feet and buttons: the boy on the bins, into the third kitchen, the pot, the jars or the bell, the bodyguard, and what is there afterwards.
import * as THREE from 'three/webgpu';
import { afterEach, expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { JARS, OIL, ROOM, spot, STOVE } from '../../src/districts/cloud-gardens/kitchen';
import { DOOR, Y } from '../../src/districts/cloud-gardens/where';
import { Mmo } from '../../src/mmo/state';
import { story as is } from '../../src/one/stories/cloud-gardens/the-other-pot';
import { Haul } from '../../src/zone/haul';
import { type Base, Open } from '../../src/zone/open';
import { holds, hull } from '../../src/zone/rooms/card';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const ID = 'the-other-pot', HOUSE = { x: 214.6, y: 405.75, z: -106.16, hx: 7.57, hy: 10.75, hz: 8.7 };
/** the garden before the door, and the one house behind the white wall */
async function place(done: Record<string, unknown> = {}) {
  const m = new Map<string, string>(), s: Shelf = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }, visit = new Visit(new City(s), s), { quests } = visit; Object.assign(quests.save, done);
  const r = await ring({ level: 16, boxes: [{ x: 214, y: Y - .5, z: -125, hx: 12, hy: .5, hz: 10.2 }, HOUSE], at: { x: 211.4, y: Y + .05, z: -118 } }), talks: string[] = [], cues: string[] = [], sounds: string[] = [], { hero } = r, haul = new Haul(visit, quests.book.get('m3')!); let run!: Run;
  const game = { id: 'city', sound: (id: string) => void sounds.push(id), scene: new THREE.Scene(), hero, fight: r.fight, camera: new THREE.PerspectiveCamera(), extras: new Set(), light: {}, armed: true, line: null, cam: { yaw: 0, pitch: 0, kick() {} }, marks: {}, hand: { isHeld: () => false }, wears() {}, enter() {}, said: (scene: string) => !/-jars$/.test(scene), says: (id: string) => { cues.push(id); return () => undefined; }, cue: (c: string) => cues.push(c), talk: (id: string) => { talks.push(id); let n = 0; return { hands: 'none', tick: () => (n++ ? 'done' : 'on'), stop() {} }; }, put: (w: { at: { x: number; y: number; z: number }; facing: number }) => hero.teleport(w.at, w.facing) } as unknown as Game;
  const base = { place: 'x', game, visit, fight: r.fight, input: { letGo() {}, frees() { return () => {}; }, lock() {}, consume: () => false, device: 'desktop', move: { x: 0, y: 0 } }, clock: visit.city.clock, mmo: new Mmo(), haul, ground: { name: 'Cloud Gardens' }, soon: () => visit.keep() } as unknown as Base;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, is); await run.begin(); return { tick: (dt) => { run.tick(dt); o.offers(run.offers()); }, end: () => run.end() }; } }]);
  const go = async (secs: number): Promise<void> => { for (let i = 0; i < secs * 60; i++) { zone.tick(1 / 60); r.tick(); for (const e of game.extras) { e.tick?.(1 / 60); if (i % 6 === 0) e.draw?.(.1); } if (i % 30 === 0) await Promise.resolve(); } };
  const use = async (word: string): Promise<void> => { const u = zone.playing.use?.(); expect(u?.word).toBe(word); (u as { press(): void }).press(); await go(.3); };
  const walk = async (x: number, z: number): Promise<void> => { for (let i = 0; i < 400; i++) { const dx = x - hero.pos.x, dz = z - hero.pos.z; if (Math.hypot(dx, dz) < .25) break; r.look.yaw = Math.atan2(dx, dz) + Math.PI; r.hand.move.y = 1; zone.tick(1 / 60); r.tick(); for (const e of game.extras) e.tick?.(1 / 60); } r.hand.move.y = 0; await go(.3); };
  const inside = async (x: number, z: number): Promise<void> => { const q = spot(x, z); await walk(q.x, q.z); };
  await go(.3); return { r, mmo: base.mmo, visit, quests, run, zone, hero, go, use, walk, inside, talks, cues, sounds, game };
}
type Placed = Awaited<ReturnType<typeof place>>;
const M15 = { over: Array.from({ length: 15 }, (_, i) => ({ id: `m${i + 1}`, how: 'done' })) }, at = (step: string, past: string[]): Record<string, unknown> => ({ ...structuredClone(M15), on: { [ID]: step }, past: { [ID]: past } });
const door = { x: DOOR.x, z: DOOR.z - .8 };
/** buttons that a finger presses, without a page */
const buttons: { says: string; click(): void }[] = [];
const paged = (): void => { (globalThis as { document?: unknown }).document = { pointerLockElement: null, exitPointerLock() {}, body: { append() {}, classList: { add() {}, remove() {} } }, createElement: () => { const el = { style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, append() {}, addEventListener() {}, removeEventListener() {}, onclick: null as (() => void) | null, /* (its label comes with the first picture, and stays) */ named: '', getAttribute(k: string) { return k === 'aria-label' ? el.named : null; }, setAttribute(k: string, v: string) { if (k === 'aria-label') el.named = v; if (k === 'aria-label' && / (jar|black pot)$/.test(v)) buttons.push({ says: v, click: () => el.onclick?.() }); }, remove() {} }; return el; } }; };
afterEach(() => { delete (globalThis as { document?: unknown }).document; buttons.length = 0; });

it('lies whole inside the one house behind the white wall', () => { const h = hull(ROOM); for (const [k, l] of [['x', 'hx'], ['y', 'hy'], ['z', 'hz']] as const) { expect(h[k] - h[l], `${k} from`).toBeGreaterThanOrEqual(HOUSE[k] - HOUSE[l] - .01); expect(h[k] + h[l], `${k} to`).toBeLessThanOrEqual(HOUSE[k] + HOUSE[l] + .01); } });

it('begins with the boy on the bins, and leads through the door to the blue pot', async () => {
  const { run, hero, use, walk, inside, talks, quests, go, game } = await place(structuredClone(M15)); expect(run.open).toBe(true); expect(run.cast.has('kitchen-boy')).toBe(true);
  await use('Talk'); await go(1); expect(talks).toEqual([`${ID}/bins`]); expect(quests.step(ID)?.id).toBe('blue');
  await walk(door.x, door.z); await use('Go in'); expect(holds(ROOM, hero.pos)).toBe(true); expect(run.cast.has('bik-ha')).toBe(true); expect(run.cast.has('kitchen-boy')).toBe(false); expect(game.fight.dens.quiet?.(hero.pos), 'no gang wakes while he is in').toBe(true);
  // its walls and its things hold him
  for (const [x, z] of [[5, 0], [-5, -.6], [-.4, -4], [2, 4]] as const) { await inside(x, z); expect(holds(ROOM, hero.pos, -.2), `he stands at ${hero.pos.x}, ${hero.pos.z}`).toBe(true); expect(hero.pos.y).toBeCloseTo(Y, 1); await inside(0, .4); }
  await inside(2.1, -1.5); await use('Look at the blue pot'); await go(2.5); expect(talks).toEqual([`${ID}/bins`, `${ID}/kitchen`, `${ID}/shelf`]);
  // out again: the house is solid as before, and nothing of the kitchen is left
  await inside(0, 2.4); await use('Go out'); expect(hero.pos.z).toBeLessThan(DOOR.z); expect(run.cast.has('bik-ha')).toBe(false); expect(game.fight.dens.quiet ?? null).toBe(null); await walk(DOOR.x + 2, -110); expect(hero.pos.z).toBeLessThan(HOUSE.z - HOUSE.hz);
}, 60000);

/** he stands up to the bodyguard until that one is beaten */
async function beats({ go, game, hero, r }: Placed): Promise<void> {
  const { fight } = game; let near = Infinity, moved = 0, from: { x: number; z: number } | null = null; await go(2.2); const f = fight.foes.find((q) => q.alive)!; expect(f, 'he comes in').toBeTruthy(); from = { ...f.pos };
  { const q = spot(1.6, 1.1); hero.teleport({ ...q, y: Y + .05 }, 0); } for (let i = 0; i < 24; i++) { fight.fighter.hp = fight.fighter.maxHp; await go(.25); near = Math.min(near, Math.hypot(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z)); moved = Math.max(moved, Math.hypot(f.pos.x - from.x, f.pos.z - from.z)); expect(holds(ROOM, f.pos, .1), 'he stays in the kitchen').toBe(true); expect(f.pos.y).toBeCloseTo(Y, 0); }
  expect(moved, 'he crosses the kitchen').toBeGreaterThan(2.5); expect(near, 'he comes up to him').toBeLessThan(1.9); expect(f.name ?? f.kind.name).toBe('Bodyguard'); expect(r.fighter.down).toBeFalsy();
}

it('three jars out of twenty: wrong, and the boy shakes his head; right, and the bodyguard walks in', async () => {
  const p = await place(at('pot', ['bins', 'blue', 'kitchen'])), { quests, use, walk, inside, go, cues, zone, game, run, sounds } = p; quests.choose(ID, 'pot', 'cook'); await go(.3); expect(quests.step(ID)?.id).toBe('jars');
  await walk(door.x, door.z); await use('Go in'); await inside(.1, -1); paged(); await use('Take a pan'); (zone.playing as { draw?(dt: number): void }).draw?.(.1); expect(buttons.length).toBe(21); expect(buttons.at(-1)!.says).toBe('The black pot');
  const press = (id: string): void => { buttons[Object.keys(JARS).indexOf(id)]!.click(); }; for (const id of ['orange-peel', 'ginger', 'pepper']) press(id); await go(1); expect(cues).toContain('wrong-soup'); expect(quests.step(ID)?.id).toBe('jars');
  buttons.at(-1)!.click(); await go(.3); for (const id of ['orange-peel', 'ginger', 'dates']) press(id); await go(1.5); expect(cues).toContain('right-soup'); expect(cues, 'said over the shelf, where a scene would wait').toContain(`${ID}/right-jars.measure`); expect(cues).toContain(`${ID}/wrong-jars.anything`); expect(quests.step(ID)?.id).toBe('bodyguard'); expect(zone.playing.prompt ?? null).toBe(null); delete (globalThis as { document?: unknown }).document;
  const wade = (): number | undefined => (p.hero as { wade?: number }).wade; await go(3); await beats(p); const f = game.fight.foes.find((q) => q.alive)!;
  // the oven, the oil, and her ladle
  { const q = spot(1.2, -1.2); p.hero.teleport({ ...q, y: Y + .05 }, 0); const w = spot(1.25, -1.3); f.pos.x = w.x; f.pos.z = w.z; } await go(.05); await use('Open the oven'); expect(sounds).toContain('clang'); p.hero.teleport({ ...spot(2.4, -1.2), y: Y + .05 }, 0); await go(.2); await use('Tip the oil over'); p.hero.teleport({ ...spot(OIL.x, OIL.z), y: Y + .05 }, 0); await go(.2); expect(wade()).toBe(.5);
  f.hp = 0; f.reel(.1, true); game.fight.remove(f); (f as { yielded: boolean }).yielded = true; await go(.5); expect(quests.done(ID)).toBe(true); expect(wade()).toBe(1); expect(run.cast.has('bik-ha')).toBe(true); expect(run.cast.has('kitchen-boy')).toBe(true);
  await inside(0, 2.4); await use('Go out'); expect(run.cast.has('kitchen-boy')).toBe(true); expect(cues).not.toContain('passing-by');
  // and in again for her broth, which costs nothing
  await walk(door.x, door.z); await use('Go in'); expect(run.cast.has('bik-ha')).toBe(true); expect(run.cast.has('kitchen-boy')).toBe(false); await inside(1.6, -.6); await use('Eat'); const { coins } = p.visit.earner.person; expect(p.mmo.shop?.buy('bik-has-broth')).toBe(true); expect(p.mmo.shop).toBe(null); expect(p.visit.earner.person.coins).toBe(coins);
}, 90000);

it('let it go up: the boy is sent home, she rings, and at the end the table is laid for one', async () => {
  const p = await place(at('pot', ['bins', 'blue', 'kitchen'])), { quests, use, walk, inside, go, game, run, sounds, talks } = p; quests.choose(ID, 'pot', 'serve'); await go(.3); expect(quests.step(ID)?.id).toBe('bell');
  await walk(door.x, door.z); await use('Go in'); await go(1.5); expect(talks).toContain(`${ID}/bell`); await go(5.5); expect(sounds).toContain('bell'); expect(run.cast.has('kitchen-boy')).toBe(false); expect(quests.step(ID)?.id).toBe('bodyguard'); expect(STOVE.x).toBeGreaterThan(0);
  await beats(p); const f = game.fight.foes.find((q) => q.alive)!; (f as { yielded: boolean }).yielded = true; await go(.5); expect(quests.done(ID)).toBe(true); expect(run.cast.has('deputy')).toBe(true); expect(run.cast.has('bik-ha'), 'she goes, with her bag').toBe(true); await go(6); expect(run.cast.has('bik-ha')).toBe(false); expect(sounds).toContain('gasp'); await inside(0, 2.4); await use('Go out'); expect(run.cast.has('deputy')).toBe(false);
  // one bowl is left on the range, once
  await walk(door.x, door.z); await use('Go in'); expect(run.cast.has('deputy')).toBe(false); expect(run.cast.has('bik-ha')).toBe(false); await inside(1.6, -.6); await use('Eat'); expect(p.mmo.shop?.buy('bik-has-broth')).toBe(true); await go(.2); expect(p.zone.playing.use?.()?.word ?? null).not.toBe('Eat');
  await inside(0, 2.4); await use('Go out'); await walk(door.x, door.z); expect(p.zone.playing.use?.()?.word ?? null).toBe(null);
}, 90000);

for (const how of ['cook', 'serve'] as const) it(`a week later the boy says one thing, and there is broth behind the door: ${how}`, async () => {
  const { quests, go, cues, run, zone, walk } = await place({ ...structuredClone(M15), on: { [ID]: 'pot' }, past: { [ID]: ['bins', 'blue', 'kitchen'] } }); quests.choose(ID, 'pot', how); quests.save.over.push({ id: ID, how: 'done' } as never); delete (quests.save.on as Record<string, unknown>)[ID];
  await go(1); expect(quests.done(ID)).toBe(true); expect(run.cast.has('kitchen-boy')).toBe(true); await go(1); expect(cues).toContain('passing-by'); await walk(door.x, door.z); expect(zone.playing.use?.()?.word ?? null).toBe('Go in');
}, 30000);
