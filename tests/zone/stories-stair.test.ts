import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import type { BoxCol } from '../../src/core/physics';
import { GridNav } from '../../src/foes/nav';
import { Mmo } from '../../src/mmo/state';
import { FLIGHT, onRun, RUN } from '../../src/one/m3/landing';
import { story as queue } from '../../src/one/stories/red-door/a-place-in-the-queue';
import { story as doors } from '../../src/one/stories/red-door/seven-doors';
import { Haul } from '../../src/zone/haul';
import { Open, type Base } from '../../src/zone/open';
import { City, Visit } from '../../src/zone/visit';
import type { Shelf } from '../../src/zone/saves';
import { Run } from '../../src/zone/stories/run';
import type { Story } from '../../src/zone/stories/story';
import { ring } from '../combat/ring';

const shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
/** the last flight up to Red Door's terrace, step by step: the terrace, the flight, the landing and the flight under it (RUN's metres: down is +z, and the next flight goes back beside this one) */
const LOW = -FLIGHT.rise * 2, turned = { x: 0, y: Math.sin(RUN.out / 2), z: 0, w: Math.cos(RUN.out / 2) }, box = (x: number, y: number, z: number, hx: number, hz: number): BoxCol => ({ ...RUN.to(x, y - 0.5, z), hx, hy: 0.5, hz, rot: turned }) as BoxCol;
const STEPS: BoxCol[] = [box(-3, 0, 1.4, 6, 3.4), box(-1.3, -FLIGHT.rise, 12.3, 2.7, 3.3), box(-2.6, LOW, 2.4, 2.7, 2.4), ...Array.from({ length: 14 }, (_, i) => { const z = 4.8 + (i + 0.5) * 0.3; return [box(0, onRun(z), z, 1.35, 0.15), box(-2.64, LOW - onRun(z), z, 1.3, 0.15)]; }).flat()];
/** a spot there; `low`: on the next flight, or at its foot */
const spot = (z: number, low = false) => RUN.to(low ? -2.64 : 0, (low ? LOW - onRun(z) : onRun(z)) + 0.06, z);
/** the stair with this story on it, out of a save that stands at the step with the men */
async function opens(is: Story, s: Shelf, step: string, z: number) {
  const story: Story = { ...is, roles: Object.fromEntries(Object.entries(is.roles).map(([who, role]) => [who, { ...role, face: undefined }])) };
  const visit = new Visit(new City(s), s), { quests } = visit; if (!quests.on(story.quest)) { quests.save.on[story.quest] = step; quests.save.past[story.quest] = quests.book.get(story.quest)!.steps.map((x) => x.id).slice(0, quests.book.get(story.quest)!.steps.findIndex((x) => x.id === step)); }
  const at = spot(z), r = await ring({ level: 2, boxes: STEPS, at }), haul = new Haul(visit, quests.book.get('m3')!); haul.free = true; haul.joins(r.fight);
  const { x, y, z: mid } = RUN.to(-1, -3, 7), nav = new GridNav(r.fight.phys, { min: { x: x - 11, y: y - 4, z: mid - 11 }, max: { x: x + 11, y: y + 6, z: mid + 11 } }); (r.fight as unknown as { nav: GridNav }).nav = nav;
  const game = { id: 'stair', scene: new THREE.Scene(), hero: r.hero, fight: r.fight, camera: new THREE.PerspectiveCamera(), extras: new Set(), light: {}, armed: true, line: null, cam: { kick() {} }, wears() {}, talk: () => ({ hands: 'none', tick: () => 'done', stop() {} }), enter() {}, cue() {}, said: () => true, put() {}, sound() {}, hand: { isHeld: () => false } } as unknown as Game;
  const base = { place: 'x', game, visit, fight: r.fight, input: {}, clock: visit.city.clock, mmo: new Mmo(), haul, ground: { name: 'Stair street' }, soon: () => visit.keep() } as unknown as Base;
  const zone = await Open.begin(base, [{ id: 'one', async begin(o) { const run = new Run(o, story); await run.begin(); return { tick: (dt) => run.tick(dt) }; } }]), men = () => r.fight.foes.filter((f) => f.alive && f.den !== '');
  return { visit, men, awake: () => men().filter((f) => f.awake).length, stands: (to: number, low = false) => r.hero.teleport(spot(to, low)), run: (secs: number) => { for (let i = 0; i < secs * 60; i++) { zone.tick(1 / 60); r.tick(); if (r.fighter.hp < 50) r.fighter.hp = r.fighter.maxHp; } } };
}

describe.each([['A Place in the Queue', queue, 'stairs', '', 6, 2.6, 4], /* (they come up the stairs there: the first stands lowest) */ ['Seven Doors', doors, 'stair', '', 6, 14, 10.2], ['Seven Doors, its last two', doors, 'stair', 'seven-doors-lenders', 2, 14, 7.4]] as const)('%s, saved on the stairs while its men stood by', (_, story, step, fell, all, top, close) => {
  it('has them all when he comes back, and they fight there', async () => {
    const s = shelf(); if (fell) { const v = new Visit(new City(s), s); for (const i of [0, 1, 2, 3]) v.fell(fell, i); v.keep(); }
    const it = await opens(story, s, step, top); it.run(0.2); expect(it.men().length).toBe(all); it.stands(close); it.run(1.5); expect(it.awake()).toBeGreaterThan(0);
    // (he walks off, to the foot of the next flight: they let him go, and stand there again for the next time)
    it.stands(2.4, true); it.run(8); expect(it.awake()).toBe(0); it.stands(close); it.run(2); expect(it.men().length).toBe(all); expect(it.awake()).toBeGreaterThan(0);
    it.visit.keep(); const two = await opens(story, s, step, top); two.stands(close); two.run(1.5); expect(two.men().length).toBe(all); expect(two.awake()).toBeGreaterThan(0);
  });
});
