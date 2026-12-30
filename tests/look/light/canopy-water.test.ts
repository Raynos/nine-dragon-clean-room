import { Scene, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { create } from '../../../src/hero/hero';
import { HIM } from '../../../src/hero/him';
import { idleState } from '../../../src/hero/state';
import { CanopyRim } from '../../../src/look/light/canopy-rim';
import { movingShelter } from '../../../src/look/light/moving-shelter';

function rider(tier: 'hero' | 'heroPhone') {
  const scene = new Scene(), body = create(HIM.params, HIM.seed, tier), st = idleState();
  const rim = new CanopyRim(scene), shield = movingShelter(scene);
  st.mode = 'glide'; st.grounded = false;
  st.pos.x = -10; st.pos.y = 251; st.pos.z = 114;
  st.vel.x = 6; st.vel.y = 2;
  const step = (dt = 1/60) => {
    st.pos.x += st.vel.x*dt; st.pos.y += st.vel.y*dt;
    body.update(dt, st);
    rim.follow(body, st.vel);
  };
  return { body, st, rim, shield, step };
}

it.each(['heroPhone', 'hero'] as const)('each of the ten channels on %s meets a real vertex of the moving umbrella', tier => {
  const { body, st, rim, shield, step } = rider(tier);
  step();
  expect(rim.radius).toBe(0);
  for (let i = 0; i < 33; i++) { st.facing += .02; step(); }
  const mesh = body.umbrella!, p = mesh.geometry.getAttribute('position');
  expect(rim.radius).toBeGreaterThan(.77);
  const above = rim.centre.clone();
  above.y += .5;
  expect(shield.covers(above)).toBe(false);
  const shadow = rim.centre.clone();
  shadow.y -= .3;
  expect(shield.covers(shadow)).toBe(true);
  expect(rim.tips).toHaveLength(10);
  const q = new Vector3();
  for (const [i, tip] of rim.tips.entries()) {
    expect(tip.distanceTo(rim.centre)).toBeGreaterThan(.78);
    expect(tip.distanceTo(rim.tips[(i+1)%10])).toBeGreaterThan(.45);
    let min = Infinity;
    for (let k = 0; k < mesh.frame.layout.cloth; k++)
      min = Math.min(min, q.fromBufferAttribute(p,k).applyMatrix4(mesh.matrixWorld).distanceTo(tip));
    expect(min).toBeLessThan(.0001);
  }
  st.mode = 'dive';
  for (let i = 0; i < 20; i++) step();
  expect(shield.covers(shadow)).toBe(false);
  expect(rim.radius).toBe(0);
});
