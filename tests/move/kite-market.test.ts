import { it, expect } from 'vitest';
import { Mesh, Scene } from 'three/webgpu';
import type { Game } from '../../pages/one/types';
import { KiteDay } from '../../src/districts/dragon-gate/kite-day';
import { keepSilk, type Silk } from '../../src/zone/neighbourhood/dragon-gate/silk';

it('brings one quiet pair into the streamed square and releases its bamboo and paint on departure', async () => {
  const { load } = await import('../../src/districts/dragon-gate/look');
  const view = await load({ phone: true });
  const mesh = view.things!.find(t => t.name === 'Dragon Gate, two swallows') as Mesh;
  expect(mesh).toBeDefined();
  expect(mesh.visible).toBe(false);
  let disposed = 0;
  mesh.geometry.addEventListener('dispose', () => disposed++);
  view.end!();
  expect(disposed).toBe(1);
});

function market() {
  const scene = new Scene(), taken: Silk[] = [], hung = new Set<Silk>();
  const sounds: string[] = [], sky: string[] = [];
  const hero = { pos: { x: 2.13, y: 255, z: 111.33 }, facing: 0, vel: { x: 0, y: 3, z: 0 }, st: 'glide', grounded: false };
  const umbrella = new Mesh();
  const game = { scene, hero, him: { umbrella }, sound(id: string) { sounds.push(id); } } as unknown as Game;
  const day = new KiteDay(game, { caught: silk => sky.push(silk), both: () => sky.push('both') });
  const open = () => keepSilk(scene, {
    available: silk => !taken.includes(silk) && !hung.has(silk),
    take: silk => taken.push(silk),
    hook: silk => hung.has(silk) ? { at: { x: -14, y: 253, z: 113 }, yaw: 1.57 } : null,
  });
  const move = (x: number, z: number, canopy: number) => {
    for (let i = 0; i < 266; i++) {
      Object.assign(hero.pos, { x, z, y: 249.3 + 2.83*i/60 });
      umbrella.position.copy(hero.pos).y += 1.96;
      day.tick(1/60, canopy);
      day.seat();
    }
  };
  return { taken, sounds, hung, sky, day, move, open };
}

it('only offers an available kite, follows the visible rib and never credits the same kite twice', () => {
  const { day, open, taken, sounds, hung, sky, move } = market();
  expect(day.begin()).toBeUndefined();
  const close = open();
  expect(day.begin()).toMatch(/left or right/);
  move(2.13,111.33,1);
  expect(taken).toEqual(['red']);
  expect(day.pair[0].held).toBe(true);
  expect(day.pair[0].tail.at(-1)!.y).toBeGreaterThan(263);
  day.end();
  move(2.13,111.33,1);
  expect(day.pair[0].size).toBe(0);
  expect(day.begin()).toMatch(/right/);
  move(2.13,111.33,1);
  day.end();
  hung.add('red');
  expect(day.begin()).toMatch(/right/);
  move(4.88,114.8,1);
  day.end();
  expect(day.pair[0].home).toBe(true);
  expect(taken).toEqual(['red','jade']);
  expect(day.begin()).toBeUndefined();
  hung.add('jade');
  move(4.88,114.8,1);
  expect(day.pair[1].home).toBe(true);
  expect(sounds).toEqual(['kite-red','kite-jade']);
  expect(sky).toEqual(['red','jade','both']);
  close();
});

it('a missed ribbon, a folded umbrella and returning to a completed stall are quiet', () => {
  const { day, open, sky, taken, sounds, hung, move } = market();
  const close = open();
  day.begin();
  move(3.5,113.2,1);
  day.end();
  day.begin();
  move(2.13,111.33,.2);
  day.end();
  close();
  hung.add('red'); hung.add('jade');
  const leave = open();
  move(2.13,111.33,1);
  expect(sky).toEqual([]);
  expect(sounds).toEqual([]);
  expect(taken).toEqual([]);
  expect(day.pair.every(p => p.home)).toBe(true);
  leave();
});
