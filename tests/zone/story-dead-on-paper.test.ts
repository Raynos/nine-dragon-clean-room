// Dead on Paper from the supper on the steps to the pay, with either answer: the talk, the hall with its two games, the four who come, the cards, the wheel; and what the steps show a week later.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { card } from '../../src/districts/temple-street/card';
import { toHollow } from '../../src/districts/temple-street/where';
import { Mmo } from '../../src/mmo/state';
import { story as is } from '../../src/one/stories/temple-street/dead-on-paper';
import { Edge } from '../../src/zone/city/edge';
import { Haul } from '../../src/zone/haul';
import { type Base, Open } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { owns } from '../../src/zone/stories/pays';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const ID = 'dead-on-paper', { places } = is, STEPS = places['dead-stair']!, HALL = places['records-hall']!;
const shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
const upTo = (n: number): string[] => Array.from({ length: n }, (_, i) => `m${i + 1}`);
/** he stands on that floor, and the street's card lets him */
const edges = new Edge([card]), inRoom = (p: { x: number; y: number; z: number }, floor: number): boolean => Math.abs(p.y - floor) < 0.6 && edges.inside(p);
/** the ledge as a bare floor */
async function place(s: Shelf, option = 'back', over: readonly string[] = upTo(8), level = 7) {
  const visit = new Visit(new City(s), s), { quests } = visit; for (const id of over) if (!quests.done(id)) quests.save.over.push({ id, how: 'done' });
  const r = await ring({ level: 9, boxes: [{ x: -118, y: 109.5, z: -15, hx: 30, hy: 0.5, hz: 30 }], at: { ...STEPS, y: 110.05 } }), { hero } = r, talks: string[] = [], cues: string[] = [], haul = new Haul(visit, quests.book.get('m3')!); haul.free = true; visit.earner.person.level = level; quests.rises(level); haul.joins(r.fight); let run!: Run;
  const game = { id: 'city', scene: new THREE.Scene(), hero, fight: r.fight, camera: new THREE.PerspectiveCamera(), extras: new Set(), light: {}, armed: true, line: null, cam: { yaw: 0, kick() {} }, marks: {}, enter() {}, sound() {}, put: ({ at, facing }: { at: { x: number; y: number; z: number }; facing: number }) => hero.teleport(at, facing), hand: { isHeld: () => holds }, said: () => true, cue: (c: string) => cues.push(c), talk: (id: string) => { talks.push(id); let n = 0; return { hands: 'none', tick: () => (n++ ? 'done' : 'on'), stop() { if (id.endsWith('/cards')) quests.heard({ [`${ID}.cards`]: option }); } }; } } as unknown as Game; let holds = false;
  const base = { place: 'x', game, visit, fight: r.fight, input: { move: { x: 0, y: 0 } }, clock: visit.city.clock, mmo: new Mmo(), haul, ground: { name: card.name }, soon: () => visit.keep() } as unknown as Base;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, is); await run.begin(); return { tick: (dt) => { run.tick(dt); o.offers(run.offers()); }, end: () => run.end() }; } }]);
  const go = async (secs: number): Promise<void> => { for (let i = 0; i < secs * 60; i++) { zone.tick(1 / 60); r.tick(); for (const e of [...game.extras]) { e.tick?.(1 / 60); if (i % 6 === 0) e.draw?.(0.1); } if (i % 30 === 0) await Promise.resolve(); } };
  const by = async (who: string): Promise<void> => { const p = run.cast.get(who).pos; hero.teleport({ x: p.x + 0.8, y: 110.05, z: p.z + 0.6 }, 0); await go(0.3); };
  /** he goes there and presses what is offered, by its word */
  const press = async (word: string, at: { x: number; y: number; z: number }): Promise<void> => { hero.teleport({ ...at }, 0); await go(0.3); const use = zone.playing.use?.() ?? null; expect(use?.word, `at ${at.x}, ${at.z}`).toBe(word); use!.press(); await go(2); };
  await go(0.3); return { visit, quests, run, zone, hero, go, by, press, talks, cues, holds: (on: boolean) => { holds = on; }, step: () => quests.step(ID)?.id ?? null };
}

