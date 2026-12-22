// Bodies made beforehand (pages/one/game.ts, readies): as many as asked for lie ready, no more the second time, and nothing of them is left in the picture.
import * as THREE from 'three/webgpu';
import { expect, it, vi } from 'vitest';
vi.mock('../../src/faces/worn', () => ({ Worn: { on: async () => null } }));
import { OneGame } from '../../pages/one/game';
import type { FoeBody } from '../../src/yard/bodies';

it('makes as many bodies as asked for, one after the other, and none twice', { timeout: 60_000 }, async () => {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), spare: FoeBody[] = []; let on = 0, most = 0;
  const makes = async (): Promise<void> => { most = Math.max(most, ++on); await new Promise((r) => setTimeout(r)); on--; };
  const game = { spare, scene, camera, light: {}, view: { makes }, making: Promise.resolve() } as unknown as OneGame, ready = (k: Record<string, number>): Promise<void> => OneGame.prototype.readies.call(game, k);
  await Promise.all([ready({ cleaver_boy: 2 }), ready({ cleaver_boy: 2, runner: 1 })]);
  expect(spare.map((b) => b.foe.kind.id)).toEqual(['cleaver_boy', 'cleaver_boy', 'runner']); expect(most).toBe(1); expect(scene.children).toHaveLength(0); expect(spare.every((b) => b.body.group.scale.x === 1)).toBe(true);
  await ready({ cleaver_boy: 1 }); expect(spare).toHaveLength(3); spare.pop(); await ready({ runner: 1 }); expect(spare).toHaveLength(3);
});
