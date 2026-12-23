// The Other Uncle, by its own feet and buttons: the gold jacket, through the crowd and nobody hurt, the talk at the rail, both answers, the old woman up to the porch; and what is there later.
import * as THREE from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import type { Game } from '../../pages/one/types';
import { solids as foot } from '../../src/districts/new-tower/foot';
import { Y } from '../../src/districts/new-tower/plan';
import { card } from '../../src/districts/sunken-court/card';
import { LOW, MID, STAIR, solids } from '../../src/districts/sunken-court/plan';
import { Mmo } from '../../src/mmo/state';
import { story as is } from '../../src/one/stories/sunken-court/the-other-uncle';
import { story as stool } from '../../src/one/stories/station-road/on-the-next-stool';
import { Haul } from '../../src/zone/haul';
import { type Base, Open } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

// (nobody is drawn here, so nobody is laid on a back either)
vi.mock('../../src/kit/people', async (real) => ({ ...(await real() as object), lendHat() {}, seat() {}, setDown() {} }));
const ID = 'the-other-uncle', TAO = 'court-old-woman'; Object.assign(card, { open: true });
const over = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `m${i + 1}`, how: 'done' }));
async function place(save: Record<string, unknown>, at = { x: 45.8, y: Y + .05, z: 143.6 }, story = is) {
  const m = new Map<string, string>(), s: Shelf = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }, visit = new Visit(new City(s), s), { quests } = visit; Object.assign(quests.save, save);
  const r = await ring({ level: 19, boxes: [...solids(), ...foot(false, true), { x: 60, y: Y - .5, z: 143.6, hx: 40, hy: .5, hz: 4 }], at }), { hero } = r, talks: string[] = [], cues: string[] = [], scenes: (string | null)[] = [];
  // (the ring's hero has no arms to carry with, and nobody is drawn here)
  Object.assign(hero, { busy: false, take: () => true, giveBack: () => [{ at: { ...hero.pos } }], empty() {} });
  const game = { id: 'city', sound() {}, scene: new THREE.Scene(), hero, fight: r.fight, camera: new THREE.PerspectiveCamera(), extras: new Set(), light: {}, armed: true, line: null, cam: { yaw: 0, kick() {} }, marks: {}, him: { group: new THREE.Group() }, hand: r.hand, enter: (id: string | null) => void scenes.push(id), cue: (n: string) => void cues.push(n), said: () => true,
    put: (p: { at: { x: number; y: number; z: number }; facing: number }) => hero.teleport({ ...p.at }, p.facing), talk: (id: string) => { talks.push(id); let n = 0; return { hands: 'none', tick: () => (++n > 5 ? 'done' : 'on'), stop() {} }; } } as unknown as Game;
  const base = { place: 'sunken-court', game, visit, fight: r.fight, input: {}, clock: visit.city.clock, mmo: new Mmo(), haul: new Haul(visit, quests.book.get('m3')!), ground: { name: 'The New Tower' }, soon: () => visit.keep() } as unknown as Base; let run!: Run;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, story); await run.begin(); return { tick: (dt) => { run.tick(dt); o.offers(run.offers()); }, end: () => run.end() }; } }]);
  const tick = (): void => { zone.tick(1 / 60); r.tick(); for (const e of game.extras) { e.tick?.(1 / 60); (e as { draw?(dt: number): void }).draw?.(1 / 60); } }, go = async (secs: number): Promise<void> => { for (let i = 0; i < secs * 60; i++) { tick(); if (i % 30 === 0) await Promise.resolve(); } };
  const till = async (yes: () => boolean, secs: number, what = ''): Promise<void> => { for (let i = 0; i < secs * 4 && !yes(); i++) await go(.25); expect(yes(), what).toBe(true); }, word = (): string | null => zone.playing.use?.()?.word ?? zone.playing.prompt?.text ?? null;
  const use = async (w: string): Promise<void> => { expect(word()).toBe(w); (zone.playing.use!()! as { press(): void }).press(); await go(.3); };
  const walk = async (x: number, z: number, secs = 14): Promise<number> => { let off = 9; for (let i = 0; i < secs * 60; i++) { const dx = x - hero.pos.x, dz = z - hero.pos.z; if ((off = Math.hypot(dx, dz)) < .3) break; r.look.yaw = Math.atan2(dx, dz) + Math.PI; r.hand.move.y = 1; tick(); if (i % 60 === 0) await Promise.resolve(); } r.hand.move.y = 0; await go(.1); return off; };
  await go(.3); return { quests, run, zone, hero, go, till, use, walk, word, talks, cues, scenes, game, visit, r };
}
const M19 = { over: over(18), on: { m19: 'studio' }, past: { m19: ['studio'] } }, at = (step: string, past: readonly string[], chose: Record<string, string> = {}) => ({ over: over(18), on: { ...M19.on, [ID]: step }, past: { ...M19.past, [ID]: [...past] }, chose });
const STEPS = ['jacket', 'rope', 'crowd', 'court', 'voice'] as const;

