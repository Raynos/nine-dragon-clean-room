// What The Wall leaves: her yellow door above the gate, which she shuts for good, and who sits where at the long tables, by what he said to her husband or that he never went.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Mmo } from '../../src/mmo/state';
import { story as below } from '../../src/one/stories/first-station/the-wall-below';
import { story as door } from '../../src/one/stories/station-road-north/her-yellow-door';
import { Haul } from '../../src/zone/haul';
import { type Base, Open } from '../../src/zone/open';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import type { Story } from '../../src/zone/stories/story';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

const ID = 'the-wall', shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
const over = (n: number, more: readonly { id: string; how: string }[] = []) => [...Array.from({ length: n }, (_, i) => ({ id: `m${i + 1}`, how: 'done' })), ...more];
const did = (n: number, chose: string) => ({ over: over(n, [{ id: ID, how: 'done' }]), chose: { [`${ID}.leung`]: chose } });
async function comes(story: Story, save: Record<string, unknown>, s: Shelf = shelf()) {
  const visit = new Visit(new City(s), s), { quests } = visit; Object.assign(quests.save, save); const at = Object.values(story.places)[0]!, r = await ring({ level: 16, boxes: [{ x: at.x, y: at.y - 0.5, z: at.z, hx: 12, hy: 0.5, hz: 12 }], at }), heard: string[] = [], cues: string[] = [];
  const game = { id: 'city', sound(what: string) { heard.push(what); }, scene: new THREE.Scene(), hero: r.hero, fight: r.fight, camera: new THREE.PerspectiveCamera(), extras: new Set(), light: {}, armed: true, line: null, cam: { yaw: 0, kick() {} }, marks: {}, enter(id: string | null) { if (id) cues.push(id); }, cue(n: string) { cues.push(n); }, said: () => true, put() {}, hand: { isHeld: () => false } } as unknown as Game;
  const base = { place: 'x', game, visit, fight: r.fight, input: {}, clock: visit.city.clock, mmo: new Mmo(), haul: new Haul(visit, quests.book.get('m3')!), ground: { name: 'Somewhere' }, soon() { visit.keep(); } } as unknown as Base; let run!: Run;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { run = new Run(o, story); if (run.wanted) await run.begin(); return { tick: (dt) => run.tick(dt), end: () => run.end() }; } }]);
  return { run, cues, heard, has: () => ['leung', 'mrs-leung', 'old-ming'].filter((w) => run.cast.has(w)), end: () => { visit.keep(); zone.end(); }, go: (secs: number) => { for (let i = 0; i < secs * 60; i++) { Object.assign(r.hero.pos, at); zone.tick(1 / 60); for (const e of game.extras) e.tick?.(1 / 60); } } };
}

it('she is behind her door only if he told him, and only after mission 9', async () => { for (const save of [did(8, 'told'), did(9, 'kept'), { over: over(9) }]) expect((await comes(door, save)).run.wanted).toBe(false); expect((await comes(door, did(9, 'told'))).run.wanted).toBe(true); });
it('she asks, shuts it, two bolts; and it is still shut when he comes again', async () => {
  const s = shelf(), one = await comes(door, did(9, 'told'), s); one.go(1); expect(one.cues).toEqual([`${ID}/yellow-door`, 'passing-by']); one.go(6); expect(one.heard).toEqual(['door', 'lock', 'lock']); expect(one.has()).toEqual([]); one.end();
  const two = await comes(door, {}, s); two.go(6); expect(two.run.wanted).toBe(true); expect([two.heard, two.cues, two.has()]).toEqual([[], [], []]); expect(two.run.offers()).toEqual([]); two.end();
});
it('at the long tables sits whoever his answer leaves there, and nobody before mission 12 or after the end', async () => {
  for (const [save, has, says] of [[did(12, 'told'), ['leung', 'old-ming'], 'mings-table'], [did(12, 'kept'), ['leung', 'mrs-leung'], 'two-tables'], [{ over: over(12, [{ id: ID, how: 'late' }]) }, ['leung'], 'at-the-bottom'], [{ over: over(12) }, ['leung'], 'at-the-bottom']] as const) {
    const one = await comes(below, save); one.go(1); expect(one.has(), says).toEqual(has); expect(one.cues[1]).toBe(says); expect([one.run.offers().length, one.run.mark, one.run.log, one.run.street]).toEqual([0, null, null, null]); one.end();
  }
  for (const save of [did(11, 'told'), did(20, 'told')]) expect((await comes(below, save)).run.wanted).toBe(false);
});
