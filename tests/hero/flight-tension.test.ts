import { expect, it } from 'vitest';
import { Vector3, Quaternion } from 'three/webgpu';
import { create } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import { idleState } from '../../src/hero/state';

it('the feet swing ahead after braking and the shoulders extend in a hard pullout', () => {
  const run = (quick: boolean) => {
    const actor = create(HIM.params, HIM.seed, 'heroPhone'), st = idleState();
    st.grounded = false; st.mode = 'glide';
    let boot = 0, extension = 0;
    const v = new Vector3();
    for (let i = 0; i < 107; i++) {
      st.vel.z = quick && i < 60 ? 9 : 0;
      st.vel.y = quick ? Math.min(8, -32 + 62 * i / 60) : 8;
      st.pos.z += st.vel.z / 60; st.pos.y += st.vel.y / 60;
      actor.update(1 / 60, st);
      actor.group.updateMatrixWorld(true);
      if (i === 33) extension = actor.sockets.gripR.getWorldPosition(v).y - st.pos.y;
      if (i === 82) boot = actor.bones[actor.rig.id.footR].getWorldPosition(v).z - st.pos.z;
    }
    return { boot, extension };
  };
  const alert = run(true), quiet = run(false);
  expect.soft(alert.boot - quiet.boot).toBeGreaterThan(.14);
  expect.soft(alert.extension - quiet.extension).toBeGreaterThan(.012);
});

it.each([['hero', 60], ['hero', 30], ['heroPhone', 30], ['heroPhone', 20]] as const)('%s at %s Hz lifts the shaft before opening the silk and rides under the grip', (tier, hz) => {
  const actor = create(HIM.params, HIM.seed, tier), st = idleState();
  const { head, gripR, gripL } = actor.sockets;
  const palm = new Vector3(), other = new Vector3(), axis = new Vector3(), crown = new Vector3(), q = new Quaternion();
  const dt = 1 / hz;
  let trapped = 0, absent = 0, live = 0, slow = 0, caught = 0;
  for (let frame = 0; frame < 5 * hz; frame++) {
    const i = frame * 30 / hz;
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
      if (!live) slow = (i - 65) / 30;
      live++;
      if (miss < .012) caught++;
    }
  }
  expect.soft(trapped).toBe(0);
  expect.soft(absent).toBe(0);
  expect.soft(slow).toBeLessThan(.4);
  expect.soft(live).toBeGreaterThan(1.4 * hz);
  expect.soft(caught).toBeGreaterThanOrEqual(live - Math.ceil(.066 * hz));
});
