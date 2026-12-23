import { describe, expect, it } from 'vitest';
import { create } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import type { LoadPose } from '../../src/hero/anim/loads';
import { idleState } from '../../src/hero/state';

/** how much higher he comes over one leg than over the other (m) */
const uneven = (y: number[]) => { const top = y.filter((v, i) => i > 2 && i < y.length - 3 && y.slice(i - 3, i + 4).every((o) => o <= v)); return top.length ? Math.max(...top) - Math.min(...top) : 0; };
/** where the bones are after two seconds at this speed, under this load, and how far the hips and the chest travel */
function carry(load: LoadPose | null, speed = 0) {
  const h = create(HIM.params, HIM.seed, 'npc', { bare: true }), st = { ...idleState(), load, vel: { x: 0, y: 0, z: speed } };
  const id = h.rig.id, hips: number[] = [], chest: number[] = [];
  for (let i = 0; i < 180; i++) {
    st.pos = { x: 0, y: 0, z: (i * speed) / 60 };
    h.update(1 / 60, st);
    if (i > 90) { hips.push(h.anim.S.wp[id.hips].y); chest.push(h.anim.S.wp[id.chest].z - h.anim.S.wp[id.hips].z); }
  }
  const S = h.anim.S, mid = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  return { hips: mid(hips), dip: Math.max(...hips) - Math.min(...hips), uneven: uneven(hips), lean: mid(chest), L: S.wp[id.handL].clone(), R: S.wp[id.handR].clone(), chestZ: S.wp[id.chest].z, neck: S.wp[id.neck].clone(), all: S.localQ.flatMap((q) => [q.x, q.y, q.z, q.w]) };
}

describe('a body under a load', () => {
  it('sinks and bends forward with somebody on his back, more the heavier they are', () => {
    const none = carry(null), light = carry({ how: 'back', heavy: 0.35, tired: 0 }), full = carry({ how: 'back', heavy: 1, tired: 0 });
    expect(none.hips - light.hips).toBeGreaterThan(0.005);
    expect(light.hips - full.hips).toBeGreaterThan(0.01);
    expect(full.lean - none.lean).toBeGreaterThan(0.04);
    expect(full.lean).toBeGreaterThan(light.lean);
  });
  it('comes down harder on each step', () => {
    expect(carry({ how: 'back', heavy: 1, tired: 0 }, 2.5).dip).toBeGreaterThan(carry(null, 2.5).dip * 1.25);
  });
  it('holds a child on each arm, in front of him, and one on the left arm only', () => {
    const none = carry(null), two = carry({ how: 'arms', heavy: 0.6, tired: 0 }), one = carry({ how: 'arm', heavy: 0.3, tired: 0 });
    expect(two.L.y).toBeGreaterThan(none.L.y + 0.12);
    expect(two.R.y).toBeGreaterThan(none.R.y + 0.12);
    expect(one.L.y).toBeGreaterThan(none.L.y + 0.12);
    expect(Math.abs(one.R.y - none.R.y)).toBeLessThan(0.1);
  });
  it('limps: he drops on to one leg only, and holds his side', () => {
    const none = carry(null, 1.7), limp = carry({ how: 'limp', heavy: 1, tired: 0 }, 1.7);
    expect(none.uneven).toBeLessThan(0.012); expect(limp.uneven).toBeGreaterThan(0.025); expect(limp.L.y).toBeGreaterThan(none.L.y + 0.05); expect(Math.abs(limp.R.y - none.R.y)).toBeLessThan(0.12);
  });
  it('never makes a bone that is not a number', () => {
    for (const how of ['back', 'arm', 'arms', 'front', 'corner', 'limp'] as const) for (const speed of [0, 2, 6]) expect(carry({ how, heavy: 1, tired: 1, brace: 1, low: 1 }, speed).all.every(Number.isFinite), how).toBe(true);
  });
  it('is as it was once he has put them down', () => {
    const h = create(HIM.params, HIM.seed, 'npc', { bare: true }), st = idleState(), id = h.rig.id;
    const go = (n: number, load: LoadPose | null) => { for (let i = 0; i < n; i++) h.update(1 / 60, { ...st, load }); return h.anim.S.wp[id.hips].y; };
    const was = go(120, null); go(120, { how: 'front', heavy: 1, tired: 1 });
    expect(Math.abs(go(180, null) - was)).toBeLessThan(0.02);
  });
});
