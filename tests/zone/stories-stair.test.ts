import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import type { BoxCol } from '../../src/core/physics';
import { GridNav } from '../../src/foes/nav';
import { Mmo } from '../../src/mmo/state';
import { GROUND } from '../../src/one/m3/ground';
import { groundAt } from '../../src/one/m3/stair';
import { story as queue } from '../../src/one/stories/stair-street/a-place-in-the-queue';
import { story as doors } from '../../src/one/stories/stair-street/seven-doors';
import { QUIET } from '../../src/zone/grounds';
import { Haul } from '../../src/zone/haul';
import { Open, type Base } from '../../src/zone/open';
import { City, Visit } from '../../src/zone/visit';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import type { Story } from '../../src/zone/stories/story';
import { ring } from '../combat/ring';

const shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
/** the stair of the stair street, step by step, as high as it is there */
const STEPS: BoxCol[] = Array.from({ length: 64 }, (_, i) => { const z = -2 + i * 0.3, y = groundAt(z + 0.15); return { x: 0, y: y - 0.5, z: z + 0.15, hx: 5, hy: 0.5, hz: 0.15 } as BoxCol; });
/** the stair with this story on it, out of a save that stands at the step with the men; quiet ground lies where the street has it */
async function opens(is: Story, s: Shelf, step: string, z: number) {
  const story: Story = { ...is, roles: Object.fromEntries(Object.entries(is.roles).map(([who, role]) => [who, { ...role, face: undefined }])) };
  const visit = new Visit(new City(s), s), { quests } = visit; if (!quests.on(story.quest)) { quests.save.on[story.quest] = step; quests.save.past[story.quest] = quests.book.get(story.quest)!.steps.map((x) => x.id).slice(0, quests.book.get(story.quest)!.steps.findIndex((x) => x.id === step)); }
  const at = { x: 0, y: groundAt(z) + 0.05, z }, r = await ring({ level: 2, boxes: STEPS, at }), haul = new Haul(visit, quests.book.get('m3')!); haul.free = true; haul.joins(r.fight);
  const nav = new GridNav(r.fight.phys, { min: { x: -4, y: -9, z: -1 }, max: { x: 4, y: 3, z: 16 } }); (r.fight as unknown as { nav: GridNav }).nav = nav; r.fight.dens.quiet = (p) => GROUND.quiet!.some((q) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) < QUIET - 1);
  const game = { id: 'stair', scene: new THREE.Scene(), hero: r.hero, fight: r.fight, camera: new THREE.PerspectiveCamera(), extras: new Set(), light: {}, armed: true, line: null, cam: { kick() {} }, wears() {}, talk: () => ({ hands: 'none', tick: () => 'done', stop() {} }), enter() {}, cue() {}, said: () => true, put() {}, sound() {}, hand: { isHeld: () => false } } as unknown as Game;
  const base = { place: 'x', game, visit, fight: r.fight, input: {}, clock: visit.city.clock, mmo: new Mmo(), haul, ground: { name: 'Stair street' }, soon: () => visit.keep() } as unknown as Base;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { const run = new Run(o, story); await run.begin(); return { tick: (dt) => run.tick(dt) }; } }]), men = () => r.fight.foes.filter((f) => f.alive && f.den !== '');
  return { visit, men, awake: () => men().filter((f) => f.awake).length, stands: (to: number) => r.hero.teleport({ x: 0, y: groundAt(to) + 0.05, z: to }), run: (secs: number) => { for (let i = 0; i < secs * 60; i++) { zone.tick(1 / 60); r.tick(); if (r.fighter.hp < 50) r.fighter.hp = r.fighter.maxHp; } } };
}

describe.each([['A Place in the Queue', queue, 'stairs', '', 6, 2.6, 4], /* (they come up the stairs there: the first stands lowest) */ ['Seven Doors', doors, 'stair', '', 6, 14, 10.2], ['Seven Doors, its last two', doors, 'stair', 'seven-doors-lenders', 2, 14, 7.4]] as const)('%s, saved on the stairs while its men stood by', (_, story, step, fell, all, top, close) => {
  it('has them all when he comes back, and they fight there', async () => {
    const s = shelf(); if (fell) { const v = new Visit(new City(s), s); for (const i of [0, 1, 2, 3]) v.fell(fell, i); v.keep(); }
    const it = await opens(story, s, step, top); it.run(0.2); expect(it.men().length).toBe(all); it.stands(close); it.run(1.5); expect(it.awake()).toBeGreaterThan(0);
    // (he walks off, far down the street: they let him go, and stand there again for the next time)
    it.stands(15.5); it.run(8); expect(it.awake()).toBe(0); it.stands(close); it.run(2); expect(it.men().length).toBe(all); expect(it.awake()).toBeGreaterThan(0);
    it.visit.keep(); const two = await opens(story, s, step, top); two.stands(close); two.run(1.5); expect(two.men().length).toBe(all); expect(two.awake()).toBeGreaterThan(0);
  });
});
