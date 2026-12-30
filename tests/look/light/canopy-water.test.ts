import { Scene, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { create } from '../../../src/hero/hero';
import { HIM } from '../../../src/hero/him';
import { idleState } from '../../../src/hero/state';
import { CanopyRim } from '../../../src/look/light/canopy-rim';
import { movingShelter } from '../../../src/look/light/moving-shelter';
import { Runoff } from '../../../src/look/light/runoff';
import { CanopySpray } from '../../../src/look/light/canopy-spray';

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

it('keeps the runoff on the moving tip in a single sleeping instance buffer', () => {
  const { rim, step } = rider('hero');
  let lit = 0;
  const s = new CanopySpray({ beads() { lit++; } }), g = s.mesh.geometry;
  const p = g.getAttribute('iBead'), wind = new Vector3(1, 3.4, -.3), eye = new Vector3(-9, 253, 121);
  expect(lit).toBe(1);
  for (let i = 0; i < 10; i++) s.draw(eye, 1/30, rim, 0, wind);
  expect(s.mesh.visible).toBe(false);
  let seen = 0;
  for (let i = 0; i < 65; i++) {
    step(1/30);
    eye.x += .2;
    s.draw(eye, 1/30, rim, 1.35, wind);
    seen = Math.max(seen, g.instanceCount);
    expect(g.instanceCount).toBeLessThanOrEqual(p.count);
    for (let j = 0; j < g.instanceCount; j++) {
      if (p.getY(j) < 245 || p.getY(j) > 262 || !(p.getW(j) >= 0)) throw Error('runoff left canopy');
    }
  }
  expect(seen).toBeGreaterThan(10);
  expect(s.mesh.visible).toBe(true);
  for (let i = 0; i < 80; i++) s.draw(eye, 1/30, rim, 0, wind);
  expect(g.getAttribute('iBead')).toBe(p);
  expect(s.mesh.visible).toBe(false);
  s.dispose();
});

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

it.each([20, 30, 60])('drains at the ribs, retains water and flings it off on reopening at %i Hz', rate => {
  const { rim, st, step } = rider('heroPhone'), rain = new Runoff();
  const flow = new Vector3(2.3, 0, .81);
  let impacts = 0, raised = 0, fresh = 0;
  const hit = (at: Vector3) => {
    impacts++;
    expect(at.distanceTo(rim.centre)).toBeLessThan(1);
    expect(rain.drops.some(d => d.age === 0 && d.pos.equals(at))).toBe(true);
  };
  const run = (seconds: number, wet: number) => {
    for (let j = 0; j < Math.round(seconds * rate); j++) {
      step(1/rate);
      rain.advance(1/rate, rim, wet, flow, hit);
      expect(rain.count).toBeLessThan(rain.drops.length);
      for (const d of rain.drops) if (d.age === 0 && d.tip >= 0) {
        expect(d.pos.distanceTo(rim.tips[d.tip])).toBeLessThan(.002);
        if (wet) { fresh++; expect(d.vel.x).toBeGreaterThan(4); }
      }
    }
  };
  run(.6, 0);
  expect(rain.count).toBe(0);
  run(2, 1.35);
  expect(impacts).toBeGreaterThan(3);
  expect(impacts).toBeLessThan(14);
  expect(fresh).toBeGreaterThan(25);
  expect(rain.count).toBeGreaterThan(10);
  const heard = impacts;
  st.mode = 'dive'; st.vel.y = -23;
  run(.45, 0);
  expect(rain.stored).toBeGreaterThan(0);
  st.mode = 'glide'; st.vel.y = 3;
  for (let i = 0; i < rate * .45; i++) {
    run(1/rate, 0);
    raised = Math.max(raised, rain.drops.filter(d => d.age === 0 && d.tip >= 0).length);
  }
  expect(raised).toBeGreaterThan(9);
  expect(impacts).toBe(heard);
  run(4, 0);
  expect(rain.stored).toBeLessThan(.04);
  expect(rain.count).toBe(0);
});
