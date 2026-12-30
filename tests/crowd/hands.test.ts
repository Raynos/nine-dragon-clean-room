import { Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { bend, carry } from '../../src/crowd/poses';
import { resolveParams } from '../../src/hero/params';
import { buildRig, HAND } from '../../src/hero/skeleton';
import { Doll } from '../../src/town/jobs';

it('covers the mouth on a gasp without putting the fingers through the nose or eyes as the head turns', () => {
  for (const [height, age] of [[1.34, 10], [1.54, 76], [1.68, 44], [1.87, 25]]) {
    const params = resolveParams({ height, age, sex: age > 65 ? 1 : 0 } as Parameters<typeof resolveParams>[0], 13);
    const rig = buildRig(params, .022, false), d = new Doll(rig), { id } = rig;
    const knuckle = rig.finger('R', 2, 0), last = rig.finger('R', 2, 1);
    for (const yaw of [-.63, 0, .63]) {
      d.set(rig.localQ, rig.localPos[0]);
      d.q[id.head].setFromAxisAngle(new Vector3(0, 1, 0), yaw);
      d.solve(); carry(d, .3, 2.3, 'gasps'); d.solve(); bend(d, 'gasps', .85); d.solve();
      const into = d.wq[id.head].clone().invert();
      const local = (p: Vector3): Vector3 => p.clone().sub(d.wp[id.head]).applyQuaternion(into).divideScalar(rig.m.hk);
      const base = local(d.wp[knuckle]);
      const fingertip = local(new Vector3(0, (HAND.len[2][1] + HAND.len[2][2]) * rig.m.hand / .189, 0).applyQuaternion(d.wq[last]).add(d.wp[last]));
      expect(base.y).toBeGreaterThan(-.07);
      expect(base.y).toBeLessThan(-.02);
      expect(base.x).toBeLessThan(-.005);
      expect(fingertip.x).toBeGreaterThan(.01);
      expect(fingertip.y).toBeLessThan(.022);
      for (const p of [base, local(d.wp[last]), fingertip]) {
        expect(p.z).toBeGreaterThan(.106);
        expect(p.z).toBeLessThan(.162);
      }
    }
  }
});
