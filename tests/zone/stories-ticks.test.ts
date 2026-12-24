// What every mission in the city leans on (src/zone/stories/): its beats tick each of its steps, whatever its goal is; none of them leaves him in the dark for ever; and a pose is drawn where he is.
import * as THREE from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import type { Game, Playing } from '../../pages/one/types';
import { AtDoor, Doorway } from '../../src/one/m3/where';
import { story } from '../../src/zone/book';
import { Beats } from '../../src/zone/stories/beats';
import { sets } from '../../src/zone/stories/from';
import { finishes, ticks } from '../../src/zone/stories/ticks';
import { City, Visit } from '../../src/zone/visit';

const at = (quest: string, step: string): Visit => { const v = new Visit(new City(null), null); sets(v, { quest, step, beat: null, at: null }); return v; }, MISSIONS = story().quests.filter((q) => /^m\d+$/.test(q.id));
it('a beat ends every step of every mission but his own choices', () => {
  for (const q of MISSIONS) for (const s of q.steps) { const v = at(q.id, s.id), chooses = s.goal.do === 'choose'; expect(ticks(v, q.id, s.id), `${q.id}.${s.id}: ${s.goal.do}`).toBe(!chooses); expect(v.quests.step(q.id)?.id === s.id, `${q.id}.${s.id} stays`).toBe(chooses); }
});
it('ticks none he is not at, and all that is left at the end; what is his to choose stays open, and it says so', () => {
  const v = at('m2', 'king'); expect(ticks(v, 'm2', 'climb')).toBe(false); expect(finishes(v, 'm2')).toBe(true); expect(v.quests.done('m2')).toBe(true);
  const q = MISSIONS.find((x) => x.steps.some((s) => s.goal.do === 'choose'))!, said = vi.spyOn(console, 'warn').mockImplementation(() => undefined); expect(finishes(at(q.id, q.steps[0]!.id), q.id)).toBe(false); expect(said).toHaveBeenCalledOnce(); said.mockRestore();
});
it('a beat that never comes breaks after 40 s, and one that comes late does not', async () => {
  const runs = (b: Beats, secs: number): void => { for (let i = 0; i < secs; i++) b.playing.tick(1); };
  const never = new Beats([{ id: 'five', start: () => new Promise<Playing>(() => undefined) }]); expect(() => { runs(never, 39); }).not.toThrow(); expect(() => { runs(never, 3); }).toThrow(/five/);
  let come = (_: Playing): void => undefined; const late = new Beats([{ id: 'six', start: () => new Promise<Playing>((yes) => { come = yes; }) }]); runs(late, 30); come({ tick: () => 'on', stop: () => undefined } as Playing);
  await new Promise((r) => setTimeout(r, 0)); expect(() => { runs(late, 100); }).not.toThrow();
});
it('draws a pose where he is, told in the metres of the place or of the city', async () => {
  const hero = { pos: { x: 120, y: 260, z: -40 }, vel: { x: 0, y: 0, z: 0 }, facing: 0 }, door = new Doorway({ x: 118, y: 260, z: -38 }, 1.2);
  const here = new AtDoor({ hero, scene: new THREE.Group(), camera: new THREE.PerspectiveCamera(), marks: {} } as unknown as Game, door);
  const drawn = async (pos: { x: number; y: number; z: number }): Promise<number> => {
    const p = await here.tells(() => ({ tick: () => 'on', stop: () => undefined, body: () => ({ pos, facing: 0, vel: hero.vel }) }) as unknown as Playing)({} as never), b = p.body!(0 as never)!;
    return Math.hypot(b.pos.x - hero.pos.x, b.pos.y - hero.pos.y, b.pos.z - hero.pos.z);
  };
  expect(await drawn(door.from(hero.pos))).toBeLessThan(0.001); expect(await drawn({ ...hero.pos })).toBeLessThan(0.001);
});
