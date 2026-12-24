// The Red Scarf from the talk behind the barrels to the pay, with either answer; a new visit goes on at the step he was at; and what the lane shows a week later.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Mmo } from '../../src/mmo/state';
import { story as is } from '../../src/one/stories/temple-street/the-red-scarf';
import { card } from '../../src/districts/temple-street/card';
import { toHollow } from '../../src/districts/temple-street/where';
import { Haul } from '../../src/zone/haul';
import { type Base, Open } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const ID = 'the-red-scarf', { places } = is, ROAD = places['chair-lane']!, HIDES = places['rain-barrel']!;
const shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
const M9 = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9'];
/** the ledge as a bare floor */
async function place(s: Shelf, option = 'hidden', over: readonly string[] = M9, level = 8) {
  const visit = new Visit(new City(s), s), { quests } = visit; for (const id of over) if (!quests.done(id)) quests.save.over.push({ id, how: 'done' });
  const r = await ring({ level: 10, boxes: [{ x: ROAD.x, y: 109.53, z: ROAD.z, hx: 22, hy: 0.5, hz: 22 }], at: { ...HIDES, y: 110.05 } }), { hero } = r, talks: string[] = [], cues: string[] = [], haul = new Haul(visit, quests.book.get('m3')!); haul.free = true; visit.earner.person.level = level; quests.rises(level); haul.joins(r.fight); let run!: Run;
  const game = { id: 'city', scene: new THREE.Scene(), hero, fight: r.fight, camera: new THREE.PerspectiveCamera(), extras: new Set(), light: {}, armed: true, line: null, cam: { yaw: 0, kick() {} }, marks: {}, enter() {}, sound() {}, hand: { isHeld: () => false }, said: () => true, cue: (c: string) => cues.push(c), talk: (id: string) => { talks.push(id); let n = 0; return { hands: 'none', tick: () => (n++ ? 'done' : 'on'), stop() { if (id.endsWith('/chair')) quests.heard({ [`${ID}.chor`]: option }); } }; }, put: (w: { at: { x: number; y: number; z: number }; facing: number }) => hero.teleport(w.at, w.facing) } as unknown as Game;
  const base = { place: 'x', game, visit, fight: r.fight, input: { move: { x: 0, y: 0 } }, clock: visit.city.clock, mmo: new Mmo(), haul, ground: { name: card.name }, soon: () => visit.keep() } as unknown as Base;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, is); await run.begin(); return { tick: (dt) => { run.tick(dt); o.offers(run.offers()); }, end: () => run.end() }; } }]);
  const go = async (secs: number): Promise<void> => { for (let i = 0; i < secs * 60; i++) { zone.tick(1 / 60); r.tick(); for (const e of [...game.extras]) { e.tick?.(1 / 60); if (i % 6 === 0) e.draw?.(0.1); } if (i % 30 === 0) await Promise.resolve(); } };
  const by = async (who: string): Promise<void> => { const p = run.cast.get(who).pos; hero.teleport({ x: p.x + 1.1, y: 110.05, z: p.z }, 0); await go(0.3); };
  await go(0.3); return { visit, quests, run, zone, hero, go, by, talks, cues, step: () => quests.step(ID)?.id ?? null };
}

it('lies on the ledge, whole, and not in anybody\'s way before level 8', async () => {
  for (const [k, p] of Object.entries(places)) { const { q, s } = toHollow(p); expect(s, k).toBeGreaterThan(-8); expect(s, k).toBeLessThan(1); expect(q, k).toBeGreaterThan(-3); expect(q, k).toBeLessThan(6); }
  const early = await place(shelf(), 'hidden', M9.slice(0, 6), 7); expect(early.run.open).toBe(false); expect(early.run.mark).toBe(null); expect(early.run.cast.has('mr-chor')).toBe(false); early.zone.end();
}, 30000);

for (const [option, talks] of [['hidden', ['barrel', 'chair']], ['told', ['barrel', 'chair', 'told']]] as const) it(`goes from the talk to the pay: ${option}`, async () => {
  const s = shelf(), one = await place(s, option); expect(one.run.mark).toMatchObject({ id: ID, kind: 'giver', quest: 'new' }); await one.by('chor-daughter'); expect(one.zone.playing.use?.()?.word).toBe('Talk'); one.zone.playing.use!()!.press(); await one.go(1); expect(one.step()).toBe('swings');
  // (he is where it begins: Mr Chor stands up, and the first man comes. The rules have a test of their own)
  one.hero.teleport({ ...HIDES, y: 110.05 }, 0); await one.go(1); expect(one.run.cast.has('mr-chor')).toBe(false); one.visit.keep(); one.zone.end();
  const two = await place(s, option); expect(two.step()).toBe('swings'); two.quests.did(ID, 'swings'); await two.go(option === 'told' ? 2 : 1.5); two.zone.end();
  expect([...one.talks, ...two.talks]).toEqual(talks.map((t) => `${ID}/${t}`)); expect(two.quests.done(ID)).toBe(true); expect(two.quests.chose(ID, 'chor')).toBe(option); expect(two.visit.gear.rewards).toContain('chors-sword');
}, 60000);

it('shows a week later what he chose, and an empty chair to whoever comes too late', async () => {
  const s = shelf(), hid = await place(s, 'hidden'); hid.quests.start(ID); hid.quests.did(ID, 'barrel'); hid.quests.did(ID, 'swings'); await hid.go(1); expect(hid.quests.done(ID)).toBe(true); await hid.go(2); expect(hid.cues).toContain('they-bring-brooms'); hid.visit.keep(); hid.zone.end();
  const week = await place(s, 'hidden'); expect(week.run.cast.has('mr-chor')).toBe(true); await week.by('mr-chor'); expect(week.cues).toContain('passing-by'); week.zone.end();
  const t = shelf(), told = await place(t, 'told'); told.quests.start(ID); told.quests.did(ID, 'barrel'); told.quests.did(ID, 'swings'); await told.go(2); expect(told.quests.done(ID)).toBe(true); told.visit.keep(); told.zone.end();
  const quiet = await place(t, 'told'); expect(quiet.run.cast.has('mr-chor')).toBe(false); expect(quiet.run.cast.has('chor-daughter')).toBe(true); quiet.zone.end();
  const late = await place(shelf(), 'hidden', [...M9, 'm10', 'm11', 'm12', 'm13', 'm14', 'm15']); expect(late.run.open).toBe(false); expect(late.run.cast.has('mr-chor')).toBe(false); late.zone.end();
}, 60000);
