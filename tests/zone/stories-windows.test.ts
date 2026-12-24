// The Windows Still Dark after mission 9: on the stair to the New Tower five men want Mr Chiu's book. Two come first and the first lets go of its corner, then three, then he counts the pages.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Mmo } from '../../src/mmo/state';
import { HE, story as book } from '../../src/one/stories/city/chius-book';
import { story as doors } from '../../src/one/stories/city/four-front-doors';
import { story as home } from '../../src/one/stories/west-market/the-windows-still-dark';
import { Haul } from '../../src/zone/haul';
import { type Base, Open } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { GridNav } from '../../src/foes/nav';
import { ring } from '../combat/ring';

const ID = 'the-windows-still-dark', FOES = 'book-takers', upTo = (n: number): string[] => Array.from({ length: n }, (_, i) => `m${i + 1}`);
async function opens(done: readonly string[], step = 'book', past = ['rail', 'columns']) {
  const m = new Map<string, string>(), s: Shelf = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }, visit = new Visit(new City(s), s), { quests } = visit;
  quests.save.on[ID] = step; quests.save.past[ID] = past; quests.save.over = done.map((id) => ({ id, how: 'done' }) as (typeof quests.save.over)[number]);
  const r = await ring({ level: 10, boxes: [{ x: HE.x, y: HE.y - 0.5, z: HE.z - 3, hx: 14, hy: 0.5, hz: 9 }], at: { x: HE.x - 7, y: HE.y, z: HE.z - 7 } }), haul = new Haul(visit, quests.book.get('m3')!), extras = new Set<{ tick?(dt: number): void; draw?(dt: number): void }>(), talks: string[] = [], { hero } = r;
  (r.fight as unknown as { nav: GridNav }).nav = new GridNav(r.fight.phys, { min: { x: HE.x - 13, y: HE.y - 1, z: HE.z - 11 }, max: { x: HE.x + 13, y: HE.y + 5, z: HE.z + 5 } });
  const game = { id: 'city', scene: new THREE.Scene(), hero, fight: r.fight, camera: new THREE.PerspectiveCamera(), extras, light: {}, armed: true, line: null, cam: { yaw: 0, kick() {} }, talk: (id: string) => { talks.push(id); let n = 0; return { hands: 'none', tick: () => (++n > 5 ? 'done' : 'on'), stop() {} }; }, enter() {}, cue() {}, said: () => true, sound() {}, wears() {}, put: (to: { at: { x: number; y: number; z: number } }) => hero.teleport({ ...to.at }) } as unknown as Game;
  const base = { place: 'x', game, visit, fight: r.fight, input: {}, clock: visit.city.clock, mmo: new Mmo(), haul, ground: { name: 'The New Tower' }, soon: () => visit.keep() } as unknown as Base; let run: Run | null = null;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { const q = (run = new Run(o, book)); await q.begin(); return { tick: (dt) => { q.tick(dt); o.offers([...q.offers()]); }, end: () => q.end() }; } }]);
  const tick = (n = 1): void => { for (let i = 0; i < n; i++) { zone.tick(1 / 60); r.tick(); for (const e of [...extras]) { e.tick?.(1 / 60); e.draw?.(1 / 60); } } }, men = () => r.fight.foes.filter((f) => f.den === ID);
  return { zone, r, visit, hero, talks, tick, men, run: () => run!, step: () => quests.step(ID)?.id, falls: (...all: number[]) => { for (const i of all) visit.fell(FOES, i); } };
}

it('each step is told by one of the three files, and its end by the last', () => {
  for (const step of ['rail', 'columns', 'book', 'landing', 'round', 'doors', 'own', 'window', null]) expect([home, book, doors].filter((s) => s.tells!(step, false)), String(step)).toHaveLength(1);
  expect([home, book, doors].filter((s) => s.tells!(null, true))).toEqual([doors]);
});
it('before mission 9 nobody is on the terrace', async () => {
  const q = await opens(upTo(8)); q.tick(30); expect(q.men()).toHaveLength(0); expect(q.run().cast.has('mr-chiu')).toBe(false); expect(q.run().log).toBeNull(); q.zone.end();
}, 60000);
it('after it five have him against the railing: two come, then three, and he counts the pages', async () => {
  const q = await opens(upTo(9)); q.tick(30); expect(q.men()).toHaveLength(5); expect(q.men().some((f) => f.awake)).toBe(false); expect(q.run().cast.has('mr-chiu')).toBe(true); expect(q.run().log?.lines[0]?.text).toBe('Keep his book out of their hands');
  // (each stands clear of the others, of him and of the railing)
  const all = [...q.men().map((f) => f.pos), HE]; for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.85);
  q.hero.teleport({ x: HE.x - 3, y: HE.y + 0.05, z: HE.z - 3 }); q.tick(10); expect(q.men().filter((f) => f.awake)).toHaveLength(2);
  const [a, b] = q.men(); q.r.fight.remove(a!); q.r.fight.remove(b!); q.falls(0, 1); q.tick(20); expect(q.men().filter((f) => f.awake)).toHaveLength(3); for (const f of q.men()) q.r.fight.remove(f); q.falls(2, 3, 4);
  q.tick(60 * 3); expect(q.talks).toEqual([`${ID}/landing`]); expect(q.step()).toBe('round'); expect(q.run().log).toBeNull(); q.zone.end();
}, 60000);
