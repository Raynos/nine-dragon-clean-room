import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { Body, Bones } from '../../src/crowd/body';
import { make } from '../../src/crowd/cut';
import { fingers } from '../../src/crowd/knuckles';
import { nightRoster } from '../../src/crowd/wardrobe';
import { MAT } from '../../src/hero/geo';
import { fingerRest, HAND } from '../../src/hero/skeleton';
import { Bracing } from '../../src/one/coach-pose';

async function rider(index: number, name: string, pose: Body['pose']) {
  const o = { ...nightRoster().find(v => v.key === name)!, figure: undefined };
  const cast = await make(o), bones = new Bones(64, 1), get = (skin: Bones) => {
    const b = new Body(o, cast, skin, 0, new THREE.Texture(), new THREE.MeshBasicMaterial());
    b.pose = pose;
    if (!index) { b.job = 'sit'; b.st.seat = .45; }
    return b;
  };
  const body = get(bones), usual = get(new Bones(64, 1)), car = new Bracing(), facing = index ? 0 : Math.PI / 2;
  const after = car.pose(index, { facing }), { doll: d, rig: { id } } = body;
  const tick = (t: number | null, swing = 0) => {
    car.tick(1 / 60, swing, t, null);
    body.update(1 / 60, null, 1, after);
    usual.update(1 / 60, null);
    for (const i of [id.footL, id.footR]) expect(d.wp[i].distanceTo(usual.doll.wp[i])).toBeLessThan(1e-6);
  };
  for (let i = 0; i < 60; i++) tick(null);
  return { tick, usual: usual.doll, d, id, cut: cast.body, bones };
}

function move(m: Float32Array, joint: number, p: THREE.Vector3) {
  const a = 12 * joint, row = (n: number) => m[n] * p.x + m[n + 1] * p.y + m[n + 2] * p.z + m[n + 3];
  return new THREE.Vector3(row(a), row(a + 4), row(a + 8));
}

it('curls the little finger round its own joint without stretching it across the strap', async () => {
  const { cut, bones, tick } = await rider(6, 'porter 8', 'strap');
  const { idx, pos, mat, weights, uv1 } = cut, m = bones.data;
  const finger = (v: number) => pos[v * 3] < 0 && mat[v] === MAT.skin && uv1[2 * v] < -.9;
  const rest = (v: number) => new THREE.Vector3().fromArray(pos, 3 * v);
  const surface = (v: number) => {
    const p = rest(v), now = new THREE.Vector3();
    for (let i = v * 4; i < v * 4 + 4; i++) {
      if (weights[i]) now.addScaledVector(move(m, cut.bones[i], p), weights[i]);
    }
    return now;
  };
  const edges: [number, number][] = [];
  for (let i = 0; i < idx.length; i += 3) for (let j = 0; j < 3; j++) {
    const a = idx[i + j], b = idx[i + (j + 1) % 3];
    if (a < b && finger(a) && finger(b)) edges.push([a, b]);
  }
  expect(edges.length).toBeGreaterThan(700);
  for (let f = 0; f <= 72; f++) {
    tick(f / 60);
    if (f % 18) continue;
    const strain = edges.map(([a, b]) => surface(a).distanceTo(surface(b)) - rest(a).distanceTo(rest(b)));
    expect(Math.max(...strain)).toBeLessThan(.006);
  }
});

it('takes up the strap under the porter’s palm without pulling his feet out of place', async () => {
  const { tick, d, id, cut, bones } = await rider(6, 'porter 8', 'strap');
  // The strip's centre seam goes over the shoulder and down his back.
  const seam: THREE.Vector3[] = [];
  for (let i = 0; i < cut.mat.length; i++) {
    if (cut.mat[i] !== MAT.leather || Math.abs(cut.uv1[i * 2] - 2.8) > .001) continue;
    const p = new THREE.Vector3().fromArray(cut.pos, 3 * i);
    if (p.z > .07 && p.y > 1.22) seam.push(p);
  }
  const palm = () => d.wp[id.handR].clone().lerp(d.wp[d.rig.finger('R', 2, 0)], .68)
    .sub(d.wp[id.chest]).applyQuaternion(d.wq[id.chest].clone().invert()).add(d.rig.restPos[id.chest]);
  // Measure the actual distal phalanx, including its last bend on the skin.
  const joint = fingers(d.rig);
  const pad = (finger: number) => {
    const [first, middle, last] = HAND.len[finger], scale = d.rig.m.hand / .189;
    const p = fingerRest(finger, -1, scale, d.rig.restPos[id.handR], d.rig.restQ[id.handR]);
    p.pos.addScaledVector(p.d, (first + middle + .64 * last) * scale);
    return move(bones.data, joint('R', finger, 2), p.pos)
      .sub(d.wp[id.chest]).applyQuaternion(d.wq[id.chest].clone().invert()).add(d.rig.restPos[id.chest]);
  };
  const low = palm();
  let rise = 0;
  for (let t = 0; t < 5; t += 1 / 60) {
    tick(t, .08 * Math.sin(4 * t));
    const at = palm();
    rise = Math.max(rise, at.y - low.y);
    expect(Math.min(...seam.map(p => p.distanceTo(at)))).toBeLessThan(.036);
    for (const fingertip of [pad(0), pad(2)]) {
      const near = seam.reduce((a, b) => a.distanceTo(fingertip) < b.distanceTo(fingertip) ? a : b);
      expect(near.distanceTo(fingertip)).toBeLessThan(.044);
      expect(fingertip.z - near.z).toBeGreaterThan(-.012);
    }
  }
  expect(rise).toBeGreaterThan(.046);
  expect(palm().distanceTo(low)).toBeLessThan(.005);
});

it('brings the shopper’s free hand to her collar and the seated keeper’s up to the bird at different times', async () => {
  for (const [i, key, pose] of [[7, 'shop 12', 'bag'], [0, 'granny 2', null]] as const) {
    const { tick, d, id, usual } = await rider(i, key, pose);
    let first = Infinity, high = -Infinity, jump = 0;
    const last = d.wp[id.handR].clone();
    for (let t = 0; t < 4; t += 1 / 60) {
      tick(t, .1);
      const h = d.wp[id.handR];
      if (h.y > d.wp[id.chest].y - .08) first = Math.min(first, t);
      high = Math.max(high, h.y);
      jump = Math.max(jump, h.distanceTo(last)); last.copy(h);
      expect(d.wp[id.handL].distanceTo(usual.wp[id.handL])).toBeLessThan(.066);
    }
    expect(first).toBeGreaterThan(i ? 1.14 : .48);
    expect(first).toBeLessThan(i ? 2.37 : 1.3);
    expect(high).toBeGreaterThan(i ? 1.12 : .9);
    expect(jump).toBeLessThan(.06);
    expect(d.wp[id.handR].distanceTo(usual.wp[id.handR])).toBeLessThan(.04);
  }
});
