// The Long Hour with his own legs: up into the clock, carried round on its wheels, two men and two more, the wheel wound over, the tooth, and the light goes round.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game, Playing } from '../../pages/one/types';
import { Mmo } from '../../src/mmo/state';
import { INSIDE, story as is } from '../../src/one/stories/west-market/the-long-hour';
import { Haul } from '../../src/zone/haul';
import { type Base, Open } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const ID = 'the-long-hour', { at, WHEELS, O, W, N, S, THICK, WIND, DOOR, BEFORE } = INSIDE;
async function stands(step: string, past: string[], chose?: string) {
  const m = new Map<string, string>(), s: Shelf = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }, visit = new Visit(new City(s), s), { quests } = visit;
  quests.save.on[ID] = step; quests.save.past[ID] = past; if (chose) quests.save.chose[`${ID}.tooth`] = chose;
  const r = await ring({ level: 3, boxes: [{ x: DOOR.x, y: 249.5, z: DOOR.z, hx: 14, hy: 0.5, hz: 14 }], at: { x: BEFORE.x, y: 250.05, z: BEFORE.z } }), haul = new Haul(visit, quests.book.get('m3')!), hero = r.hero, extras = new Set<{ tick?(dt: number): void; draw?(dt: number): void }>(), said: string[] = [], talks: string[] = [];
  const game = { id: 'city', scene: new THREE.Scene(), hero, fight: r.fight, camera: new THREE.PerspectiveCamera(), extras, light: {}, armed: true, line: null, cam: { yaw: 0, kick() {} }, talk: (id: string) => { talks.push(id); if (id.endsWith('tooth')) quests.heard({ [`${ID}.tooth`]: 'set' }); let n = 0; return { hands: 'none', tick: () => (n++ > 20 ? 'done' : 'on'), stop() {} } as unknown as Playing; }, enter: (id: string | null) => { if (id) said.push(id); }, cue: (c: string) => { said.push(c); }, said: () => true, put: (to: { at: { x: number; y: number; z: number } }) => hero.teleport({ ...to.at }), sound() {}, hand: r.hand } as unknown as Game;
  const base = { place: 'x', game, visit, fight: r.fight, input: {}, clock: visit.city.clock, mmo: new Mmo(), haul, ground: { name: 'West Market' }, soon: () => visit.keep() } as unknown as Base; let run: Run | null = null;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { const q = (run = new Run(o, is)); await q.begin(); return { tick: (dt) => { q.tick(dt); o.offers(q.offers()); }, end: () => q.end() }; } }]);
  const tick = (n = 1): void => { for (let i = 0; i < n; i++) { zone.tick(1 / 60); r.tick(); for (const e of extras) { e.tick?.(1 / 60); e.draw?.(1 / 60); } } };
  return { r, hero, quests, visit, said, talks, zone, run: run as unknown as Run, tick, step: () => quests.step(ID)?.id, use: () => zone.playing.use?.() as { word: string; press(): void } | null, ready: () => zone.playing.prompt as { text: string; hold?: number } | null };
}
const local = (p: { x: number; y: number; z: number }): [number, number, number] => [p.x - O.x, p.y - O.y, p.z - O.z];

it('no wheel lies on another, on a wall, or under the ladder and the place where he winds', () => {
  for (const [i, a] of WHEELS.entries()) { expect(a.x - a.r).toBeGreaterThan(-W); expect(a.x + a.r).toBeLessThan(W); expect(a.z - a.r).toBeGreaterThan(N); expect(a.z + a.r).toBeLessThan(S); for (const b of WHEELS.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(a.r + b.r); for (const p of [WIND, at(-1.45, 2.5)]) expect(Math.hypot(p.x - O.x - a.x, p.z - O.z - a.z)).toBeGreaterThan(a.r); }
});
it('is played from the ladder to the pay', async () => {
  const t = await stands('clear', ['ladder']), { hero, r } = t; t.tick(10); expect(t.use()?.word).toBe('Go up'); t.use()!.press(); await Promise.resolve(); await Promise.resolve(); t.tick(20);
  const [x, y, z] = local(hero.pos); expect(Math.abs(x)).toBeLessThan(W); expect(y).toBeCloseTo(0, 0); expect(z).toBeLessThan(S);
  // on the first wheel he goes round with it, and stays on it
  const w = WHEELS[0], a0 = Math.PI / 2; hero.teleport(at(w.x + Math.sin(a0) * 1.4, w.z + Math.cos(a0) * 1.4, THICK + 0.05)); for (const f of [...r.fight.foes]) r.fight.remove(f); t.tick(120); const [wx, wy, wz] = local(hero.pos);
  expect(Math.hypot(wx - w.x, wz - w.z)).toBeCloseTo(1.4, 0); expect(wy).toBeCloseTo(THICK, 1); expect(Math.abs(Math.atan2(wx - w.x, wz - w.z) - a0)).toBeGreaterThan(0.35);
  // two are in it, and when they are down two more come up; all of them find a way to him
  const men = () => r.fight.foes.filter((f) => f.den === ID && f.alive); expect(men()).toHaveLength(2); hero.teleport(at(0.4, 1.6, 0.05)); t.tick(200); expect(men().some((f) => Math.hypot(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z) < 3.2)).toBe(true);
  for (const f of men()) { r.fight.remove(f); } t.visit.fell('clock-guards', 0); t.visit.fell('clock-guards', 1); t.tick(20); expect(men()).toHaveLength(2); for (const f of men()) r.fight.remove(f); t.visit.fell('clock-guards', 2); t.visit.fell('clock-guards', 3); t.tick(5);
  // it strikes; he holds the button for four seconds, and one stair goes dark
  expect(t.step()).toBe('strike'); hero.teleport({ ...WIND, y: WIND.y + 0.05 }); t.tick(400); expect(t.said).toContain('clock-strikes-eight'); expect(t.ready()).toMatchObject({ text: 'Wind it over', hold: 4 }); r.hand.press('interact'); t.tick(250); r.hand.release('interact'); t.tick(330);
  expect(t.talks).toEqual([`${ID}/tooth`]); t.tick(120); expect(t.step()).toBe('pin'); hero.teleport({ ...WIND, y: WIND.y + 0.05 }); t.tick(5); expect(t.ready()).toMatchObject({ hold: 3 }); r.hand.press('interact'); t.tick(190); r.hand.release('interact'); expect(t.quests.done(ID)).toBe(true);
  t.tick(80); expect(t.said).toContain('last-pin'); hero.teleport(at(-1.45, 2.4, 0.05)); t.tick(5); expect(t.use()?.word).toBe('Go down'); t.use()!.press(); await Promise.resolve(); await Promise.resolve(); t.tick(5); expect(Math.hypot(hero.pos.x - BEFORE.x, hero.pos.z - BEFORE.z)).toBeLessThan(0.5); t.run.end();
}, 60_000);
it('goes on where he left it: from the street the mark is the door, and it leads up again', async () => {
  const t = await stands('pin', ['ladder', 'clear', 'strike', 'tooth'], 'set'); t.tick(10); expect(t.run.to).toEqual(DOOR); expect(t.use()?.word).toBe('Go up'); t.run.end();
}, 30_000);
