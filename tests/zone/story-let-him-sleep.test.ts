// Let Him Sleep, by its own feet and buttons: the talk at the small window, in over the balcony, past the two before their wall of light, her room and his, and both
// answers down to the street; and what one finds on the front step after the ending.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { CRADLES, FRONT, irons } from '../../src/districts/four-towers/cradles';
import * as F from '../../src/districts/four-towers/flat';
import { Y } from '../../src/districts/four-towers/plan';
import { M } from '../../src/metrics';
import { Mmo } from '../../src/mmo/state';
import { story as is } from '../../src/one/stories/four-towers/let-him-sleep';
import { Haul } from '../../src/zone/haul';
import { type Base, Open } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const ID = 'let-him-sleep', TOP = CRADLES[3], CRADLE = { x: FRONT - .75, y: TOP.y - .5, z: -162, hx: .7, hy: .5, hz: 3.4 }, ROAD = { x: 131, y: Y - .5, z: -140, hx: 6, hy: .5, hz: 60 };
/** the highest cradle and the road, and nothing else: whatever carries him inside is the story's own */
async function place(done: Record<string, unknown> = {}) {
  const m = new Map<string, string>(), s: Shelf = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }, visit = new Visit(new City(s), s), { quests } = visit; Object.assign(quests.save, done);
  const r = await ring({ level: 16, boxes: [CRADLE, ROAD], at: { x: CRADLE.x, y: TOP.y + .05, z: -163.5 } }), talks: string[] = [], cues: string[] = [], sounds: string[] = [], hold = { on: false }, { hero } = r, haul = new Haul(visit, quests.book.get('m3')!); let run!: Run;
  const game = { id: 'city', sound: (id: string) => void sounds.push(id), scene: new THREE.Scene(), hero, fight: r.fight, camera: new THREE.PerspectiveCamera(), extras: new Set(), light: {}, armed: true, line: null, cam: { yaw: 0, kick() {} }, marks: {}, hand: { isHeld: () => hold.on }, wears() {}, enter() {}, said: () => true, cue: (c: string) => cues.push(c), talk: (id: string) => { talks.push(id); let n = 0; return { hands: 'none', tick: () => (n++ ? 'done' : 'on'), stop() {} }; }, put: (w: { at: { x: number; y: number; z: number }; facing: number }) => hero.teleport(w.at, w.facing) } as unknown as Game;
  const base = { place: 'x', game, visit, fight: r.fight, input: {}, clock: visit.city.clock, mmo: new Mmo(), haul, ground: { name: 'The Four Towers' }, soon: () => visit.keep() } as unknown as Base;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, { ...is, roles: Object.fromEntries(Object.entries(is.roles).map(([w, role]) => [w, { ...role, face: undefined }])) }); await run.begin(); return { tick: (dt) => { run.tick(dt); o.offers(run.offers()); }, end: () => run.end() }; } }]);
  const all = (): void => { zone.tick(1 / 60); r.tick(); for (const e of game.extras) { e.tick?.(1 / 60); (e as { draw?(dt: number): void }).draw?.(1 / 60); } };
  const go = async (secs: number): Promise<void> => { for (let i = 0; i < secs * 60; i++) { all(); if (i % 30 === 0) await Promise.resolve(); } }, till = async (yes: () => boolean, secs: number): Promise<void> => { for (let i = 0; i < secs * 4 && !yes(); i++) await go(.25); expect(yes()).toBe(true); };
  const use = async (word: string): Promise<void> => { const u = zone.playing.use?.(); expect(u?.word).toBe(word); (u as { press(): void }).press(); await go(.3); };
  /** on his own feet, by the flat's metres. `soft`: how far the stick is pushed (this hero is the bare one, whom the rules can't slow down: 0.36 is the pace they hold him to) */
  const walk = async (x: number, z: number, secs = 12, soft = 1): Promise<number> => { const p = F.at(x, z); let off = 9; for (let i = 0; i < secs * 60; i++) { const dx = p.x - hero.pos.x, dz = p.z - hero.pos.z; if ((off = Math.hypot(dx, dz)) < .3) break; r.look.yaw = Math.atan2(dx, dz) + Math.PI; r.hand.move.y = soft; all(); } r.hand.move.y = 0; await go(.2); return off; };
  await go(.3); return { hold, visit, quests, run, zone, hero, go, till, use, walk, talks, cues, sounds, game };
}
const M15 = { over: Array.from({ length: 15 }, (_, i) => ({ id: `m${i + 1}`, how: 'done' })), on: { m16: 'gardens' }, past: { m16: ['ridge'] } };
type Place = Awaited<ReturnType<typeof place>>;
const at = (step: string, past: readonly string[], chose: Record<string, string> = {}) => ({ over: structuredClone(M15.over), on: { ...M15.on, [ID]: step }, past: { ...M15.past, [ID]: [...past] }, chose });
/** the quiet way: round the boards, behind their backs */
const WAY = [[3, .8], [3, -2.6], [0, -3.4], [-.05, -5.4], [1.7, -6.6], [2.1, -9.4], [4.3, -14.6]] as const;
const local = ({ hero: { pos } }: Place) => ({ x: pos.x - F.O.x, y: pos.y - F.O.y, z: pos.z - F.O.z });