it('begins by itself at the gold jacket, and leads through the crowd to the rail', async () => {
  const p = await place(structuredClone(M19)), { quests, till, talks, r, zone, hero, word, go } = p; await till(() => quests.step(ID)?.id === 'crowd', 25, 'the crowd'); expect(talks).toContain(`${ID}/rope`);
  // each hand lifted off, each stick caught and given back, his face turned to the light
  const did = new Map<string, number>(); for (let i = 0; i < 60 * 150 && quests.step(ID)?.id === 'crowd'; i++) {
    const w = word(); if (w && i % 20 === 0) { did.set(w, (did.get(w) ?? 0) + 1); (zone.playing.use?.() as { press(): void } | null)?.press(); } if (w === 'Turn his face') r.hand.press('interact'); else r.hand.release('interact');
    r.look.yaw = Math.atan2(1, (143.6 - hero.pos.z) * .4) + Math.PI; r.hand.move.y = w ? 0 : 1; await go(1 / 60);
  }
  console.info('in the crowd', [...did]); expect(quests.step(ID)?.id).toBe('court'); r.hand.move.y = 0; expect(hero.pos.x).toBeGreaterThan(69); await p.walk(61, 146); await till(() => quests.step(ID)?.id === 'voice', 20, 'at the rail'); await go(1); expect(talks).toContain(`${ID}/court`);
}, 120000);

for (const voice of ['shing', 'own'] as const) it(`gets them up and carries the last one to the porch: ${voice}`, async () => {
  const p = await place(at('voice', STEPS.slice(0, 4)), { x: MID - 2, y: Y + .05, z: 145.6 }), { quests, run, till, go, use, walk, hero, cues, word } = p; quests.choose(ID, 'voice', voice); await go(.3); expect(quests.step(ID)?.id).toBe('porch');
  await till(() => cues.includes(voice === 'shing' ? 'lifts-one-hand' : 'takes-off-the-wig'), 20, 'his cue'); expect(run.cast.has(voice === 'shing' ? 'mr-tai' : 'mr-tai-bare')).toBe(true);
  await go(9); { const { pos } = hero, was = { ...pos }; hero.teleport({ x: 76.2, y: Y + .05, z: 143.4 }, 0); await go(1); expect(quests.done(ID), 'not without her').toBe(false); hero.teleport(was, 0); await go(.5); } await walk(MID, 147.8); await walk(MID, STAIR.z + 3.2); expect(hero.pos.y).toBeLessThan(LOW + .1); await walk(62.2, 151.7); await till(() => word() === 'Take her on your back', 12, 'she can be taken'); await use('Take her on your back'); await go(1);
  await walk(MID, 151.4); await walk(MID, 147.6); await walk(MID, 143.4); expect(hero.pos.y).toBeGreaterThan(Y - .1); await walk(76, 143.2, 20); await till(() => quests.done(ID), 6, 'the porch'); expect(cues).toContain('on-his-back'); expect(run.cast.has(TAO)).toBe(true); expect(run.cast.get(TAO).pos.x).toBeGreaterThan(77);
}, 120000);

it('later: water to the street before the end, and after it he says goodnight, or the benches are empty; too late, a coat on the rail', async () => {
  const past = [...STEPS, 'porch'], water = (p: { game: Game }): THREE.Object3D => { let w!: THREE.Object3D; p.game.scene.traverse((o) => { if (o.name === 'still water') w = o; }); return w; };
  const a = await place({ over: [...over(18), { id: ID, how: 'done' }], on: { m19: 'street' }, chose: { [`${ID}.voice`]: 'shing' } }); await a.go(1); expect(water(a).visible).toBe(true); expect(water(a).position.y).toBeGreaterThan(Y - .2);
  const b = await place({ over: [...over(20), { id: ID, how: 'done' }], past: { [ID]: past }, chose: { [`${ID}.voice`]: 'shing' } }, { x: MID, y: LOW + .05, z: 151.5 }); await b.go(1); expect(water(b).visible).toBe(false); expect(b.run.cast.has('mr-tai')).toBe(true); expect(b.cues).toContain('passing-by');
  const c = await place({ over: [...over(20), { id: ID, how: 'done' }], past: { [ID]: past }, chose: { [`${ID}.voice`]: 'own' } }); await c.go(1); expect(c.run.cast.has('mr-tai') || c.run.cast.has(TAO)).toBe(false);
}, 60000);

it('and at the noodle cart before the station, only if he spoke for himself: he with a bowl, she beside him, and nothing to press', async () => {
  const save = (voice: string, n: number) => ({ over: [...over(n), { id: ID, how: 'done' }], chose: { [`${ID}.voice`]: voice } }), by = { x: 173, y: 250.17, z: 2.6 };
  for (const [voice, n, on] of [['own', 20, true], ['own', 18, false], ['shing', 20, false]] as const) { const p = await place(save(voice, n), by, stool); await p.go(.5); expect([p.run.cast.has('mr-tai'), p.run.cast.has(TAO)], `${voice} ${n}`).toEqual([on, on]); expect([p.run.offers().length, p.run.mark, p.run.log]).toEqual([0, null, null]); expect(p.scenes.includes(`${ID}/week-later`)).toBe(on); }
}, 60000);
