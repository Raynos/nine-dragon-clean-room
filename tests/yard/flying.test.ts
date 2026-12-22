// Whatever a foe shoots or throws is seen on its way (src/yard/flying.ts), without a renderer.
import { expect, it } from 'vitest';
import type { InstancedMesh } from 'three/webgpu';
import { M } from '../../src/metrics';
import { Flying } from '../../src/yard/flying';
import { yard } from '../foes/yard';

it('shows every pellet of the toll gun while it flies, one flash at its muzzle, and nothing after', async () => {
  const r = await yard({ level: 3, seed: 5 }), f = r.add('tollgun', 0, -6), lit: number[] = [], fly = new Flying(r.fight, (_, k) => { lit.push(k); }), rods = fly.group.children as InstancedMesh[]; f.wake();
  let most = 0, live = 0, same = true; r.run(12, () => { r.fighter.hp = r.fighter.maxHp; fly.update(M.tick); const n = rods.reduce((a, m) => a + m.count, 0) - rods[4].count; live = r.fight.shots.live.length; if (n !== live) same = false; most = Math.max(most, n); return false; });
  expect(most).toBeGreaterThanOrEqual(5); expect(same).toBe(true); expect(lit.length).toBeGreaterThan(0); expect(lit.length).toBeLessThan(6);
  r.fight.shots.clear(); for (let i = 0; i < 10; i++) fly.update(M.tick); expect(rods.reduce((a, m) => a + m.count, 0)).toBe(0);
});
