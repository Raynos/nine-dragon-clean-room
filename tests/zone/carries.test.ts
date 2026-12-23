// Somebody of a side story gets up on to his back, is carried over a gap, and stands on the floor again where he lets them down (src/zone/stories/carries.ts).
import { Object3D, Scene } from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Carrier } from '../../src/kit/carry';
import { KitPad } from '../../src/kit/pad';
import { bodyOf } from '../../src/kit/people';
import { M } from '../../src/metrics';
import { bodyState } from '../../src/move/body';
import type { Cast } from '../../src/zone/stories/cast';
import { Carries } from '../../src/zone/stories/carries';
import type { Tools } from '../../src/zone/stories/story';
import { box, floor, yard } from '../move/hands';

it('carries somebody over a gap and sets them down on the floor', { timeout: 30_000 }, async () => {
  // (two roofs 6 m up with 3 m between them)
  const place = await yard([floor(0, 60), box(0, 3, 0, 3, 3, 3), box(0, 3, -9, 3, 3, 3)]), hero = new Carrier(place, { x: 0, y: 6, z: 1.5 }, Math.PI), pad = new KitPad(), look = { yaw: 0, pitch: 0 };
  const him = bodyOf('tao', true), granny = bodyOf('granny', true), scene = new Scene().add(him.group as Object3D, granny.group as Object3D), shown = new Set(['granny']), stands = { body: granny, pos: { x: 0.8, y: 6, z: 1.5 }, facing: 0 };
  const cast = { made: (w: string) => w === 'granny', get: () => stands, hide: (...who: string[]) => { for (const w of who) { shown.delete(w); granny.group.visible = false; } }, put: (w: string, at: { x: number; y?: number; z: number; facing: number }) => { shown.add(w); granny.group.visible = true; Object.assign(stands.pos, { x: at.x, y: at.y ?? stands.pos.y, z: at.z }); stands.facing = at.facing; return stands; } } as unknown as Cast;
  const back = new Carries({ cast, o: { game: { hero, him, armed: true } as unknown as Game } } as unknown as Tools);
  const run = (secs: number, stop?: () => boolean): void => { for (let i = 0; i < secs * 60; i++) { pad.now += M.tick; hero.tick(pad, look); place.phys.step(); him.update(M.tick, { ...bodyState(hero, hero.pos), load: hero.pose }); scene.updateMatrixWorld(true); back.draw(M.tick); if (stop?.()) return; } };
  run(0.2); expect(back.up('nobody', 45)).toBe(false); expect(back.up('granny', 45)).toBe(true); expect(back.busy).toBe(true); expect(shown.has('granny')).toBe(false); run(1); expect(back.who).toBe('granny'); expect(granny.group.visible).toBe(true); expect(hero.swordFree).toBe(false);
  // her hips are behind him, over his waist
  const hips = granny.bones[granny.rig.id.hips]!.getWorldPosition(new Object3D().position); expect(hips.y - hero.pos.y).toBeGreaterThan(0.6); expect(hips.y - hero.pos.y).toBeLessThan(1.4); expect(hips.z - hero.pos.z).toBeGreaterThan(0.05);
  // (over the gap he can't let her down)
  pad.world(0, -1, look); run(4, () => hero.pos.z < -2.4); pad.press('jump'); run(1, () => hero.pos.z < -4); expect(hero.grounded).toBe(false); expect(back.down()).toBe(null); expect(back.who).toBe('granny');
  run(2, () => hero.grounded && hero.pos.z < -6.3); pad.world(0, 0, look); run(1.2); const at = back.down()!; expect(at.y).toBeCloseTo(6, 1); expect(back.who).toBe(null); expect(shown.has('granny')).toBe(true); expect(hero.people.length).toBe(0);
  run(0.6); expect(back.up('granny', 45, true)).toBe(true); expect(back.busy).toBe(false); back.off(); expect(shown.has('granny')).toBe(false); expect(hero.people.length).toBe(0);
});
