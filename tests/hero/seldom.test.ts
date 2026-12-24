import * as THREE from 'three/webgpu';
import { afterEach, expect, it } from 'vitest';
import { idleState } from '../../src/hero/state';
import { create } from '../../src/hero/hero';
import { townOutfit } from '../../src/hero/outfits';
import { filmed, looksThrough, seldomMoved } from '../../src/hero/sight';

const lens = (): THREE.PerspectiveCamera => { const c = new THREE.PerspectiveCamera(60, 1.6, 0.1, 900); c.position.set(0, 1.6, 0); c.updateMatrixWorld(); return c; }, at = (x: number, z: number) => ({ x, y: 0, z });
afterEach(() => looksThrough(null));

it('moves whoever is near in every picture, and more seldom the smaller he is in it', () => {
  expect(seldomMoved(at(0, 90))).toBe(1); /* (no lens given: all of them) */ looksThrough(lens());
  expect([-4, -12, -34, -60].map((z) => seldomMoved(at(0, z)))).toEqual([1, 1, 1, 2]);
  expect([3, 12, 40].map((z) => seldomMoved(at(0, z)))).toEqual([1, 2, 8]); // behind the lens
});
it('looks through a narrow lens as if he stood nearer', () => { const c = lens(); c.fov = 20; c.updateProjectionMatrix(); looksThrough(c); expect(seldomMoved(at(0, -60))).toBe(1); });
it('leaves nobody out for eight pictures while a second lens films for a screen', () => { looksThrough(lens()); filmed(); expect(seldomMoved(at(0, 40))).toBe(2); });

it('goes on in every picture, keeps the time that was left out, and never waits with a blow', () => {
  const hero = create({}, 11, 'npc', { outfit: townOutfit(11) }), state = idleState(), given: number[] = [], update = hero.anim.update.bind(hero.anim);
  hero.anim.update = (dt, ...rest) => { given.push(dt); update(dt, ...rest); }; const goes = (n: number): void => { for (let i = 0; i < n; i++) { state.pos.x += 0.02; hero.update(1 / 60, state); expect(hero.group.position.x).toBeCloseTo(state.pos.x, 9); } };
  Object.assign(state.pos, { x: 0, y: 0, z: 40 }); /* (behind the lens) */ goes(4); expect(given.length).toBe(4); /* (no lens yet) */
  looksThrough(lens()); given.length = 0; goes(80); expect(given.length).toBe(10); expect(given.slice(1).every((dt) => Math.abs(dt - 8 / 60) < 1e-9)).toBe(true);
  given.length = 0; state.blow = { from: 0, t: 0 }; goes(3); expect(given.length).toBe(3);
});
