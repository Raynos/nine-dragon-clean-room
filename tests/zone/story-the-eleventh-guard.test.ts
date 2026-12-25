// The Eleventh Guard from the back stair to the jacket, with each of the two answers, and a new visit at every step; and its round, walked on the yard's own ground by
// somebody who has understood it. Nothing is looked at.
import { Scene } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import type { Game, Playing } from '../../pages/one/types';
import { BLOCKS, RIM, STORE, YARD, ZERO } from '../../src/districts/arch-foot/where';
import { solids } from '../../src/districts/arch-foot/shapes';
import { Mmo } from '../../src/mmo/state';
import { NUMBERS, story } from '../../src/one/stories/arch-foot/the-eleventh-guard';
import { GAMES, make } from '../../src/side/kinds';
import { Haul } from '../../src/zone/haul';
import { Open, type Base } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { owns } from '../../src/zone/stories/pays';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';
import { rng, stand } from '../side/stand';

/** the pram's rope */ const PRAM_X = -129.05;
const ID = 'the-eleventh-guard', shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
type P = { x: number; y: number; z: number };
async function open(s: Shelf, option: 'back' | 'through', more: readonly string[] = []) {
  const visit = new Visit(new City(s), s), { quests } = visit; for (const id of ['m1', 'm7', ...more]) if (!quests.save.over.some((o) => o.id === id)) quests.save.over.push({ id, how: 'done' });
  const mmo = new Mmo(), r = await ring({ level: 7 }), haul = new Haul(visit, quests.book.get('m3')!), heard: string[] = [], cues: string[] = []; haul.free = true; visit.earner.person.level = 7; quests.rises(7); haul.joins(r.fight); r.fight.phys.addStatic([{ x: -127, y: YARD - .5, z: -61, hx: 10.7, hy: .5, hz: 8.2 }, { x: -127, y: 174.5, z: -75.2, hx: 10.7, hy: 1.5, hz: 6 }, { x: -127, y: 174.5, z: -46.8, hx: 10.7, hy: 1.5, hz: 6 }, ...solids().filter((q) => !q.edge)]);
  const talk = (id: string): Playing => { let n = 0; /* (the answer is given in the middle of the talk, and some lines come after it) */ return { hands: 'none', tick() { if (++n === 3 && id.endsWith('/wall')) quests.heard({ [`${ID}.nurse`]: option }); return n > 12 ? 'done' : 'on'; }, stop() { heard.push(id); } } as Playing; };
  const game = { scene: new Scene(), hero: r.hero, fight: r.fight, camera: { aspect: 1.6 }, cam: { yaw: 0 }, extras: new Set(), light: {}, armed: true, line: null, talk, enter() {}, cue: (n: string) => cues.push(n), said: () => true, put: (m: { at: P }) => { place = m.at; r.hero.teleport({ ...m.at }); }, sound() {}, wears() {}, hand: { isHeld: () => false } } as unknown as Game;
  const base = { place: 'x', game, visit, fight: r.fight, input: { move: { x: 0, y: 0 } }, clock: visit.city.clock, mmo, haul, ground: { name: 'Somewhere' }, soon: () => visit.keep() } as unknown as Base; let run!: Run; let place: P | null = null;
  // (the round is played below: here it is over at once)
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, { ...story, acts: { ...story.acts, yard: (t) => ({ tick: () => t.done(), offers: () => [] }) } }); await run.begin(); return { tick(dt) { run.tick(dt); o.offers(run.offers()); }, end: () => run.end() }; } }]);
  const go = (ticks = 5): void => { for (let i = 0; i < ticks; i++) { if (place) r.hero.teleport({ ...place }); if (!(i % 6)) r.fight.phys.world.step(); zone.tick(1 / 60); for (const e of game.extras) { e.tick?.(1 / 60); e.draw?.(1 / 60); } } }, to = (p: P): void => { place = { ...p }; go(2); };
  return { game: game as Game & { line: string | null }, quests, visit, heard, cues, run, go, to, step: () => (quests.on(ID) ? quests.step(ID)?.id ?? null : null), press: () => { const o = run.offers()[0]; expect(o, `something to press at ${quests.step(ID)?.id}`).toBeDefined(); o!.press(); go(10); } };
}
type Played = Awaited<ReturnType<typeof open>>;
const NEAR_HER = { x: -129.3, y: YARD, z: -64.2 }, NEAR_HIM = { x: -127, y: 176, z: -43 };
/** the step he is at, to its end */
function plays(p: Played): void {
  const step = p.step(), wait = (secs: number): void => { for (let i = 0; i < secs * 10 && p.step() === step && !p.quests.done(ID); i++) p.go(6); };
  if (step === 'nurse') { p.to(NEAR_HER); wait(30); } else if (step === 'lace') { p.to(NEAR_HER); p.go(60); expect(p.run.offers()[0]?.hold).toBe(6); p.press(); wait(60); }
  else { p.to(NEAR_HIM); p.go(10); if (p.step() === step && !p.quests.done(ID)) p.press(); wait(3); }
}
describe('The Eleventh Guard', () => {
  for (const option of ['back', 'through'] as const) it(`goes from the back stair to the jacket: ${option}`, async () => {
    const p = await open(shelf(), option); expect(p.run.cast.has('cheuk')).toBe(true); for (let n = 0; n < 8 && !p.quests.done(ID); n++) { const was = p.step(); plays(p); expect(p.quests.done(ID) || p.step() !== was, `it goes on from ${was}`).toBe(true); }
    expect(p.quests.done(ID)).toBe(true); expect(p.heard).toEqual([`${ID}/back-stair`, `${ID}/wall`, `${ID}/${option === 'back' ? 'they-came' : 'keep-it'}`]); expect(p.quests.chose(ID, 'nurse')).toBe(option); p.go(40); expect(owns(p.quests, 'cheuks-jacket-coat')).toBe(true);
    if (option === 'through') expect(p.cues).toContain('doing-up-the-lace');
  }, 90_000);
  it('has his jacket on him at "They came.", and is one man there and at the gate', async () => {
    const s = shelf(), p = await open(s, 'back'); for (let n = 0; n < 8 && p.step() !== 'they-came'; n++) plays(p); p.go(60); expect(p.run.cast.has('cheuk-on-duty')).toBe(false); const was = { ...p.run.cast.get('cheuk').pos };
    /* (the yard is walked, and he waits further off) */ expect(p.run.log!.lines[0]!.text).toBe('Go to its marker'); p.game.line = 'came'; p.go(2); expect(p.run.cast.has('cheuk-on-duty')).toBe(true); const is = p.run.cast.get('cheuk'); expect(is).toBe(p.run.cast.get('cheuk-on-duty')); expect(Math.hypot(is.pos.x - was.x, is.pos.z - was.z)).toBeLessThan(.05); p.game.line = null;
    plays(p); expect(p.quests.done(ID)).toBe(true); p.visit.keep(); const q = await open(s, 'back'); q.go(3); expect(q.run.cast.get('cheuk').pos.y).toBeLessThan(YARD + .5);
  }, 90_000);
  it('ends the bootlace by itself when he waits long before he kneels, and the full pram goes up on its rope', async () => {
    const p = await open(shelf(), 'through'); for (let n = 0; n < 8 && p.step() !== 'lace'; n++) plays(p); p.to(NEAR_HER); p.go(60 * 35); expect(p.step()).toBe('lace'); p.press(); const hung: number[] = [];
    for (let i = 0; i < 400 && p.step() === 'lace'; i++) { p.go(6); const full = p.game.scene.children.flatMap((c) => c.children).find((c) => c.visible && c.position.y > YARD + .3 && c.position.y < 177 && Math.abs(c.position.x - PRAM_X) < .01); if (full) hung.push(full.position.y); }
    expect(p.step()).not.toBe('lace'); expect(hung.length).toBeGreaterThan(8); hung.slice(1).forEach((y, i) => expect(y - hung[i]!, `from ${hung[i]}`).toBeLessThan(.5));
  }, 90_000);
  it('goes on at every step he left it at', async () => {
    for (const option of ['back', 'through'] as const) { const s = shelf(); let p = await open(s, option); for (let n = 0; n < 8 && !p.quests.done(ID); n++) { plays(p); const was = p.step(); p.visit.keep(); p = await open(s, option); p.go(1); if (was !== 'yard') expect(p.quests.done(ID) ? null : p.step()).toBe(was); } expect(p.quests.done(ID)).toBe(true); }
  }, 150_000);
  it('has him on the gate a week later, or behind one pot, and for whoever comes late as well', async () => {
    for (const option of ['back', 'through'] as const) { const s = shelf(), p = await open(s, option); for (let n = 0; n < 8 && !p.quests.done(ID); n++) plays(p); p.visit.keep(); const q = await open(s, option); q.go(3); expect([q.run.cast.has('cheuk-on-duty'), q.run.cast.has('stranger'), q.run.cast.has('girl')]).toEqual(option === 'back' ? [true, false, false] : [false, true, true]); q.to({ x: -135, y: 176, z: -44 }); if (option === 'through') expect(q.cues).toContain('passing-by'); }
    const late = await open(shelf(), 'back', ['m8', 'm9', 'm10', 'm11', 'm12', 'm13', 'm14', 'm15']); late.go(3); expect(late.quests.late(ID)).toBe(true); expect([late.run.cast.has('cheuk'), late.run.cast.has('pram-nurse'), late.run.cast.has('girl')]).toEqual([true, true, false]); late.to({ x: -135, y: 176, z: -44.6 }); expect(late.cues).toContain('at-the-stall');
  }, 150_000);
});
describe('its round', () => {
  it('has its men, its cat and its thieves on free ground', () => { for (const [x, z] of [...NUMBERS.foes.map((f) => f.at), ...NUMBERS.round, [NUMBERS.moves[0].at[0] - 1.2, NUMBERS.moves[0].at[1]], [NUMBERS.moves[1].at[0] - 1, NUMBERS.moves[1].at[1]]] as const) { expect(BLOCKS.some(([a, b, hx, hz]) => Math.abs(x - a) < hx + .3 && Math.abs(z - b) < hz + .3), `${x}, ${z}`).toBe(false); expect(ZERO[0] + x > RIM.west + .6 && ZERO[0] + x < STORE.west - .3 && ZERO[1] + z > RIM.north + .5, `${x}, ${z}`).toBe(true); } });
  it('is walked and called out by somebody who has understood it', async () => { for (const seed of ['a', 'b']) { const game = make({ ...GAMES['cheuks-night-shift']!.parts[0]!, ...NUMBERS } as never, rng(seed)), s = await stand(game, 7), took = s.run(240); expect(game.over, `after ${took.toFixed(0)} s`).toBe(true); console.log('round', took.toFixed(0), 's', game.tries, 'tries'); } }, 90_000);
});
