import { expect, it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { Animator } from '../../src/hero/anim/animator';
import { resolveParams } from '../../src/hero/params';
import { buildRig, sockets } from '../../src/hero/skeleton';
import { idleState } from '../../src/hero/state';

function pulled(forward: number, up: number, height: number, distance: number, hz = 60) {
  const rig = buildRig(resolveParams({}, 3), .02, false), st = idleState();
  const anim = new Animator(rig, sockets(rig), 3, 1);
  for (let i = 0; i < hz; i++) anim.update(1 / hz, st, null);
  st.mode = 'zip'; st.grounded = false; st.facing = 0;
  st.vel = { x: 0, y: up, z: forward };
  st.hookTarget = { x: 0, y: height, z: distance };
  for (let i = 0; i < hz * .4; i++) anim.update(1 / hz, st, null);
  const get = (name: string) => anim.S.wp[rig.id[name]].clone();
  const arm = get('armL'), target = new Vector3(0, height, distance).sub(arm);
  return {
    forward: get('chest').z - get('hips').z,
    left: get('footL').sub(get('hips')),
    right: get('footR').sub(get('hips')),
    launch: get('handL').sub(arm).normalize().dot(target.normalize()),
    palm: get('handR').sub(get('hips')),
  };
}

it.each([30, 60, 90])('under load at %i Hz the hips follow the hand and the feet recover before the roof', hz => {
  const up = pulled(0, 9, 1.9, 14, hz), fast = pulled(31, 1, .1, 8, hz), near = pulled(31, -5, .2, 2, hz);
  if (process.env.SAY) console.log({ up, fast, near });
  expect(fast.forward - up.forward).toBeGreaterThan(.11);
  expect(fast.right.z).toBeLessThan(-.6);
  expect(fast.left.z - fast.right.z).toBeGreaterThan(.18);
  expect(fast.palm.x).toBeLessThan(-.39);
  expect(near.left.z - fast.left.z).toBeGreaterThan(.15);
  expect(near.right.y).toBeLessThan(fast.right.y - .22);
  expect(fast.launch).toBeGreaterThan(.97);
  expect(near.launch).toBeGreaterThan(.97);
});