it('hangs four irons that his hook reaches from below, each over the rail of its cradle', () => {
  let from = { x: 133.2, y: Y, z: -157 }; for (const [i, h] of irons.entries()) { const [x, y, z] = h.at; expect(Math.hypot(x - from.x, y - from.y - M.grappleFrom, z - from.z), h.id).toBeLessThan(M.grappleRange - .5); expect(y - M.hookArrive - M.grappleFrom - h.floor).toBeGreaterThan(1.1); const a = h.turn * Math.PI / 180, c = CRADLES[i]!; from = { x: x + Math.sin(a) * h.in!, y: h.floor, z: z + Math.cos(a) * h.in! }; expect(from.z).toBeGreaterThan(c.z0 + .8); expect(from.z).toBeLessThan(c.z1 - .8); expect(from.y).toBe(c.y); }
});

it('begins at the small window, and gets him past the two of them to her door', async () => {
  const p = await place(structuredClone(M15)), { run, use, talks, quests, hero, walk, go, till } = p; expect(run.open).toBe(true); expect(run.cast.has('mui')).toBe(true);
  await use('Talk'); await go(.5); expect(talks).toEqual([`${ID}/window`]); expect(quests.step(ID)?.id).toBe('flat'); hero.teleport({ x: CRADLE.x, y: TOP.y + .05, z: -160.4 }, 0); await go(.2); await use('Climb in'); expect(local(p).y).toBeCloseTo(0, 0); await go(.4);
  // (her door is shut: he can't get past it)
  for (const [x, z] of WAY) expect(await walk(x, z, 20, .36), `${x}, ${z}`).toBeLessThan(.31); await walk(4.4, -19, 3, .36); expect(local(p).z).toBeGreaterThan(-16.4); await walk(4.4, -15.2, 4, .36);
  await use('Turn the key'); await till(() => quests.step(ID)?.id !== 'flat', 6); expect(run.cast.has('yat-father')).toBe(true); await go(1.5); expect(talks).toContain(`${ID}/her-room`); expect(quests.step(ID)?.id).toBe('bag');
}, 60000);

it('sends him back to the balcony if he runs behind them', async () => {
  const p = await place(at('flat', ['window'])), { hero, use, walk, go } = p; hero.teleport({ x: CRADLE.x, y: TOP.y + .05, z: -160.4 }, 0); await go(.2); await use('Climb in'); await go(.4);
  for (const [x, z] of WAY.slice(0, 5)) await walk(x, z); await walk(2.1, -9.4, 1.2); expect(local(p).z).toBeGreaterThan(-2); expect(p.quests.step(ID)?.id).toBe('flat');
}, 60000);