it('lies in the candle makers\' arcade and its court, and waits for level 7', async () => {
  for (const [k, p] of Object.entries(places)) { const { q, s } = toHollow(p); expect(s, k).toBeGreaterThan(-29); expect(s, k).toBeLessThan(1); expect(q, k).toBeGreaterThan(-13); expect(q, k).toBeLessThan(-1.5); }
  const early = await place(shelf(), 'back', upTo(6), 6); expect(early.run.wanted).toBe(false); expect(early.run.mark).toBe(null); early.zone.end();
}, 30000);

it('is there from level 7 on: supper on the steps, and she gives it', async () => {
  const one = await place(shelf()); expect(one.run.mark).toMatchObject({ id: ID, kind: 'giver', quest: 'new' }); await one.by('cards-woman'); expect(one.zone.playing.use?.()?.word).toBe('Talk'); one.zone.playing.use!()!.press(); await one.go(1.5); expect(one.step()).toBe('hall'); expect(one.talks).toEqual([`${ID}/stair`]);
  await one.press('Climb up', { ...HALL, y: 110.05 }); expect(inRoom(one.hero.pos, 116)).toBe(true); one.zone.end();
}, 60000);

for (const option of ['back', 'dead'] as const) it(`goes from the talk to the pay: ${option}`, async () => {
  const s = shelf(), one = await place(s, option); one.quests.start(ID); one.quests.did(ID, 'stair'); await one.go(5); expect(one.cues).toContain('tray-goes-by'); await one.press('Climb up', { ...HALL, y: 110.05 }); expect(inRoom(one.hero.pos, 116)).toBe(true);
  // (the two games have tests of their own: tests/side/games.test.ts)
  one.quests.did(ID, 'hall'); await one.go(3); const foes = one.run.o.fight.foes; expect(foes.length).toBeGreaterThan(1); expect(one.step()).toBe('out'); expect(one.zone.playing.use?.()?.word ?? null).not.toBe('Talk'); one.visit.keep(); one.zone.end();
  const two = await place(s, option); expect(two.step()).toBe('out'); two.visit.won.fallen['records-guards'] = [0, 1, 2, 3]; await two.go(1); await two.by('cards-woman'); two.zone.playing.use?.()?.press(); await two.go(1.5); expect(two.quests.chose(ID, 'cards')).toBe(option);
  if (option === 'dead') { expect(two.step()).toBe('fan'); await two.press('Go down', { x: places['cellar-fan']!.x, y: 110.05, z: places['cellar-fan']!.z }); expect(inRoom(two.hero.pos, 127)).toBe(true); const go = two.zone.playing.use?.() ?? null; two.quests.did(ID, 'fan'); expect(go === null || go.word === 'Turn the wheel' || go.word === 'Go up').toBe(true); await two.go(1); }
  expect(two.quests.done(ID)).toBe(true); expect(owns(two.quests, 'own-death-certificate')).toBe(true); if (option === 'back') { await two.go(20); expect(two.cues).toContain('last-stamp'); expect(two.cues).toContain('seven-cups'); } two.visit.keep(); two.zone.end();
  const week = await place(s, option); await week.by('cards-woman'); await week.go(1); expect(week.cues).toContain('passing-by'); const { passes } = week.run.o.fight.dens; expect([...passes], 'the paper patrol lets him by').toEqual(['temple-street.papers']); week.zone.end(); expect(passes.size).toBe(0);
}, 90000);

it('comes too late after mission 13: she is on her knees among the cards, and gives nothing', async () => { const late = await place(shelf(), 'back', upTo(13)); expect(late.run.open).toBe(false); expect(late.run.cast.has('cards-woman')).toBe(true); expect(late.run.cast.get('cards-woman').pos.x).toBeLessThan(-125); late.zone.end(); }, 30000);
