import { expect, it } from 'vitest';
import { Vector3, Quaternion } from 'three/webgpu';
import { create } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import { idleState } from '../../src/hero/state';

it.each(['hero', 'heroPhone'] as const)('%s brings up the shaft before the silk snaps taut and rides under the grip', tier => {
  const actor = create(HIM.params, HIM.seed, tier), st = idleState();
  const { head, gripR, gripL } = actor.sockets;
  const palm = new Vector3(), other = new Vector3(), axis = new Vector3(), crown = new Vector3(), q = new Quaternion();
  const dt = 1 / 30;
  let trapped = 0, absent = 0, live = 0, slow = 0, caught = 0;
  for (let i = 0; i < 150; i++) {
    st.mode = i < 18 || i >= 124 ? 'move' : i < 46 || i >= 65 ? 'glide' : 'dive';
    st.grounded = i < 10 || i >= 124;
    st.vel.y = st.grounded ? 0 : i < 18 ? 6 - .94 * (i - 10) : i < 46 ? 3.5 : i < 65 ?
      Math.max(-32, -6 - (i - 46) * 1.53) : i <= 93 ? Math.min(9.3, -32 + (i - 65) * 2.05) : Math.max(-2.6, 9.3 - (i - 93));
    st.pos.y += st.vel.y * dt;
    actor.update(dt, st);
    actor.group.updateMatrixWorld(true);
    gripR.getWorldPosition(palm);
    gripL.getWorldPosition(other).sub(palm);
    axis.set(0, 1, 0).applyQuaternion(gripR.getWorldQuaternion(q));
    head.getWorldPosition(crown);
    const u = actor.anim.umbrella;
    const height = palm.y - crown.y;
    const miss = other.addScaledVector(axis, -other.dot(axis)).length();
    if (u > .56 && (height < .03 || axis.y < .64)) trapped++;
    if (height > .075 && !actor.umbrella?.visible) absent++;
    if (i >= 65 && u > .95 && st.mode === 'glide') {
      if (!live) slow = (i - 65) * dt;
      live++;
      if (miss < .012) caught++;
    }
  }
  expect.soft(trapped).toBe(0);
  expect.soft(absent).toBe(0);
  expect.soft(slow).toBeLessThan(.4);
  expect.soft(live).toBeGreaterThan(42);
  expect.soft(caught).toBeGreaterThanOrEqual(live - 2);
});
