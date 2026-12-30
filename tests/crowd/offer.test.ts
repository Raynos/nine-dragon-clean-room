import { Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { bend, carry } from '../../src/crowd/poses';
import { Things } from '../../src/crowd/things';
import { people } from '../../src/districts/dragon-gate/people';
import { resolveParams } from '../../src/hero/params';
import { buildRig, HAND } from '../../src/hero/skeleton';
import { Doll } from '../../src/town/jobs';
import { planOf } from '../../src/zone/people';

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
