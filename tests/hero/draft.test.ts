import { expect, it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { create } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import { idleState } from '../../src/hero/state';
import { draftAt } from '../../src/move/draft';

function ride(tier: 'heroPhone' | 'hero', speed: number, lift: number, cross: number, rate: number) {
  const body = create(HIM.params, HIM.seed, tier), st = idleState();
  st.grounded = false; st.mode = 'glide';
  st.pos.x = -10; st.pos.y = 246; st.pos.z = 112;
  st.vel.z = speed; st.vel.y = lift;
  st.wind = { x: cross, y: lift ? lift + 2.6 : 0, z: 0 };
  const p = body.sim.patches.find(p => p.spec.name === 'scarf')!;
  const end = (p.n - 3) * 3;
  let up = 0, trail = 0, across = 0, low = Infinity, high = -Infinity, samples = 0, jump = 0, last = 0;
  for (let i = 0; i < 3 * rate; i++) {
    st.pos.z += speed / rate; st.pos.y += lift / rate;
    body.update(1 / rate, st);
    if (i < rate) continue;
    const x = p.pos[end] - p.goal[end];
    up += p.pos[end+1] - p.goal[end+1]; trail += p.goal[end+2] - p.pos[end+2]; across += x;
    if (samples) jump = Math.max(jump, Math.abs(x - last));
    last = x; low = Math.min(low, x); high = Math.max(high, x);
    samples++;
  }
  return { up: up / samples, trail: trail / samples, across: across / samples, flick: high - low, jump };
}

it.each(['hero', 'heroPhone'] as const)('on %s the free hem streams downwind in a lift and flutters while the knots stay sewn', tier => {
  const a = ride(tier, 0, 9.34, 2.6, 30), b = ride(tier, 0, 9.34, -2.6, 30);
  const c = ride(tier, 11, 0, 0, 30), d = ride(tier, 11, 0, 0, 60);
  expect(a.across - b.across).toBeGreaterThan(.42);
  expect(a.flick).toBeGreaterThan(.055);
  expect(b.flick).toBeGreaterThan(.055);
  expect(a.jump).toBeLessThan(.14);
  expect(c.trail).toBeGreaterThan(.44);
  expect(c.flick).toBeGreaterThan(.055);
  expect(Math.abs(c.trail - d.trail)).toBeLessThan(.06);
});

it('air moves relative to a sinking canopy, weakens near the top and stops when the burner goes out', () => {
  const air = { x: 2, z: 10, y0: 230, y1: 260, r: 8, lift: 3.52, keeps: 4 };
  const p = { x: 2, z: 11, y: 251 }, flow = { x: 0, y: 0, z: 0 };
  expect(draftAt(p, air, flow)?.y).toBeCloseTo(6.12);
  const last = flow.x;
  p.y = 257;
  expect(draftAt(p, air, flow)?.y).toBeCloseTo(4.36);
  expect(Math.abs(flow.x - last)).toBeGreaterThan(.08);
  air.lift = 0;
  expect(draftAt(p, air, flow)).toBeNull();
  expect(draftAt(p, null, flow)).toBeNull();
});

it.each(['hero', 'heroPhone'] as const)('the tail on %s can fill and slacken in a gust without a rigid stop', tier => {
  const body = create(HIM.params, HIM.seed, tier), st = idleState();
  st.grounded = false; st.mode = 'dive'; st.pos.y = 285;
  st.vel.y = -6;
  const p = body.sim.patches.find(p => p.spec.name === 'scarf')!, end = 3*(p.n-3);
  let lo = Infinity, hi = 0, last = 0, locked = 0, held = 0;
  for (let i = 0; i < 90; i++) {
    st.wind = { x: 1.9 + Math.cos(i*.29), y: 4.5 + 2.8*Math.sin(i*.21), z: -1.7 };
    st.pos.y -= .2; body.update(1/30, st);
    if (i < 30) continue;
    const r = Math.hypot(p.pos[end]-p.goal[end], p.pos[end+1]-p.goal[end+1], p.pos[end+2]-p.goal[end+2]);
    held = Math.abs(last - r) < .0005 ? held + 1 : 0;
    locked = Math.max(locked, held); last = r;
    lo = Math.min(lo, r); hi = Math.max(hi, r);
  }
  const why = JSON.stringify({ tier, lo, hi, locked });
  expect(locked, why).toBeLessThan(8);
  expect(hi - lo, why).toBeGreaterThan(.038);
  expect(hi, why).toBeGreaterThan(.72);
  expect(hi, why).toBeLessThan(1.2);
});

const dives = (['heroPhone', 'hero'] as const).flatMap(tier => [20, 30, 60].map(rate => ({ tier, rate })));
it.each(dives)('the cloth remains sewn through a full-speed dive and catch on $tier at $rate Hz', ({ tier, rate }) => {
  const axis = new Vector3(), v = new Vector3();
  const body = create(HIM.params, HIM.seed, tier), st = idleState();
  st.grounded = false; st.pos.y = 285;
  let stretch = 0, gap = 0, tear = 0, where = '', strain = 0, inside = 0;
  for (let i = 0; i < 2 * rate; i++) {
    const t = i / rate;
    st.mode = t < .35 || t >= 1.2 ? 'glide' : 'dive';
    st.vel.y = t < .35 ? 3 : t < 1.2 ? -Math.min(32, 6 + 56 * (t - .35)) : Math.min(9.34, -5 + 62 * (t - 1.2));
    st.wind = { x: 1.2, y: t >= 1.2 ? 11.94 : 5.6, z: -.8 };
    st.pos.y += st.vel.y / rate;
    body.update(1 / rate, st);
    for (const p of body.sim.patches) {
      const { cols } = p.spec, P = p.pos;
      const dist = (i: number, j: number) => Math.hypot(P[i] - P[j], P[i+1] - P[j+1], P[i+2] - P[j+2]);
      for (let k = 0; k < cols * 3; k++) gap = Math.max(gap, Math.abs(P[k] - p.goal[k]));
      for (let k = cols; k < p.n; k++) {
        const length = dist(3*k, 3*(k%cols));
        stretch = Math.max(stretch, length / p.lenTop[k]);
        strain = Math.max(strain, length - p.lenTop[k]);
        tear = Math.max(tear, dist(3*k, 3*(k-cols)) / p.lenV[k-cols]);
        for (const limb of body.sim.caps) {
          if (!(limb.group & p.spec.collide)) continue;
          axis.subVectors(limb.b, limb.a);
          v.fromArray(P, 3*k).sub(limb.a);
          v.addScaledVector(axis, -Math.max(0, Math.min(1, v.dot(axis) / (axis.lengthSq() || 1))));
          if (limb.r - v.length() > inside) where = [p.spec.name, k, t, limb.r, limb.group].join('/');
          inside = Math.max(inside, limb.r - v.length());
        }
      }
    }
  }
  const note = JSON.stringify({ tier, rate, stretch, gap, tear, where, strain, inside });
  expect(gap, note).toBeLessThan(1e-4);
  expect(stretch, note).toBeLessThan(1.06);
  expect(strain, note).toBeLessThan(.023);
  expect(tear, note).toBeLessThan(1.16);
  expect(inside, note).toBeLessThan(.03);
});
