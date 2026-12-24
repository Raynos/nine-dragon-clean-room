// The Tenth Family, by its own feet and buttons: the talk in the signal box, the six guards, the slate, both answers at the brake, the lamp; and what is there later.
import * as THREE from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import type { Game } from '../../pages/one/types';
import { card } from '../../src/districts/edge-gate-yard/card';
import { NOW } from '../../src/districts/edge-gate-yard/now';
import { solids } from '../../src/districts/edge-gate-yard/solids';
import { BOX, YARD } from '../../src/districts/edge-gate-yard/where';
import { Mmo } from '../../src/mmo/state';
import { NUMBERS, story as is } from '../../src/one/stories/edge-gate-yard/the-tenth-family';
import type { Unseen } from '../../src/side/games/unseen';
import { GAMES, make } from '../../src/side/kinds';
import { Haul } from '../../src/zone/haul';
import { type Base, Open } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';
import { rng, stand } from '../side/stand';

// (nobody is drawn here, so nobody is laid on a back either)
vi.mock('../../src/kit/people', async (real) => ({ ...(await real() as object), lendHat() {}, seat() {}, setDown() {} }));
vi.mock('../../src/zone/stories/gets-up', () => ({ GetsUp: class { tick() { return false; } stop() {} } }));
const ID = 'the-tenth-family', YIM = 'madam-yim'; Object.assign(card, { open: true });
const over = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `m${i + 1}`, how: 'done' }));
async function place(save: Record<string, unknown>, at = { x: -200.4, y: BOX.floor + .05, z: 243.6 }) {
  const m = new Map<string, string>(), s: Shelf = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }, visit = new Visit(new City(s), s), { quests } = visit; Object.assign(quests.save, save);
  const r = await ring({ level: 16, boxes: [...solids(), { x: -186, y: YARD - .5, z: 235.5, hx: 22, hy: .5, hz: 14 }], at }), { hero } = r, talks: string[] = [], cues: string[] = [], scenes: (string | null)[] = [];
  const game = { id: 'city', sound() {}, scene: new THREE.Scene(), hero, fight: r.fight, camera: new THREE.PerspectiveCamera(), extras: new Set(), light: {}, armed: true, line: null, cam: { yaw: 0, kick() {} }, marks: {}, him: { group: new THREE.Group() }, hand: r.hand, enter: (id: string | null) => void scenes.push(id), cue: (n: string) => void cues.push(n), said: () => true,
    put: (p: { at: { x: number; y: number; z: number }; facing: number }) => hero.teleport({ ...p.at }, p.facing), talk: (id: string) => { talks.push(id); let n = 0; return { hands: 'none', tick: () => (++n > 5 ? 'done' : 'on'), stop() {} }; } } as unknown as Game;
  const haul = new Haul(visit, quests.book.get('m3')!); visit.earner.person.level = 16; quests.rises(16);
  const base = { place: 'edge-gate-yard', game, visit, fight: r.fight, input: {}, clock: visit.city.clock, mmo: new Mmo(), haul, ground: { name: 'The Freight Yard' }, soon: () => visit.keep() } as unknown as Base; let run!: Run;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, is); await run.begin(); return { tick: (dt) => { run.tick(dt); o.offers(run.offers()); }, end: () => run.end() }; } }]);
  const tick = (): void => { zone.tick(1 / 60); r.tick(); for (const e of game.extras) { e.tick?.(1 / 60); (e as { draw?(dt: number): void }).draw?.(1 / 60); } }, go = async (secs: number): Promise<void> => { for (let i = 0; i < secs * 60; i++) { tick(); if (i % 30 === 0) await Promise.resolve(); } };
  const till = async (yes: () => boolean, secs: number, what = ''): Promise<void> => { for (let i = 0; i < secs * 4 && !yes(); i++) await go(.25); expect(yes(), what).toBe(true); }, word = (): string | null => zone.playing.use?.()?.word ?? zone.playing.prompt?.text ?? null;
  const use = async (w: string): Promise<void> => { expect(word()).toBe(w); (zone.playing.use!()! as { press(): void }).press(); await go(.3); };
  const walk = async (x: number, z: number, secs = 14): Promise<number> => { let off = 9; for (let i = 0; i < secs * 60; i++) { const dx = x - hero.pos.x, dz = z - hero.pos.z; if ((off = Math.hypot(dx, dz)) < .3) break; r.look.yaw = Math.atan2(dx, dz) + Math.PI; r.hand.move.y = 1; tick(); if (i % 60 === 0) await Promise.resolve(); } r.hand.move.y = 0; await go(.1); return off; };
  await go(.3); return { quests, run, zone, hero, go, till, use, walk, word, talks, cues, scenes, game, visit, r };
}
const at = (step: string, past: readonly string[], chose: Record<string, string> = {}) => ({ over: over(15), on: { [ID]: step }, past: { [ID]: [...past] }, chose });

