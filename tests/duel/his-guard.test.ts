// Between two blows of the duel his blade is between them: its point toward her, as high as her chest or her throat. Without it the sword hangs at his side.
import { Quaternion, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { HIS_GUARD, learn } from '../../src/duel/clips';
import { create } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import type { HeroState } from '../../src/hero/state';

it.each([['standing', 0, 0], ['stepping back', 0, -1.6], ['stepping round', 1.6, 0]] as const)('his point is on her (%s)', (_how, side, on) => {
  learn(); const him = create(HIM.params, HIM.seed), pos = { x: 0, y: 0, z: 0 }, st: HeroState = { pos, facing: 0, vel: { x: side, y: 0, z: on }, grounded: true, mode: 'move', armed: true };
  const go = () => { for (let i = 0; i < 90; i++) { pos.x += side / 60; pos.z += on / 60; him.update(1 / 60, st); } }, point = () => {
    const g = him.sockets.gripR; g.updateWorldMatrix(true, false); const a = new Vector3().setFromMatrixPosition(g.matrixWorld), d = new Vector3(0, 1, 0).applyQuaternion(g.getWorldQuaternion(new Quaternion()));
    return { aside: Math.abs(Math.atan2(d.x, d.z) * 57.3), high: a.y + d.y * 0.825, ahead: a.z + d.z * 0.825 - pos.z };
  };
  go(); const hangs = point(); him.carries(HIS_GUARD); go(); const guards = point(); him.carries(null); go(); const after = point();
  const f = (p: typeof hangs) => Object.values(p).map((v) => v.toFixed(2)).join(' '); console.info('guard', _how, 'aside, high, ahead: hangs', f(hangs), 'guards', f(guards), 'after', f(after));
  expect(guards.aside).toBeLessThan(20); expect(guards.high).toBeGreaterThan(1.1); expect(guards.high).toBeLessThan(1.75); expect(guards.ahead).toBeGreaterThan(0.8); expect(after.high).toBeLessThan(0.7);
});