it('has a guard before her door: seen in his lamp one stands at the balcony again, and from behind one lays him down', async () => {
  const p = await place(at('flat', ['window'])), { hero, use, go, till, run, zone } = p; hero.teleport({ x: CRADLE.x, y: TOP.y + .05, z: -160.4 }, 0); await go(.2); await use('Climb in'); await go(.3); const guard = run.cast.get('corridor-guard'), puts = (dz: number): void => hero.teleport({ x: guard.pos.x, y: F.O.y + .03, z: guard.pos.z + dz }, 0);
  await till(() => guard.walking && guard.pos.z > F.O.z - 13, 8); puts(3); await go(.9); expect(local(p).z).toBeGreaterThan(-1); expect(p.quests.step(ID)?.id).toBe('flat');
  await till(() => guard.walking && guard.pos.z > F.O.z - 12, 10); puts(-1.1); await go(.1); expect(zone.playing.use?.()?.word).toBe('Take him down'); await use('Take him down'); expect(guard.st.mode).toBe('down'); puts(3); await go(1); expect(local(p).z).toBeLessThan(-5); expect(guard.st.mode).toBe('down');
}, 60000);

it('shows him the bag, and asks her question on the floor beside it', async () => {
  const p = await place(at('bag', ['window', 'flat', 'room'])), { hero, use, walk, go, till, quests, cues, talks } = p; hero.teleport({ x: CRADLE.x, y: TOP.y + .05, z: -160.4 }, 0); await go(.2); await use('Climb in'); expect(local(p).z).toBeLessThan(-14); await go(.4);
  await walk(4.4, -17.4); await walk(4.2, -18.1); await walk(1.5, -18.2); await go(1); await walk(-.2, -19.2); await till(() => p.zone.playing.use?.()?.word === 'Look under the bed', 8); await use('Look under the bed'); await till(() => quests.step(ID)?.id === 'yat', 12); expect(cues).toContain('has-seen-the-bag'); await go(1); expect(talks).toContain(`${ID}/nursery`);
}, 60000);

const inside = async (p: Place, x: number, z: number, down = false): Promise<void> => { p.hero.teleport({ x: CRADLE.x, y: TOP.y + .05, z: -160.4 }, 0); await p.go(.2); await p.use('Climb in'); await p.go(.3); if (!down) { p.hero.teleport({ ...F.at(x, z), y: F.O.y + .05 }, 0); await p.go(.2); } };
it('wakes him: the whole tower hears it, four come through the sheets, and they go down', async () => {
  const p = await place(at('yat', ['window', 'flat', 'room', 'bag'])), { quests, run, till, go, cues, game, walk, use, hero } = p; await inside(p, .8, -18.8); quests.choose(ID, 'yat', 'wake'); await go(.3); expect(quests.step(ID)?.id).toBe('laundry');
  await till(() => cues.includes('he-wakes'), 6); expect(run.cast.has('yat')).toBe(true); await till(() => F.below(hero.pos), 30); expect(cues).toContain('she-is-at-the-door'); await go(1.5);
  const { fight } = game; let most = 0; for (let i = 0; i < 300 && quests.step(ID)?.id === 'laundry'; i++) { fight.fighter.hp = fight.fighter.maxHp; const on = fight.foes.filter((f) => f.alive && !f.yielded); most = Math.max(most, on.length); for (const f of on) { expect(F.holds(f.pos)).toBe(true); if (i % 6 === 5) { f.hp = 0; (f as unknown as { die(by: string): void }).die('hero'); } } await go(.25); }
  expect(most).toBe(2); expect(quests.step(ID)?.id).toBe('lift'); await walk(0, -12); await walk(0, -18.9); await use('Pull the lever');
  // nine landings pass, each lit from when it is over their heads, and none before; under them it stays dark
  const lit = new Set<number>(), stands = (): { y: number; on: boolean }[] => run.props.group.children.filter((g) => g.visible && Math.abs(g.position.z - (F.O.z + F.WELL.z1 - .04)) < .001).map((g) => ({ y: g.position.y - F.O.y - F.DOWN, on: g.userData.lit === true })); await till(() => stands().length > 0, 6); await till(() => { for (const { y, on } of stands()) if (on) { expect(y).toBeGreaterThan(1.7); lit.add(Math.round((y - run.props.group.children.find((g) => g.userData.first)!.position.y + F.O.y + F.DOWN) / F.FLOOR_HIGH)); } else if (y > 1.8) expect(lit.size).toBe(9); return hero.pos.y < Y + 1; }, 40); expect(lit.size).toBe(9);
  await go(2.5); expect(quests.step(ID)?.id).toBe('step'); await go(.5); expect(run.cast.has('cliff-porter')).toBe(true); expect(run.cast.has('mui')).toBe(true); expect(p.visit.earner.total).toBeGreaterThan(0);
}, 120000);

