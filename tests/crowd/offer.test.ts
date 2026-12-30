import { Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { Feeling } from '../../src/crowd/feeling';
import { inPalm } from '../../src/crowd/offer';
import { bend, carry } from '../../src/crowd/poses';
import { Things } from '../../src/crowd/things';
import { people } from '../../src/districts/dragon-gate/people';
import { resolveParams } from '../../src/hero/params';
import { buildRig, HAND } from '../../src/hero/skeleton';
import { Doll } from '../../src/town/jobs';
import { planOf } from '../../src/zone/people';

it('looks down to inspect it, lifts both eyes to the buyer and raises a brow before the price', () => {
  const rig = buildRig(resolveParams({ height: 1.67, sex: 1, age: 50 } as Parameters<typeof resolveParams>[0], 12), .02, false);
  const d = new Doll(rig), f = new Feeling();
  function pose(t: number) {
    d.set(rig.localQ, rig.localPos[0]!); d.solve();
    carry(d, 0, t, 'offers'); d.solve();
    bend(d, 'offers', t, 0); d.solve();
    return { ...f.at(t, 1 / 30, 'offers', 'sell', false, true, 0, false) };
  }
  const down = pose(.45);
  expect(down.press).toBeGreaterThan(.15);
  const gaze = (eye: number) => new Vector3(0, 0, 1).applyQuaternion(d.wq[eye]);
  const eyes = [rig.id.eyeL, rig.id.eyeR];
  const inspecting = eyes.map(gaze);
  for (const eye of eyes) {
    const offset = inPalm(d, new Vector3()).sub(d.wp[eye]);
    expect(gaze(eye).angleTo(offset)).toBeLessThan(.28);
  }
  expect(inspecting[0]!.angleTo(inspecting[1]!)).toBeGreaterThan(.052);
  const show = pose(2.4), ask = pose(3.45);
  expect(show.smile).toBeGreaterThan(.18);
  expect(ask.browUpL).toBeGreaterThan(.27);
  for (const [k, eye] of eyes.entries()) expect(gaze(eye).y - inspecting[k]!.y).toBeGreaterThan(.34);
});

it('offers fruit at the three orange tables and keeps the kite seller free to greet visitors', () => {
  const { plan, own } = planOf(people, 'dragon-gate', { rain: true });
  const at = (i: number) => 'dragon-gate/stall-' + i;
  for (const k of [0, 4, 8]) {
    const seller = plan.residents.find(r => r.id === at(k))!;
    expect(seller.role).toBe('vendor');
    expect(seller.stops[0]!.spot.job).toBe('sell');
    expect(own.get(at(k))!.at[0]).toEqual({ pose: 'offers', holds: ['mandarin'] });
  }
  expect(own.get(at(1))!.at[0]).toEqual({ pose: 'calls', holds: [] });
});

it('keeps the fruit between thumb and curled fingers as it turns over and comes forward', () => {
  const tray = new Things(3);
  const mesh = tray.meshes.find(m => m.name === 'mandarin')!;
  expect(mesh.geometry.getAttribute('position').count / 3).toBeLessThan(330);
  const xyz = ['iX', 'iY', 'iZ'].map(k => mesh.geometry.getAttribute(k));
  for (const height of [1.5, 1.69, 1.87]) {
    const p = resolveParams({ height, sex: 0, age: 39 } as Parameters<typeof resolveParams>[0], 18);
    const rig = buildRig(p, .02, false), d = new Doll(rig), hand = rig.id.handR;
    const unit = rig.m.hand / .189;
    let min = Infinity, max = -Infinity;
    for (let t = 0; t < 9.5; t += .13) {
      d.set(rig.localQ, rig.localPos[0]!); d.solve();
      carry(d, .37, t, 'offers'); d.solve();
      bend(d, 'offers', t, .37); d.solve();
      tray.begin();
      tray.held('mandarin', d, 0, 0, 0, 0, height, [1, 1, 1]);
      tray.end();
      const at = new Vector3(...xyz.map(row => row.getW(0)));
      min = Math.min(min, at.z);
      max = Math.max(max, at.z);
      expect(at.distanceTo(d.wp[hand]) / unit).toBeCloseTo(.104, 2);
      expect(at.distanceTo(d.wp[rig.id.handL])).toBeGreaterThan(.15);
      for (const f of [0, 2]) {
        const i = rig.finger('R', f, 1);
        const mid = new Vector3(0, HAND.len[f]![1]! * unit, 0).applyQuaternion(d.wq[i]).add(d.wp[i]);
        const reach = at.distanceTo(mid) / unit;
        expect(reach).toBeGreaterThan(.042);
        expect(reach).toBeLessThan(.056);
      }
    }
    expect(max - min).toBeGreaterThan(.135);
  }
});
