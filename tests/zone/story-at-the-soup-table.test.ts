// What Let Him Sleep leaves in the First Station: Mui and Nin at the soup from the night they have come down until the story's end, and nothing that looks like a quest.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Mmo } from '../../src/mmo/state';
import { story } from '../../src/one/stories/first-station/at-the-soup-table';
import { Haul } from '../../src/zone/haul';
import { type Base, Open } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const ID = 'let-him-sleep', PAST = ['window', 'flat', 'room', 'bag', 'yat'];
async function hall(save: Record<string, unknown>) {
  const m = new Map<string, string>(), s: Shelf = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }, visit = new Visit(new City(s), s), { quests } = visit; Object.assign(quests.save, save);
  const r = await ring({ level: 16, boxes: [{ x: -65, y: 6.7, z: -8, hx: 12, hy: .5, hz: 12 }], at: { x: -65.6, y: 7.25, z: -6 } }), game = { id: 'city', sound() {}, scene: new THREE.Scene(), hero: r.hero, fight: r.fight, camera: new THREE.PerspectiveCamera(), extras: new Set(), light: {}, armed: true, line: null, cam: { yaw: 0, kick() {} }, marks: {}, enter() {}, cue() {}, said: () => true, put() {} } as unknown as Game;
  const base = { place: 'first-station', game, visit, fight: r.fight, input: {}, clock: visit.city.clock, mmo: new Mmo(), haul: new Haul(visit, quests.book.get('m3')!), ground: { name: 'First Station' }, soon() {} } as unknown as Base; let run!: Run;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, story); if (run.wanted) await run.begin(); return { tick: (dt) => run.tick(dt), end: () => run.end() }; } }]);
  return { run, quests, go: (secs: number) => { for (let i = 0; i < secs * 60; i++) { zone.tick(1 / 60); r.tick(); for (const e of game.extras) { e.tick?.(1 / 60); e.draw?.(1 / 60); } } } };
}
const over = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `m${i + 1}`, how: 'done' }));

it('nobody of them is there before she has come down', async () => {
  for (const save of [{ over: over(15) }, { over: over(15), on: { [ID]: 'lift' }, past: { [ID]: PAST } }]) { const { run } = await hall(save); expect(run.wanted).toBe(false); }
});
it('she ladles soup beside her daughter, there is nothing to press, no mark and no log; after the end both are gone', async () => {
  const { run, go, quests } = await hall({ over: over(15), on: { [ID]: 'step' }, past: { [ID]: [...PAST, 'lift'] }, chose: { [`${ID}.yat`]: 'sleep' } }); go(.5); expect(run.wanted).toBe(true); for (const who of ['mui', 'nin']) expect(run.cast.has(who), who).toBe(true);
  const a = run.cast.get('mui').pos, b = run.cast.get('nin').pos, d = Math.hypot(a.x - b.x, a.z - b.z); expect(d).toBeGreaterThan(.35); expect(d).toBeLessThan(.6); expect([run.offers().length, run.mark, run.log, run.street]).toEqual([0, null, null, null]);
  for (let i = 16; i <= 20; i++) quests.save.over.push({ id: `m${i}`, how: 'done' }); go(.2); expect(run.cast.has('mui')).toBe(false); expect(run.cast.has('nin')).toBe(false);
});