it('is a yard that can be cleared, and a hook takes a whistle off a man who is sure', async () => {
  const part = { ...GAMES['unseen-between-the-cars']!.parts[0]!, ...NUMBERS } as never;
  for (const seed of ['p', 'q', 'r']) { const game = make(part, rng(seed)), s = await stand(game, 16), took = s.run(200); expect(game.over, `after ${took.toFixed(0)} s`).toBe(true); }
  // he walks straight up to the first of them, into his light: with the button held he hooks him, without it he is whistled at
  for (const hooks of [true, false]) {
    const game = make(part, rng('x')) as Unseen, first = game.show().men[0]!; let sounds: string[] = [], put = 0;
    for (let i = 0; i < 60 * 4 && !put && !sounds.includes('clang'); i++) { const m = game.show().men[0]!, asks = game.asking?.ask.say === 'Hook his whistle'; game.tick({ dt: 1 / 60, him: { x: m.at.x + Math.sin(m.facing) * 3, y: 0, z: m.at.z + Math.cos(m.facing) * 3 }, speed: 0, hands: { held: () => hooks && asks, hit: () => hooks && asks }, cue() {}, sound: (n: string) => void sounds.push(n), put: () => { put++; }, hurt() {} } as never); }
    expect(sounds.includes('clang'), 'the whistle flies').toBe(hooks); expect(put).toBe(hooks ? 0 : 1); expect(first.id).toBe('guard 0'); expect(game.show().men[0]!.lie).toBe(hooks ? 1 : 0);
  }
}, 120000);

it('begins with Madam Yim, and the cars roll once he is down in the yard', async () => {
  const p = await place({ over: over(15) }, { x: -201.4, y: BOX.floor + .05, z: 244 }), { quests, use, till, go, run } = p; expect(run.cast.has(YIM)).toBe(true); expect(NOW.rolls).toBe(null); await use('Talk'); await till(() => quests.step(ID)?.id === 'yard', 6, 'the yard'); expect(p.talks).toEqual([`${ID}/box`]); await go(1); expect(NOW.rolls).toBe(null);
  p.hero.teleport({ x: -201, y: YARD + .05, z: 238.6 }, 0); await till(() => NOW.rolls !== null, 4, 'they roll'); expect(p.scenes).toContain(`${ID}/yard`); quests.did(ID, 'yard'); await go(.5); expect(quests.step(ID)?.id).toBe('back');
  // they come to rest where they stood; he sees the slate, and goes up again
  await till(() => NOW.rolls === null, 12, 'they rest'); expect(p.scenes).toContain(`${ID}/slate`); p.hero.teleport({ x: -200.9, y: BOX.floor + .05, z: 243.7 }, 0); await till(() => p.talks.includes(`${ID}/brake`), 12, 'the brake');
}, 120000);

for (const answer of ['stop', 'go'] as const) it(`has the brake in its hands: ${answer}`, async () => {
  const p = await place(at('train', ['box', 'yard', 'back'])), { quests, till, go, use, word, cues, run } = p; await till(() => p.talks.includes(`${ID}/brake`), 6, 'the talk'); quests.choose(ID, 'train', answer); await go(.5);
  if (answer === 'stop') { expect(quests.done(ID)).toBe(true); await till(() => NOW.train.how === 'bangs', 6, 'the cars run into one another'); expect(NOW.brake).toBeGreaterThan(.5); await till(() => cues.includes('hatches-open'), 15, 'the hatches'); expect(run.cast.has('car-four-man') && run.cast.has('car-seven-boy')).toBe(true); expect(run.cast.get('car-four-man').pos.y).toBeGreaterThan(YARD + 1.5); await go(6); expect(p.zone.playing.lens?.(0) ?? null).toBe(null); return; }
  expect(quests.step(ID)?.id).toBe('lamp'); await till(() => NOW.train.how === 'goes', 6, 'it goes'); expect(word()).not.toBe('Hold the lamp'); await till(() => cues.includes('picks-up-the-pen'), 25, 'she picks up the pen'); p.hero.teleport({ x: -201.6, y: BOX.floor + .05, z: 244.4 }, 0); await go(.4); expect(word()).toBe('Hold the lamp'); p.r.hand.press('interact'); await go(2); expect(quests.done(ID)).toBe(false); await till(() => quests.done(ID), 6, 'it is written'); p.r.hand.release('interact'); await go(3);
}, 120000);

it('later: a cake or a postcard, a gate that stands open, or a book whose pages can be turned', async () => {
  const past = ['box', 'yard', 'back', 'train', 'lamp'], done = { id: ID, how: 'done' };
  const a = await place({ over: [...over(16), done], chose: { [`${ID}.train`]: 'stop' } }); await a.go(1); expect(a.cues).toContain('passing-by'); expect(NOW.train.how).toBe('none'); expect(a.run.cast.has(YIM)).toBe(true); a.run.end();
  const b = await place({ over: [...over(20), done], past: { [ID]: past }, chose: { [`${ID}.train`]: 'go' } }, { x: -200, y: YARD + .05, z: 230 }); await b.go(1); expect(NOW.gate).toBe(1); expect(b.cues).toContain('on-the-platform'); expect(b.run.cast.has('car-seven-boy')).toBe(true); b.run.end(); expect(NOW.gate).toBe(null);
  const c = await place({ over: over(19) }, { x: -201.9, y: BOX.floor + .05, z: 244.7 }); await c.go(.5); expect(NOW.train.how).toBe('none'); expect(c.run.cast.has(YIM)).toBe(false); await c.use('Open the book'); for (let i = 0; i < 31; i++) { await c.use('Turn the page'); await c.go(.5); } await c.go(3); expect(c.word()).toBe('Open the book');
}, 120000);