it('lets him sleep: nobody stops them, and she counts up what they will not know', async () => {
  const p = await place(at('yat', ['window', 'flat', 'room', 'bag'])), { quests, run, till, go, cues, game, walk, use, hero } = p; await inside(p, .8, -18.8); quests.choose(ID, 'yat', 'sleep'); await go(.3); expect(quests.step(ID)?.id).toBe('lift');
  await walk(4.2, -18.1); await walk(4.4, -16.4); await walk(2.6, -15); await till(() => p.zone.playing.use?.()?.word === 'Go down with her', 20); await use('Go down with her'); await go(.5); expect(F.below(hero.pos)).toBe(true); expect(run.cast.has('tower-watch')).toBe(true); expect(game.fight.foes).toHaveLength(0);
  await walk(0, -3); await walk(0, -18.9); await use('Pull the lever'); await till(() => cues.includes('the-lift-goes-down'), 8); await till(() => hero.pos.y < Y + 1, 40); await go(2.5); expect(quests.step(ID)?.id).toBe('door');
}, 120000);

for (const how of ['wake', 'sleep'] as const) it(`has them on the front step after the ending: ${how}`, async () => {
  const over = Array.from({ length: 20 }, (_, i) => ({ id: `m${i + 1}`, how: 'done' })), p = await place({ over, on: { [ID]: how === 'wake' ? 'step' : 'door' }, past: { [ID]: ['window', 'flat', 'room', 'bag', 'yat', 'laundry', 'lift'] }, chose: { [`${ID}.yat`]: how } }), { run, hero, go, till, talks, quests, cues, use } = p;
  hero.teleport({ x: 133.4, y: Y + .05, z: -153.6 }, 0); await go(.5); expect(cues).toContain('foot-of-the-tower');
  if (how === 'wake') { for (const w of ['mui', 'yat', 'nin']) expect(run.cast.has(w), w).toBe(true); hero.teleport({ x: 134.1, y: Y + .05, z: -154.6 }, 0); await go(.2); await use('Talk'); await go(.5); expect(talks).toEqual([`${ID}/step`]); expect(quests.done(ID)).toBe(true); expect(run.cast.has('nin')).toBe(true); return; }
  expect(run.cast.has('yat')).toBe(false); await till(() => talks.length > 0, 8); expect(run.cast.has('yat')).toBe(true); await go(5); expect(run.cast.has('yat')).toBe(false); expect(quests.done(ID)).toBe(false); hero.teleport({ x: 133.4, y: Y + .05, z: -142 }, 0); await go(.5); expect(quests.done(ID)).toBe(true); expect(run.cast.has('mui')).toBe(true); expect(run.cast.has('yat')).toBe(false);
  // (the second time the door stands open a hand's width; the third time he sits there too)
  for (let i = 0; i < 2; i++) { hero.teleport({ x: 133.4, y: Y + .05, z: -153.6 }, 0); await go(.3); hero.teleport({ x: 133.4, y: Y + .05, z: -100 }, 0); await go(.3); } expect(run.cast.has('yat')).toBe(true);
}, 60000);
